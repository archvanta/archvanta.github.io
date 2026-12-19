-- Defence in depth: signed-out visitors cannot call the private-work functions at all.
-- (Each function already refuses anyone who is not an admin.) Applied separately because the
-- Supabase tooling asks for an extra confirmation on REVOKE statements.
revoke execute on function public.private_viewers(), public.private_viewer_add(uuid, text), public.private_viewer_remove(uuid), public.private_access() from public, anon;
