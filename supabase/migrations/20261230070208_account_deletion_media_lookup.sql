create or replace function public.account_media_for_deletion(account_id uuid)
returns table(object_name text)
language sql stable security invoker set search_path = ''
as $$
  select o.name from storage.objects o
  where o.bucket_id = 'old-touch-chat-media'
    and (o.owner_id = account_id::text
      or (split_part(o.name,'/',1)='direct' and account_id::text in (split_part(o.name,'/',2),split_part(o.name,'/',3)))
      or (split_part(o.name,'/',1)='group' and (split_part(o.name,'/',3)=account_id::text or exists (
        select 1 from public.chat_groups g where g.id::text=split_part(o.name,'/',2) and g.created_by=account_id
      ))))
  order by o.name
  limit 100;
$$;
revoke all on function public.account_media_for_deletion(uuid) from public, anon, authenticated;
grant execute on function public.account_media_for_deletion(uuid) to service_role;
