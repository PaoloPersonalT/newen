import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

// Las claves se crean solas la primera vez y nunca salen del servidor (solo la pública).
async function keys() {
  const read = () => db.from('push_config').select('*').eq('id', 1).maybeSingle();
  let { data, error } = await read();
  if (error) throw error;
  if (!data) {
    const k = webpush.generateVAPIDKeys();
    await db.from('push_config').upsert({ id: 1, public_key: k.publicKey, private_key: k.privateKey }, { onConflict: 'id', ignoreDuplicates: true });
    ({ data, error } = await read());
    if (error || !data) throw error ?? new Error('sin claves');
  }
  return data;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const k = await keys();
    if (req.method === 'GET') return json({ publicKey: k.public_key });
    const { id } = await req.json().catch(() => ({}));
    if (typeof id !== 'string') return json({ error: 'falta id' }, 400);
    // Cada aviso se envía una sola vez
    const { data: n } = await db.from('notifications').update({ pushed_at: new Date().toISOString() }).eq('id', id).is('pushed_at', null).select().maybeSingle();
    if (!n) return json({ sent: 0 });
    const { data: subs } = await db.from('push_subscriptions').select('*').eq('user_id', n.user_id);
    webpush.setVapidDetails('https://paolopersonalt.github.io/newen/', k.public_key, k.private_key);
    let sent = 0;
    await Promise.all((subs ?? []).map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title: n.title, body: n.body }), { TTL: 86400 });
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await db.from('push_subscriptions').delete().eq('endpoint', s.endpoint);
        else console.error('push', code);
      }
    }));
    return json({ sent });
  } catch (e) {
    console.error(e);
    return json({ error: 'error interno' }, 500);
  }
});
