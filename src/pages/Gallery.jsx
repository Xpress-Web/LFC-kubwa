
import { useEffect, useState } from "react";
import "./Gallery.css";
import useWebsiteData from "../hooks/useWebsiteData";
import { useChurch } from "../hooks/useChurchInfo";
import { useSite } from "../hooks/useSiteContent";
import { safeUrl } from "../utils/security";

import gallery1 from "../assets/images/gallery1.jpg";
import gallery2 from "../assets/images/gallery2.jpg";
import gallery3 from "../assets/images/gallery3.jpg";
import gallery4 from "../assets/images/gallery4.jpg";
import gallery5 from "../assets/images/gallery5.jpg";
import gallery6 from "../assets/images/gallery6.jpg";
import drama from "../assets/images/drama.jpg";

const defaultGallery = [
  {
    id: "default-1",
    image: gallery1,
    title: "Sunday Worship",
    category: "Worship",
  },
  {
    id: "default-2",
    image: gallery2,
    title: "Church Gathering",
    category: "Fellowship",
  },
  {
    id: "default-3",
    image: gallery3,
    title: "Praise & Worship",
    category: "Worship",
  },
  {
    id: "default-4",
    image: gallery4,
    title: "Church Community",
    category: "Fellowship",
  },
  {
    id: "default-5",
    image: gallery5,
    title: "Special Service",
    category: "Events",
  },
  {
    id: "default-6",
    image: gallery6,
    title: "Celebration",
    category: "Events",
  },
  {
    id: "default-7",
    image: drama,
    title: "Church Drama",
    category: "Events",
  },
];

