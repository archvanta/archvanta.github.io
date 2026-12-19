// @vitest-environment node
/**
 * Private work access, run against the real migration in an in-process Postgres (PGlite).
 * The stub stands in for Supabase's `auth` schema, `auth.uid()`, the API roles and the part of
 * `storage` the migration touches. Everything else is the SQL that runs on Supabase.
 */
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import migration from '../../../supabase/migrations/20261219000000_private_work.sql?raw';
import revokeAnon from '../../../supabase/migrations/20261219000100_private_work_anon_revoke.sql?raw';

const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  grant usage on schema auth to anon, authenticated;
  create table auth.users (id uuid primary key, email text, last_sign_in_at timestamptz);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public to anon, authenticated;
  -- Supabase grants every new public table and function to the API roles by default.
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
  create schema storage;
  grant usage on schema storage to anon, authenticated;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant select, insert, update, delete on storage.objects to anon, authenticated;
`;

const VIEWER = '00000000-0000-4000-8000-0000000000a1';
const STRANGER = '00000000-0000-4000-8000-0000000000b2';
const ADMIN = '00000000-0000-4000-8000-0000000000c3';

let db: PGlite;

async function as(uid: string | null, sql: string) {
  await db.exec(uid ? `set role authenticated; set request.jwt.claim.sub = '${uid}';` : `set role anon; set request.jwt.claim.sub = '';`);
  try {
    return await db.query<Record<string, unknown>>(sql);
  } finally {
    await db.exec('reset role; reset request.jwt.claim.sub;');
  }
}

describe('private work: only invited viewers', () => {
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(SUPABASE_STUB);
    await db.exec(migration);
    await db.exec(revokeAnon);
    await db.exec(`
      insert into auth.users (id, email) values ('${VIEWER}', 'v@users.archvanta.invalid'), ('${STRANGER}', 's@users.archvanta.invalid'), ('${ADMIN}', 'amin@users.archvanta.invalid');
      insert into archvanta_private.admins (user_id) values ('${ADMIN}');
      insert into archvanta_private.viewers (user_id, note) values ('${VIEWER}', 'test');
      insert into public.private_projects (slug, sort, published, title) values
        ('hall-a', 1, true, '{"en": "Hall A", "fa": "سالن الف"}'),
        ('draft-b', 2, false, '{"en": "Draft B", "fa": "پیش‌نویس ب"}');
      insert into storage.objects (bucket_id, name) values ('private-work', 'hall-a/plan.webp'), ('public-other', 'x.png');
    `);
  }, 60_000);
  afterAll(async () => {
    await db?.close();
  });

  it('creates the bucket as private', async () => {
    expect((await db.query('select id, public from storage.buckets')).rows).toEqual([{ id: 'private-work', public: false }]);
  });

  it('shows published projects and files to an invited viewer', async () => {
    expect((await as(VIEWER, 'select slug from public.private_projects order by sort')).rows).toEqual([{ slug: 'hall-a' }]);
    expect((await as(VIEWER, "select name from storage.objects where bucket_id = 'private-work'")).rows).toEqual([{ name: 'hall-a/plan.webp' }]);
    expect((await as(VIEWER, 'select public.private_access() as ok')).rows).toEqual([{ ok: 'viewer' }]);
  });

  it('shows nothing to a signed-in user who was not invited', async () => {
    expect((await as(STRANGER, 'select slug from public.private_projects')).rows).toEqual([]);
    expect((await as(STRANGER, 'select name from storage.objects')).rows).toEqual([]);
    expect((await as(STRANGER, 'select public.private_access() as ok')).rows).toEqual([{ ok: 'none' }]);
  });

  it('gives signed-out visitors no access at all', async () => {
    expect((await as(null, 'select slug from public.private_projects')).rows).toEqual([]);
    expect((await as(null, `insert into public.private_projects (slug, title) values ('x-y', '{}') returning slug`).catch((e: Error) => e.message))).toMatch(/row-level security/);
    await expect(as(null, 'select public.private_access()')).rejects.toThrow(/permission denied/);
    expect((await as(null, 'select name from storage.objects')).rows).toEqual([]);
  });

  it('does not let anyone add themselves to the list or edit projects', async () => {
    await expect(as(STRANGER, `insert into archvanta_private.viewers (user_id) values ('${STRANGER}')`)).rejects.toThrow(/permission denied/);
    await expect(as(STRANGER, 'select * from archvanta_private.viewers')).rejects.toThrow(/permission denied/);
    await expect(as(VIEWER, `insert into public.private_projects (slug, title) values ('x-y', '{}')`)).rejects.toThrow(/row-level security/);
    expect((await as(VIEWER, "update public.private_projects set title = '{}' where slug = 'hall-a'")).affectedRows).toBe(0);
    expect((await as(VIEWER, 'delete from public.private_projects')).affectedRows).toBe(0);
    expect((await db.query('select count(*)::int as n from public.private_projects')).rows).toEqual([{ n: 2 }]);
  });

  it('keeps the viewer tools for admins only', async () => {
    for (const sql of ['select * from public.private_viewers()', `select public.private_viewer_add('${STRANGER}')`, `select public.private_viewer_remove('${VIEWER}')`]) {
      await expect(as(VIEWER, sql)).rejects.toThrow(/not allowed/);
      await expect(as(null, sql)).rejects.toThrow(/permission denied/);
    }
    await expect(as(VIEWER, "insert into storage.objects (bucket_id, name) values ('private-work', 'x/y.webp')")).rejects.toThrow(/row-level security/);
  });

  it('lets the admin manage projects, files and viewers', async () => {
    expect((await as(ADMIN, 'select public.private_access() as ok')).rows).toEqual([{ ok: 'admin' }]);
    expect((await as(ADMIN, 'select slug from public.private_projects order by sort')).rows).toEqual([{ slug: 'hall-a' }, { slug: 'draft-b' }]);
    await as(ADMIN, `insert into public.private_projects (slug, title) values ('hall-c', '{"en": "C", "fa": "ج"}')`);
    expect((await as(ADMIN, "update public.private_projects set published = true where slug = 'hall-c'")).affectedRows).toBe(1);
    await as(ADMIN, "insert into storage.objects (bucket_id, name) values ('private-work', 'hall-c/plan.webp')");
    await expect(as(ADMIN, "insert into storage.objects (bucket_id, name) values ('public-other', 'y.png')")).rejects.toThrow(/row-level security/);
    expect((await as(STRANGER, 'select slug from public.private_projects')).rows).toEqual([]);
    await as(ADMIN, `select public.private_viewer_add('${STRANGER}', 'guest')`);
    expect((await as(STRANGER, 'select slug from public.private_projects order by slug')).rows.map((r) => r.slug)).toEqual(['hall-a', 'hall-c']);
    const people = (await as(ADMIN, 'select username, note, is_admin from public.private_viewers()')).rows;
    expect(people).toEqual([
      { username: 'amin', note: null, is_admin: true },
      { username: 'v', note: 'test', is_admin: false },
      { username: 's', note: 'guest', is_admin: false },
    ]);
    expect((await as(ADMIN, `select public.private_viewer_remove('${ADMIN}') as ok`)).rows).toEqual([{ ok: false }]);
    expect((await as(ADMIN, `select public.private_viewer_remove('${STRANGER}') as ok`)).rows).toEqual([{ ok: true }]);
    expect((await as(STRANGER, 'select slug from public.private_projects')).rows).toEqual([]);
  });

  it('removes access as soon as the owner takes someone off the list', async () => {
    await db.exec(`delete from archvanta_private.viewers where user_id = '${VIEWER}'`);
    expect((await as(VIEWER, 'select slug from public.private_projects')).rows).toEqual([]);
    expect((await as(VIEWER, 'select name from storage.objects')).rows).toEqual([]);
  });
});
