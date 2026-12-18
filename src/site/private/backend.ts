import type { SupabaseClient } from '@supabase/supabase-js';
import { DATA_MODE } from '../../lib/data';
import { isSecretKey, USERNAME_RE } from '../../lib/account/config';
import type { L } from '../content';

/**
 * Private work: confidential projects that only people the owner invited can see.
 *
 * Nothing confidential is in this repository or the site bundle. Text and drawings live in Supabase
 * (table public.private_projects, private bucket `private-work`) behind row-level security that
 * checks an allow-list (supabase/migrations/20261219000000_private_work.sql). This module only
 * talks to that service with the public project URL and publishable key.
 */

export type Access = 'admin' | 'viewer' | 'none';

export interface PrivateImage {
  path: string;
  caption?: L | null;
}

export interface PrivateFact {
  label: L;
  value: L;
}

export interface PrivateProject {
  id: string;
  slug: string;
  sort: number;
  published: boolean;
  title: L;
  summary: L | null;
  body: L | null;
  year: string | null;
  role: L | null;
  facts: PrivateFact[];
  images: PrivateImage[];
}

export type ProjectDraft = Omit<PrivateProject, 'id'> & { id?: string };

export interface Viewer {
  user_id: string;
  username: string;
  note: string | null;
  added_at: string | null;
  last_sign_in_at: string | null;
  is_admin: boolean;
}

export type PrivateErrorKind =
  | 'credentials'
  | 'network'
  | 'rate'
  | 'username'
  | 'weak'
  | 'taken'
  | 'slug'
  | 'denied'
  | 'unknown';

export class PrivateError extends Error {
  constructor(public kind: PrivateErrorKind, message?: string) {
    super(message ?? kind);
  }
}

export interface PrivateBackend {
  /** Username of the signed-in person, or null. */
  current(): Promise<string | null>;
  signIn(username: string, password: string): Promise<string>;
  signOut(): Promise<void>;
  access(): Promise<Access>;
  projects(): Promise<PrivateProject[]>;
  /** Short-lived links to files in the private bucket (path → URL). */
  fileUrls(paths: string[]): Promise<Record<string, string>>;
  // Admin only (the database refuses everyone else).
  saveProject(p: ProjectDraft): Promise<PrivateProject>;
  deleteProject(p: PrivateProject): Promise<void>;
  upload(slug: string, file: File): Promise<string>;
  removeFiles(paths: string[]): Promise<void>;
  viewers(): Promise<Viewer[]>;
  createViewer(username: string, password: string, note: string): Promise<void>;
  setViewerPassword(userId: string, password: string): Promise<void>;
  removeViewer(userId: string): Promise<void>;
  changeOwnPassword(password: string): Promise<void>;
}

export const USERNAME_DOMAIN = 'users.archvanta.invalid';
export const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,63}$/;
export const MIN_PASSWORD = 10;
const BUCKET = 'private-work';
const SIGNED_URL_SECONDS = 600;
/** Sessions live in sessionStorage: closing the tab signs out. */
const STORAGE_KEY = 'archvanta:private-auth';

export const normalizeUsername = (u: string) => u.trim().toLowerCase();
export const internalEmail = (u: string) => `${normalizeUsername(u)}@${USERNAME_DOMAIN}`;
export const usernameOf = (email: string | undefined | null) => (email ?? '').split('@')[0] ?? '';

