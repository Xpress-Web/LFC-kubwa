import { useCallback, useEffect, useState } from "react";

import { fetchAll, saveItem, deleteItem } from "../lib/db";
import { clearWebsiteDataCache } from "../hooks/useWebsiteData";

const empty = (next) => ({ title: "", bankName: "", accountNumber: "", position: String(next) });

export default function BankAccountsAdmin() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    try {
      setRows(await fetchAll("bankAccounts"));
    } catch (error) {
      console.error("BANK LOAD ERROR:", error);
      setMessage("Could not load the accounts. Check your internet and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const next = rows.reduce((max, r) => Math.max(max, Number(r.position) || 0), 0) + 1;

  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const save = async () => {
    const number = String(form.accountNumber || "").replace(/\s+/g, "");

    if (!String(form.title || "").trim()) {
      alert("Please enter what this account is for, e.g. Tithe & Offering.");
      return;
    }

    if (!/^[0-9]{6,20}$/.test(number)) {
      alert("The account number must be digits only (6 to 20 numbers).");
      return;
    }

    setSaving(true);

    try {
      await saveItem("bankAccounts", {
        ...form,
        accountNumber: number,
        ...(editingId ? { id: editingId } : {}),
      });
      clearWebsiteDataCache();
      await load();
      setForm(null);
      setEditingId(null);
      setMessage("Saved. The Give Online page is updated.");
    } catch (error) {
      console.error("BANK SAVE ERROR:", error);
      alert("Could not save this account. Check your internet and try again.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row) => {
    if (!window.confirm(`Delete "${row.title}"?`)) return;

    try {
      await deleteItem("bankAccounts", row.id);
      clearWebsiteDataCache();
      setRows((list) => list.filter((r) => r.id !== row.id));
      setMessage("Account deleted.");
    } catch (error) {
      console.error("BANK DELETE ERROR:", error);
      alert("Could not delete this account. Try again.");
    }
  };

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span className="admin-label">GIVING</span>
          <h1>Bank Accounts</h1>
          <p>
            The accounts shown on the Give Online page, one card each (for
            example General Offering, Tithe, Thanksgiving Offering, Shiloh
            Sacrifice).
          </p>
        </div>

        <button
          type="button"
          className="admin-primary-btn"
          onClick={() => {
            setEditingId(null);
            setForm(empty(next));
            setMessage("");
          }}
        >
          + Add Account
        </button>
      </div>

      {message && <p className="saved-message">{message}</p>}

      <div className="admin-panel table-panel">
        {loading ? (
          <p style={{ padding: 20 }}>Loading...</p>
        ) : rows.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">₦</div>
            <h3>No accounts yet</h3>
            <p>Add your first account. It will appear on the Give Online page.</p>
          </div>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Name</th>
                  <th>Bank</th>
                  <th>Account number</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.position}</td>
                    <td>{row.title}</td>
                    <td>{row.bankName || "—"}</td>
                    <td>{row.accountNumber}</td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="edit-btn"
                          onClick={() => {
                            setEditingId(row.id);
                            setForm({ ...row, position: String(row.position ?? "") });
                            setMessage("");
                          }}
                        >
                          Edit
                        </button>
                        <button type="button" className="delete-btn" onClick={() => remove(row)}>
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
                <span className="admin-label">{editingId ? "EDIT ACCOUNT" : "ADD ACCOUNT"}</span>
                <h2>{editingId ? "Edit Account" : "Add Account"}</h2>
              </div>
              <button type="button" className="close-modal" onClick={() => setForm(null)}>
                ×
              </button>
            </div>

            <div className="form-field">
              <label>What is this account for?</label>
              <input name="title" type="text" value={form.title} onChange={change} placeholder="e.g. Tithe" />
            </div>

            <div className="form-field">
              <label>Bank name</label>
              <input name="bankName" type="text" value={form.bankName} onChange={change} placeholder="e.g. Zenith Bank" />
            </div>

            <div className="form-field">
              <label>Account number</label>
              <input name="accountNumber" type="text" inputMode="numeric" value={form.accountNumber} onChange={change} />
            </div>

            <div className="form-field">
              <label>Order (1 shows first)</label>
              <input name="position" type="text" value={form.position} onChange={change} />
            </div>

            <div className="modal-actions">
              <button type="button" className="cancel-btn" onClick={() => setForm(null)}>
                Cancel
              </button>
              <button type="button" className="admin-primary-btn" onClick={save} disabled={saving}>
                {saving ? "Saving..." : editingId ? "Save Changes" : "Add Account"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
