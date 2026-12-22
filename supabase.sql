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
