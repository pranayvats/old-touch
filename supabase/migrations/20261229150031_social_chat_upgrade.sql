-- Backwards-compatible social upgrade; existing text messages remain valid.
alter table public.profiles add column if not exists bio text not null default '' check (char_length(bio) <= 300);
alter table public.social_messages add column if not exists kind text not null default 'text' check (kind in ('text','image','gif','audio','location'));
alter table public.social_messages add column if not exists attachment_path text;
alter table public.social_messages add column if not exists latitude double precision;
alter table public.social_messages add column if not exists longitude double precision;
alter table public.social_messages add constraint direct_payload_check check (
  (kind='text' and attachment_path is null and latitude is null and longitude is null)
  or (kind in ('image','gif','audio') and attachment_path is not null
      and split_part(attachment_path,'/',1)='direct'
      and split_part(attachment_path,'/',2)=sender_id::text
      and split_part(attachment_path,'/',3)=recipient_id::text
      and latitude is null and longitude is null)
  or (kind='location' and attachment_path is null and latitude is not null and longitude is not null
      and latitude between -90 and 90 and longitude between -180 and 180)
);
create table public.chat_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.chat_group_members (
  group_id uuid not null references public.chat_groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (group_id,user_id)
);
create index chat_members_user_idx on public.chat_group_members(user_id);
create table public.chat_group_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.chat_groups(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 5000),
  kind text not null default 'text' check (kind in ('text','image','gif','audio','location')),
  attachment_path text,
  latitude double precision,
  longitude double precision,
  created_at timestamptz not null default now(),
  constraint group_payload_check check (
    (kind='text' and attachment_path is null and latitude is null and longitude is null)
    or (kind in ('image','gif','audio') and attachment_path is not null
      and split_part(attachment_path,'/',1)='group'
      and split_part(attachment_path,'/',2)=group_id::text
      and split_part(attachment_path,'/',3)=sender_id::text
      and latitude is null and longitude is null)
    or (kind='location' and attachment_path is null and latitude is not null and longitude is not null
      and latitude between -90 and 90 and longitude between -180 and 180)
  )
);
create index group_messages_time_idx on public.chat_group_messages(group_id,created_at desc);
alter table public.chat_groups enable row level security;
alter table public.chat_group_members enable row level security;
alter table public.chat_group_messages enable row level security;
revoke all on public.chat_groups,public.chat_group_members,public.chat_group_messages from anon, authenticated;
grant select,insert on public.chat_groups,public.chat_group_members,public.chat_group_messages to authenticated;
create schema if not exists private;
grant usage on schema private to authenticated;
create function private.old_touch_group_member(g text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.chat_group_members m where m.group_id::text=g and m.user_id=(select auth.uid()))
$$;
create function private.old_touch_group_owner(g uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.chat_groups c where c.id=g and c.created_by=(select auth.uid()))
$$;
create function private.old_touch_friend(other text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.social_friends f where f.status='accepted' and
     ((f.requester_id=(select auth.uid()) and f.addressee_id::text=other)
     or (f.addressee_id=(select auth.uid()) and f.requester_id::text=other)))
$$;
revoke all on function private.old_touch_group_member(text),private.old_touch_group_owner(uuid),private.old_touch_friend(text) from public,anon;
grant execute on function private.old_touch_group_member(text),private.old_touch_group_owner(uuid),private.old_touch_friend(text) to authenticated;
create policy group_read on public.chat_groups for select to authenticated using (created_by=(select auth.uid()) or private.old_touch_group_member(id::text));
create policy group_create on public.chat_groups for insert to authenticated with check (created_by=(select auth.uid()));
create policy group_members_read on public.chat_group_members for select to authenticated using (private.old_touch_group_member(group_id::text) or private.old_touch_group_owner(group_id));
create policy group_members_add on public.chat_group_members for insert to authenticated with check (private.old_touch_group_owner(group_id) and (user_id=(select auth.uid()) or private.old_touch_friend(user_id::text)));
create policy group_messages_read on public.chat_group_messages for select to authenticated using (private.old_touch_group_member(group_id::text));
create policy group_messages_send on public.chat_group_messages for insert to authenticated with check (sender_id=(select auth.uid()) and private.old_touch_group_member(group_id::text));
create function public.create_chat_group(group_name text, member_ids uuid[]) returns uuid
language plpgsql security invoker set search_path='' as $$
declare g uuid; me uuid := auth.uid(); member uuid;
begin
  if me is null or coalesce(cardinality(member_ids),0) not between 1 and 19 then raise exception 'Choose 1 to 19 friends'; end if;
  foreach member in array member_ids loop
    if member is null or member=me or not private.old_touch_friend(member::text) then raise exception 'Only accepted friends can join'; end if;
  end loop;
  insert into public.chat_groups(name,created_by) values (btrim(group_name),me) returning id into g;
  insert into public.chat_group_members(group_id,user_id) values(g,me);
  insert into public.chat_group_members(group_id,user_id) select g, u from unnest(member_ids) as u on conflict do nothing;
  return g;
end $$;
revoke all on function public.create_chat_group(text,uuid[]) from public,anon;
grant execute on function public.create_chat_group(text,uuid[]) to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('old-touch-chat-media','old-touch-chat-media',false,10485760,
  array['image/jpeg','image/png','image/webp','image/gif','audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/wav']);
create policy chat_media_read on storage.objects for select to authenticated using (
  bucket_id='old-touch-chat-media' and (
    (split_part(name,'/',1)='direct' and (split_part(name,'/',2)=(select auth.uid())::text or split_part(name,'/',3)=(select auth.uid())::text))
    or (split_part(name,'/',1)='group' and private.old_touch_group_member(split_part(name,'/',2)))
  )
);
create policy chat_media_upload on storage.objects for insert to authenticated with check (
  bucket_id='old-touch-chat-media' and (
    (split_part(name,'/',1)='direct' and split_part(name,'/',2)=(select auth.uid())::text and private.old_touch_friend(split_part(name,'/',3)))
    or (split_part(name,'/',1)='group' and split_part(name,'/',3)=(select auth.uid())::text and private.old_touch_group_member(split_part(name,'/',2)))
  )
);
create policy chat_media_delete on storage.objects for delete to authenticated using (
  bucket_id='old-touch-chat-media' and (
    (split_part(name,'/',1)='direct' and split_part(name,'/',2)=(select auth.uid())::text)
    or (split_part(name,'/',1)='group' and split_part(name,'/',3)=(select auth.uid())::text and private.old_touch_group_member(split_part(name,'/',2)))
  )
);
alter publication supabase_realtime add table public.chat_group_messages,public.chat_group_members;
