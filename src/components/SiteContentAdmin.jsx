import { useEffect, useMemo, useState } from "react";

import { supabase } from "../lib/supabase";
import { SITE_PAGES, KEY_PATTERN } from "../lib/siteContent";
import { useSite } from "../hooks/useSiteContent";
import MediaUploader from "./MediaUploader";

// Keep line breaks, drop hidden control characters, trim the ends.
const clean = (value, max) =>
  String(value ?? "")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F\u200B-\u200D\uFEFF]/g, "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, max);

export default function SiteContentAdmin() {
  const { reload } = useSite();

  const [pageId, setPageId] = useState(SITE_PAGES[0].id);
  const [saved, setSaved] = useState({}); // what is in the database now
  const [draft, setDraft] = useState({}); // what the admin has typed
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  const page = SITE_PAGES.find((p) => p.id === pageId) || SITE_PAGES[0];

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        const { data, error } = await supabase.from("site_content").select("key, value");
        if (error) throw error;
        if (!alive) return;
        const map = Object.fromEntries((data || []).map((r) => [r.key, r.value]));
        setSaved(map);
        setDraft(map);
      } catch (error) {
        console.error("SITE CONTENT LOAD ERROR:", error);
        if (alive) {
          setFailed(true);
          setMessage("Could not load the saved content. Check your internet and try again.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  const changedKeys = useMemo(
    () =>
      page.fields
        .map((f) => f.key)
        .filter((key) => (draft[key] ?? "") !== (saved[key] ?? "")),
    [page, draft, saved]
  );

  const setValue = (key, value) => {
    setMessage("");
    setDraft((d) => ({ ...d, [key]: value }));
  };

  const save = async () => {
    setSaving(true);
    setMessage("");
    setFailed(false);

    try {
      const toSave = [];
      const toDelete = [];

      for (const field of page.fields) {
        if (!changedKeys.includes(field.key)) continue;
        if (!KEY_PATTERN.test(field.key)) continue;

        const value = clean(draft[field.key], field.type === "textarea" ? 3000 : 300);
        if (value) toSave.push({ key: field.key, value, updated_at: new Date().toISOString() });
        else toDelete.push(field.key);
      }

      if (toSave.length) {
        const { error } = await supabase.from("site_content").upsert(toSave, { onConflict: "key" });
        if (error) throw error;
      }

      if (toDelete.length) {
        const { error } = await supabase.from("site_content").delete().in("key", toDelete);
        if (error) throw error;
      }

      const next = { ...saved };
      toSave.forEach((row) => (next[row.key] = row.value));
      toDelete.forEach((key) => delete next[key]);
      setSaved(next);
      setDraft((d) => ({ ...d, ...Object.fromEntries(toSave.map((r) => [r.key, r.value])) }));

      await reload();
      setMessage("Saved. The website now shows your changes.");
    } catch (error) {
      console.error("SITE CONTENT SAVE ERROR:", error);
      setFailed(true);
      setMessage("Could not save. Check your internet and make sure you are logged in as admin.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span className="admin-label">WEBSITE</span>
          <h1>Site Content</h1>
          <p>
            Change the pictures and writing on every page of the website. Leave
            a box empty to go back to the original.
          </p>
        </div>
      </div>

      <div className="admin-panel form-panel">
        <div className="form-field">
          <label>Which page do you want to change?</label>
          <select
            value={pageId}
            onChange={(e) => {
              setPageId(e.target.value);
              setMessage("");
            }}
          >
            {SITE_PAGES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p>Loading...</p>
        ) : (
          page.fields.map((field) => {
            const value = draft[field.key] ?? "";

            if (field.type === "image") {
              return (
                <div key={field.key}>
                  <MediaUploader
                    label={`${field.label} (empty = original picture)`}
                    accept="image/*"
                    folder="site-pictures"
                    value={value}
                    onChange={(url) => setValue(field.key, url)}
                  />
                </div>
              );
            }

            return (
              <div className="form-field" key={field.key}>
                <label>{field.label}</label>

                {field.type === "textarea" ? (
                  <textarea
                    rows={4}
                    maxLength={3000}
                    value={value}
                    placeholder={field.default}
                    onChange={(e) => setValue(field.key, e.target.value)}
                  />
                ) : (
                  <input
                    type="text"
                    maxLength={300}
                    value={value}
                    placeholder={field.default}
                    onChange={(e) => setValue(field.key, e.target.value)}
                  />
                )}
              </div>
            );
          })
        )}

        {message && (
          <p className={failed ? "login-error" : "saved-message"}>{message}</p>
        )}

        <div className="modal-actions">
          <button
            type="button"
            className="admin-primary-btn"
            onClick={save}
            disabled={saving || loading || changedKeys.length === 0}
          >
            {saving ? "Saving..." : changedKeys.length ? `Save ${changedKeys.length} change${changedKeys.length > 1 ? "s" : ""}` : "No changes yet"}
          </button>
        </div>
      </div>
    </>
  );
}
