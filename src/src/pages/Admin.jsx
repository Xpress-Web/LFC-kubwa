import { useCallback, useEffect, useState } from "react";

import { supabase } from "../lib/supabase";
import { TABLES, fetchAll, saveItem, deleteItem as deleteRow } from "../lib/db";
import { clearWebsiteDataCache } from "../hooks/useWebsiteData";

import MediaUploader from "../components/MediaUploader";
import HeroSlidesAdmin from "../components/HeroSlidesAdmin";
import SiteContentAdmin from "../components/SiteContentAdmin";
import BankAccountsAdmin from "../components/BankAccountsAdmin";
import { safeUrl, sanitizeText } from "../utils/security";

import "./Admin.css";


// =========================================================
// DATA SHAPE
//
// Nothing is hardcoded here: every list starts empty and is loaded from
// the Supabase database (see supabase/schema.sql).
// =========================================================

const CONTENT_KEYS = Object.keys(TABLES);

const emptyChurchInfo = {
  churchName: "",
  branch: "",
  address: "",
  phone: "",
  email: "",
  bankName: "",
  accountName: "",
  accountNumber: "",
  facebookUrl: "",
  youtubeUrl: "",
  instagramUrl: "",
};

const emptyData = {
  ...Object.fromEntries(CONTENT_KEYS.map((key) => [key, []])),
  churchInfo: emptyChurchInfo,
};

const toCamel = (value) => value.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
const toSnake = (value) => value.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

// Link fields must be normal http(s) addresses (the database also enforces this).
const URL_FIELDS = ["link", "readLink", "downloadLink", "video", "audio", "image", "cover", "file"];

const fmtDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString();
};


// =========================================================
// ADMIN
// =========================================================

