import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers });

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return reply(405, { error: "Method not allowed." });
  const token = request.headers.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return reply(401, { error: "Sign in again." });
  const body = await request.json().catch(() => null);
  if (body?.confirm !== "DELETE") return reply(400, { error: "Confirmation required." });
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return reply(503, { error: "Account deletion unavailable." });
  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error: authError } = await admin.auth.getUser(token);
  if (authError || !user) return reply(401, { error: "Sign in again." });
  try {
    // Only the verified account can be deleted. Never accept an account ID from the caller.
    for (let batch = 0; batch < 100; batch++) {
      const { data, error } = await admin.rpc("account_media_for_deletion", { account_id: user.id });
      if (error) throw error;
      const paths = (data ?? []).map((row: { object_name: string }) => row.object_name);
      if (!paths.length) {
        const { error: deleteError } = await admin.auth.admin.deleteUser(user.id, false);
        if (deleteError) throw deleteError;
        return reply(200, { deleted: true });
      }
      const { error: removeError } = await admin.storage.from("old-touch-chat-media").remove(paths);
      if (removeError) throw removeError;
    }
    return reply(503, { error: "Media cleanup is not complete. Please try again." });
  } catch {
    return reply(503, { error: "Deletion could not be completed. Please try again." });
  }
});