function Gallery() {
  const [filter, setFilter] = useState("All");
  const [selectedImage, setSelectedImage] = useState(null);

  const church = useChurch();
  const { t, img } = useSite();
  const { data: uploadedGallery, loading } = useWebsiteData("gallery");

  /*
   * Photos the admin uploaded are shown first. The bundled photos are only
   * a starting point for a brand-new site and disappear as soon as the
   * admin uploads their own.
   */
  const galleryItems =
    uploadedGallery.length > 0
      ? uploadedGallery
          .filter((item) => safeUrl(item.image))
          .map((item) => ({
            ...item,
            image: safeUrl(item.image),
            title: item.title || "Church Moment",
            category: item.category || "Events",
          }))
      : defaultGallery;

  const categories = [
    "All",
    "Worship",
    "Fellowship",
    "Events",
  ];

  const filteredItems =
    filter === "All"
      ? galleryItems
      : galleryItems.filter(
          (item) => item.category === filter
        );

  /*
   * Lock body scroll while lightbox is open
   */
  useEffect(() => {
    if (selectedImage) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [selectedImage]);

  /*
   * Close lightbox with ESC
   */
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedImage(null);
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, []);

  return (
    <main className="gallery-page">

      {/* =====================================================
          HERO
      ===================================================== */}

      <section className="gallery-hero">

        <div className="gallery-hero-background">
          <img
            src={img("gallery.hero.image", gallery3)}
            alt={`${church.churchName} worship`}
          />

          <div className="gallery-hero-overlay"></div>
        </div>

        <div className="gallery-hero-content">

          <span className="gallery-eyebrow">
            {church.tagline}
          </span>

          <h1>
            {t("gallery.hero.title1")}
            <br />
            <strong>{t("gallery.hero.title2")}</strong>
          </h1>

          <p>
            {t("gallery.hero.text")}
          </p>

          <a
            href="#gallery"
            className="gallery-hero-btn"
          >
            Explore moments
            <span>↓</span>
          </a>

        </div>

        <div className="gallery-hero-count">
          <strong>
            {galleryItems.length}
          </strong>

          <span>
            Church moments
          </span>
        </div>

      </section>


      {/* =====================================================
          INTRO
      ===================================================== */}

      <section className="gallery-intro">

        <div className="gallery-intro-label">
          <span></span>
          OUR STORY
        </div>

        <div className="gallery-intro-content">

          <h2>
            More than
            <br />
            <em>photographs.</em>
          </h2>

          <p>
            Every image represents a moment —
            a service, a celebration, a testimony,
            a friendship, or simply people coming
            together in God's presence.
          </p>

        </div>

      </section>


      {/* =====================================================
          GALLERY
      ===================================================== */}

      <section
        className="gallery-section"
        id="gallery"
      >

        <div className="gallery-section-top">

          <div>
            <span className="gallery-label">
              CHURCH MOMENTS
            </span>

            <h2>
              See what
              <br />
              <span>God is doing.</span>
            </h2>
          </div>

          <p>
            Browse moments from worship,
            fellowship and special events
            at {church.fullName}.
          </p>

        </div>


        {/* FILTERS */}

        <div className="gallery-filters">

          {categories.map((category) => (
            <button
              key={category}
              className={
                filter === category
                  ? "active"
                  : ""
              }
              onClick={() =>
                setFilter(category)
              }
            >
              {category}
            </button>
          ))}

        </div>


        {/* LOADING */}

        {loading && (
          <div className="gallery-loading">

            <div className="gallery-loading-spinner"></div>

            <span>
              Loading church moments...
            </span>

          </div>
        )}


        {/* =================================================
            MODERN MASONRY GALLERY
        ================================================= */}

        {!loading && (
          <div className="modern-gallery-grid">

            {filteredItems.length === 0 ? (

              <div className="gallery-empty">

                <div className="gallery-empty-icon">
                  +
                </div>

                <h3>
                  No moments yet
                </h3>

                <p>
                  New images uploaded from
                  the church administration
                  dashboard will appear here.
                </p>

              </div>

            ) : (

              filteredItems.map(
                (item, index) => (

                  <article
                    key={item.id || "gallery-" + index}
                    onClick={() =>
                      setSelectedImage(item)
                    }
                  >

                    <div className="modern-gallery-image">

                      <img
                        src={item.image}
                        alt={
                          item.title ||
                          "Church moment"
                        }
                        loading="lazy"
                        onError={(event) => {
                          console.error(
                            "Gallery image failed:",
                            item.image
                          );

                          event.currentTarget.style.opacity =
                            "0";
                        }}
                      />

                    </div>


                    <div className="modern-gallery-overlay">

                      <div className="modern-gallery-info">

                        <span>
                          {item.category ||
                            "Church Moments"}
                        </span>

                        <h3>
                          {item.title ||
                            "Church Moment"}
                        </h3>

                      </div>

                      <div className="gallery-open-icon">
                        ↗
                      </div>

                    </div>

                    <div className="gallery-card-number">
                      {String(index + 1).padStart(
                        2,
                        "0"
                      )}
                    </div>

                  </article>

                )
              )

            )}

          </div>
        )}

      </section>


      {/* =====================================================
          STATEMENT
      ===================================================== */}

      <section className="gallery-statement">

        <div className="gallery-statement-line"></div>

        <span>
          ONE CHURCH. MANY STORIES.
        </span>

        <h2>
          We don't just
          <br />
          <strong>capture moments.</strong>
          <br />
          We celebrate them.
        </h2>

      </section>


      {/* =====================================================
          LIGHTBOX
      ===================================================== */}

      {selectedImage && (

        <div
          className="gallery-lightbox"
          onClick={() =>
            setSelectedImage(null)
          }
        >

          <button
            className="lightbox-close"
            type="button"
            onClick={() =>
              setSelectedImage(null)
            }
          >
            ×
          </button>


          <div
            className="lightbox-content"
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            <div className="lightbox-image-wrap">

              <img
                src={selectedImage.image}
                alt={
                  selectedImage.title ||
                  "Church moment"
                }
              />

            </div>


            <div className="lightbox-info">

              <span>
                {selectedImage.category ||
                  "Church Moments"}
              </span>

              <h3>
                {selectedImage.title ||
                  "Church Moment"}
              </h3>

            </div>

          </div>

        </div>

      )}

    </main>
  );
}

export default Gallery;