export default function Admin() {
  const [data, setData] = useState(emptyData);
  const [dataLoading, setDataLoading] = useState(true);

  const [activePage, setActivePage] =
    useState("Overview");

  const [sidebarOpen, setSidebarOpen] =
    useState(false);

  const [showForm, setShowForm] =
    useState(false);

  const [editingItem, setEditingItem] =
    useState(null);

  const [form, setForm] = useState({});

  const [adminProfile, setAdminProfile] =
    useState({
      name: "Administrator",
      photo: "",
    });

  const [newPassword, setNewPassword] =
    useState("");

  const [profileMessage, setProfileMessage] =
    useState("");

  const [churchMessage, setChurchMessage] =
    useState("");

  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState("");


  // =========================================================
  // LOAD WEBSITE DATA
  // =========================================================

  const loadContent = useCallback(async () => {
    try {
      const entries = await Promise.all(
        CONTENT_KEYS.map(async (key) => [key, await fetchAll(key)])
      );

      setData((previous) => ({
        ...previous,
        ...Object.fromEntries(entries),
      }));
    } catch (error) {
      console.error("LOAD DATA ERROR:", error);
    } finally {
      setDataLoading(false);
    }
  }, []);

  // Church info + admin profile are loaded once (they are edited locally,
  // so a background refresh must never overwrite what is being typed).
  useEffect(() => {
    const loadSettings = async () => {
      const { data: info } = await supabase
        .from("church_info")
        .select("*")
        .eq("id", 1)
        .maybeSingle();

      if (info) {
        const next = { ...emptyChurchInfo };
        Object.entries(info).forEach(([column, value]) => {
          const prop = toCamel(column);
          if (prop in emptyChurchInfo) next[prop] = value ?? "";
        });
        setData((previous) => ({ ...previous, churchInfo: next }));
      }

      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData?.session?.user?.id;

      if (userId) {
        const { data: profile } = await supabase
          .from("admin_profile")
          .select("name, photo")
          .eq("user_id", userId)
          .maybeSingle();

        if (profile) {
          setAdminProfile({
            name: profile.name || "Administrator",
            photo: profile.photo || "",
          });
        }
      }
    };

    loadSettings().catch((error) => console.error("SETTINGS ERROR:", error));
  }, []);

  // Lists load once, then refresh live whenever anything changes
  // (new prayer request, contact message, second admin editing, ...).
  useEffect(() => {
    loadContent();

    let timer;
    const channel = supabase
      .channel("admin-live")
      .on("postgres_changes", { event: "*", schema: "public" }, (payload) => {
        if (payload.table === "church_info" || payload.table === "admin_profile") return;
        window.clearTimeout(timer);
        timer = window.setTimeout(loadContent, 600);
      })
      .subscribe();

    return () => {
      window.clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [loadContent]);


  // =========================================================
  // SAVE ADMIN PROFILE
  // =========================================================

  const saveAdminProfile = async () => {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData?.session?.user?.id;

      if (!userId) {
        setProfileMessage("You are not logged in.");
        return;
      }

      const { error } = await supabase.from("admin_profile").upsert({
        user_id: userId,
        name: sanitizeText(adminProfile.name || "Administrator", 100),
        photo: adminProfile.photo || "",
      });

      if (error) throw error;

      setProfileMessage("Profile saved successfully.");

      setTimeout(() => {
        setProfileMessage("");
      }, 3000);
    } catch (error) {
      console.error("PROFILE SAVE ERROR:", error);

      setProfileMessage("Failed to save profile.");
    }
  };


  // =========================================================
  // ADMIN PHOTO
  // =========================================================

  const handlePhotoUpload = (e) => {
    const file =
      e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setProfileMessage(
        "Please select an image."
      );
      return;
    }

    const reader =
      new FileReader();

    reader.onload = () => {
      const image = new Image();

      image.onload = () => {
        const canvas =
          document.createElement(
            "canvas"
          );

        const maxSize = 250;

        let width = image.width;
        let height = image.height;

        if (width > height) {
          if (width > maxSize) {
            height =
              (height * maxSize) /
              width;

            width = maxSize;
          }
        } else {
          if (height > maxSize) {
            width =
              (width * maxSize) /
              height;

            height = maxSize;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx =
          canvas.getContext("2d");

        ctx.drawImage(
          image,
          0,
          0,
          width,
          height
        );

        const compressedImage =
          canvas.toDataURL(
            "image/jpeg",
            0.6
          );

        setAdminProfile(
          (previous) => ({
            ...previous,
            photo:
              compressedImage,
          })
        );

        setProfileMessage(
          "Photo ready. Click Save Profile."
        );
      };

      image.src = reader.result;
    };

    reader.readAsDataURL(file);
  };


  // =========================================================
  // CHANGE PASSWORD
  // =========================================================

  const changeAdminPassword =
    async () => {
      if (
        !newPassword ||
        newPassword.length < 10
      ) {
        setProfileMessage(
          "Password must be at least 10 characters."
        );
        return;
      }

      try {
        const { error } = await supabase.auth.updateUser({
          password: newPassword,
        });

        if (error) throw error;

        setNewPassword("");

        setProfileMessage(
          "Password changed successfully."
        );

        setTimeout(() => {
          setProfileMessage("");
        }, 3000);
      } catch (error) {
        console.error(
          "PASSWORD ERROR:",
          error
        );

        setProfileMessage(
          "Password change failed. Log in again and try a stronger password."
        );
      }
    };


  // =========================================================
  // LOGOUT
  // =========================================================

  const logoutAdmin = async () => {
    try {
      await supabase.auth.signOut();

      window.location.href =
        "/admin-login";
    } catch (error) {
      console.error(error);
    }
  };


  // =========================================================
  // MENU
  // =========================================================

  const menuItems = [
    {
      name: "Overview",
      icon: "⌂",
    },

        {
      name: "Home Slides",
      icon: "◫",
    },
    {
      name: "Site Content",
      icon: "✎",
    },
    {
      name: "Bank Accounts",
      icon: "₦",
    },

    {
      name: "Sermons",
      icon: "▶",
    },
    {
      name: "Events",
      icon: "▣",
    },
    {
      name: "e-Books",
      icon: "▤",
    },
    {
      name: "Gallery",
      icon: "▧",
    },
    {
      name: "Testimonies",
      icon: "♥",
    },
    {
      name: "Announcements",
      icon: "!",
    },
    {
      name: "Prayer Points",
      icon: "✦",
    },
    {
      name: "Prayer Requests",
      icon: "☏",
    },
    {
      name: "Contact Messages",
      icon: "✉",
    },
    {
      name: "Giving Records",
      icon: "₦",
    },
    {
      name: "Church Information",
      icon: "⚙",
    },
    {
      name: "Admin Profile",
      icon: "👤",
    },
  ];


  // =========================================================
  // SAVE WEBSITE DATA
  // =========================================================

  // Typing only updates the screen; the "Save Changes" button writes it.
  const saveChurchInfoField = (field, value) => {
    setChurchMessage("");
    setData((previous) => ({
      ...previous,
      churchInfo: {
        ...previous.churchInfo,
        [field]: value,
      },
    }));
  };

  const saveChurchInfo = async () => {
    try {
      const row = { id: 1 };

      Object.keys(emptyChurchInfo).forEach((prop) => {
        const value = sanitizeText(data.churchInfo?.[prop] || "", 300);

        if (prop.endsWith("Url") && value && !safeUrl(value)) {
          throw new Error(`"${prop}" must be a normal http(s) link.`);
        }

        row[toSnake(prop)] = value;
      });

      const { error } = await supabase
        .from("church_info")
        .upsert(row, { onConflict: "id" });

      if (error) throw error;

      setChurchMessage("Saved. The website is updated.");
      setTimeout(() => setChurchMessage(""), 4000);
    } catch (error) {
      console.error("CHURCH INFO ERROR:", error);
      setChurchMessage(
        String(error.message || "").includes("http(s)")
          ? error.message
          : "Could not save. Please try again."
      );
    }
  };


  // =========================================================
  // SYNC SERMONS FROM YOUTUBE
  // =========================================================

  const syncYouTube = async () => {
    setSyncing(true);
    setSyncMessage("Checking YouTube...");

    try {
      const { data: result, error } = await supabase.functions.invoke(
        "sync-youtube",
        { body: {} }
      );

      if (error) {
        let detail = "";
        try {
          detail = (await error.context?.json?.())?.error || "";
        } catch {
          /* no details available */
        }
        throw new Error(
          detail ||
            "The YouTube sync is not set up yet. See README.md, section 'YouTube sermons'."
        );
      }

      if (result?.error) throw new Error(result.error);

      clearWebsiteDataCache();
      await loadContent();

      setSyncMessage(
        result.added > 0
          ? `Added ${result.added} new sermon(s) from YouTube.`
          : "Already up to date. No new videos found."
      );
    } catch (error) {
      console.error("YOUTUBE SYNC ERROR:", error);
      setSyncMessage(error.message || "Sync failed.");
    } finally {
      setSyncing(false);
    }
  };


  // =========================================================
  // NAVIGATION
  // =========================================================

  const goTo = (page) => {
    setActivePage(page);
    setSidebarOpen(false);
    setShowForm(false);
    setEditingItem(null);
    setForm({});
  };


  // =========================================================
  // OPEN ADD FORM
  // =========================================================

  const openAddForm = () => {
    setEditingItem(null);

    const defaults = {
      Sermons: {
        title: "",
        preacher: "",
        date: "",
        type: "Video",
        link: "",
        video: "",
        audio: "",
        image: "",
        hidden: false,
      },

      Events: {
        title: "",
        date: "",
        time: "",
        location: "",
        description: "",
        image: "",
      },

      "e-Books": {
        title: "",
        author: "",
        type: "e-Book",
        cover: "",
        file: "",
        readLink: "",
        downloadLink: "",
      },

      Gallery: {
        title: "",
        category: "Events",
        image: "",
      },

      Testimonies: {
        name: "",
        title: "",
        message: "",
        image: "",
        status: "Pending",
      },

      Announcements: {
        title: "",
        message: "",
        image: "",
        status: "Published",
      },

      "Prayer Points": {
        title: "",
        message: "",
      },
    };

    setForm(
      defaults[activePage] || {}
    );

    setShowForm(true);
  };


  // =========================================================
  // EDIT FORM
  // =========================================================

  const openEditForm = (item) => {
    setEditingItem(item);
    setForm({
      ...item,
    });
    setShowForm(true);
  };


  // =========================================================
  // FORM CHANGE
  // =========================================================

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]:
        e.target.value,
    });
  };


  // =========================================================
  // ADD / UPDATE
  // =========================================================

  const addOrUpdate =
    async () => {
      const keyMap = {
        Sermons: "sermons",
        Events: "events",
        "e-Books": "books",
        Gallery: "gallery",
        Testimonies:
          "testimonies",
        Announcements:
          "announcements",
        "Prayer Points":
          "prayerPoints",
      };

      const key =
        keyMap[activePage];

      if (!key) return;

      try {
        const cleaned = { ...form };

        // Block dangerous URL schemes (javascript:, data:, ...) in link fields.
        for (const field of URL_FIELDS) {
          if (cleaned[field] && !safeUrl(cleaned[field])) {
            alert(`The "${field}" field must be a normal http(s) link.`);
            return;
          }
        }

        if (key === "gallery" && !cleaned.image) {
          alert("Please upload a photo first.");
          return;
        }

        if (key !== "gallery" && !String(cleaned.title || "").trim()) {
          alert("Please enter a title.");
          return;
        }

        // Only this ONE row is written, so simultaneous edits, stale tabs
        // or a second admin can never erase other items.
        const saved = await saveItem(
          key,
          editingItem ? { ...cleaned, id: editingItem.id } : cleaned
        );

        clearWebsiteDataCache();

        setData((prev) => {
          const list = prev[key] || [];
          const exists = list.some((x) => x.id === saved.id);
          const oldestFirst = TABLES[key].order?.asc;

          if (exists) {
            return { ...prev, [key]: list.map((x) => (x.id === saved.id ? saved : x)) };
          }

          return {
            ...prev,
            [key]: oldestFirst ? [...list, saved] : [saved, ...list],
          };
        });

        setShowForm(false);
        setEditingItem(null);
        setForm({});
      } catch (error) {
        console.error(
          "SAVE CONTENT ERROR:",
          error
        );

        alert(
          "Failed to save content."
        );
      }
    };


  // =========================================================
  // DELETE
  // =========================================================

  const deleteItem =
    async (key, id) => {
      const confirmed =
        window.confirm(
          "Are you sure you want to delete this item?"
        );

      if (!confirmed) return;

      try {
        await deleteRow(key, id);
        clearWebsiteDataCache();

        setData((previous) => ({
          ...previous,
          [key]: (previous[key] || []).filter(
            (item) => item.id !== id
          ),
        }));
      } catch (error) {
        console.error(
          "DELETE ERROR:",
          error
        );

        alert(
          "Failed to delete item."
        );
      }
    };


  // =========================================================
  // TESTIMONY STATUS
  // =========================================================

  const updateTestimonyStatus =
    async (
      id,
      status
    ) => {
      try {
        await saveItem("testimonies", { id, status });
        clearWebsiteDataCache();

        setData((prev) => ({
          ...prev,
          testimonies: (prev.testimonies || []).map((item) =>
            item.id === id ? { ...item, status } : item
          ),
        }));
      } catch (error) {
        console.error(
          "TESTIMONY UPDATE ERROR:",
          error
        );
      }
    };


  // =========================================================
  // OVERVIEW
  // =========================================================

  const renderOverview =
    () => {
      const currentData = {
        events: Array.isArray(
          data?.events
        )
          ? data.events
          : [],

        sermons: Array.isArray(
          data?.sermons
        )
          ? data.sermons
          : [],

        gallery: Array.isArray(
          data?.gallery
        )
          ? data.gallery
          : [],

        books: Array.isArray(
          data?.books
        )
          ? data.books
          : [],

        testimonies:
          Array.isArray(
            data?.testimonies
          )
            ? data.testimonies
            : [],

        prayerRequests:
          Array.isArray(
            data?.prayerRequests
          )
            ? data.prayerRequests
            : [],
      };

      return (
        <>
          <div className="admin-page-heading">
            <div>
              <span className="admin-label">
                DASHBOARD
              </span>

              <h1>
                Welcome, Admin
              </h1>

              <p>
                Manage the {data.churchInfo?.churchName || "church"} website
                content from one place.
              </p>
            </div>
          </div>

          <div className="admin-stat-grid">
            <StatCard
              title="Sermons"
              value={
                currentData.sermons
                  .length
              }
              icon="▶"
              onClick={() =>
                goTo("Sermons")
              }
            />

            <StatCard
              title="Events"
              value={
                currentData.events
                  .length
              }
              icon="▣"
              onClick={() =>
                goTo("Events")
              }
            />

            <StatCard
              title="Gallery"
              value={
                currentData.gallery
                  .length
              }
              icon="▧"
              onClick={() =>
                goTo("Gallery")
              }
            />

            <StatCard
              title="e-Books"
              value={
                currentData.books
                  .length
              }
              icon="▤"
              onClick={() =>
                goTo("e-Books")
              }
            />

            <StatCard
              title="Testimonies"
              value={
                currentData.testimonies
                  .length
              }
              icon="♥"
              onClick={() =>
                goTo("Testimonies")
              }
            />

            <StatCard
              title="Prayer Requests"
              value={
                currentData
                  .prayerRequests
                  .length
              }
              icon="☏"
              onClick={() =>
                goTo(
                  "Prayer Requests"
                )
              }
            />
          </div>

          <div className="admin-overview-grid">
            <div className="admin-panel">
              <div className="panel-header">
                <div>
                  <h2>
                    Quick Actions
                  </h2>

                  <p>
                    Common things you may
                    want to manage.
                  </p>
                </div>
              </div>

              <div className="quick-actions">
                <button
                  onClick={() =>
                    goTo("Sermons")
                  }
                >
                  <span>▶</span>
                  Manage Sermons
                </button>

                <button
                  onClick={() =>
                    goTo("Events")
                  }
                >
                  <span>▣</span>
                  Manage Events
                </button>

                <button
                  onClick={() =>
                    goTo("Gallery")
                  }
                >
                  <span>▧</span>
                  Manage Gallery
                </button>

                <button
                  onClick={() =>
                    goTo("Testimonies")
                  }
                >
                  <span>♥</span>
                  Review Testimonies
                </button>
              </div>
            </div>

            <div className="admin-panel">
              <div className="panel-header">
                <div>
                  <h2>
                    Recent Activity
                  </h2>

                  <p>
                    Website content at a
                    glance.
                  </p>
                </div>
              </div>

              <div className="activity-list">
                <div>
                  <span className="activity-dot"></span>

                  <p>
                    <strong>
                      {
                        currentData
                          .sermons
                          .length
                      }
                    </strong>{" "}
                    sermons available
                  </p>
                </div>

                <div>
                  <span className="activity-dot"></span>

                  <p>
                    <strong>
                      {
                        currentData
                          .events
                          .length
                      }
                    </strong>{" "}
                    events listed
                  </p>
                </div>

                <div>
                  <span className="activity-dot"></span>

                  <p>
                    <strong>
                      {
                        currentData
                          .testimonies
                          .length
                      }
                    </strong>{" "}
                    testimonies submitted
                  </p>
                </div>

                <div>
                  <span className="activity-dot"></span>

                  <p>
                    <strong>
                      {
                        currentData
                          .prayerRequests
                          .length
                      }
                    </strong>{" "}
                    prayer requests
                  </p>
                </div>
              </div>
            </div>
          </div>
        </>
      );
    };


  // =========================================================
  // GENERIC LIST
  // =========================================================

  const renderList = (
    title,
    key,
    columns
  ) => {
    const items =
      Array.isArray(data[key])
        ? data[key]
        : [];

    const canAdd = [
      "Sermons",
      "Events",
      "e-Books",
      "Gallery",
      "Testimonies",
      "Announcements",
      "Prayer Points",
    ].includes(title);

    return (
      <>
        <div className="admin-page-heading">
          <div>
            <span className="admin-label">
              CONTENT MANAGEMENT
            </span>

            <h1>{title}</h1>

            <p>
              Add, edit or remove{" "}
              {title.toLowerCase()}.
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          {title === "Sermons" && (
            <button
              type="button"
              className="admin-primary-btn"
              onClick={syncYouTube}
              disabled={syncing}
            >
              {syncing ? "Syncing..." : "Sync from YouTube"}
            </button>
          )}

          {canAdd && (
            <button
              className="admin-primary-btn"
              onClick={
                openAddForm
              }
            >
              + Add{" "}
              {title === "e-Books"
                ? "Book"
                : title ===
                  "Prayer Points"
                ? "Prayer Point"
                : title.slice(0, -1)}
            </button>
          )}
          </div>
        </div>

        {title === "Sermons" && syncMessage && (
          <p className="saved-message">{syncMessage}</p>
        )}

        <div className="admin-panel table-panel">
          {items.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                +
              </div>

              <h3>
                No{" "}
                {title.toLowerCase()}{" "}
                yet
              </h3>

              <p>
                Add your first item to
                get started.
              </p>

              {canAdd && (
                <button
                  className="admin-primary-btn"
                  onClick={
                    openAddForm
                  }
                >
                  Add New
                </button>
              )}
            </div>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    {columns.map(
                      (column) => (
                        <th
                          key={
                            column.key
                          }
                        >
                          {
                            column.label
                          }
                        </th>
                      )
                    )}

                    <th>
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {items.map(
                    (item) => (
                      <tr
                        key={
                          item.id
                        }
                      >
                        {columns.map(
                          (
                            column
                          ) => (
                            <td
                              key={
                                column.key
                              }
                            >
                              {column.render
                                ? column.render(
                                    item
                                  )
                                : item[
                                    column
                                      .key
                                  ] ||
                                  "—"}
                            </td>
                          )
                        )}

                        <td>
                          <div className="table-actions">
                            <button
                              className="edit-btn"
                              onClick={() =>
                                openEditForm(
                                  item
                                )
                              }
                            >
                              Edit
                            </button>

                            <button
                              className="delete-btn"
                              onClick={() =>
                                deleteItem(
                                  key,
                                  item.id
                                )
                              }
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </>
    );
  };


  // =========================================================
  // PRAYER REQUESTS
  // =========================================================

  const renderPrayerRequests =
    () => {
      const requests =
        Array.isArray(
          data.prayerRequests
        )
          ? data.prayerRequests
          : [];

      return (
        <>
          <div className="admin-page-heading">
            <div>
              <span className="admin-label">
                SUBMISSIONS
              </span>

              <h1>
                Prayer Requests
              </h1>

              <p>
                View prayer requests
                submitted by visitors.
              </p>
            </div>
          </div>

          <div className="admin-panel table-panel">
            {requests.length ===
            0 ? (
              <div className="empty-state">
                <div className="empty-icon">
                  ☏
                </div>

                <h3>
                  No prayer requests
                  yet
                </h3>

                <p>
                  Visitor prayer
                  requests will appear
                  here.
                </p>
              </div>
            ) : (
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>
                        Name
                      </th>

                      <th>
                        Email
                      </th>

                      <th>
                        Request
                      </th>

                      <th>
                        Date
                      </th>

                      <th>
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {requests.map(
                      (request) => (
                        <tr
                          key={
                            request.id
                          }
                        >
                          <td>
                            {
                              request.name
                            }
                          </td>

                          <td>
                            {
                              request.contact
                            }
                          </td>

                          <td>
                            {
                              request.message
                            }
                          </td>

                          <td>
                            {
                              fmtDate(request.date)
                            }
                          </td>

                          <td>
                            <button
                              className="delete-btn"
                              onClick={() =>
                                deleteItem(
                                  "prayerRequests",
                                  request.id
                                )
                              }
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      );
    };


  // =========================================================
  // CONTACT MESSAGES
  // =========================================================

  const renderContactMessages =
    () => {
      const messages =
        Array.isArray(
          data.contactMessages
        )
          ? data.contactMessages
          : [];

      return (
        <>
          <div className="admin-page-heading">
            <div>
              <span className="admin-label">
                SUBMISSIONS
              </span>

              <h1>
                Contact Messages
              </h1>

              <p>
                Messages submitted through
                the website contact form.
              </p>
            </div>
          </div>

          <div className="admin-panel table-panel">
            {messages.length ===
            0 ? (
              <div className="empty-state">
                <div className="empty-icon">
                  ✉
                </div>

                <h3>
                  No messages yet
                </h3>

                <p>
                  Visitor contact messages
                  will appear here.
                </p>
              </div>
            ) : (
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Subject</th>
                      <th>Message</th>
                      <th>Date</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {messages.map(
                      (message) => (
                        <tr
                          key={
                            message.id
                          }
                        >
                          <td>{message.name}</td>
                          <td>{message.email}</td>
                          <td>{message.subject || "—"}</td>
                          <td>{message.message}</td>
                          <td>{fmtDate(message.date)}</td>

                          <td>
                            <button
                              className="delete-btn"
                              onClick={() =>
                                deleteItem(
                                  "contactMessages",
                                  message.id
                                )
                              }
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      );
    };


  // =========================================================
  // GIVING
  // =========================================================

  const renderGiving = () => {
    const records =
      Array.isArray(
        data.giving
      )
        ? data.giving
        : [];

    return (
      <>
        <div className="admin-page-heading">
          <div>
            <span className="admin-label">
              SUBMISSIONS
            </span>

            <h1>
              Giving Records
            </h1>

            <p>
              View names and giving
              declarations submitted
              by visitors.
            </p>
          </div>
        </div>

        <div className="admin-panel table-panel">
          {records.length ===
          0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                ₦
              </div>

              <h3>
                No giving records
                yet
              </h3>

              <p>
                Visitor giving
                declarations will
                appear here.
              </p>
            </div>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>
                      Name
                    </th>

                    <th>
                      Type
                    </th>

                    <th>
                      Amount
                    </th>

                    <th>
                      Date
                    </th>

                    <th>
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {records.map(
                    (record) => (
                      <tr
                        key={
                          record.id
                        }
                      >
                        <td>
                          {
                            record.name
                          }
                        </td>

                        <td>
                          {
                            record.type
                          }
                        </td>

                        <td>
                          {record.amount ||
                            "Not specified"}
                        </td>

                        <td>
                          {
                            fmtDate(record.date)
                          }
                        </td>

                        <td>
                          <button
                            className="delete-btn"
                            onClick={() =>
                              deleteItem(
                                "giving",
                                record.id
                              )
                            }
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </>
    );
  };


  // =========================================================
  // CHURCH INFORMATION
  // =========================================================

  const renderChurchInfo =
    () => {
      return (
        <>
          <div className="admin-page-heading">
            <div>
              <span className="admin-label">
                SETTINGS
              </span>

              <h1>
                Church Information
              </h1>

              <p>
                Manage the basic
                information displayed
                on the website.
              </p>
            </div>
          </div>

          <div className="admin-panel form-panel">
            <div className="form-grid">
              <FormInput
                label="Church Name"
                name="churchName"
                value={
                  data.churchInfo
                    ?.churchName ||
                  ""
                }
                onChange={(e) =>
                  saveChurchInfoField("churchName", e.target.value)
                }
              />

              <FormInput
                label="Branch"
                name="branch"
                value={
                  data.churchInfo
                    ?.branch || ""
                }
                onChange={(e) =>
                  saveChurchInfoField("branch", e.target.value)
                }
              />

              <FormInput
                label="Address"
                name="address"
                value={
                  data.churchInfo
                    ?.address || ""
                }
                onChange={(e) =>
                  saveChurchInfoField("address", e.target.value)
                }
              />

              <FormInput
                label="Phone"
                name="phone"
                value={
                  data.churchInfo
                    ?.phone || ""
                }
                onChange={(e) =>
                  saveChurchInfoField("phone", e.target.value)
                }
              />

              <FormInput
                label="Email"
                name="email"
                value={
                  data.churchInfo
                    ?.email || ""
                }
                onChange={(e) =>
                  saveChurchInfoField("email", e.target.value)
                }
              />

              <FormInput
                label="Bank Name"
                name="bankName"
                value={data.churchInfo?.bankName || ""}
                onChange={(e) => saveChurchInfoField("bankName", e.target.value)}
              />

              <FormInput
                label="Account Name"
                name="accountName"
                value={data.churchInfo?.accountName || ""}
                onChange={(e) => saveChurchInfoField("accountName", e.target.value)}
              />

              <FormInput
                label="Account Number"
                name="accountNumber"
                value={data.churchInfo?.accountNumber || ""}
                onChange={(e) => saveChurchInfoField("accountNumber", e.target.value)}
              />

              <FormInput
                label="Facebook Link"
                name="facebookUrl"
                value={data.churchInfo?.facebookUrl || ""}
                onChange={(e) => saveChurchInfoField("facebookUrl", e.target.value)}
              />

              <FormInput
                label="YouTube Channel Link (footer + sermon sync)"
                name="youtubeUrl"
                value={data.churchInfo?.youtubeUrl || ""}
                onChange={(e) => saveChurchInfoField("youtubeUrl", e.target.value)}
              />

              <FormInput
                label="Instagram Link"
                name="instagramUrl"
                value={data.churchInfo?.instagramUrl || ""}
                onChange={(e) => saveChurchInfoField("instagramUrl", e.target.value)}
              />
            </div>

            <div className="saved-message">
              <button
                type="button"
                className="admin-primary-btn"
                onClick={saveChurchInfo}
              >
                Save Changes
              </button>{" "}
              {churchMessage}
            </div>
          </div>
        </>
      );
    };


  // =========================================================
  // ADMIN PROFILE
  // =========================================================

  const renderAdminProfile =
    () => {
      return (
        <>
          <div className="admin-page-heading">
            <div>
              <span className="admin-label">
                ADMIN SETTINGS
              </span>

              <h1>
                Admin Profile
              </h1>

              <p>
                Manage your
                administrator profile
                and account.
              </p>
            </div>
          </div>

          <div className="admin-overview-grid">
            <div className="admin-panel form-panel">
              <div className="panel-header">
                <div>
                  <h2>
                    Profile Information
                  </h2>

                  <p>
                    Update the name and
                    photo shown for the
                    administrator.
                  </p>
                </div>
              </div>

              <div className="profile-photo-section">
                <div className="large-admin-avatar">
                  {adminProfile.photo ? (
                    <img
                      src={
                        adminProfile.photo
                      }
                      alt={
                        adminProfile.name ||
                        "Admin"
                      }
                    />
                  ) : (
                    (
                      adminProfile.name ||
                      "A"
                    )
                      .charAt(0)
                      .toUpperCase()
                  )}
                </div>

                <label className="upload-photo-btn">
                  📷 Upload Photo

                  <input
                    type="file"
                    accept="image/*"
                    onChange={
                      handlePhotoUpload
                    }
                    hidden
                  />
                </label>
              </div>

              <div className="form-grid">
                <FormInput
                  label="Admin Name"
                  name="adminName"
                  value={
                    adminProfile.name
                  }
                  onChange={(e) =>
                    setAdminProfile({
                      ...adminProfile,
                      name:
                        e.target.value,
                    })
                  }
                />
              </div>

              <button
                className="admin-primary-btn"
                onClick={
                  saveAdminProfile
                }
              >
                💾 Save Profile
              </button>

              {profileMessage && (
                <div className="saved-message">
                  ✓ {profileMessage}
                </div>
              )}
            </div>

            <div className="admin-panel form-panel">
              <div className="panel-header">
                <div>
                  <h2>
                    Account Security
                  </h2>

                  <p>
                    Change the password
                    for the currently
                    signed-in admin.
                  </p>
                </div>
              </div>

              <div className="form-field">
                <label>
                  New Password
                </label>

                <input
                  type="password"
                  value={
                    newPassword
                  }
                  onChange={(e) =>
                    setNewPassword(
                      e.target.value
                    )
                  }
                  placeholder="Enter new password"
                />
              </div>

              <button
                className="admin-primary-btn"
                onClick={
                  changeAdminPassword
                }
              >
                🔐 Change Password
              </button>

              <button
                className="logout-admin-btn"
                onClick={
                  logoutAdmin
                }
              >
                🚪 Logout
              </button>
            </div>
          </div>
        </>
      );
    };


  // =========================================================
  // CONTENT ROUTER
  // =========================================================

  const renderContent = () => {
    if (
      activePage === "Overview"
    ) {
      return renderOverview();
    }

    if (
      activePage === "Sermons"
    ) {
      return renderList(
        "Sermons",
        "sermons",
        [
          {
            label: "Title",
            key: "title",
          },
          {
            label: "Preacher",
            key: "preacher",
          },
          {
            label: "Date",
            key: "date",
          },
          {
            label: "Source",
            key: "source",
            render: (item) =>
              item.source === "youtube" ? "YouTube" : "Added by you",
          },
          {
            label: "On website",
            key: "hidden",
            render: (item) => (item.hidden ? "Hidden" : "Shown"),
          },
        ]
      );
    }

    if (
      activePage === "Events"
    ) {
      return renderList(
        "Events",
        "events",
        [
          {
            label: "Event",
            key: "title",
          },
          {
            label: "Date",
            key: "date",
          },
          {
            label: "Time",
            key: "time",
          },
          {
            label: "Location",
            key: "location",
          },
        ]
      );
    }

    if (
      activePage === "e-Books"
    ) {
      return renderList(
        "e-Books",
        "books",
        [
          {
            label: "Book",
            key: "title",
          },
          {
            label: "Author",
            key: "author",
          },
          {
            label: "Read Link",
            key: "readLink",
            render: (item) =>
              item.readLink ? (
                <a
                  href={
                    safeUrl(item.readLink) || "#"
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  Open
                </a>
              ) : (
                "—"
              ),
          },
        ]
      );
    }

    if (
      activePage === "Gallery"
    ) {
      return renderList(
        "Gallery",
        "gallery",
        [
          {
            label: "Title",
            key: "title",
          },
          {
            label: "Image",
            key: "image",
            render: (item) =>
              item.image ? (
                <img
                  src={item.image}
                  alt={
                    item.title ||
                    "Gallery"
                  }
                  style={{
                    width: "70px",
                    height: "50px",
                    objectFit:
                      "cover",
                    borderRadius:
                      "8px",
                  }}
                />
              ) : (
                "No image"
              ),
          },
        ]
      );
    }

    if (
      activePage ===
      "Testimonies"
    ) {
      return renderList(
        "Testimonies",
        "testimonies",
        [
          {
            label: "Name",
            key: "name",
          },
          {
            label: "Title",
            key: "title",
          },
          {
            label: "Photo",
            key: "image",
            render: (item) =>
              item.image ? (
                <img
                  src={item.image}
                  alt={
                    item.name ||
                    "Testimony"
                  }
                  style={{
                    width: "50px",
                    height: "50px",
                    objectFit:
                      "cover",
                    borderRadius:
                      "50%",
                  }}
                />
              ) : (
                "—"
              ),
          },
          {
            label: "Status",
            key: "status",
            render: (item) => (
              <select
                className="status-select"
                value={
                  item.status ||
                  "Pending"
                }
                onChange={(e) =>
                  updateTestimonyStatus(
                    item.id,
                    e.target.value
                  )
                }
              >
                <option>
                  Pending
                </option>

                <option>
                  Approved
                </option>

                <option>
                  Rejected
                </option>
              </select>
            ),
          },
        ]
      );
    }

    if (
      activePage ===
      "Announcements"
    ) {
      return renderList(
        "Announcements",
        "announcements",
        [
          {
            label: "Title",
            key: "title",
          },
          {
            label: "Message",
            key: "message",
          },
          {
            label: "Status",
            key: "status",
            render: (item) => (
              <span className="status-badge green">
                {
                  item.status
                }
              </span>
            ),
          },
        ]
      );
    }
        if (activePage === "Home Slides") {
      return <HeroSlidesAdmin />;
    }

    if (activePage === "Site Content") {
      return <SiteContentAdmin />;
    }

    if (activePage === "Bank Accounts") {
      return <BankAccountsAdmin />;
    }

    if (
      activePage ===
      "Prayer Points"
    ) {
      return renderList(
        "Prayer Points",
        "prayerPoints",
        [
          {
            label: "Title",
            key: "title",
          },
          {
            label: "Prayer",
            key: "message",
          },
        ]
      );
    }

    if (
      activePage ===
      "Prayer Requests"
    ) {
      return renderPrayerRequests();
    }

    if (
      activePage ===
      "Contact Messages"
    ) {
      return renderContactMessages();
    }

    if (
      activePage ===
      "Giving Records"
    ) {
      return renderGiving();
    }

    if (
      activePage ===
      "Church Information"
    ) {
      return renderChurchInfo();
    }

    if (
      activePage ===
      "Admin Profile"
    ) {
      return renderAdminProfile();
    }

    return null;
  };


  // =========================================================
  // LOADING
  // =========================================================

  if (dataLoading) {
    return (
      <div className="admin-loading-screen">
        <div className="admin-loading-icon">
          ✝
        </div>

        <div className="admin-spinner"></div>

        <h2>
          Loading Admin Dashboard
        </h2>

        <p>
          Please wait...
        </p>
      </div>
    );
  }


  // =========================================================
  // MAIN RETURN
  // =========================================================

  return (
    <div className="admin-layout">

      {/* SIDEBAR */}

      <aside
        className={`admin-sidebar ${
          sidebarOpen
            ? "open"
            : ""
        }`}
      >
        <div className="admin-brand">
          <div className="admin-logo">
            {(data.churchInfo?.churchName || "Church")
              .split(" ")
              .map((word) => word[0])
              .join("")
              .slice(0, 3)
              .toUpperCase()}
          </div>

          <div>
            <strong>
              {data.churchInfo?.churchName || "Church"}
            </strong>

            <span>
              {data.churchInfo?.branch}
            </span>
          </div>
        </div>

        <div className="admin-menu-label">
          MAIN MENU
        </div>

        <nav className="admin-nav">
          {menuItems.map(
            (item) => (
              <button
                key={
                  item.name
                }
                className={
                  activePage ===
                  item.name
                    ? "active"
                    : ""
                }
                onClick={() =>
                  goTo(
                    item.name
                  )
                }
              >
                <span className="nav-icon">
                  {
                    item.icon
                  }
                </span>

                {
                  item.name
                }
              </button>
            )
          )}
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-user">
            <div className="admin-avatar">
              {adminProfile.photo ? (
                <img
                  src={
                    adminProfile.photo
                  }
                  alt={
                    adminProfile.name ||
                    "Admin"
                  }
                />
              ) : (
                (
                  adminProfile.name ||
                  "A"
                )
                  .charAt(0)
                  .toUpperCase()
              )}
            </div>

            <div>
              <strong>
                {
                  adminProfile.name ||
                  "Administrator"
                }
              </strong>

              <span>
                Website Manager
              </span>
            </div>
          </div>
        </div>
      </aside>


      {/* MAIN */}

      <div className="admin-main">

        <header className="admin-topbar">
          <button
            className="mobile-menu-btn"
            onClick={() =>
              setSidebarOpen(
                !sidebarOpen
              )
            }
          >
            ☰
          </button>

          <div>
            <strong>
              Church Administration
            </strong>

            <span>
              Website Content
              Management
            </span>
          </div>

          <div className="admin-top-actions">
            <span className="admin-online">
              <i></i>
              Online
            </span>

            <button
              className="view-site-btn"
              onClick={() =>
                (window.location.href =
                  "/")
              }
            >
              View Website
            </button>
          </div>
        </header>

        <main className="admin-content">
          {renderContent()}
        </main>
      </div>


      {/* =====================================================
          MODAL
      ===================================================== */}

      {showForm && (
        <div className="admin-modal-backdrop">

          <div className="admin-modal">

            <div className="modal-header">
              <div>
                <span className="admin-label">
                  {editingItem
                    ? "EDIT CONTENT"
                    : "ADD CONTENT"}
                </span>

                <h2>
                  {editingItem
                    ? "Edit"
                    : "Add"}{" "}
                  {activePage ===
                  "e-Books"
                    ? "e-Book"
                    : activePage}
                </h2>
              </div>

              <button
                className="close-modal"
                onClick={() =>
                  setShowForm(
                    false
                  )
                }
              >
                ×
              </button>
            </div>


            <div className="modal-form">

              {/* =================================================
                  SERMONS
              ================================================= */}

              {activePage ===
                "Sermons" && (
                <>
                  <FormInput
                    label="Sermon Title"
                    name="title"
                    value={
                      form.title
                    }
                    onChange={
                      handleChange
                    }
                  />

                  <FormInput
                    label="Preacher"
                    name="preacher"
                    value={
                      form.preacher
                    }
                    onChange={
                      handleChange
                    }
                  />

                  <FormInput
                    label="Date / Service"
                    name="date"
                    value={
                      form.date
                    }
                    onChange={
                      handleChange
                    }
                  />

                  <MediaUploader
                    label="Upload Sermon Cover Image (optional)"
                    accept="image/*"
                    folder="sermon-covers"
                    value={form.image || ""}
                    onChange={(url) => setForm({ ...form, image: url })}
                  />

                  <MediaUploader
                    label="Upload Sermon Video"
                    accept="video/*"
                    folder="sermons"
                    value={
                      form.video ||
                      ""
                    }
                    onChange={(
                      url
                    ) =>
                      setForm({
                        ...form,
                        video:
                          url,
                      })
                    }
                  />

                  <MediaUploader
                    label="Upload Sermon Audio (mp3, m4a, wav)"
                    accept="audio/*"
                    folder="sermon-audio"
                    value={
                      form.audio ||
                      ""
                    }
                    onChange={(
                      url
                    ) =>
                      setForm({
                        ...form,
                        audio:
                          url,
                      })
                    }
                  />

                  <FormInput
                    label="YouTube / Online Video Link"
                    name="link"
                    value={
                      form.link
                    }
                    onChange={
                      handleChange
                    }
                  />

                  <div className="form-field">
                    <label>
                      Type
                    </label>

                    <select
                      name="type"
                      value={
                        form.type ||
                        "Video"
                      }
                      onChange={
                        handleChange
                      }
                    >
                      <option value="Video">
                        Video
                      </option>

                      <option value="Audio">
                        Audio
                      </option>

                      <option value="Text">
                        Text
                      </option>
                    </select>
                  </div>

                  <div className="form-field">
                    <label>
                      Show on website
                    </label>

                    <select
                      name="hidden"
                      value={String(form.hidden === true || form.hidden === "true")}
                      onChange={handleChange}
                    >
                      <option value="false">Yes, show it</option>
                      <option value="true">No, hide it</option>
                    </select>
                  </div>
                </>
              )}


              {/* =================================================
                  EVENTS
              ================================================= */}

              {activePage ===
                "Events" && (
                <>
                  <MediaUploader
                    label="Upload Event Image"
                    accept="image/*"
                    folder="events"
                    value={
                      form.image ||
                      ""
                    }
                    onChange={(
                      url
                    ) =>
                      setForm({
                        ...form,
                        image:
                          url,
                      })
                    }
                  />

                  <FormInput
                    label="Event Title"
                    name="title"
                    value={
                      form.title
                    }
                    onChange={
                      handleChange
                    }
                  />

                  <FormInput
                    label="Date"
                    name="date"
                    value={
                      form.date
                    }
                    onChange={
                      handleChange
                    }
                  />

                  <FormInput
                    label="Time"
                    name="time"
                    value={
                      form.time
                    }
                    onChange={
                      handleChange
                    }
                  />

                  <FormInput
                    label="Location"
                    name="location"
                    value={
                      form.location
                    }
                    onChange={
                      handleChange
                    }
                  />

                  <FormTextarea
                    label="Description"
                    name="description"
                    value={
                      form.description
                    }
                    onChange={
                      handleChange
                    }
                  />
                </>
              )}


              {/* =================================================
                  E-BOOKS
              ================================================= */}

              {activePage ===
                "e-Books" && (
                <>
                  <FormInput
                    label="Book Title"
                    name="title"
                    value={
                      form.title
                    }
                    onChange={
                      handleChange
                    }
                  />

                  <FormInput
                    label="Author"
                    name="author"
                    value={
                      form.author
                    }
                    onChange={
                      handleChange
                    }
                  />

                  <MediaUploader
                    label="Upload Book Cover"
                    accept="image/*"
                    folder="book-covers"
                    value={
                      form.cover ||
                      ""
                    }
                    onChange={(
                      url
                    ) =>
                      setForm({
                        ...form,
                        cover:
                          url,
                      })
                    }
                  />

                  <MediaUploader
                    label="Upload e-Book PDF"
                    accept=".pdf,application/pdf"
                    folder="ebooks"
                    value={
                      form.file ||
                      ""
                    }
                    onChange={(
                      url
                    ) =>
                      setForm({
                        ...form,
                        file:
                          url,
                      })
                    }
                  />

                  <FormInput
                    label="Read Online Link"
                    name="readLink"
                    value={
                      form.readLink
                    }
                    onChange={
                      handleChange
                    }
                  />

                  <FormInput
                    label="Download Link"
                    name="downloadLink"
                    value={
                      form.downloadLink
                    }
                    onChange={
                      handleChange
                    }
                  />
                </>
              )}


              {/* =================================================
                  GALLERY
              ================================================= */}

              {activePage ===
                "Gallery" && (
                <>
                  <FormInput
                    label="Image Title"
                    name="title"
                    value={
                      form.title
                    }
                    onChange={
                      handleChange
                    }
                  />

                  <div className="form-field">
                    <label>Category</label>
                    <select
                      name="category"
                      value={form.category || "Events"}
                      onChange={handleChange}
                    >
                      <option>Worship</option>
                      <option>Fellowship</option>
                      <option>Events</option>
                    </select>
                  </div>

                  <MediaUploader
                    label="Upload Gallery Image"
                    accept="image/*"
                    folder="gallery"
                    value={
                      form.image ||
                      ""
                    }
                    onChange={(
                      url
                    ) =>
                      setForm({
                        ...form,
                        image:
                          url,
                      })
                    }
                  />
                </>
              )}


              {/* =================================================
                  TESTIMONIES
              ================================================= */}

              {activePage ===
                "Testimonies" && (
                <>
                  <FormInput
                    label="Name"
                    name="name"
                    value={
                      form.name
                    }
                    onChange={
                      handleChange
                    }
                  />

                  <FormInput
                    label="Testimony Title"
                    name="title"
                    value={
                      form.title
                    }
                    onChange={
                      handleChange
                    }
                  />

                  <FormTextarea
                    label="Testimony"
                    name="message"
                    value={
                      form.message
                    }
                    onChange={
                      handleChange
                    }
                  />

                  <MediaUploader
                    label="Upload Testimony Photo"
                    accept="image/*"
                    folder="testimonies"
                    value={
                      form.image ||
                      ""
                    }
                    onChange={(
                      url
                    ) =>
                      setForm({
                        ...form,
                        image:
                          url,
                      })
                    }
                  />

                  <div className="form-field">
                    <label>
                      Status
                    </label>

                    <select
                      name="status"
                      value={
                        form.status ||
                        "Pending"
                      }
                      onChange={
                        handleChange
                      }
                    >
                      <option>
                        Pending
                      </option>

                      <option>
                        Approved
                      </option>

                      <option>
                        Rejected
                      </option>
                    </select>
                  </div>
                </>
              )}


              {/* =================================================
                  ANNOUNCEMENTS
              ================================================= */}

              {activePage ===
                "Announcements" && (
                <>
                  <MediaUploader
                    label="Upload Announcement Image"
                    accept="image/*"
                    folder="announcements"
                    value={
                      form.image ||
                      ""
                    }
                    onChange={(
                      url
                    ) =>
                      setForm({
                        ...form,
                        image:
                          url,
                      })
                    }
                  />

                  <FormInput
                    label="Announcement Title"
                    name="title"
                    value={
                      form.title
                    }
                    onChange={
                      handleChange
                    }
                  />

                  <FormTextarea
                    label="Announcement"
                    name="message"
                    value={
                      form.message
                    }
                    onChange={
                      handleChange
                    }
                  />

                  <div className="form-field">
                    <label>
                      Status
                    </label>

                    <select
                      name="status"
                      value={
                        form.status ||
                        "Published"
                      }
                      onChange={
                        handleChange
                      }
                    >
                      <option>
                        Published
                      </option>

                      <option>
                        Draft
                      </option>
                    </select>
                  </div>
                </>
              )}


              {/* =================================================
                  PRAYER POINTS
              ================================================= */}

              {activePage ===
                "Prayer Points" && (
                <>
                  <FormInput
                    label="Prayer Point Title"
                    name="title"
                    value={
                      form.title
                    }
                    onChange={
                      handleChange
                    }
                  />

                  <FormTextarea
                    label="Prayer Point"
                    name="message"
                    value={
                      form.message
                    }
                    onChange={
                      handleChange
                    }
                  />
                </>
              )}


              {/* =================================================
                  MODAL BUTTONS
              ================================================= */}

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() =>
                    setShowForm(
                      false
                    )
                  }
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="admin-primary-btn"
                  onClick={
                    addOrUpdate
                  }
                >
                  {editingItem
                    ? "Save Changes"
                    : "Add Content"}
                </button>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}


// =========================================================
// STAT CARD
// =========================================================

function StatCard({
  title,
  value,
  icon,
  onClick,
}) {
  return (
    <button
      className="stat-card"
      onClick={onClick}
    >
      <div className="stat-icon">
        {icon}
      </div>

      <div className="stat-info">
        <span>
          {title}
        </span>

        <strong>
          {value}
        </strong>
      </div>

      <span className="stat-arrow">
        →
      </span>
    </button>
  );
}


// =========================================================
// INPUT
// =========================================================

function FormInput({
  label,
  name,
  value,
  onChange,
}) {
  return (
    <div className="form-field">
      <label>
        {label}
      </label>

      <input
        type="text"
        name={name}
        value={
          value || ""
        }
        onChange={onChange}
        placeholder={`Enter ${label.toLowerCase()}`}
      />
    </div>
  );
}


// =========================================================
// TEXTAREA
// =========================================================

function FormTextarea({
  label,
  name,
  value,
  onChange,
}) {
  return (
    <div className="form-field">
      <label>
        {label}
      </label>

      <textarea
        name={name}
        value={
          value || ""
        }
        onChange={onChange}
        rows="5"
        placeholder={`Enter ${label.toLowerCase()}`}
      />
    </div>
  );
}