import { supabase } from "./supabase";
import { sanitizeText } from "../utils/security";

// -----------------------------------------------------------------------
// One place that knows how every table looks. The rest of the app uses
// friendly camelCase names (readLink); the database uses snake_case
// (read_link). Only the columns listed in `cols` can ever be written, so a
// tampered form can't smuggle extra fields in — and Postgres re-checks
// everything (types, lengths, allowed values, URL format) on its side.
// -----------------------------------------------------------------------

export const TABLES = {
  sermons: {
    table: "sermons",
    cols: ["title", "preacher", "date", "type", "video", "audio", "link", "image", "hidden"],
    order: { col: "created_at", asc: false },
  },
  events: {
    table: "events",
    cols: ["title", "date", "time", "location", "description", "image"],
    order: { col: "created_at", asc: true },
  },
  books: {
    table: "books",
    cols: ["title", "author", "type", "cover", "file", "read_link", "download_link"],
    order: { col: "created_at", asc: true },
  },
  gallery: {
    table: "gallery",
    cols: ["title", "category", "image"],
    order: { col: "created_at", asc: false },
  },
  testimonies: {
    table: "testimonies",
    cols: ["name", "title", "message", "image", "status"],
    order: { col: "created_at", asc: false },
    max: { message: 6000 },
  },
  announcements: {
    table: "announcements",
    cols: ["title", "message", "image", "status"],
    order: { col: "created_at", asc: false },
  },
  prayerPoints: {
    table: "prayer_points",
    cols: ["title", "message"],
    order: { col: "created_at", asc: false },
  },

  

    heroSlides: {
    table: "hero_slides",
    cols: ["label", "title", "text", "button_label", "button_link", "image", "position", "active"],
    order: { col: "position", asc: true },
    max: { text: 300, label: 100, title: 150, button_label: 40 },
  },

    bankAccounts: {
    table: "bank_accounts",
    cols: ["title", "bank_name", "account_number", "position"],
    order: { col: "position", asc: true },
  },
  // ---- submitted by visitors (admin reads them) ----
  prayerRequests: {
    table: "prayer_requests",
    cols: ["name", "contact", "message"],
    order: { col: "created_at", asc: false },
    submission: true,
  },
  giving: {
    table: "giving",
    cols: ["name", "type", "amount"],
    order: { col: "created_at", asc: false },
    submission: true,
  },
  contactMessages: {
    table: "contact_messages",
    cols: ["name", "email", "subject", "message", "is_read"],
    order: { col: "created_at", asc: false },
    submission: true,
  },
};

const toCamel = (s) => s.replace(/_([a-z])/g, (_, c) => c.toUpperCase());

/** database row -> object the UI uses */
export function rowToItem(key, row) {
  const cfg = TABLES[key];
  const item = {};

  Object.entries(row || {}).forEach(([col, value]) => {
    if (col === "ip_hash") return; // never expose
    item[toCamel(col)] = value === null && col !== "amount" ? "" : value;
  });

  // Admin tables show "date" for submissions.
  if (cfg?.submission) item.date = row.created_at;

  return item;
}

/** UI object -> row to save (whitelisted, trimmed, length-capped) */
export function itemToRow(key, item) {
  const cfg = TABLES[key];
  const row = {};

  cfg.cols.forEach((col) => {
    const prop = toCamel(col);
    if (!(prop in item)) return;

    let value = item[prop];

        if (col === "hidden" || col === "active") {
      value = value === true || value === "true";
    } else if (col === "position") {
      const n = Math.round(Number(value));
      value = Number.isFinite(n) ? Math.min(Math.max(n, 0), 1000) : 0;
    } else if (col === "amount") {
      value = value === "" || value == null ? null : Number(value);
    } else if (typeof value === "string") {
      value = sanitizeText(value, cfg.max?.[col] || 3000);
    }
    row[col] = value;
  });

  return row;
}

export async function fetchAll(key) {
  const cfg = TABLES[key];
  let query = supabase.from(cfg.table).select("*");

  if (cfg.order) query = query.order(cfg.order.col, { ascending: cfg.order.asc });

  const { data, error } = await query;
  if (error) throw error;

  return (data || []).map((row) => rowToItem(key, row));
}

/** Create (no id) or update (has id) exactly ONE row — siblings are never touched. */
export async function saveItem(key, item) {
  const cfg = TABLES[key];
  const row = itemToRow(key, item);

  const request = item.id
    ? supabase.from(cfg.table).update(row).eq("id", item.id)
    : supabase.from(cfg.table).insert(row);

  const { data, error } = await request.select().single();
  if (error) throw error;

  return rowToItem(key, data);
}

export async function deleteItem(key, id) {
  const { error } = await supabase.from(TABLES[key].table).delete().eq("id", id);
  if (error) throw error;
}

/** Visitor form submission. Uses insert-only permission (no read-back). */
export async function submitPublic(key, values) {
  const { error } = await supabase
    .from(TABLES[key].table)
    .insert(itemToRow(key, values));

  if (error) throw error;
}

export const isRateLimitError = (err) =>
  typeof err?.message === "string" && err.message.includes("Too many submissions");
