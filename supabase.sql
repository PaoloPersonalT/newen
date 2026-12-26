-- Ejecutar completo, una sola vez, en Supabase > SQL Editor
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'user' check (role in ('admin','coach','user')),
  coach_id uuid references public.profiles(id) on delete set null,
  plan_until timestamptz default now() + interval '30 days',
  is_free boolean not null default false
);
create table public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  title text not null,
  exercises jsonb not null default '[]' check (jsonb_typeof(exercises) = 'array'),
  updated_at timestamptz not null default now()
);
create table public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  summary text not null,
  video_url text,               -- ruta dentro del bucket 'videos'
  created_at timestamptz not null default now()
);
create table public.messages (   -- ayuda del cliente y mensajes del coach
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,  -- cliente
  sender_id uuid default auth.uid() references public.profiles(id) on delete set null,
  body text not null check (length(body) between 1 and 1000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- Helpers (security definer: evitan recursión en RLS)
create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;
create function public.is_coach_of(client uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists(select 1 from public.profiles c join public.profiles m on m.id = c.coach_id
     where c.id = client and c.role = 'user' and m.id = auth.uid() and m.role = 'coach') $$;
create function public.is_active() returns boolean language sql stable security definer set search_path = '' as
$$ select exists(select 1 from public.profiles where id = auth.uid() and (is_free or plan_until > now())) $$;

-- Todo registro nuevo entra como 'user' (el rol lo asigna solo un admin)
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, email, full_name) values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
insert into public.profiles(id, email, full_name)
  select id, email, raw_user_meta_data->>'full_name' from auth.users on conflict do nothing;

-- Columnas protegidas
create function public.guard_columns() returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and not public.is_admin() then
    if tg_table_name = 'profiles' then
      if (to_jsonb(new) - 'full_name') <> (to_jsonb(old) - 'full_name') then raise exception 'Solo un admin puede cambiar esos datos'; end if;
    elsif tg_table_name = 'routines' then
      if new.user_id <> old.user_id or new.created_by is distinct from old.created_by then raise exception 'No se puede reasignar la rutina'; end if;
    elsif tg_table_name = 'messages' then
      if (to_jsonb(new) - 'read_at') <> (to_jsonb(old) - 'read_at') then raise exception 'Solo se puede marcar como leído'; end if;
    end if;
  end if;
  if tg_table_name = 'routines' then new.updated_at := now(); end if;
  return new;
end $$;
create trigger guard before update on public.profiles for each row execute function public.guard_columns();
create trigger guard before update on public.routines for each row execute function public.guard_columns();
create trigger guard before update on public.messages for each row execute function public.guard_columns();

-- Renovar / bloquear plan: coach (solo sus clientes) o admin
create function public.set_plan(client uuid, until timestamptz, free boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not (public.is_admin() or public.is_coach_of(client)) then raise exception 'Sin permiso'; end if;
  update public.profiles set plan_until = until, is_free = free where id = client;
end $$;
revoke execute on function public.set_plan from public, anon;
grant execute on function public.set_plan to authenticated;

revoke all on public.profiles, public.routines, public.workout_logs, public.messages from anon;
grant select, insert, update, delete on public.profiles, public.routines, public.workout_logs, public.messages to authenticated;
alter table public.profiles enable row level security;
alter table public.routines enable row level security;
alter table public.workout_logs enable row level security;
alter table public.messages enable row level security;

-- ADMIN: acceso total
create policy admin_all on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.routines for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.workout_logs for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.messages for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- profiles
create policy read_own_or_client on public.profiles for select to authenticated using (id = auth.uid() or public.is_coach_of(id));
create policy update_own on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- routines
create policy read on public.routines for select to authenticated using (user_id = auth.uid() or public.is_coach_of(user_id));
create policy user_insert on public.routines for insert to authenticated with check (user_id = auth.uid() and created_by = auth.uid() and public.is_active());
create policy user_update on public.routines for update to authenticated using (user_id = auth.uid() and created_by = auth.uid()) with check (user_id = auth.uid() and public.is_active());
create policy user_delete on public.routines for delete to authenticated using (user_id = auth.uid() and created_by = auth.uid());
create policy coach_insert on public.routines for insert to authenticated with check (public.is_coach_of(user_id) and created_by = auth.uid());
create policy coach_update on public.routines for update to authenticated using (public.is_coach_of(user_id)) with check (public.is_coach_of(user_id));
create policy coach_delete on public.routines for delete to authenticated using (public.is_coach_of(user_id));

-- workout_logs
create policy read on public.workout_logs for select to authenticated using (user_id = auth.uid() or public.is_coach_of(user_id));
create policy user_insert on public.workout_logs for insert to authenticated with check (user_id = auth.uid() and public.is_active() and (video_url is null or video_url like auth.uid()::text || '/%'));
create policy user_update on public.workout_logs for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and (video_url is null or video_url like auth.uid()::text || '/%'));
create policy user_delete on public.workout_logs for delete to authenticated using (user_id = auth.uid());

-- messages
create policy read on public.messages for select to authenticated using (user_id = auth.uid() or public.is_coach_of(user_id));
create policy send on public.messages for insert to authenticated with check (sender_id = auth.uid() and (user_id = auth.uid() or public.is_coach_of(user_id)));
create policy mark on public.messages for update to authenticated using (user_id = auth.uid() or public.is_coach_of(user_id)) with check (user_id = auth.uid() or public.is_coach_of(user_id));

-- Videos (bucket privado, carpeta = id del cliente)
insert into storage.buckets(id, name, public, file_size_limit) values ('videos','videos',false,52428800) on conflict do nothing;
create policy videos_admin on storage.objects for all to authenticated using (bucket_id = 'videos' and public.is_admin()) with check (bucket_id = 'videos' and public.is_admin());
create policy videos_upload on storage.objects for insert to authenticated with check (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text and public.is_active());
create policy videos_read on storage.objects for select to authenticated using (bucket_id = 'videos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_coach_of(((storage.foldername(name))[1])::uuid)));
create policy videos_delete on storage.objects for delete to authenticated using (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);

-- PRIMER ADMIN: regístrate en la app y luego ejecuta (con tu correo):
-- update public.profiles set role = 'admin' where email = 'tu@correo.cl';

-- Permisos de funciones
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.is_admin(), public.is_coach_of(uuid), public.is_active(), public.set_plan(uuid, timestamptz, boolean) from public, anon;
grant execute on function public.is_admin(), public.is_coach_of(uuid), public.is_active(), public.set_plan(uuid, timestamptz, boolean) to authenticated;

-- NOTIFICACIONES (además: desplegar supabase/functions/push con "Verify JWT" desactivado)
-- En un proyecto nuevo, cambia la URL de la función en send_push().
create extension if not exists pg_net;

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  pushed_at timestamptz
);
create index on public.notifications (user_id, created_at desc);
alter table public.notifications enable row level security;
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
create policy read_own on public.notifications for select to authenticated using (user_id = auth.uid());
create policy mark_own on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create table public.push_subscriptions (
  endpoint text primary key check (endpoint ~ '^https://([a-z0-9-]+\.)*(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)/'),
  user_id uuid not null references public.profiles(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
grant select, delete on public.push_subscriptions to authenticated;
create policy read_own on public.push_subscriptions for select to authenticated using (user_id = auth.uid());
create policy delete_own on public.push_subscriptions for delete to authenticated using (user_id = auth.uid());

-- El mismo teléfono pasa a quien tenga la sesión iniciada
create function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sin sesión'; end if;
  insert into public.push_subscriptions(endpoint, user_id, p256dh, auth) values (p_endpoint, auth.uid(), p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth;
end $$;
revoke execute on function public.save_push_subscription(text,text,text) from public, anon;
grant execute on function public.save_push_subscription(text,text,text) to authenticated;

-- Claves de envío: solo las usa la función del servidor
create table public.push_config (id int primary key check (id = 1), public_key text not null, private_key text not null);
alter table public.push_config enable row level security;
revoke all on public.push_config from anon, authenticated;

create function public.notify_change() returns trigger language plpgsql security definer set search_path = '' as $$
declare target uuid; t text; b text; actor text;
begin
  if tg_table_name = 'routines' then
    target := case when tg_op = 'DELETE' then old.user_id else new.user_id end;
  else
    target := new.user_id;
  end if;
  if auth.uid() is null or auth.uid() = target or not exists(select 1 from public.profiles where id = target) then return null; end if;
  select coalesce(nullif(full_name, ''), 'Tu entrenador') into actor from public.profiles where id = auth.uid();
  if tg_table_name = 'routines' then
    t := case tg_op when 'INSERT' then 'Nueva rutina' when 'UPDATE' then 'Rutina actualizada' else 'Rutina eliminada' end;
    b := actor || case tg_op when 'INSERT' then ' te agregó la rutina «' when 'UPDATE' then ' actualizó tu rutina «' else ' eliminó la rutina «' end
      || case when tg_op = 'DELETE' then old.title else new.title end || '»';
  else
    t := 'Nuevo mensaje';
    b := actor || ' te dejó un mensaje';
  end if;
  -- evita repetir el mismo aviso si se guarda varias veces seguidas
  if not exists(select 1 from public.notifications where user_id = target and body = b and read_at is null and created_at > now() - interval '2 minutes') then
    insert into public.notifications(user_id, title, body) values (target, t, b);
  end if;
  return null;
end $$;
revoke execute on function public.notify_change() from public, anon, authenticated;
create trigger notify after insert or update or delete on public.routines for each row execute function public.notify_change();
create trigger notify after insert on public.messages for each row execute function public.notify_change();

create function public.send_push() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(url := 'https://xhlzlbocyimumglxvinb.supabase.co/functions/v1/push', body := jsonb_build_object('id', new.id), headers := '{"Content-Type":"application/json"}'::jsonb);
  return null;
end $$;
revoke execute on function public.send_push() from public, anon, authenticated;
create trigger push after insert on public.notifications for each row execute function public.send_push();

grant select, insert on public.push_config to service_role;
grant select, update on public.notifications to service_role;
grant select, delete on public.push_subscriptions to service_role;

-- Migración: días de la semana de cada rutina (1 = lunes … 7 = domingo)
alter table public.routines add column days smallint[] not null default '{}' constraint routines_days_validos check (days <@ array[1,2,3,4,5,6,7]::smallint[]);

-- Panel de Control: propietario, registro de eventos, mantenimiento y respaldo
create table public.app_owner (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.app_owner enable row level security;
revoke all on public.app_owner from anon, authenticated;

create function public.is_owner() returns boolean language sql stable security definer set search_path = '' as
$$ select exists(select 1 from public.app_owner where user_id = auth.uid()) $$;

create table public.app_state (id int primary key default 1 check (id = 1), maintenance boolean not null default false,
  message text not null default '' check (length(message) <= 300), updated_at timestamptz not null default now());
insert into public.app_state(id) values (1);
alter table public.app_state enable row level security;
revoke all on public.app_state from anon, authenticated;
grant select on public.app_state to anon, authenticated;
grant update (maintenance, message, updated_at) on public.app_state to authenticated;
create policy leer on public.app_state for select to anon, authenticated using (true);
create policy propietario on public.app_state for update to authenticated using (public.is_owner()) with check (public.is_owner());

create table public.events (id bigint generated always as identity primary key, created_at timestamptz not null default now(),
  user_id uuid, actor text, kind text not null check (kind in ('cambio','error','acceso')), action text not null, target text, detail jsonb);
create index events_fecha on public.events (created_at desc);
alter table public.events enable row level security;
revoke all on public.events from anon, authenticated;
grant select on public.events to authenticated;
create policy propietario on public.events for select to authenticated using (public.is_owner());

-- Errores y accesos que informa la app (los cambios solo los registra la base de datos)
create function public.log_event(p_kind text, p_action text, p_detail jsonb default '{}') returns void
language plpgsql security definer set search_path = '' as $$
declare d jsonb := coalesce(p_detail, '{}');
begin
  if p_kind not in ('error','acceso') then return; end if;
  if (select count(*) from public.events where user_id is not distinct from auth.uid() and kind <> 'cambio' and created_at > now() - interval '10 minutes') >= 40 then return; end if;
  if length(d::text) > 2000 then d := jsonb_build_object('recortado', left(d::text, 1500)); end if;
  insert into public.events(user_id, actor, kind, action, detail)
  values (auth.uid(), (select email from auth.users where id = auth.uid()), p_kind, left(p_action, 200), d);
end $$;

create function public.audit_change() returns trigger language plpgsql security definer set search_path = '' as $$
declare o jsonb := '{}'; n jsonb := '{}'; r jsonb; uid uuid; d jsonb := '{}'; k text;
begin
  begin
    if tg_op <> 'INSERT' then o := to_jsonb(old); end if;
    if tg_op <> 'DELETE' then n := to_jsonb(new); end if;
    r := case when tg_op = 'DELETE' then o else n end;
    uid := case when tg_table_name = 'profiles' then (r->>'id')::uuid when tg_table_name = 'app_state' then null else (r->>'user_id')::uuid end;
    if tg_op = 'UPDATE' then
      for k in select jsonb_object_keys(n) loop
        if n->k is distinct from o->k and k not in ('updated_at','body','exercises') then d := d || jsonb_build_object(k, jsonb_build_array(o->k, n->k)); end if;
      end loop;
      if n->'exercises' is distinct from o->'exercises' then d := d || jsonb_build_object('ejercicios', jsonb_build_array(jsonb_array_length(o->'exercises'), jsonb_array_length(n->'exercises'))); end if;
      if d = '{}' then return null; end if;
    end if;
    if tg_table_name = 'routines' then d := d || jsonb_build_object('rutina', r->>'title'); end if;
    insert into public.events(user_id, actor, kind, action, target, detail)
    values (auth.uid(), coalesce((select email from auth.users where id = auth.uid()), 'sistema'), 'cambio',
      tg_table_name || ':' || lower(tg_op),
      coalesce((select email from public.profiles where id = uid), r->>'email'), d);
  exception when others then raise warning 'audit: %', sqlerrm; -- el registro nunca bloquea la app
  end;
  return null;
end $$;

create function public.block_maintenance() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and (select maintenance from public.app_state where id = 1) and not public.is_owner() then
    raise exception 'La app está en mantenimiento';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;

do $$ declare t text; begin
  foreach t in array array['profiles','routines','workout_logs','messages'] loop
    execute format('create trigger audit after insert or update or delete on public.%I for each row execute function public.audit_change()', t);
    execute format('create trigger maintenance before insert or update or delete on public.%I for each row execute function public.block_maintenance()', t);
  end loop;
end $$;
create trigger audit after update on public.app_state for each row execute function public.audit_change();

create function public.owner_stats() returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'Sin permiso'; end if;
  return jsonb_build_object(
    'usuarios', (select count(*) from public.profiles),
    'errores', (select count(*) from public.events where kind = 'error' and created_at > now() - interval '24 hours'),
    'cambios', (select count(*) from public.events where kind = 'cambio' and created_at > now() - interval '24 hours'),
    'avisos', (select count(*) from public.push_subscriptions));
end $$;

create function public.backup_all() returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'Sin permiso'; end if;
  insert into public.events(user_id, actor, kind, action) values (auth.uid(), (select email from auth.users where id = auth.uid()), 'acceso', 'Descargó un respaldo');
  return jsonb_build_object('fecha', now(),
    'profiles', (select coalesce(jsonb_agg(t), '[]') from public.profiles t),
    'routines', (select coalesce(jsonb_agg(t), '[]') from public.routines t),
    'workout_logs', (select coalesce(jsonb_agg(t), '[]') from public.workout_logs t),
    'messages', (select coalesce(jsonb_agg(t), '[]') from public.messages t),
    'notifications', (select coalesce(jsonb_agg(t), '[]') from public.notifications t),
    'events', (select coalesce(jsonb_agg(t), '[]') from (select * from public.events order by id desc limit 5000) t));
end $$;

revoke execute on function public.is_owner(), public.log_event(text,text,jsonb), public.audit_change(), public.block_maintenance(), public.owner_stats(), public.backup_all() from public, anon, authenticated;
grant execute on function public.is_owner(), public.owner_stats(), public.backup_all() to authenticated;
grant execute on function public.log_event(text,text,jsonb) to anon, authenticated;

insert into public.app_owner(user_id) select id from auth.users where email = 'f.vasquez182007@gmail.com';

-- El propietario del panel de Control puede cambiar su propio rol
create function public.owner_set_role(p_role text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'Sin permiso'; end if;
  if p_role not in ('user','coach','admin') then raise exception 'Rol no válido'; end if;
  update public.profiles set role = p_role, is_free = true where id = auth.uid();
end $$;
revoke execute on function public.owner_set_role(text) from public, anon, authenticated;
grant execute on function public.owner_set_role(text) to authenticated;

-- Tarjetas de perfil y récords personales
create table public.cards (
  user_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
  photo text check (photo is null or (photo like 'data:image/jpeg;base64,%' and length(photo) < 200000)),
  headline text not null default '' check (length(headline) <= 60),
  bio text not null default '' check (length(bio) <= 200),
  contact text not null default '' check (length(contact) <= 60),
  records jsonb not null default '[]' check (jsonb_typeof(records) = 'array' and length(records::text) < 6000),
  updated_at timestamptz not null default now());
alter table public.cards enable row level security;
revoke all on public.cards from anon, authenticated;
grant select, insert, update, delete on public.cards to authenticated;
create policy propia on public.cards for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy coach_lee on public.cards for select to authenticated using (public.is_coach_of(user_id));
create policy admin_all on public.cards for all to authenticated using (public.is_admin()) with check (public.is_admin());
alter table public.workout_logs add column records jsonb not null default '[]' check (jsonb_typeof(records) = 'array' and length(records::text) < 8000);
do $$ begin
  execute replace(pg_get_functiondef('public.audit_change()'::regprocedure), '''body'',''exercises''', '''body'',''exercises'',''photo'',''records''');
  execute replace(pg_get_functiondef('public.backup_all()'::regprocedure), '''events'', (select', '''cards'', (select coalesce(jsonb_agg(t), ''[]'') from public.cards t),
    ''events'', (select');
end $$;
create trigger audit after insert or update or delete on public.cards for each row execute function public.audit_change();
create trigger maintenance before insert or update or delete on public.cards for each row execute function public.block_maintenance();

-- chat en vivo y emergencias
alter table public.messages add column urgent boolean not null default false;
alter table public.cards add column phone text not null default '' check (char_length(phone) <= 20);
alter publication supabase_realtime add table public.messages;

create function public.my_coach() returns table(name text, phone text, photo text)
language sql stable security definer set search_path = '' as $$
  select coalesce(nullif(m.full_name,''),'Tu entrenador'), coalesce(k.phone,''), k.photo
  from public.profiles c join public.profiles m on m.id = c.coach_id and m.role = 'coach'
  left join public.cards k on k.user_id = m.id where c.id = auth.uid() $$;
revoke execute on function public.my_coach() from public, anon;
grant execute on function public.my_coach() to authenticated;

create or replace function public.notify_change() returns trigger language plpgsql security definer set search_path = '' as $$
declare target uuid; t text; b text; actor text; urgente boolean := false; propio boolean;
begin
  if tg_table_name = 'routines' then
    target := case when tg_op = 'DELETE' then old.user_id else new.user_id end;
  else
    target := new.user_id; urgente := new.urgent;
  end if;
  propio := auth.uid() = target;
  if auth.uid() is null or (propio and tg_table_name = 'routines') then return null; end if;
  if propio then
    select m.id into target from public.profiles c join public.profiles m on m.id = c.coach_id and m.role = 'coach' where c.id = auth.uid();
  end if;
  if target is null or not exists(select 1 from public.profiles where id = target) then return null; end if;
  select coalesce(nullif(full_name, ''), case when propio then 'Tu cliente' else 'Tu entrenador' end) into actor from public.profiles where id = auth.uid();
  if tg_table_name = 'routines' then
    t := case tg_op when 'INSERT' then 'Nueva rutina' when 'UPDATE' then 'Rutina actualizada' else 'Rutina eliminada' end;
    b := actor || case tg_op when 'INSERT' then ' te agregó la rutina «' when 'UPDATE' then ' actualizó tu rutina «' else ' eliminó la rutina «' end
      || case when tg_op = 'DELETE' then old.title else new.title end || '»';
  elsif urgente then
    t := '🚨 Emergencia';
    b := actor || ' pide que lo contactes ahora';
  else
    t := 'Nuevo mensaje';
    b := actor || case when propio then ' te escribió' else ' te dejó un mensaje' end;
  end if;
  -- evita repetir el mismo aviso si se guarda varias veces seguidas (las emergencias siempre avisan)
  if urgente or not exists(select 1 from public.notifications where user_id = target and body = b and read_at is null and created_at > now() - interval '2 minutes') then
    insert into public.notifications(user_id, title, body) values (target, t, b);
  end if;
  return null;
end $$;

do $do$ declare d text; begin
  select pg_get_functiondef('public.audit_change()'::regprocedure) into d;
  execute replace(d, $a$'photo','records'$a$, $b$'photo','records','phone'$b$);
end $do$;
