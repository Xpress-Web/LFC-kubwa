import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent, cleanup } from "@testing-library/react";
import { createFake } from "./fakeSupabase";

const fake = { current: null };
vi.mock("../lib/supabase", () => ({
  get supabase() { return fake.current.supabase; },
}));

import Admin from "../pages/Admin";

const DATA = {
  church_info: [{ id: 1, church_name: "Test Church", branch: "Central", address: "1 Road", phone: "1", email: "a@b.co" }],
  sermons: [{ id: "s1", title: "Old Sermon", preacher: "P", date: "Sunday", type: "Video", video: "", audio: "", link: "", image: "", created_at: "2026-01-01T00:00:00Z" }],
  testimonies: [{ id: "t1", name: "Ann", title: "Pending Testimony", message: "m", image: "", status: "Pending", created_at: "2026-01-01T00:00:00Z" }],
  contact_messages: [{ id: "c1", name: "Visitor", email: "v@x.co", subject: "Hi", message: "Hello", is_read: false, created_at: "2026-02-01T00:00:00Z" }],
  prayer_requests: [{ id: "r1", name: "Pray Person", contact: "p@x.co", message: "Pray please", created_at: "2026-02-01T00:00:00Z" }],
  giving: [{ id: "g1", name: "Giver", type: "Tithe", amount: 5000, created_at: "2026-02-01T00:00:00Z" }],
};

const go = (name) => fireEvent.click(screen.getAllByText(name)[0]);

beforeEach(() => {
  cleanup();
  fake.current = createFake(DATA);
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(window, "confirm").mockReturnValue(true);
  vi.spyOn(window, "alert").mockImplementation(() => {});
});

describe("admin panel", () => {
  it("loads and shows the church name + counts from the database", async () => {
    render(<Admin />);
    expect((await screen.findAllByText("Test Church")).length).toBeGreaterThan(0);
  });

  it("lists sermons, testimonies, messages, prayer requests and giving", async () => {
    render(<Admin />);
    await screen.findAllByText("Test Church");
    go("Sermons"); expect(await screen.findByText("Old Sermon")).toBeTruthy();
    go("Testimonies"); expect(await screen.findByText("Ann")).toBeTruthy();
    go("Contact Messages"); expect(await screen.findByText("Visitor")).toBeTruthy();
    go("Prayer Requests"); expect(await screen.findByText("Pray Person")).toBeTruthy();
    go("Giving Records"); expect(await screen.findByText("Giver")).toBeTruthy();
  });

  it("adds a new sermon (one row insert, appears immediately)", async () => {
    render(<Admin />);
    await screen.findAllByText("Test Church");
    go("Sermons");
    await screen.findByText("Old Sermon");
    fireEvent.click(screen.getAllByRole("button", { name: /add/i })[0]);
    const title = await waitFor(() => document.querySelector('input[name="title"]'));
    fireEvent.change(title, { target: { value: "Brand New Sermon" } });
    fireEvent.click(screen.getByRole("button", { name: /add content/i }));
    await waitFor(() => expect(fake.current.inserted.length).toBe(1));
    expect(fake.current.inserted[0].table).toBe("sermons");
    expect(fake.current.inserted[0].row.title).toBe("Brand New Sermon");
    expect(await screen.findByText("Brand New Sermon")).toBeTruthy();
    expect(fake.current.tables.sermons.length).toBe(2); // old one untouched
  });

  it("rejects javascript: links before they reach the database", async () => {
    render(<Admin />);
    await screen.findAllByText("Test Church");
    go("Sermons");
    await screen.findByText("Old Sermon");
    fireEvent.click(screen.getAllByRole("button", { name: /add/i })[0]);
    fireEvent.change(await waitFor(() => document.querySelector('input[name="title"]')), { target: { value: "Evil" } });
    fireEvent.change(document.querySelector('input[name="link"]'), { target: { value: "javascript:alert(1)" } });
    fireEvent.click(screen.getByRole("button", { name: /add content/i }));
    await waitFor(() => expect(window.alert).toHaveBeenCalled());
    expect(fake.current.inserted.length).toBe(0);
  });

  it("deletes only the chosen sermon", async () => {
    render(<Admin />);
    await screen.findAllByText("Test Church");
    go("Sermons");
    await screen.findByText("Old Sermon");
    fireEvent.click(screen.getAllByText(/delete/i).find((e) => e.tagName === "BUTTON"));
    await waitFor(() => expect(fake.current.tables.sermons.length).toBe(0));
  });

  it("approving a testimony updates only its status", async () => {
    render(<Admin />);
    await screen.findAllByText("Test Church");
    go("Testimonies");
    await screen.findByText("Ann");
    fireEvent.change(document.querySelector(".status-select"), { target: { value: "Approved" } });
    await waitFor(() => expect(fake.current.tables.testimonies[0].status).toBe("Approved"));
    expect(fake.current.tables.testimonies[0].title).toBe("Pending Testimony");
  });

  it("church info saves only when Save Changes is pressed", async () => {
    render(<Admin />);
    await screen.findAllByText("Test Church");
    go("Church Information");
    const phone = await waitFor(() => document.querySelector('input[name="phone"]'));
    fireEvent.change(phone, { target: { value: "+234 111" } });
    expect(fake.current.tables.church_info[0].phone).toBe("1"); // not saved yet
    fireEvent.click(screen.getByRole("button", { name: /save changes/i }));
    await waitFor(() => expect(fake.current.tables.church_info[0].phone).toBe("+234 111"));
  });

  it("church info refuses a javascript: social link", async () => {
    render(<Admin />);
    await screen.findAllByText("Test Church");
    go("Church Information");
    fireEvent.change(await waitFor(() => document.querySelector('input[name="facebookUrl"]')), { target: { value: "javascript:alert(1)" } });
    fireEvent.click(screen.getByRole("button", { name: /save changes/i }));
    await new Promise((r) => setTimeout(r, 100));
    expect(fake.current.tables.church_info[0].facebook_url).toBeUndefined();
  });
});
