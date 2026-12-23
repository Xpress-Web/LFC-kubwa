import { useCallback, useEffect, useState } from "react";

import { fetchAll, saveItem, deleteItem } from "../lib/db";
import { clearWebsiteDataCache } from "../hooks/useWebsiteData";
import { safeUrl } from "../utils/security";
import MediaUploader from "./MediaUploader";

const isVideoUrl = (url) =>
  ["mp4", "webm", "mov"].includes((String(url).split("?")[0].split(".").pop() || "").toLowerCase());

const PAGE_LINK = /^\/[A-Za-z0-9/_-]*$/;

const emptySlide = (nextOrder) => ({
  label: "",
  title: "",
  text: "",
  buttonLabel: "",
  buttonLink: "",
  image: "",
  position: String(nextOrder),
  active: true,
});

function Field({ label, name, value, onChange, multiline = false, hint }) {
  const Tag = multiline ? "textarea" : "input";

  return (
    <div className="form-field">
      <label>{label}</label>
      <Tag
        name={name}
        value={value ?? ""}
        onChange={onChange}
        {...(multiline ? { rows: 3 } : { type: "text" })}
      />
      {hint && <small style={{ color: "#758096" }}>{hint}</small>}
    </div>
  );
}

export default function HeroSlidesAdmin() {
  const [slides, setSlides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setSlides(await fetchAll("heroSlides"));
    } catch (error) {
      console.error("SLIDES LOAD ERROR:", error);
      setMessage("Could not load the slides. Check your internet and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const nextOrder = slides.reduce((max, s) => Math.max(max, Number(s.position) || 0), 0) + 1;

  const openAdd = () => {
    setEditingId(null);
    setForm(emptySlide(nextOrder));
    setMessage("");
  };

  const openEdit = (slide) => {
    setEditingId(slide.id);
    setForm({ ...slide, position: String(slide.position ?? "") });
    setMessage("");
  };

  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const save = async () => {
    if (!String(form.title || "").trim()) {
      alert("Please enter a slide title.");
      return;
    }

    if (form.buttonLink && !PAGE_LINK.test(form.buttonLink) && !safeUrl(form.buttonLink)) {
      alert(
        "Button link must be a page on this site (like /sermons) or a full web link starting with https://",
      );
      return;
    }

    if (form.buttonLink && !form.buttonLabel) {
      alert("You added a button link, so please also write the Button Text.");
      return;
    }

    setSaving(true);

    try {
      const saved = await saveItem("heroSlides", editingId ? { ...form, id: editingId } : form);
      clearWebsiteDataCache();

      setSlides((list) => {
        const next = list.some((s) => s.id === saved.id)
          ? list.map((s) => (s.id === saved.id ? saved : s))
          : [...list, saved];
        return next.sort((a, b) => a.position - b.position);
      });

      setForm(null);
      setEditingId(null);
      setMessage("Saved. The home page is updated.");
    } catch (error) {
      console.error("SLIDE SAVE ERROR:", error);
      alert("Could not save this slide. Check your internet and try again.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (slide) => {
    if (!window.confirm(`Delete the slide "${slide.title}"?`)) return;

    try {
      await deleteItem("heroSlides", slide.id);
      clearWebsiteDataCache();
      setSlides((list) => list.filter((s) => s.id !== slide.id));
      setMessage("Slide deleted.");
    } catch (error) {
      console.error("SLIDE DELETE ERROR:", error);
      alert("Could not delete this slide. Try again.");
    }
  };

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span className="admin-label">HOME PAGE</span>
          <h1>Home Slides</h1>
          <p>
            The scrolling banner at the top of the home page. Each slide has its own words, button and
            background picture. Slides change by themselves in the order below.
          </p>
        </div>

        <button type="button" className="admin-primary-btn" onClick={openAdd}>
          + Add Home Slide
        </button>
      </div>

      {message && <p className="saved-message">{message}</p>}

      <div className="admin-panel table-panel">
        {loading ? (
          <p style={{ padding: 20 }}>Loading slides...</p>
        ) : slides.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">+</div>
            <h3>No slides yet</h3>
            <p>Add your first slide. Until then the home page shows a simple welcome.</p>
          </div>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Background</th>
                  <th>Title</th>
                  <th>Button</th>
                  <th>On website</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {slides.map((slide) => (
                  <tr key={slide.id}>
                    <td>{slide.position}</td>
                    <td>
                      {safeUrl(slide.image) ? (
                        isVideoUrl(slide.image) ? (
                          <video
                            src={safeUrl(slide.image)}
                            muted
                            playsInline
                            preload="metadata"
                            style={{ width: 70, height: 40, objectFit: "cover", borderRadius: 6 }}
                          />
                        ) : (
                          <img
                            src={safeUrl(slide.image)}
                            alt=""
                            style={{ width: 70, height: 40, objectFit: "cover", borderRadius: 6 }}
                          />
                        )
                      ) : (
                        "Plain dark blue"
                      )}
                    </td>
                    <td>{slide.title}</td>
                    <td>{slide.buttonLabel ? `${slide.buttonLabel} → ${slide.buttonLink}` : "—"}</td>
                    <td>{slide.active ? "Showing" : "Hidden"}</td>
                    <td>
                      <div className="table-actions">
                        <button type="button" className="edit-btn" onClick={() => openEdit(slide)}>
                          Edit
                        </button>
                        <button type="button" className="delete-btn" onClick={() => remove(slide)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {form && (
        <div className="admin-modal-backdrop">
          <div className="admin-modal">
            <div className="modal-header">
              <div>
                <span className="admin-label">{editingId ? "EDIT SLIDE" : "ADD SLIDE"}</span>
                <h2>{editingId ? "Edit Home Slide" : "Add Home Slide"}</h2>
              </div>

              <button type="button" className="close-modal" onClick={() => setForm(null)}>
                ×
              </button>
            </div>

            <div className="modal-form">
              <MediaUploader
                label="Background Picture or Video for this slide (wide, about 1600 x 800)"
                accept="image/*,video/mp4,video/webm,video/quicktime"
                folder="hero-slides"
                value={form.image || ""}
                onChange={(url) => setForm((f) => ({ ...f, image: url }))}
              />

              <Field
                label="Small heading above the title (optional)"
                name="label"
                value={form.label}
                onChange={change}
                hint="Example: Prophetic Focus, October"
              />
              <Field label="Slide Title" name="title" value={form.title} onChange={change} />
              <Field
                label="Text under the title (optional)"
                name="text"
                value={form.text}
                onChange={change}
                multiline
              />
              <Field
                label="Button Text (optional)"
                name="buttonLabel"
                value={form.buttonLabel}
                onChange={change}
              />
              <Field
                label="Button Link"
                name="buttonLink"
                value={form.buttonLink}
                onChange={change}
                hint="A page on this site, like /sermons, /giving, /testimonies — or a full link starting with https://"
              />
              <Field label="Order (1 shows first)" name="position" value={form.position} onChange={change} />

              <div className="form-field">
                <label>Show on website</label>
                <select
                  name="active"
                  value={String(form.active === true || form.active === "true")}
                  onChange={change}
                >
                  <option value="true">Yes, show it</option>
                  <option value="false">No, hide it</option>
                </select>
              </div>

              <div className="modal-actions">
                <button type="button" className="cancel-btn" onClick={() => setForm(null)}>
                  Cancel
                </button>

                <button type="button" className="admin-primary-btn" onClick={save} disabled={saving}>
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Add Slide"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
