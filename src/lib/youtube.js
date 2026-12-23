// Small helpers for YouTube links. Only the 11-character video id is ever used
// to build an embed address, so nothing a user types can inject a different URL.

const ID_RE = /^[A-Za-z0-9_-]{11}$/;

export function youtubeIdFromUrl(value) {
  if (typeof value !== "string") return "";

  try {
    const url = new URL(value.trim());
    const host = url.hostname.replace(/^www\.|^m\./, "");

    let id = "";
    if (host === "youtu.be") id = url.pathname.slice(1).split("/")[0];
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (url.pathname === "/watch") id = url.searchParams.get("v") || "";
      else {
        const m = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?]+)/);
        id = m ? m[1] : "";
      }
    }

    return ID_RE.test(id) ? id : "";
  } catch {
    return "";
  }
}

/** The YouTube video id for a sermon (synced ones store it; pasted links are parsed). */
export function sermonYoutubeId(sermon) {
  if (sermon?.youtubeId && ID_RE.test(sermon.youtubeId)) return sermon.youtubeId;
  return youtubeIdFromUrl(sermon?.link);
}

/** Embed address for a channel's "uploads" playlist (always the newest videos). */
export function uploadsPlaylistEmbed(channelId) {
  return /^UC[A-Za-z0-9_-]{22}$/.test(channelId || "")
    ? `https://www.youtube-nocookie.com/embed/videoseries?list=UU${channelId.slice(2)}`
    : "";
}
