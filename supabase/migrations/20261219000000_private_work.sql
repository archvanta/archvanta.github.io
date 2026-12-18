-- ARCHVANTA private work: confidential data-center projects that only invited people can see.
--
-- GitHub Pages is static, so nothing confidential lives in the repository or the site bundle.
-- Project text sits in public.private_projects and drawings in the private storage bucket
-- `private-work`; both are readable only by signed-in users the owner invited.
-- The browser only holds the publishable key, so these policies are the whole access control.
--
-- The owner manages people and projects from the site itself (/private/, admin panel). Creating
-- an account needs the service role, so that one step goes through the `private-users` Edge
-- Function, which checks that the caller is an admin first. See docs/PRIVATE-WORK.md.
-- Nobody can add themselves: the allow-list tables are not reachable through the API at all.

-- No REVOKE statements: a new schema grants nothing to the API roles, and every function and
-- policy below checks the caller itself, so the Supabase default grants are harmless here.
create schema if not exists archvanta_private;

-- ---------------------------------------------------------------- admins
create table archvanta_private.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);

comment on table archvanta_private.admins is 'The owner. Admins manage viewers and private projects. Edited only in SQL.';

-- ---------------------------------------------------------------- allow-list
create table archvanta_private.viewers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  note text check (note is null or char_length(note) <= 200),
  added_at timestamptz not null default now()
);

comment on table archvanta_private.viewers is 'People the owner invited to see private work. Changed only through the admin functions below.';

-- True when the caller is on the allow-list. SECURITY DEFINER so policies can read the table that
-- the caller itself cannot. It only ever answers about the caller.
create function archvanta_private.is_viewer() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from archvanta_private.viewers v where v.user_id = (select auth.uid()))
      or exists (select 1 from archvanta_private.admins a where a.user_id = (select auth.uid()));
$$;

create function archvanta_private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from archvanta_private.admins a where a.user_id = (select auth.uid()));
$$;

grant usage on schema archvanta_private to authenticated;
grant execute on function archvanta_private.is_viewer(), archvanta_private.is_admin() to authenticated;

-- What the signed-in caller may do: 'admin', 'viewer' or 'none'. Lets the site tell
-- "signed in, not invited" apart from "invited, nothing published yet".
create function public.private_access() returns text
language sql stable security invoker set search_path = '' as $$
  select case when archvanta_private.is_admin() then 'admin'
              when archvanta_private.is_viewer() then 'viewer'
              else 'none' end;
$$;

grant execute on function public.private_access() to authenticated;

-- ---------------------------------------------------------------- admin: viewers
-- Accounts made for this area use an internal, never-mailed address: <username>@users.archvanta.invalid.
create function public.private_viewers()
returns table (user_id uuid, username text, note text, added_at timestamptz, last_sign_in_at timestamptz, is_admin boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not archvanta_private.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    select u.id, split_part(u.email::text, '@', 1), v.note, coalesce(v.added_at, a.added_at), u.last_sign_in_at, a.user_id is not null
    from auth.users u
    left join archvanta_private.viewers v on v.user_id = u.id
    left join archvanta_private.admins a on a.user_id = u.id
    where v.user_id is not null or a.user_id is not null
    order by a.user_id is null, coalesce(v.added_at, a.added_at);
end;
$$;

create function public.private_viewer_add(p_user_id uuid, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not archvanta_private.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into archvanta_private.viewers (user_id, note) values (p_user_id, nullif(btrim(p_note), ''))
  on conflict (user_id) do update set note = excluded.note;
end;
$$;

-- Takes a viewer off the list. Returns false for admins and people not on the list.
create function public.private_viewer_remove(p_user_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not archvanta_private.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if exists (select 1 from archvanta_private.admins a where a.user_id = p_user_id) then
    return false;
  end if;
  delete from archvanta_private.viewers v where v.user_id = p_user_id;
  return found;
end;
$$;

grant execute on function public.private_viewers(), public.private_viewer_add(uuid, text), public.private_viewer_remove(uuid) to authenticated;

-- ---------------------------------------------------------------- projects
create table public.private_projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,63}$'),
  sort smallint not null default 0,
  published boolean not null default false,
  -- Bilingual fields: {"en": "...", "fa": "..."}. Persian is written on its own, not translated.
  title jsonb not null check (jsonb_typeof(title) = 'object'),
  summary jsonb check (summary is null or jsonb_typeof(summary) = 'object'),
  body jsonb check (body is null or jsonb_typeof(body) = 'object'),
  year text check (year is null or char_length(year) <= 20),
  role jsonb check (role is null or jsonb_typeof(role) = 'object'),
  -- [{"label": {"en","fa"}, "value": {"en","fa"}}]
  facts jsonb not null default '[]' check (jsonb_typeof(facts) = 'array'),
  -- [{"path": "<slug>/<file>.webp", "caption": {"en","fa"}}] — paths inside the private-work bucket.
  images jsonb not null default '[]' check (jsonb_typeof(images) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.private_projects is 'Confidential projects. Readable only by invited viewers, written only by admins (RLS).';

create function archvanta_private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger private_projects_touch before update on public.private_projects
for each row execute function archvanta_private.touch_updated_at();

alter table public.private_projects enable row level security;
alter table public.private_projects force row level security;

grant select, insert, update, delete on table public.private_projects to authenticated;

create policy "Invited viewers read published projects"
on public.private_projects for select to authenticated
using ((published and (select archvanta_private.is_viewer())) or (select archvanta_private.is_admin()));

create policy "Admins add projects"
on public.private_projects for insert to authenticated
with check ((select archvanta_private.is_admin()));

create policy "Admins edit projects"
on public.private_projects for update to authenticated
using ((select archvanta_private.is_admin())) with check ((select archvanta_private.is_admin()));

create policy "Admins delete projects"
on public.private_projects for delete to authenticated
using ((select archvanta_private.is_admin()));

-- ---------------------------------------------------------------- drawings (storage)
-- Supabase-only part: the storage schema does not exist in plain Postgres.
do $storage$
begin
  if to_regclass('storage.buckets') is null then
    raise notice 'storage schema not found; skipping private-work bucket';
    return;
  end if;

  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('private-work', 'private-work', false, 26214400,
          array['image/webp', 'image/jpeg', 'image/png', 'application/pdf'])
  on conflict (id) do update set public = false;

  execute $p$
    create policy "Invited viewers read private work files"
    on storage.objects for select to authenticated
    using (bucket_id = 'private-work' and (select archvanta_private.is_viewer()))
  $p$;
  execute $p$
    create policy "Admins upload private work files"
    on storage.objects for insert to authenticated
    with check (bucket_id = 'private-work' and (select archvanta_private.is_admin()))
  $p$;
  execute $p$
    create policy "Admins replace private work files"
    on storage.objects for update to authenticated
    using (bucket_id = 'private-work' and (select archvanta_private.is_admin()))
    with check (bucket_id = 'private-work' and (select archvanta_private.is_admin()))
  $p$;
  execute $p$
    create policy "Admins delete private work files"
    on storage.objects for delete to authenticated
    using (bucket_id = 'private-work' and (select archvanta_private.is_admin()))
  $p$;
end;
$storage$;
