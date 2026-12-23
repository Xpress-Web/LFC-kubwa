// 
import { useState } from "react";
import "./Testimonies.css";
import useWebsiteData from "../hooks/useWebsiteData";
import { useSite } from "../hooks/useSiteContent";
import { safeUrl } from "../utils/security";
import testimonyBanner from "../assets/images/testimony-banner.jpg";
const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date
        .toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
        .toUpperCase();
};

const preview = (text) =>
  text.length > 170 ? `${text.slice(0, 170).trimEnd()}...` : text;

function Testimonies() {
  const [selectedTestimony, setSelectedTestimony] = useState(null);
  const { t, img } = useSite();

  // Only testimonies the admin marked "Approved" are ever sent to the public
  // (enforced by the database's Row Level Security, not just by this page).
  const { data: rows, loading, error } = useWebsiteData("testimonies");

  const testimonies = rows
    .filter((item) => item.title || item.message)
    .map((item) => {
      const message = item.message || "";
      return {
        ...item,
        date: formatDate(item.createdAt),
        text: preview(message),
        fullText: message,
      };
    });

  return (
    <main className="testimonies-page">

      {/* HERO */}
      {/* HERO */}
<section
 
  className="testimony-banner"
  style={{
    backgroundImage: `url(${img("testimonies.hero.image", testimonyBanner)})`,
    backgroundSize: "cover",
    backgroundPosition: "center",
    backgroundRepeat: "no-repeat",
  }}
>

  <div className="banner-overlay"></div>

  <div className="banner-content">
    <span>{t("testimonies.hero.label")}</span>
    <h1>{t("testimonies.hero.title")}</h1>
    <p>{t("testimonies.hero.text")}</p>
  </div>
</section>

      {/* CONTENT */}
      <section className="testimony-content">

        <div className="testimony-heading">

          <span className="testimony-label">
            GOD IS STILL DOING GREAT THINGS
          </span>

          <h2>
            Featured Testimonies
          </h2>

          <p>
            "...the testimony of Jesus is the spirit
            of prophecy." — Revelation 19:10
          </p>

        </div>

        {/* LOADING */}
        {loading && (
          <div className="testimony-loading">
            <div className="testimony-spinner"></div>

            <span>
              Loading testimonies...
            </span>
          </div>
        )}

        {/* ERROR */}
        {error && (
          <div className="testimony-error">
            Unable to load testimonies right now. Please refresh in a moment.
          </div>
        )}

        {/* TESTIMONIES */}
        <div className="testimony-list">

          {testimonies.length === 0 ? (
            <div className="testimony-empty">

              <h3>
                No testimonies yet
              </h3>

              <p>
                Testimonies added from the admin
                dashboard will appear here.
              </p>

            </div>
          ) : (

            testimonies.map((testimony, index) => (

              <article
                className="testimony-item"
                key={
                  testimony.id ||
                  `testimony-${index}`
                }
              >

                {/* IMAGE */}
                <div className="testimony-image">

                  {safeUrl(testimony.image) ? (

                    <img
                      src={safeUrl(testimony.image)}
                      alt={
                        testimony.title ||
                        "Church testimony"
                      }
                      onError={(e) => {
                        e.currentTarget.style.display =
                          "none";

                        e.currentTarget.parentElement.classList.add(
                          "image-placeholder"
                        );
                      }}
                    />

                  ) : (

                    <div className="placeholder-content">
                      <span>TESTI</span>
                      <span>MONIES</span>
                    </div>

                  )}

                  <div className="testimony-image-overlay">
                    <span>+</span>
                  </div>

                </div>

                {/* CONTENT */}
                <div className="testimony-info">

                  <div className="testimony-date">
                    {testimony.date}
                  </div>

                  <h3>
                    {testimony.title}
                  </h3>

                  <p>
                    {testimony.text}
                  </p>

                  <button
                    type="button"
                    className="read-more"
                    onClick={() =>
                      setSelectedTestimony(
                        testimony
                      )
                    }
                  >
                    Read more
                    <span>→</span>
                  </button>

                </div>

              </article>

            ))
          )}

        </div>

      </section>

      {/* READ MORE MODAL */}
      {selectedTestimony && (

        <div
          className="testimony-modal"
          onClick={() =>
            setSelectedTestimony(null)
          }
        >

          <div
            className="testimony-modal-content"
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            <button
              type="button"
              className="testimony-modal-close"
              onClick={() =>
                setSelectedTestimony(null)
              }
            >
              ×
            </button>

            {safeUrl(selectedTestimony.image) && (

              <div className="modal-image">

                <img
                  src={safeUrl(selectedTestimony.image)}
                  alt={
                    selectedTestimony.title
                  }
                />

              </div>

            )}

            <div className="modal-body">

              <span className="modal-date">
                {selectedTestimony.date}
              </span>

              <h2>
                {selectedTestimony.title}
              </h2>

              {selectedTestimony.name && (
                <p className="modal-date">
                  — {selectedTestimony.name}
                </p>
              )}

              <div className="testimony-full-text">

                {(selectedTestimony.fullText ||
                  "Thank God for this testimony.")
                  .split("\n")
                  .map(
                    (paragraph, index) => (
                      <p key={index}>
                        {paragraph}
                      </p>
                    )
                  )}

              </div>

            </div>

          </div>

        </div>

      )}

    </main>
  );
}

export default Testimonies
