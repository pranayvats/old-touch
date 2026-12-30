-- The member directory exposes only the fields needed for discovery.
revoke select on table public.profiles from public, anon, authenticated;
revoke select (phone, home_location) on public.profiles from public, anon, authenticated;
grant select (id, full_name, city, avatar_url, bio, created_at, text_size) on public.profiles to authenticated;
