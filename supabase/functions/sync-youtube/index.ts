// Supabase Edge Function: copies the newest videos from the church's YouTube
// channel into the `sermons` table. Deploy with:
//   supabase functions deploy sync-youtube
//   supabase secrets set SYNC_SECRET=<a long random string>
//
// Who may call it:
//   - the logged-in admin (the "Sync from YouTube" button in the Admin panel)
//   - the scheduler (supabase/schedule-sync.sql) using the x-sync-secret header
// Nobody else. The service-role key never leaves this function.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { extractChannelId, extractHandle, channelIdFromHtml, parseFeed } from "./parse.js";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-sync-secret",
};

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

async function resolveChannelId(input: string): Promise<string> {
  const direct = extractChannelId(input);
  if (direct) return direct;

  const handle = extractHandle(input);
  if (!handle) return "";

  const res = await fetch(`https://www.youtube.com/@${handle}`, {
    headers: { "Accept-Language": "en", "User-Agent": "Mozilla/5.0 (compatible; ChurchSiteSync/1.0)" },
  });
  if (!res.ok) return "";
  return channelIdFromHtml(await res.text());
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Use POST." }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const secret = Deno.env.get("SYNC_SECRET") || "";

  // ---- who is calling? ----
  const sentSecret = req.headers.get("x-sync-secret") || "";
  let allowed = secret.length >= 16 && sentSecret === secret;

  if (!allowed) {
    const authHeader = req.headers.get("Authorization") || "";
    const asUser = createClient(url, anonKey, { global: { headers: { Authorization: authHeader } } });
    const { data } = await asUser.rpc("is_admin");
    allowed = data === true;
  }

  if (!allowed) return reply({ error: "Not allowed." }, 403);

  const db = createClient(url, serviceKey, { auth: { persistSession: false } });

  try {
    const { data: info } = await db
      .from("church_info")
      .select("youtube_url, youtube_channel_id")
      .eq("id", 1)
      .maybeSingle();

    const input = info?.youtube_url || "";
    let channelId = await resolveChannelId(input);
    if (!channelId) channelId = info?.youtube_channel_id || "";

    if (!channelId) {
      return reply({
        error: "Add your YouTube channel link in Admin → Church Information (YouTube Link), save, then try again.",
      }, 400);
    }

    const feed = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`);
    if (!feed.ok) return reply({ error: `YouTube did not return the channel feed (${feed.status}).` }, 502);

    const rows = parseFeed(await feed.text(), 15);

    // Remember the resolved id (lets the website show the channel player as a fallback).
    if (channelId !== info?.youtube_channel_id) {
      await db.from("church_info").update({ youtube_channel_id: channelId }).eq("id", 1);
    }

    if (rows.length === 0) return reply({ ok: true, found: 0, added: 0 });

    // ignoreDuplicates: videos already imported (or edited / hidden by the admin) are left alone.
    const { data: added, error } = await db
      .from("sermons")
      .upsert(rows, { onConflict: "source,external_id", ignoreDuplicates: true })
      .select("id");

    if (error) throw error;

    return reply({ ok: true, found: rows.length, added: added?.length ?? 0 });
  } catch (err) {
    console.error("sync-youtube failed:", err);
    return reply({ error: "Sync failed. Check the function logs in Supabase." }, 500);
  }
});
