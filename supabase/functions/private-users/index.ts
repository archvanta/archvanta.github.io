// private-users: lets the ARCHVANTA admin create and remove private-work accounts from the site.
//
// Creating a Supabase Auth user needs the service role, which must never reach a browser, so this
// one step runs here. Every call is checked twice: the caller's own session must belong to an admin
// (public.private_access() = 'admin'), and the viewer list itself is only changed through SQL
// functions that check the same thing again.
//
// Deployed with verify_jwt = true. SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY
// are provided by the Edge runtime; nothing is stored in the repository.
import { createClient } from 'npm:@supabase/supabase-js@2.49.4';

const DOMAIN = 'users.archvanta.invalid';
const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,23}$/;
const ALLOWED_ORIGINS = new Set(['https://archvanta.github.io', 'http://127.0.0.1:4191', 'http://localhost:5173']);

function cors(origin: string | null): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin && ALLOWED_ORIGINS.has(origin) ? origin : 'https://archvanta.github.io',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

Deno.serve(async (req) => {
  const headers = { ...cors(req.headers.get('Origin')), 'Content-Type': 'application/json' };
  const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers });
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  if (req.method !== 'POST') return reply(405, { error: 'method' });

  const authorization = req.headers.get('Authorization') ?? '';
  if (!authorization.startsWith('Bearer ')) return reply(401, { error: 'signed_out' });

  const url = Deno.env.get('SUPABASE_URL')!;
  const asCaller = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: access, error: accessError } = await asCaller.rpc('private_access');
  if (accessError) return reply(401, { error: 'signed_out' });
  if (access !== 'admin') return reply(403, { error: 'not_allowed' });

  const service = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let body: { action?: string; username?: string; password?: string; note?: string; user_id?: string };
  try {
    body = await req.json();
  } catch {
    return reply(400, { error: 'bad_request' });
  }

  const password = typeof body.password === 'string' ? body.password : '';
  const passwordOk = password.length >= 10 && password.length <= 72;

  // Only accounts on this area's list can be changed here (never the admin, never other projects' users).
  async function listed(userId: string): Promise<boolean> {
    const { data } = await asCaller.rpc('private_viewers');
    return Array.isArray(data) && data.some((p: { user_id: string; is_admin: boolean }) => p.user_id === userId && !p.is_admin);
  }

  switch (body.action) {
    case 'create': {
      const username = String(body.username ?? '').trim().toLowerCase();
      if (!USERNAME_RE.test(username)) return reply(400, { error: 'bad_username' });
      if (!passwordOk) return reply(400, { error: 'weak_password' });
      const { data, error } = await service.auth.admin.createUser({
        email: `${username}@${DOMAIN}`,
        password,
        email_confirm: true,
        user_metadata: { username },
        app_metadata: { area: 'archvanta-private' },
      });
      if (error || !data.user) {
        const taken = /already|exists|registered/i.test(error?.message ?? '');
        return reply(taken ? 409 : 500, { error: taken ? 'username_taken' : 'create_failed' });
      }
      const { error: addError } = await asCaller.rpc('private_viewer_add', {
        p_user_id: data.user.id,
        p_note: typeof body.note === 'string' ? body.note.slice(0, 200) : null,
      });
      if (addError) {
        await service.auth.admin.deleteUser(data.user.id);
        return reply(500, { error: 'create_failed' });
      }
      return reply(200, { ok: true, user_id: data.user.id, username });
    }
    case 'password': {
      const id = String(body.user_id ?? '');
      if (!passwordOk) return reply(400, { error: 'weak_password' });
      if (!(await listed(id))) return reply(404, { error: 'not_found' });
      const { error } = await service.auth.admin.updateUserById(id, { password });
      return error ? reply(500, { error: 'update_failed' }) : reply(200, { ok: true });
    }
    case 'remove': {
      const id = String(body.user_id ?? '');
      if (!(await listed(id))) return reply(404, { error: 'not_found' });
      const { data: removed, error } = await asCaller.rpc('private_viewer_remove', { p_user_id: id });
      if (error || removed !== true) return reply(500, { error: 'remove_failed' });
      // The account existed only for this area, so it goes too (signs them out everywhere).
      const { data: u } = await service.auth.admin.getUserById(id);
      if (u?.user?.email?.endsWith(`@${DOMAIN}`)) await service.auth.admin.deleteUser(id);
      return reply(200, { ok: true });
    }
    default:
      return reply(400, { error: 'bad_request' });
  }
});
