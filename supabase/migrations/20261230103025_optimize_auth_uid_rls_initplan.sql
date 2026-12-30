-- Match live Supabase migration 20261230103025.
-- Cache auth.uid() per SQL statement in existing RLS policies, without changing
-- policy permissions, ownership checks, or table grants.

alter policy "posts_delete_own" on public."community_posts"
  using (( SELECT auth.uid() AS uid) = user_id);

alter policy "posts_insert_own" on public."community_posts"
  with check (( SELECT auth.uid() AS uid) = user_id);

alter policy "posts_update_own" on public."community_posts"
  using (( SELECT auth.uid() AS uid) = user_id)
  with check (( SELECT auth.uid() AS uid) = user_id);

alter policy "contacts_own" on public."emergency_contacts"
  using (( SELECT auth.uid() AS uid) = user_id)
  with check (( SELECT auth.uid() AS uid) = user_id);

alter policy "invites_insert_host" on public."event_invites"
  with check (EXISTS ( SELECT 1
   FROM events e
  WHERE ((e.id = event_invites.event_id) AND (e.host_id = ( SELECT auth.uid() AS uid)))));

alter policy "invites_read_participants" on public."event_invites"
  using ((( SELECT auth.uid() AS uid) = invitee_id) OR (EXISTS ( SELECT 1
   FROM events e
  WHERE ((e.id = event_invites.event_id) AND (e.host_id = ( SELECT auth.uid() AS uid))))));

alter policy "events_delete_own" on public."events"
  using (( SELECT auth.uid() AS uid) = host_id);

alter policy "events_insert_own" on public."events"
  with check (( SELECT auth.uid() AS uid) = host_id);

alter policy "events_update_own" on public."events"
  using (( SELECT auth.uid() AS uid) = host_id)
  with check (( SELECT auth.uid() AS uid) = host_id);

alter policy "notifications_own" on public."notifications"
  using (( SELECT auth.uid() AS uid) = user_id)
  with check (( SELECT auth.uid() AS uid) = user_id);

alter policy "profiles_insert_own" on public."profiles"
  with check (( SELECT auth.uid() AS uid) = id);

alter policy "profiles_update_own" on public."profiles"
  using (( SELECT auth.uid() AS uid) = id)
  with check (( SELECT auth.uid() AS uid) = id);

alter policy "social_comments_delete_own" on public."social_comments"
  using (( SELECT auth.uid() AS uid) = user_id);

alter policy "social_comments_insert_own" on public."social_comments"
  with check (( SELECT auth.uid() AS uid) = user_id);

alter policy "social_comments_update_own" on public."social_comments"
  using (( SELECT auth.uid() AS uid) = user_id)
  with check (( SELECT auth.uid() AS uid) = user_id);

alter policy "social_friends_delete_own" on public."social_friends"
  using ((( SELECT auth.uid() AS uid) = requester_id) OR (( SELECT auth.uid() AS uid) = addressee_id));

alter policy "social_friends_select_own" on public."social_friends"
  using ((( SELECT auth.uid() AS uid) = requester_id) OR (( SELECT auth.uid() AS uid) = addressee_id));

alter policy "social_likes_delete_own" on public."social_likes"
  using (( SELECT auth.uid() AS uid) = user_id);

alter policy "social_likes_insert_own" on public."social_likes"
  with check (( SELECT auth.uid() AS uid) = user_id);

alter policy "social_messages_delete_sender" on public."social_messages"
  using (( SELECT auth.uid() AS uid) = sender_id);

alter policy "social_messages_select_participants" on public."social_messages"
  using ((( SELECT auth.uid() AS uid) = sender_id) OR (( SELECT auth.uid() AS uid) = recipient_id));

alter policy "social_posts_delete_own" on public."social_posts"
  using (( SELECT auth.uid() AS uid) = user_id);

alter policy "social_posts_insert_own" on public."social_posts"
  with check (( SELECT auth.uid() AS uid) = user_id);

alter policy "social_posts_update_own" on public."social_posts"
  using (( SELECT auth.uid() AS uid) = user_id)
  with check (( SELECT auth.uid() AS uid) = user_id);
