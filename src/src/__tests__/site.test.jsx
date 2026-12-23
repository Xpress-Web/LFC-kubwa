import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent, cleanup, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { createFake } from "./fakeSupabase";

const fake = { current: null };
vi.mock("../lib/supabase", () => ({
  get supabase() { return fake.current.supabase; },
}));

import { clearWebsiteDataCache } from "../hooks/useWebsiteData";
import { ChurchProvider } from "../hooks/useChurchInfo";
import { SiteContentProvider } from "../hooks/useSiteContent";
import Home from "../pages/Home";
import Sermons from "../pages/Sermons";
import Events from "../pages/Events";
import Books from "../pages/Books";
import Gallery from "../pages/Gallery";
import Testimonies from "../pages/Testimonies";
import Prayer from "../pages/Prayer";
import Giving from "../pages/Giving";
import Contact from "../pages/Contact";
import About from "../pages/About";
import Ministries from "../pages/Ministries";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";

const FULL = {
  church_info: [{
    id: 1, church_name: "Test Church", branch: "Central Branch", address: "12 Hope Street, Abuja",
    phone: "+234 800 000 0000", email: "office@test.org", bank_name: "Test Bank",
    account_name: "Test Church Account", account_number: "0123456789",
    facebook_url: "https://facebook.com/test", youtube_url: "", instagram_url: "",
  }],
  sermons: [
    { id: "s1", title: "Sermon With Everything", preacher: "Pastor A", date: "Sunday Service", type: "Video",
      video: "https://x.supabase.co/church-video/v.mp4", audio: "https://x.supabase.co/church-audio/a.m4a",
      link: "https://youtube.com/watch?v=1", image: "https://x.supabase.co/church-images/c.jpg", created_at: "2026-09-01T10:00:00Z" },
    { id: "s2", title: "Midweek Word", preacher: null, date: "Midweek", type: "Audio", video: "", audio: "https://x.supabase.co/a2.mp3", link: "", image: null, created_at: "2026-08-01T10:00:00Z" },
    { id: "s3", title: "Hacker Sermon", preacher: "x", date: "Sunday", type: "Text", video: "", audio: "", link: "javascript:alert(1)", image: null, created_at: "2026-07-01T10:00:00Z" },
  ],
  events: [
    { id: "e1", title: "Sunday Worship", date: "Every Sunday", time: "8:00am", location: "Main Hall", description: "Come worship", image: null, created_at: "2026-01-01T00:00:00Z" },
    { id: "e2", title: "Prayer Night", date: "Friday", time: "9pm", location: "", description: "", image: "https://x.supabase.co/church-images/p.jpg", created_at: "2026-01-02T00:00:00Z" },
  ],
  books: [
    { id: "b1", title: "Uploaded Book", author: "Author One", type: "e-Book", cover: "https://x.supabase.co/church-images/bc.jpg", file: "https://x.supabase.co/church-docs/b.pdf", read_link: "", download_link: "", created_at: "2026-01-01T00:00:00Z" },
    { id: "b2", title: "Store Book", author: null, type: "e-Book", cover: "", file: "", read_link: "https://store.example/read", download_link: "https://store.example/buy", created_at: "2026-01-02T00:00:00Z" },
  ],
  gallery: [{ id: "g1", title: "Choir", category: "Worship", image: "https://x.supabase.co/church-images/choir.jpg", created_at: "2026-01-01T00:00:00Z" }],
  testimonies: [{ id: "t1", name: "Grace", title: "God Healed Me", message: "I was sick for a long time and God healed me completely.", image: null, status: "Approved", created_at: "2026-05-30T00:00:00Z" }],
  announcements: [{ id: "a1", title: "Building Project Update", message: "Foundation is complete.", image: null, status: "Published", created_at: "2026-09-01T00:00:00Z" }],
  bank_accounts: [
    { id: "ba1", title: "Tithe / Offering", bank_name: "Zenith Bank", account_number: "1214335210", position: 1 },
    { id: "ba2", title: "Project Offering", bank_name: "Zenith Bank", account_number: "1214431758", position: 2 },
  ],
  hero_slides: [
    { id: "h1", label: "", title: "Welcome Slide", text: "First", button_label: "About Us", button_link: "/about", image: null, position: 1, active: true },
    { id: "h2", label: "Prophetic Focus, October", title: "MY COMFORTER IS HERE", text: "Isa. 44:3-5", button_label: "", button_link: "", image: "https://x.supabase.co/church-images/s2.jpg", position: 2, active: true },
    { id: "h3", label: "", title: "Giving Slide", text: "Partner", button_label: "Give Online", button_link: "/giving", image: null, position: 3, active: true },
  ],
  prayer_points: [{ id: "p1", title: "Pray For Families", message: "Lord strengthen every home.", created_at: "2026-01-01T00:00:00Z" }],
};

const wrap = (ui) =>
  render(<MemoryRouter><ChurchProvider><SiteContentProvider>{ui}</SiteContentProvider></ChurchProvider></MemoryRouter>);

