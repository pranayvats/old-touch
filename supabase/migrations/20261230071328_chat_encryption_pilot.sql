-- Additive pilot. Existing plaintext history remains untouched.
create table public.chat_devices (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  encryption_key jsonb not null,
  signing_key jsonb not null,
  revoked_at timestamptz,
  constraint encryption_public_key_only check (jsonb_typeof(encryption_key) = 'object'
    and encryption_key = jsonb_build_object('kty','EC','crv','P-256','x',encryption_key->>'x','y',encryption_key->>'y')
    and coalesce(encryption_key->>'x','') ~ '^[A-Za-z0-9_-]{43}$' and coalesce(encryption_key->>'y','') ~ '^[A-Za-z0-9_-]{43}$'),
  constraint signing_public_key_only check (jsonb_typeof(signing_key) = 'object'
    and signing_key = jsonb_build_object('kty','EC','crv','P-256','x',signing_key->>'x','y',signing_key->>'y')
    and coalesce(signing_key->>'x','') ~ '^[A-Za-z0-9_-]{43}$' and coalesce(signing_key->>'y','') ~ '^[A-Za-z0-9_-]{43}$')
);
create index chat_devices_user_idx on public.chat_devices(user_id);
alter table public.chat_devices enable row level security;
revoke all on public.chat_devices from public, anon, authenticated;
grant select, insert on public.chat_devices to authenticated;
grant update (revoked_at) on public.chat_devices to authenticated;
create policy chat_devices_read on public.chat_devices for select to authenticated using (
  user_id = (select auth.uid()) or private.old_touch_friend(user_id::text)
  or exists (select 1 from public.chat_group_members m where m.user_id=chat_devices.user_id)
);
create policy chat_devices_insert on public.chat_devices for insert to authenticated with check (
  user_id = (select auth.uid()) and revoked_at is null
);
create policy chat_devices_revoke on public.chat_devices for update to authenticated
using (user_id = (select auth.uid()) and revoked_at is null)
with check (user_id = (select auth.uid()) and revoked_at is not null);

alter table public.social_messages add column encrypted_payload jsonb;
alter table public.chat_group_messages add column encrypted_payload jsonb;
alter table public.social_messages add constraint direct_envelope_shape check (
  encrypted_payload is null or (jsonb_typeof(encrypted_payload)='object' and content='Encrypted message'
    and kind='text' and attachment_path is null and latitude is null and longitude is null
    and octet_length(encrypted_payload::text) <= 262144));
alter table public.chat_group_messages add constraint group_envelope_shape check (
  encrypted_payload is null or (jsonb_typeof(encrypted_payload)='object' and content='Encrypted message'
    and kind='text' and attachment_path is null and latitude is null and longitude is null
    and octet_length(encrypted_payload::text) <= 262144));

-- Ciphertext retains existing sender/chat path ownership rules. AES-GCM adds 16 bytes.
update storage.buckets set
  allowed_mime_types = array_append(allowed_mime_types, 'application/octet-stream'),
  file_size_limit = 10485776
where id='old-touch-chat-media';
