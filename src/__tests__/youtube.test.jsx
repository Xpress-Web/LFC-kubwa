import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { createFake } from "./fakeSupabase";
import { extractChannelId, extractHandle, channelIdFromHtml, parseFeed } from "../../supabase/functions/sync-youtube/parse.js";
import { youtubeIdFromUrl, sermonYoutubeId, uploadsPlaylistEmbed } from "../lib/youtube";

const fake = { current: null };
vi.mock("../lib/supabase", () => ({
  get supabase() { return fake.current.supabase; },
}));

import YouTubePlayer from "../components/YouTubePlayer";
import { clearWebsiteDataCache } from "../hooks/useWebsiteData";
import { ChurchProvider } from "../hooks/useChurchInfo";
import Sermons from "../pages/Sermons";
import Home from "../pages/Home";
import Admin from "../pages/Admin";

const CHANNEL = "UC" + "a".repeat(22);

const FEED = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns="http://www.w3.org/2005/Atom">
 <title>Church</title>
 <entry>
  <id>yt:video:AAAAAAAAAAA</id><yt:videoId>AAAAAAAAAAA</yt:videoId>
  <title>Faith &amp; Power: Sunday &quot;Service&quot;</title>
  <published>2026-09-27T09:00:00+00:00</published>
 </entry>
 <entry>
  <id>yt:video:BBBBBBBBBBB</id><yt:videoId>BBBBBBBBBBB</yt:videoId>
  <title>Midweek Word</title>
  <published>2026-09-23T17:00:00+00:00</published>
 </entry>
 <entry>
  <yt:videoId>bad id!!</yt:videoId><title>Broken entry</title><published>2026-01-01T00:00:00+00:00</published>
 </entry>
</feed>`;

describe("feed parser (used by the Edge Function)", () => {
  it("turns the YouTube feed into sermon rows, decoding text and skipping bad entries", () => {
    const rows = parseFeed(FEED);
    expect(rows.length).toBe(2);
    expect(rows[0]).toMatchObject({
      source: "youtube", external_id: "AAAAAAAAAAA", youtube_id: "AAAAAAAAAAA",
      title: 'Faith & Power: Sunday "Service"',
      link: "https://www.youtube.com/watch?v=AAAAAAAAAAA",
      image: "https://i.ytimg.com/vi/AAAAAAAAAAA/hqdefault.jpg",
      created_at: "2026-09-27T09:00:00.000Z", type: "Video",
    });
    expect(rows[0].date).toMatch(/27 September 2026/);
  });
  it("respects the limit and handles garbage", () => {
    expect(parseFeed(FEED, 1).length).toBe(1);
    expect(parseFeed("")).toEqual([]);
    expect(parseFeed("<html>nope</html>")).toEqual([]);
  });
  it("finds channel ids from links, bare ids, handles and channel page html", () => {
    expect(extractChannelId(`https://www.youtube.com/channel/${CHANNEL}`)).toBe(CHANNEL);
    expect(extractChannelId(CHANNEL)).toBe(CHANNEL);
    expect(extractChannelId("https://www.youtube.com/@mychurch")).toBe("");
    expect(extractHandle("https://www.youtube.com/@my.church")).toBe("my.church");
    expect(extractHandle("@mychurch")).toBe("mychurch");
    expect(extractHandle(`https://www.youtube.com/channel/${CHANNEL}`)).toBe("");
    expect(channelIdFromHtml(`<link rel="canonical" href="https://www.youtube.com/channel/${CHANNEL}">`)).toBe(CHANNEL);
    expect(channelIdFromHtml(`..."channelId":"${CHANNEL}",...`)).toBe(CHANNEL);
    expect(channelIdFromHtml("<html></html>")).toBe("");
  });
});

describe("youtube helpers", () => {
  it("extracts ids from every common link style and rejects look-alikes", () => {
    const id = "dQw4w9WgXcQ";
    for (const u of [`https://www.youtube.com/watch?v=${id}&t=5`, `https://youtu.be/${id}`, `https://m.youtube.com/watch?v=${id}`,
      `https://www.youtube.com/embed/${id}`, `https://www.youtube.com/shorts/${id}`, `https://www.youtube.com/live/${id}`])
      expect(youtubeIdFromUrl(u)).toBe(id);
    expect(youtubeIdFromUrl("https://evil.com/watch?v=" + id)).toBe("");
    expect(youtubeIdFromUrl("javascript:alert(1)")).toBe("");
    expect(youtubeIdFromUrl("not a url")).toBe("");
    expect(youtubeIdFromUrl(null)).toBe("");
  });
  it("sermonYoutubeId prefers the stored id and builds the uploads playlist", () => {
    expect(sermonYoutubeId({ youtubeId: "AAAAAAAAAAA", link: "" })).toBe("AAAAAAAAAAA");
    expect(sermonYoutubeId({ link: "https://youtu.be/BBBBBBBBBBB" })).toBe("BBBBBBBBBBB");
    expect(sermonYoutubeId({ youtubeId: "<script>", link: "" })).toBe("");
    expect(uploadsPlaylistEmbed(CHANNEL)).toBe(`https://www.youtube-nocookie.com/embed/videoseries?list=UU${"a".repeat(22)}`);
    expect(uploadsPlaylistEmbed("nope")).toBe("");
  });
});

