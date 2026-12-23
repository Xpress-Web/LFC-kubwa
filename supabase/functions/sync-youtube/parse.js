// Pure helpers (no network) so they can be tested. Used by index.ts (Deno)
// and by the automated tests (Node).

const CHANNEL_ID_RE = /UC[A-Za-z0-9_-]{22}/;

/** Find a channel id (UC...) in text such as a channel link, or return "". */
export function extractChannelId(input) {
  const text = String(input || "");
  const fromPath = text.match(/youtube\.com\/channel\/(UC[A-Za-z0-9_-]{22})/i);
  if (fromPath) return fromPath[1];
  const bare = text.trim().match(new RegExp(`^${CHANNEL_ID_RE.source}$`));
  return bare ? bare[0] : "";
}

/** Is this a @handle or youtube.com/@handle style input that needs resolving? */
export function extractHandle(input) {
  const m = String(input || "").match(/(?:youtube\.com\/)?@([A-Za-z0-9._-]{3,60})/i);
  return m ? m[1] : "";
}

/** Pull the channel id out of a YouTube channel page's HTML. */
export function channelIdFromHtml(html) {
  const text = String(html || "");
  const canonical = text.match(/youtube\.com\/channel\/(UC[A-Za-z0-9_-]{22})/);
  if (canonical) return canonical[1];
  const json = text.match(/"(?:channelId|externalId)":"(UC[A-Za-z0-9_-]{22})"/);
  return json ? json[1] : "";
}

const decode = (s) =>
  String(s || "")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, "&").trim();

const pick = (block, tag) => {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
  return m ? decode(m[1]) : "";
};

/** Parse YouTube's public channel feed into plain sermon rows. */
export function parseFeed(xml, limit = 15) {
  const entries = String(xml || "").split("<entry>").slice(1);
  const rows = [];

  for (const entry of entries) {
    const id = pick(entry, "yt:videoId");
    const title = pick(entry, "title");
    const published = pick(entry, "published");

    if (!/^[A-Za-z0-9_-]{11}$/.test(id) || !title) continue;

    const when = new Date(published);
    const valid = !Number.isNaN(when.getTime());

    rows.push({
      source: "youtube",
      external_id: id,
      youtube_id: id,
      title: title.slice(0, 200),
      type: "Video",
      date: valid
        ? when.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
        : "",
      link: `https://www.youtube.com/watch?v=${id}`,
      image: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      ...(valid ? { created_at: when.toISOString() } : {}),
    });

    if (rows.length >= limit) break;
  }

  return rows;
}