beforeEach(() => {
  cleanup();
  clearWebsiteDataCache();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("public pages show what the admin added", () => {
  beforeEach(() => { fake.current = createFake(FULL); });

  it("Home: sermons, announcements, events, church address", async () => {
    wrap(<Home />);
    expect(await screen.findByText("Sermon With Everything")).toBeTruthy();
    expect(await screen.findByText("Building Project Update")).toBeTruthy();
    expect((await screen.findAllByText("Sunday Worship")).length).toBeGreaterThan(0);
    expect((await screen.findAllByText(/12 Hope Street/)).length).toBeGreaterThan(0);
  });

  it("Sermons: video + audio + link all render; javascript: link is dropped", async () => {
    const { container } = wrap(<Sermons />);
    await screen.findByText("Sermon With Everything");
    expect(container.querySelector("video")?.getAttribute("src")).toContain("v.mp4");
    expect(container.querySelector("audio source")?.getAttribute("src")).toContain("a.m4a");
    expect(container.querySelector("audio source")?.getAttribute("type")).toBe("audio/mp4");
    expect(screen.getByText("Watch Sermon").getAttribute("href")).toContain("youtube.com");
    expect(container.innerHTML).not.toContain("javascript:");
    expect(screen.getByText("Hacker Sermon")).toBeTruthy(); // still listed, just no bad link
  });

  it("Sermons: filter buttons actually filter", async () => {
    wrap(<Sermons />);
    await screen.findByText("Midweek Word");
    fireEvent.click(screen.getByRole("button", { name: "Midweek" }));
    expect(screen.queryByText("Sermon With Everything")).toBeNull();
    expect(screen.getByText("Midweek Word")).toBeTruthy();
  });

  it("Events: shows admin events, uses uploaded image", async () => {
    const { container } = wrap(<Events />);
    await screen.findByText("Prayer Night");
    expect(screen.getByText("Sunday Worship")).toBeTruthy();
    expect(container.innerHTML).toContain("church-images/p.jpg");
  });

  it("Books: uploaded PDF + cover and store links both show (this used to be broken)", async () => {
    const { container } = wrap(<Books />);
    await screen.findByText("Uploaded Book");
    expect(screen.getByText("Store Book")).toBeTruthy();
    expect(container.innerHTML).toContain("church-images/bc.jpg");
    const hrefs = [...container.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("https://x.supabase.co/church-docs/b.pdf");
    expect(hrefs).toContain("https://store.example/buy");
  });

  it("Gallery: admin photo replaces the bundled starter photos", async () => {
    const { container } = wrap(<Gallery />);
    await waitFor(() => expect(container.innerHTML).toContain("church-images/choir.jpg"));
  });

  it("Testimonies: approved testimony with name and date", async () => {
    wrap(<Testimonies />);
    expect(await screen.findByText("God Healed Me")).toBeTruthy();
    fireEvent.click(screen.getByText(/Read more/));
    expect(screen.getByText(/Grace/)).toBeTruthy();
  });

  it("Prayer: prayer points listed", async () => {
    wrap(<Prayer />);
    expect(await screen.findByText("Pray For Families")).toBeTruthy();
  });

  it("Giving: bank details come from the database", async () => {
    wrap(<Giving />);
    expect(await screen.findByText("1214335210")).toBeTruthy();
    expect(screen.getByText("1214431758")).toBeTruthy();
    expect(screen.getByText("Tithe / Offering")).toBeTruthy();
    expect(screen.getAllByText("Zenith Bank").length).toBe(2);
    expect(screen.getByText(/The Lord bless you as you give/)).toBeTruthy();
    expect(screen.getByText("2 Corinthians 9:7")).toBeTruthy();
    // the old transfer form is gone
    expect(document.querySelector("form")).toBeNull();
  });

  it("Home slider catches up when the visitor returns to a hidden tab", async () => {
    vi.useFakeTimers();
    const setVisibility = (v) => Object.defineProperty(document, "visibilityState", { configurable: true, get: () => v });
    try {
      wrap(<Home />);
      await vi.advanceTimersByTimeAsync(100);
      const dot = () => [...document.querySelectorAll(".hb-dots button")].findIndex((b) => b.classList.contains("hb-on"));
      expect(dot()).toBe(0);
      setVisibility("hidden");
      await vi.advanceTimersByTimeAsync(20000); // browser would freeze timers, so nothing moves
      expect(dot()).toBe(0);
      await act(async () => {
        setVisibility("visible");
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await vi.advanceTimersByTimeAsync(50);
      expect(dot()).toBe(1);
    } finally {
      setVisibility("visible");
      vi.useRealTimers();
    }
  });

  it("Home: a video background plays as a video, not a broken picture", async () => {
    fake.current = createFake({
      ...FULL,
      hero_slides: [
        { id: "v1", label: "", title: "Video Slide", text: "", button_label: "", button_link: "", image: "https://x.supabase.co/church-video/hero.mp4", position: 1, active: true },
        { id: "v2", label: "", title: "Picture Slide", text: "", button_label: "", button_link: "", image: "https://x.supabase.co/church-images/p.jpg", position: 2, active: true },
      ],
    });
    wrap(<Home />);
    await screen.findAllByText("Video Slide");
    const video = document.querySelector("video.hb-bg");
    expect(video).toBeTruthy();
    expect(video.getAttribute("src")).toBe("https://x.supabase.co/church-video/hero.mp4");
    expect(video.muted).toBe(true);
    expect(document.querySelector("img.hb-bg")).toBeTruthy();
  });

  it("Giving: falls back to church info account when no bank accounts exist", async () => {
    fake.current = createFake({ ...FULL, bank_accounts: [] });
    wrap(<Giving />);
    expect(await screen.findByText("0123456789")).toBeTruthy();
  });

  it("Home: shows the slides from the database (not only the backup welcome)", async () => {
    wrap(<Home />);
    expect((await screen.findAllByText("MY COMFORTER IS HERE")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Prophetic Focus, October").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Giving Slide").length).toBeGreaterThan(0);
    expect(screen.getByLabelText("Next slide")).toBeTruthy();
    expect(document.querySelectorAll(".hb-dots button").length).toBe(3);
  });

  it("Home slider moves by itself, loops to the first, and never stops", async () => {
    vi.useFakeTimers();
    try {
      wrap(<Home />);
      await vi.advanceTimersByTimeAsync(100);
      const dot = () => [...document.querySelectorAll(".hb-dots button")].findIndex((b) => b.classList.contains("hb-on"));
      expect(dot()).toBe(0);
      await vi.advanceTimersByTimeAsync(6100);
      expect(dot()).toBe(1);
      await vi.advanceTimersByTimeAsync(6000);
      expect(dot()).toBe(2);
      await vi.advanceTimersByTimeAsync(6000);
      expect(dot()).toBe(0); // looped back to the first
      await vi.advanceTimersByTimeAsync(6000);
      expect(dot()).toBe(1); // and keeps going
      // clicking an arrow must not stop it
      fireEvent.click(screen.getByLabelText("Next slide"));
      await vi.advanceTimersByTimeAsync(6100);
      expect(dot()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("Contact + Footer: phone/email/address from the database", async () => {
    wrap(<><Contact /><Footer /></>);
    expect((await screen.findAllByText("+234 800 000 0000")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("office@test.org").length).toBeGreaterThan(0);
  });

  it("Navbar/About/Ministries use the church name from the database", async () => {
    wrap(<><Navbar /><About /><Ministries /></>);
    expect((await screen.findAllByText(/Test Church/)).length).toBeGreaterThan(0);
  });
});

describe("empty database never crashes any page", () => {
  it("renders every page with no data", async () => {
    fake.current = createFake({});
    for (const Page of [Home, Sermons, Events, Books, Gallery, Testimonies, Prayer, Giving, Contact, About, Ministries]) {
      cleanup(); clearWebsiteDataCache();
      const { container } = wrap(<Page />);
      await waitFor(() => expect(container.innerHTML.length).toBeGreaterThan(100));
    }
  });

  it("a failing database shows friendly text, not a crash", async () => {
    fake.current = createFake({});
    fake.current.supabase.from = () => { throw new Error("network down"); };
    const { container } = wrap(<Events />);
    await waitFor(() => expect(container.textContent).toMatch(/could not load events/i));
  });
});

describe("visitor forms", () => {
  beforeEach(() => { fake.current = createFake(FULL); localStorage.clear(); });

  it("Contact form sends ONLY whitelisted fields", async () => {
    wrap(<Contact />);
    const q = (name) => document.querySelector(`[name="${name}"]`);
    fireEvent.change(q("name"), { target: { value: "John Doe" } });
    fireEvent.change(q("email"), { target: { value: "john@example.com" } });
    fireEvent.change(q("message"), { target: { value: "Hello church" } });
    fireEvent.submit(q("name").closest("form"));
    await waitFor(() => expect(fake.current.inserted.length).toBe(1));
    const { table, row } = fake.current.inserted[0];
    expect(table).toBe("contact_messages");
    expect(Object.keys(row).sort()).toEqual(["email", "message", "name", "subject"]);
  });

  it("Honeypot-filled form is silently dropped", async () => {
    wrap(<Contact />);
    const q = (name) => document.querySelector(`[name="${name}"]`);
    fireEvent.change(q("name"), { target: { value: "Bot Bot" } });
    fireEvent.change(q("email"), { target: { value: "b@b.co" } });
    fireEvent.change(q("message"), { target: { value: "spam" } });
    fireEvent.change(q("company"), { target: { value: "Acme" } });
    fireEvent.submit(q("name").closest("form"));
    await new Promise((r) => setTimeout(r, 50));
    expect(fake.current.inserted.length).toBe(0);
  });

  it("Prayer form inserts into the right table", async () => {
    wrap(<Prayer />);
    const q = (name) => document.querySelector(`[name="${name}"]`);
    fireEvent.change(q("name"), { target: { value: "Mary Jane" } });
    fireEvent.change(q("message"), { target: { value: "Pray for me" } });
    fireEvent.submit(q("name").closest("form"));
    await waitFor(() => expect(fake.current.inserted.some((i) => i.table === "prayer_requests")).toBe(true));

  });
});
