create or replace function private.get_my_private_profile()
returns table(phone text, home_location text)
language sql stable security definer set search_path = ''
as $$ select p.phone,p.home_location from public.profiles p where p.id = (select auth.uid()) $$;
revoke all on function private.get_my_private_profile() from public, anon, authenticated;
grant execute on function private.get_my_private_profile() to authenticated;
create or replace function public.get_my_private_profile()
returns table(phone text, home_location text)
language sql stable security invoker set search_path = ''
as $$ select * from private.get_my_private_profile() $$;
revoke all on function public.get_my_private_profile() from public, anon, authenticated;
grant execute on function public.get_my_private_profile() to authenticated;
grant usage on schema private to authenticated;
