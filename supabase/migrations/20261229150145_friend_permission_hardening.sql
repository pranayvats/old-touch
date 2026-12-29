-- Prevent a sender from creating an already-accepted friendship or changing
-- the identity of a friend request when accepting it.
alter policy social_friends_insert_own on public.social_friends
  to authenticated with check ((select auth.uid())=requester_id and requester_id<>addressee_id and status='pending');
alter policy social_friends_update_recipient on public.social_friends
  to authenticated using ((select auth.uid())=addressee_id and status='pending')
  with check ((select auth.uid())=addressee_id and status in ('accepted','declined'));
revoke update on public.social_friends from authenticated, anon;
grant update(status) on public.social_friends to authenticated;
alter policy invites_update_invitee on public.event_invites
  to authenticated using ((select auth.uid())=invitee_id and status='pending')
  with check ((select auth.uid())=invitee_id and status in ('accepted','rejected'));
revoke update on public.event_invites from authenticated, anon;
grant update(status) on public.event_invites to authenticated;