/** A random password that is easy to read out: no 0/O/1/l. */
export function generatePassword(length = 14): string {
  const alphabet = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

/** Keeps a file name safe for a storage path: ASCII letters, digits, dot, dash. */
export function safeFileName(name: string): string {
  const dot = name.lastIndexOf('.');
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '') : '';
  const stem = (dot > 0 ? name.slice(0, dot) : name)
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${stem || 'file'}${ext ? `.${ext}` : ''}`;
}

export function checkNewAccount(username: string, password: string) {
  if (!USERNAME_RE.test(normalizeUsername(username))) throw new PrivateError('username');
  if (password.length < MIN_PASSWORD || password.length > 72) throw new PrivateError('weak');
}

/* ------------------------------------------------------------------ configuration */

export type PrivateMode = 'supabase' | 'mock' | 'off';

export function resolvePrivateMode(env: Record<string, string | boolean | undefined>, dataMode: 'mock' | 'live'): { mode: PrivateMode; url: string; key: string } {
  if (dataMode === 'mock') return { mode: 'mock', url: '', key: '' };
  const url = String(env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
  const key = String(env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim();
  const ok = /^https:\/\/[a-z0-9.-]+$/i.test(url) && !!key && !isSecretKey(key);
  return { mode: ok ? 'supabase' : 'off', url, key };
}

export const PRIVATE_CONFIG = resolvePrivateMode(import.meta.env, DATA_MODE);

let backend: Promise<PrivateBackend> | null = null;

/** The backend for this build, created once. Null when the private area is not configured. */
export function privateBackend(): Promise<PrivateBackend> | null {
  if (PRIVATE_CONFIG.mode === 'off') return null;
  backend ??= PRIVATE_CONFIG.mode === 'mock' ? Promise.resolve(createMockBackend()) : createSupabaseBackend(PRIVATE_CONFIG.url, PRIVATE_CONFIG.key);
  return backend;
}

/* ------------------------------------------------------------------ Supabase */

function toError(e: unknown): PrivateError {
  if (e instanceof PrivateError) return e;
  const err = e as { message?: string; status?: number; code?: string; name?: string } | null;
  const msg = err?.message ?? '';
  if (err?.name === 'TypeError' || /fetch|network|Failed to fetch|Load failed/i.test(msg)) return new PrivateError('network', msg);
  if (err?.status === 429 || /rate limit|too many/i.test(msg)) return new PrivateError('rate', msg);
  if (/invalid login credentials|invalid_credentials/i.test(msg) || err?.code === 'invalid_credentials') return new PrivateError('credentials', msg);
  if (/weak|password should|at least/i.test(msg)) return new PrivateError('weak', msg);
  if (err?.code === '42501' || /not allowed|row-level security|permission denied/i.test(msg)) return new PrivateError('denied', msg);
  if (err?.code === '23505' || /duplicate key/i.test(msg)) return new PrivateError('slug', msg);
  return new PrivateError('unknown', msg);
}

const asL = (v: unknown): L | null =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? { en: String((v as Record<string, unknown>).en ?? ''), fa: String((v as Record<string, unknown>).fa ?? '') }
    : null;

export function toProject(r: Record<string, unknown>): PrivateProject {
  const images = Array.isArray(r.images) ? r.images : [];
  const facts = Array.isArray(r.facts) ? r.facts : [];
  return {
    id: String(r.id),
    slug: String(r.slug),
    sort: Number(r.sort ?? 0),
    published: !!r.published,
    title: asL(r.title) ?? { en: '', fa: '' },
    summary: asL(r.summary),
    body: asL(r.body),
    year: typeof r.year === 'string' ? r.year : null,
    role: asL(r.role),
    facts: facts
      .map((f) => ({ label: asL((f as Record<string, unknown>)?.label), value: asL((f as Record<string, unknown>)?.value) }))
      .filter((f): f is PrivateFact => !!f.label && !!f.value),
    images: images
      .filter((i) => i && typeof (i as Record<string, unknown>).path === 'string')
      .map((i) => ({ path: String((i as Record<string, unknown>).path), caption: asL((i as Record<string, unknown>).caption) })),
  };
}

const COLUMNS = 'id, slug, sort, published, title, summary, body, year, role, facts, images';

export async function createSupabaseBackend(url: string, key: string, injected?: SupabaseClient): Promise<PrivateBackend> {
  const sb =
    injected ??
    (await import('@supabase/supabase-js')).createClient(url, key, {
      auth: {
        storageKey: STORAGE_KEY,
        storage: typeof window !== 'undefined' ? window.sessionStorage : undefined,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });

  const run = async <T>(f: () => Promise<T>): Promise<T> => {
    try {
      return await f();
    } catch (e) {
      throw toError(e);
    }
  };
  const ok = <T>(r: { data: T; error: unknown }): T => {
    if (r.error) throw toError(r.error);
    return r.data;
  };

  async function admin(body: Record<string, unknown>) {
    const { data, error } = await sb.functions.invoke('private-users', { body });
    if (error) {
      let code = '';
      try {
        const ctx = (error as { context?: Response }).context;
        code = ctx ? ((await ctx.json()) as { error?: string }).error ?? '' : '';
      } catch {
        /* body was not JSON */
      }
      if (code === 'username_taken') throw new PrivateError('taken');
      if (code === 'weak_password') throw new PrivateError('weak');
      if (code === 'bad_username') throw new PrivateError('username');
      if (code === 'not_allowed' || code === 'signed_out') throw new PrivateError('denied');
      throw toError(error);
    }
    return data as { ok: boolean };
  }

  return {
    current: () =>
      run(async () => {
        const { data } = await sb.auth.getSession();
        return data.session ? usernameOf(data.session.user.email) : null;
      }),
    signIn: (username, password) =>
      run(async () => {
        const { data, error } = await sb.auth.signInWithPassword({ email: internalEmail(username), password });
        if (error) throw toError(error);
        return usernameOf(data.user?.email);
      }),
    signOut: () => run(async () => void (await sb.auth.signOut({ scope: 'local' }))),
    access: () => run(async () => (ok(await sb.rpc('private_access')) as Access) ?? 'none'),
    projects: () =>
      run(async () => {
        const rows = ok(await sb.from('private_projects').select(COLUMNS).order('sort').order('slug')) as Record<string, unknown>[];
        return rows.map(toProject);
      }),
    fileUrls: (paths) =>
      run(async () => {
        if (!paths.length) return {};
        const rows = ok(await sb.storage.from(BUCKET).createSignedUrls(paths, SIGNED_URL_SECONDS));
        const out: Record<string, string> = {};
        for (const r of rows ?? []) if (r.path && r.signedUrl) out[r.path] = r.signedUrl;
        return out;
      }),
    saveProject: (p) =>
      run(async () => {
        if (!SLUG_RE.test(p.slug)) throw new PrivateError('slug');
        const row = {
          slug: p.slug,
          sort: p.sort,
          published: p.published,
          title: p.title,
          summary: p.summary,
          body: p.body,
          year: p.year || null,
          role: p.role,
          facts: p.facts,
          images: p.images,
        };
        const q = p.id ? sb.from('private_projects').update(row).eq('id', p.id) : sb.from('private_projects').insert(row);
        const saved = ok(await q.select(COLUMNS).single()) as Record<string, unknown>;
        return toProject(saved);
      }),
    deleteProject: (p) =>
      run(async () => {
        ok(await sb.from('private_projects').delete().eq('id', p.id));
        if (p.images.length) ok(await sb.storage.from(BUCKET).remove(p.images.map((i) => i.path)));
      }),
    upload: (slug, file) =>
      run(async () => {
        const path = `${slug}/${Date.now().toString(36)}-${safeFileName(file.name)}`;
        ok(await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type || undefined, upsert: false, cacheControl: '600' }));
        return path;
      }),
    removeFiles: (paths) =>
      run(async () => {
        if (paths.length) ok(await sb.storage.from(BUCKET).remove(paths));
      }),
    viewers: () => run(async () => (ok(await sb.rpc('private_viewers')) as Viewer[]) ?? []),
    createViewer: (username, password, note) =>
      run(async () => {
        checkNewAccount(username, password);
        await admin({ action: 'create', username: normalizeUsername(username), password, note });
      }),
    setViewerPassword: (userId, password) =>
      run(async () => {
        if (password.length < MIN_PASSWORD) throw new PrivateError('weak');
        await admin({ action: 'password', user_id: userId, password });
      }),
    removeViewer: (userId) => run(async () => void (await admin({ action: 'remove', user_id: userId }))),
    changeOwnPassword: (password) =>
      run(async () => {
        if (password.length < MIN_PASSWORD) throw new PrivateError('weak');
        const { error } = await sb.auth.updateUser({ password });
        if (error) throw toError(error);
      }),
  };
}

/* ------------------------------------------------------------------ mock (labelled mock build only) */

/**
 * In-browser stand-in used only by the mock build and tests. The sample project is labelled [MOCK]
 * and has no drawings: nothing here pretends to be real work.
 * Accounts: `owner` (admin) and `guest` (viewer), password `mock-password`; `stranger` is signed in
 * but not invited.
 */
export function createMockBackend(): PrivateBackend {
  const SESSION = 'archvanta:private-mock-session';
  const PASSWORD = 'mock-password';
  const people: Record<string, { id: string; password: string; access: Access; note: string | null; last: string | null }> = {
    owner: { id: 'u-owner', password: PASSWORD, access: 'admin', note: null, last: null },
    guest: { id: 'u-guest', password: PASSWORD, access: 'viewer', note: '[MOCK] invited', last: null },
    stranger: { id: 'u-stranger', password: PASSWORD, access: 'none', note: null, last: null },
  };
  let projects: PrivateProject[] = [
    {
      id: 'p-1',
      slug: 'mock-private-project',
      sort: 1,
      published: true,
      title: { en: '[MOCK] Private project', fa: '[MOCK] پروژهٔ محرمانه' },
      summary: { en: '[MOCK] Placeholder text for the mock build.', fa: '[MOCK] متن نمونه برای نسخهٔ آزمایشی.' },
      body: null,
      year: null,
      role: null,
      facts: [],
      images: [],
    },
  ];
  const files = new Map<string, string>();
  const who = () => {
    try {
      return window.sessionStorage.getItem(SESSION);
    } catch {
      return null;
    }
  };
  const me = () => {
    const u = who();
    if (!u || !people[u]) throw new PrivateError('denied');
    return people[u];
  };
  const requireAdmin = () => {
    if (me().access !== 'admin') throw new PrivateError('denied');
  };
  const later = <T>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 60));

  return {
    current: () => later(who() && people[who()!] ? who() : null),
    async signIn(username, password) {
      const u = normalizeUsername(username);
      await later(null);
      if (!people[u] || people[u].password !== password) throw new PrivateError('credentials');
      people[u].last = new Date().toISOString();
      window.sessionStorage.setItem(SESSION, u);
      return u;
    },
    async signOut() {
      window.sessionStorage.removeItem(SESSION);
    },
    access: () => later(me().access),
    async projects() {
      const a = me().access;
      if (a === 'none') return later([]);
      return later(projects.filter((p) => a === 'admin' || p.published).sort((x, y) => x.sort - y.sort || x.slug.localeCompare(y.slug)));
    },
    async fileUrls(paths) {
      me();
      return Object.fromEntries(paths.filter((p) => files.has(p)).map((p) => [p, files.get(p)!]));
    },
    async saveProject(p) {
      requireAdmin();
      if (!SLUG_RE.test(p.slug)) throw new PrivateError('slug');
      if (projects.some((x) => x.slug === p.slug && x.id !== p.id)) throw new PrivateError('slug');
      const saved: PrivateProject = { ...p, id: p.id ?? `p-${Date.now()}` };
      projects = [...projects.filter((x) => x.id !== saved.id), saved];
      return later(saved);
    },
    async deleteProject(p) {
      requireAdmin();
      projects = projects.filter((x) => x.id !== p.id);
    },
    async upload(slug, file) {
      requireAdmin();
      const path = `${slug}/${Date.now().toString(36)}-${safeFileName(file.name)}`;
      files.set(path, URL.createObjectURL(file));
      return later(path);
    },
    async removeFiles(paths) {
      requireAdmin();
      paths.forEach((p) => files.delete(p));
    },
    async viewers() {
      requireAdmin();
      return later(
        Object.entries(people)
          .filter(([, p]) => p.access !== 'none')
          .map(([username, p]) => ({ user_id: p.id, username, note: p.note, added_at: null, last_sign_in_at: p.last, is_admin: p.access === 'admin' })),
      );
    },
    async createViewer(username, password, note) {
      requireAdmin();
      checkNewAccount(username, password);
      const u = normalizeUsername(username);
      if (people[u]) throw new PrivateError('taken');
      people[u] = { id: `u-${u}`, password, access: 'viewer', note: note || null, last: null };
    },
    async setViewerPassword(userId, password) {
      requireAdmin();
      if (password.length < MIN_PASSWORD) throw new PrivateError('weak');
      const p = Object.values(people).find((x) => x.id === userId && x.access === 'viewer');
      if (!p) throw new PrivateError('unknown');
      p.password = password;
    },
    async removeViewer(userId) {
      requireAdmin();
      const entry = Object.entries(people).find(([, x]) => x.id === userId && x.access === 'viewer');
      if (!entry) throw new PrivateError('unknown');
      delete people[entry[0]];
    },
    async changeOwnPassword(password) {
      if (password.length < MIN_PASSWORD) throw new PrivateError('weak');
      me().password = password;
    },
  };
}
