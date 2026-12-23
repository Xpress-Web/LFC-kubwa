import { useState } from "react";
import { FiMapPin, FiPhone, FiMail, FiClock, FiSend } from "react-icons/fi";

import { submitPublic, isRateLimitError } from "../lib/db";
import { useChurch } from "../hooks/useChurchInfo";
import { useSite, Lines } from "../hooks/useSiteContent";
import {
  isValidName,
  isValidEmail,
  isNonEmpty,
  isHoneypotTripped,
  checkRateLimit,
} from "../utils/security";

import "./Contact.css";

export default function Contact() {
  const church = useChurch();
  const { t, img } = useSite();
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
    company: "",
  });
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (isHoneypotTripped(form.company)) {
      setStatus("sent");
      return;
    }

    if (!isValidName(form.name)) {
      setError("Please enter your full name.");
      return;
    }

    if (!isValidEmail(form.email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!isNonEmpty(form.message, 3000)) {
      setError("Please enter a message.");
      return;
    }

    const { allowed, waitSeconds } = checkRateLimit("lfc_contact_submit", {
      maxAttempts: 5,
      windowMs: 15 * 60 * 1000,
    });

    if (!allowed) {
      setError(`Please wait ${waitSeconds} seconds before submitting again.`);
      return;
    }

    setStatus("sending");

    try {
      await submitPublic("contactMessages", {
        name: form.name,
        email: form.email,
        subject: form.subject,
        message: form.message,
      });

      setForm({ name: "", email: "", subject: "", message: "", company: "" });
      setStatus("sent");
    } catch (err) {
      console.error("CONTACT MESSAGE ERROR:", err);
      setStatus("error");
      setError(
        isRateLimitError(err)
          ? "You have sent several messages already. Please try again in a few minutes."
          : "Something went wrong. Please try again."
      );
    }
  };

  return (
    <div className="contact-page">

      {/* HERO */}
      <section
        className="contact-hero"
        style={
          img("contact.hero.image", "")
            ? { backgroundImage: `url(${img("contact.hero.image", "")})` }
            : undefined
        }
      >
        <div className="contact-hero-overlay"></div>

        <div className="contact-hero-content">
          <span>{church.tagline}</span>
          <h1>{t("contact.hero.title")}</h1>
          <p>{t("contact.hero.text")}</p>
        </div>
      </section>


      {/* CONTACT SECTION */}
      <section className="contact-section">

        <div className="contact-intro">
          <span className="contact-label">GET IN TOUCH</span>

          <h2>
            We're here to <span>connect with you.</span>
          </h2>

          <p>
            Whether you have a question, need prayer, want to visit us,
            or simply want to learn more about {church.churchName}{church.branch ? `, ${church.branch}` : ""},
            our team is ready to hear from you.
          </p>
        </div>


        <div className="contact-layout">

          {/* LEFT SIDE */}
          <div className="contact-details">

            <div className="contact-card">
              <div className="contact-icon">
                <FiMapPin />
              </div>

              <div>
                <small>OUR LOCATION</small>
                <h3>{church.tagline}</h3>
                <p>{church.address}</p>
              </div>
            </div>


            <div className="contact-card">
              <div className="contact-icon">
                <FiPhone />
              </div>

              <div>
                <small>PHONE</small>
                <h3>Church Office</h3>
                <p>{church.phone}</p>
              </div>
            </div>


            <div className="contact-card">
              <div className="contact-icon">
                <FiMail />
              </div>

              <div>
                <small>EMAIL</small>
                <h3>Church Email</h3>
                <p>{church.email}</p>
              </div>
            </div>


            <div className="contact-card">
              <div className="contact-icon">
                <FiClock />
              </div>

              <div>
                <small>SERVICE TIMES</small>
                <h3>{t("contact.service.title")}</h3>
                <p>
                  <Lines text={t("contact.service.times")} />
                </p>
              </div>
            </div>

          </div>


          {/* FORM */}
          <div className="contact-form-box">

            <div className="form-heading">
              <span>MESSAGE US</span>
              <h2>Send us a message</h2>
              <p>
                Fill in the form below and our ministry team will get
                back to you.
              </p>
            </div>

            {status === "sent" ? (
              <p className="form-success">
                Thank you — your message has been received. We'll be in touch soon.
              </p>
            ) : (
              <form onSubmit={handleSubmit}>

                <div className="form-row">

                  <div className="form-group">
                    <label>Full Name</label>
                    <input
                      type="text"
                      name="name"
                      placeholder="Enter your full name"
                      value={form.name}
                      onChange={handleChange}
                      maxLength={150}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Email Address</label>
                    <input
                      type="email"
                      name="email"
                      placeholder="Enter your email"
                      value={form.email}
                      onChange={handleChange}
                      maxLength={200}
                      required
                    />
                  </div>

                </div>


                <div className="form-group">
                  <label>Subject</label>
                  <input
                    type="text"
                    name="subject"
                    placeholder="What would you like to talk about?"
                    value={form.subject}
                    onChange={handleChange}
                    maxLength={200}
                  />
                </div>


                <div className="form-group">
                  <label>Message</label>
                  <textarea
                    name="message"
                    rows="6"
                    placeholder="Write your message here..."
                    value={form.message}
                    onChange={handleChange}
                    maxLength={3000}
                    required
                  ></textarea>
                </div>

                {/* Honeypot — hidden from real users */}
                <div className="form-group hp-field" aria-hidden="true">
                  <label>Company</label>
                  <input
                    name="company"
                    value={form.company}
                    onChange={handleChange}
                    tabIndex={-1}
                    autoComplete="off"
                  />
                </div>

                {error && <p className="login-error">{error}</p>}

                <button type="submit" className="contact-submit" disabled={status === "sending"}>
                  {status === "sending" ? "Sending..." : "Send Message"}
                  <FiSend />
                </button>

              </form>
            )}

          </div>

        </div>

      </section>


      {/* LOCATION STRIP */}
      <section className="contact-location">

        <div>
          <span>VISIT US</span>
          <h2>{church.tagline}</h2>
          <p>{church.address}</p>
        </div>

          <a
              className="location-badge"
              href={church.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              >
         <FiMapPin />
         <span>Get Directions</span>
        </a>

      </section>

    </div>
  );
}
