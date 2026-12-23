import { useState } from "react";
import { FiSend } from "react-icons/fi";

import { submitPublic, isRateLimitError } from "../lib/db";
import useWebsiteData from "../hooks/useWebsiteData";
import { useSite } from "../hooks/useSiteContent";
import PageHero from "../components/PageHero";
import {
  isValidName,
  isNonEmpty,
  isHoneypotTripped,
  checkRateLimit,
} from "../utils/security";

import pastor from "../assets/images/pastor.webp";
import "./Prayer.css"

import "./SimplePages.css";

export default function Prayer() {
  const { t, img } = useSite();
  const { data: prayerPoints } = useWebsiteData("prayerPoints");
  const [form, setForm] = useState({ name: "", contact: "", message: "", company: "" });
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // Honeypot: real users never fill this hidden field.
    if (isHoneypotTripped(form.company)) {
      setStatus("sent");
      return;
    }

    if (!isValidName(form.name)) {
      setError("Please enter your name.");
      return;
    }

    if (!isNonEmpty(form.message, 3000)) {
      setError("Please share your prayer request.");
      return;
    }

    const { allowed, waitSeconds } = checkRateLimit("lfc_prayer_submit", {
      maxAttempts: 3,
      windowMs: 15 * 60 * 1000,
    });

    if (!allowed) {
      setError(`Please wait ${waitSeconds} seconds before submitting again.`);
      return;
    }

    setStatus("sending");

    try {
      await submitPublic("prayerRequests", {
        name: form.name,
        contact: form.contact,
        message: form.message,
      });

      setForm({ name: "", contact: "", message: "", company: "" });
      setStatus("sent");
    } catch (err) {
      console.error("PRAYER REQUEST ERROR:", err);
      setStatus("error");
      setError(
        isRateLimitError(err)
          ? "You have sent several requests already. Please try again in a few minutes."
          : "Something went wrong. Please try again."
      );
    }
  };

  return (
    <>
      <PageHero id="prayer" image={pastor} />

      <section className="section">
        <div className="container narrow">
          <div className="form-card pastor-card">
            <img src={img("prayer.pastor.image", pastor)} alt={t("prayer.pastor.name")} className="pastor-photo" />
            <div>
              <div className="eyebrow">{t("prayer.pastor.label")}</div>
              <h3>{t("prayer.pastor.name")}</h3>
              <p className="section-copy">{t("prayer.pastor.verse")}</p>
            </div>
          </div>
        </div>
      </section>

      {prayerPoints.length > 0 && (
        <section className="section">
          <div className="container narrow">
            <div className="form-card">
              <div className="eyebrow">Prayer Points</div>

              {prayerPoints.map((point) => (
                <div key={point.id}>
                  <h3>{point.title}</h3>
                  {point.message && <p className="section-copy">{point.message}</p>}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="container narrow">
          <div className="form-card">
            <div className="eyebrow">We Will Pray With You</div>

            <h2>Send a prayer request</h2>

            <p className="section-copy">
              Your request is sent securely and is only visible to the
              church admin team.
            </p>

            {status === "sent" ? (
              <p className="form-success">
                Thank you — your prayer request has been received. We will
                be praying with you.
              </p>
            ) : (
              <form onSubmit={handleSubmit}>
                <label>
                  Name
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    maxLength={150}
                    required
                  />
                </label>

                <label>
                  Email / Phone
                  <input
                    name="contact"
                    value={form.contact}
                    onChange={handleChange}
                    maxLength={200}
                  />
                </label>

                {/* Honeypot field — hidden from real users via CSS, not "type=hidden" */}
                <label className="hp-field" aria-hidden="true">
                  Company
                  <input
                    name="company"
                    value={form.company}
                    onChange={handleChange}
                    tabIndex={-1}
                    autoComplete="off"
                  />
                </label>

                <label>
                  Prayer Request
                  <textarea
                    name="message"
                    rows="8"
                    value={form.message}
                    onChange={handleChange}
                    maxLength={3000}
                    required
                  ></textarea>
                </label>

                {error && <p className="login-error">{error}</p>}

                <button
                  className="btn btn-primary"
                  type="submit"
                  disabled={status === "sending"}
                >
                  {status === "sending" ? "Sending..." : "Send Prayer Request"} <FiSend />
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}