# Private work (invite-only data-center projects)

`/private/` (and `/fa/private/`) is a sign-in page for people the owner invites. After signing in
they see the full data-center projects and drawings that cannot be on the public site.

## Why it is built this way

GitHub Pages only serves static files, so a password check in the page would protect nothing:
anything in the repository or the bundle is public. So **nothing confidential is in this
repository**. Text and drawings live in Supabase, behind row-level security:

| What | Where | Who can read |
| --- | --- | --- |
| Project text | `public.private_projects` | invited viewers (published rows), admins (all) |
| Drawings, images, PDFs | storage bucket `private-work` (private) | invited viewers, admins |
| Allow-list | `archvanta_private.viewers`, `archvanta_private.admins` | nobody through the API |

Signed links to files last 10 minutes. Sessions are kept in `sessionStorage`, so closing the tab
signs out. Removing a person deletes their account, which ends their access at once.

Schema and policies: `supabase/migrations/20261219000000_private_work.sql`, tested against a real
Postgres in `src/lib/account/privateWorkRls.test.ts`.

## Accounts

Usernames are mapped to an internal address `<username>@users.archvanta.invalid` (never mailed).
Creating an account needs the Supabase service role, so it runs in the Edge Function
`supabase/functions/private-users` (deployed with JWT verification). It refuses anyone whose own
session is not an admin. The service role key exists only inside Supabase.

## Live project (set up 2026-12-19)

Supabase project `pgoaqljkoghziprxmmiy`: both migrations applied, Edge Function `private-users`
deployed, admin account username `amin`. End-to-end checked against the live project: admin and
viewer sign-in, wrong password refused, signed-out and not-invited users see nothing, viewers cannot
write or create accounts, public bucket URL refused, removed viewer can no longer sign in.

## Owner workflow (no dashboard needed)

1. Open `/private/`, sign in with the admin account, open **Manage**.
2. **People with access**: type a username, keep or regenerate the password, add a note, then
   **Create account**. Copy the details shown and send them privately. *Set a new password* and
   *Remove* are on each row.
3. **Projects**: *New project*, fill both languages (Persian is written separately, not translated),
   add files (WebP/JPEG/PNG/PDF, 25 MB each), add captions, then tick *Published*.
4. **My password**: change the admin password.

## Configuration

The build reads the public project URL and publishable key from Actions **variables**
`SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` (see `.github/workflows/pages.yml`). Without them the
page says the private area is off. A secret key fails the build. The private area does not depend
on `ACCOUNTS_ENABLED` (the older FRONTIER-style accounts stay off).

Supabase Free projects pause after about a week with no database activity. If the page says it
cannot reach the sign-in service, restore the project in the Supabase dashboard (free).

## Mock build

`npm run build:mock` uses an in-browser stand-in: `owner` (admin), `guest` (viewer) and `stranger`
(not invited), password `mock-password`. Covered by `e2e/private.spec.ts`.