describe("YouTubePlayer", () => {
  beforeEach(cleanup);
  it("shows a thumbnail first and only loads the iframe after a click (no cookies until then)", () => {
    const { container } = render(<YouTubePlayer videoId="AAAAAAAAAAA" title="Faith" />);
    expect(container.querySelector("iframe")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /play faith/i }));
    const frame = container.querySelector("iframe");
    expect(frame.getAttribute("src")).toContain("https://www.youtube-nocookie.com/embed/AAAAAAAAAAA");
  });
  it("renders nothing for an invalid id", () => {
    const { container } = render(<YouTubePlayer videoId={'x" onload="alert(1)'} />);
    expect(container.innerHTML).toBe("");
  });
});

const wrap = (ui) => render(<MemoryRouter><ChurchProvider>{ui}</ChurchProvider></MemoryRouter>);

const SERMONS = [
  { id: "y1", title: "Synced From YouTube", preacher: null, date: "Sunday 27 September 2026", type: "Video", video: "", audio: "", link: "https://www.youtube.com/watch?v=AAAAAAAAAAA", youtube_id: "AAAAAAAAAAA", image: "https://i.ytimg.com/vi/AAAAAAAAAAA/hqdefault.jpg", source: "youtube", hidden: false, created_at: "2026-09-27T09:00:00Z" },
  { id: "m1", title: "Pasted YouTube Link", preacher: "P", date: "Midweek", type: "Video", video: "", audio: "", link: "https://youtu.be/BBBBBBBBBBB", youtube_id: null, image: null, source: "manual", hidden: false, created_at: "2026-09-20T09:00:00Z" },
  { id: "m2", title: "Audio Only Sermon", preacher: "P", date: "Sunday", type: "Audio", video: "", audio: "https://x.supabase.co/a.mp3", link: "", youtube_id: null, image: null, source: "manual", hidden: false, created_at: "2026-09-10T09:00:00Z" },
];

describe("sermon pages with YouTube content", () => {
  beforeEach(() => {
    cleanup(); clearWebsiteDataCache();
    vi.spyOn(console, "error").mockImplementation(() => {});
    fake.current = createFake({ sermons: SERMONS, church_info: [{ id: 1, church_name: "Test Church", branch: "B", youtube_channel_id: CHANNEL }] });
  });

  it("Sermons: synced and pasted YouTube links both get a player; audio sermon has no YouTube button", async () => {
    wrap(<Sermons />);
    await screen.findByText("Synced From YouTube");
    expect(screen.getByRole("button", { name: /play synced from youtube/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /play pasted youtube link/i })).toBeTruthy();
    expect(screen.getAllByText("Watch on YouTube").length).toBe(2);
    expect(screen.getAllByText(/download/i).length).toBe(1); // only the audio sermon is downloadable
  });

  it("Home shows the latest YouTube sermon with a player", async () => {
    wrap(<Home />);
    expect(await screen.findByText("Synced From YouTube")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /play synced from youtube/i }).length).toBeGreaterThan(0);
  });

  it("Sermons falls back to the channel's playlist when nothing has been synced yet", async () => {
    fake.current = createFake({ church_info: [{ id: 1, church_name: "Test Church", youtube_channel_id: CHANNEL }] });
    const { container } = wrap(<Sermons />);
    await waitFor(() => expect(container.querySelector('iframe[title="Latest sermons on YouTube"]')).toBeTruthy());
    expect(container.querySelector("iframe").getAttribute("src")).toContain("videoseries?list=UUaaaaaaaaaaaaaaaaaaaaaa");
  });
});

describe("admin: YouTube sync + hiding", () => {
  beforeEach(() => {
    cleanup(); clearWebsiteDataCache();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.spyOn(window, "alert").mockImplementation(() => {});
    fake.current = createFake({ church_info: [{ id: 1, church_name: "Test Church", branch: "B" }], sermons: SERMONS });
  });
  const openSermons = async () => {
    render(<Admin />);
    await screen.findAllByText("Test Church");
    fireEvent.click(screen.getAllByText("Sermons")[0]);
    await screen.findByText("Synced From YouTube");
  };

  it("Sync button calls the function and reports how many were added", async () => {
    await openSermons();
    fireEvent.click(screen.getByRole("button", { name: /sync from youtube/i }));
    expect(await screen.findByText(/Added 2 new sermon/)).toBeTruthy();
    expect(fake.current.calls.invoke[0].name).toBe("sync-youtube");
  });

  it("Sync reports 'up to date' and shows a friendly message when the function is missing", async () => {
    fake.current.setInvokeResult({ data: { ok: true, found: 5, added: 0 }, error: null });
    await openSermons();
    fireEvent.click(screen.getByRole("button", { name: /sync from youtube/i }));
    expect(await screen.findByText(/up to date/i)).toBeTruthy();

    fake.current.setInvokeResult({ data: null, error: { message: "404", context: null } });
    fireEvent.click(screen.getByRole("button", { name: /sync from youtube/i }));
    expect(await screen.findByText(/not set up yet/i)).toBeTruthy();
  });

  it("shows where each sermon came from and whether it is visible", async () => {
    await openSermons();
    expect(screen.getAllByText("YouTube").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Added by you").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Shown").length).toBe(3);
  });
});
