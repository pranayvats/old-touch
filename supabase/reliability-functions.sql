-- Additive migration: no existing data or policies are changed.
-- All operations remain subject to the caller's RLS policies.
create or replace function public.create_event_with_invites(
  p_id uuid, p_name text, p_description text, p_starts_at timestamptz,
  p_ends_at timestamptz, p_location text, p_lat double precision,
  p_lng double precision, p_invitees uuid[]
) returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  created uuid;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if p_id is null then raise exception 'Missing request ID'; end if;
  -- A committed request must return its original ID, even after its date passes.
  if exists (select 1 from public.events where id = p_id and host_id = uid) then return p_id; end if;
  if nullif(trim(p_name), '') is null or nullif(trim(p_location), '') is null
      or p_starts_at is null or p_starts_at <= now()
      or (p_ends_at is not null and p_ends_at <= p_starts_at)
      or coalesce(cardinality(p_invitees), 0) > 50 then
    raise exception 'Check your event details and choose no more than 50 people.';
  end if;
  insert into public.events (id, host_id, name, description, starts_at, ends_at, location_name, location_lat, location_lng)
  values (p_id, uid, trim(p_name), nullif(trim(p_description), ''), p_starts_at, p_ends_at, trim(p_location), p_lat, p_lng)
  on conflict (id) do nothing returning id into created;
  if created is null then
    if exists (select 1 from public.events where id = p_id and host_id = uid) then return p_id; end if;
    raise exception 'Unable to create event' using errcode = '42501';
  end if;
  insert into public.event_invites(event_id, invitee_id, status)
  select p_id, person, 'pending' from (select distinct unnest(p_invitees) as person) as invitees
  where person is not null and person <> uid
  on conflict (event_id, invitee_id) do nothing;
  return p_id;
end;
$$;
revoke all on function public.create_event_with_invites(uuid,text,text,timestamptz,timestamptz,text,double precision,double precision,uuid[]) from public, anon;
grant execute on function public.create_event_with_invites(uuid,text,text,timestamptz,timestamptz,text,double precision,double precision,uuid[]) to authenticated;

create or replace function public.set_primary_emergency_contact(p_id uuid)
returns void language plpgsql security invoker set search_path = ''
as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text, 0));
  if not exists (select 1 from public.emergency_contacts where id=p_id and user_id=uid) then
    raise exception 'Contact not found' using errcode='42501';
  end if;
  update public.emergency_contacts set is_primary=false where user_id=uid and is_primary and id<>p_id;
  update public.emergency_contacts set is_primary=true where user_id=uid and id=p_id;
  if not found then raise exception 'Contact not found'; end if;
end;
$$;
revoke all on function public.set_primary_emergency_contact(uuid) from public, anon;
grant execute on function public.set_primary_emergency_contact(uuid) to authenticated;

create or replace function public.delete_emergency_contact(p_id uuid)
returns void language plpgsql security invoker set search_path = ''
as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sign in first' using errcode='42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text,0));
  delete from public.emergency_contacts where id=p_id and user_id=uid;
  if not exists (select 1 from public.emergency_contacts where user_id=uid and is_primary) then
    update public.emergency_contacts set is_primary=true where id=(select id from public.emergency_contacts where user_id=uid order by created_at,id limit 1) and user_id=uid;
  end if;
end;
$$;
revoke all on function public.delete_emergency_contact(uuid) from public, anon;
grant execute on function public.delete_emergency_contact(uuid) to authenticated;
