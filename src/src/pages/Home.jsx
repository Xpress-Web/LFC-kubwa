import { Link } from "react-router-dom";
import { safeUrl, audioMimeFromUrl } from "../utils/security";
import useWebsiteData from "../hooks/useWebsiteData";
import { useChurch } from  "../hooks/useChurchInfo";
import { useSite, Lines } from "../hooks/useSiteContent";
import HeroCarousel from "../components/HeroCarousel";
import YouTubePlayer from "../components/YouTubePlayer";
import { sermonYoutubeId } from "../lib/youtube";
import {
  FiArrowRight,
  FiPlay,
  FiHeart,
  FiBookOpen,
  FiClock,
  FiMapPin,
} from "react-icons/fi";

import SectionTitle from "../components/SectionTitle";
import "./Home.css";

import about from "../assets/images/about.jpg";
import sermon1 from "../assets/images/sermon1.jpg";

import event1 from "../assets/images/event-sunday.jpg";
import event2 from "../assets/images/event-communion.jpg";

import gallery1 from "../assets/images/gallery1.jpg";
import gallery2 from "../assets/images/gallery2.jpg";
import gallery3 from "../assets/images/gallery3.jpg";
import gallery4 from "../assets/images/gallery4.jpg";

export default function Home() {
  const church = useChurch();
  const { t, img } = useSite();

  // Everything below comes from the database (newest first), so whatever
  // the admin adds appears here automatically.
  const { data: dbSermons } = useWebsiteData("sermons");
  const { data: dbAnnouncements } = useWebsiteData("announcements");
  const { data: dbEvents } = useWebsiteData("events");
  const { data: dbGallery } = useWebsiteData("gallery");
  const { data: dbSlides } = useWebsiteData("heroSlides");

  const heroSlides =
    dbSlides.length > 0
      ? dbSlides
      : [
          {
            id: "welcome",
            title: church.churchName ? `Welcome to ${church.churchName}` : "Welcome",
            text: church.branch || "",
            buttonLabel: "About Us",
            buttonLink: "/about",
          },
        ];

  const sermons = dbSermons.slice(0, 3);
  const announcements = dbAnnouncements.slice(0, 3);
  const weeklyEvents = dbEvents.slice(0, 4);
  const featuredEvents = dbEvents.slice(0, 2);
  const eventFallbacks = [event1, event2];

  const homeGallery =
    dbGallery.filter((item) => safeUrl(item.image)).slice(0, 4).length > 0
      ? dbGallery
          .filter((item) => safeUrl(item.image))
          .slice(0, 4)
          .map((item) => ({ src: safeUrl(item.image), alt: item.title || "Church moment" }))
      : [
          { src: gallery1, alt: "Church worship" },
          { src: gallery2, alt: "Church fellowship" },
          { src: gallery3, alt: "Church service" },
          { src: gallery4, alt: "Church members" },
        ];

  return (
    <div className="home-page">

      {/* =====================================================
          HERO
      ====================================================== */}

      
        <HeroCarousel slides={heroSlides} />



      {/* =====================================================
          WELCOME
      ====================================================== */}

      <section className="welcome-strip">

        <div className="container welcome-grid">

          <div>
            <span className="welcome-label">
              {t("home.welcome.label")}
            </span>

            <h2>
              {t("home.welcome.title")}
            </h2>
          </div>

          <p>
            {t("home.welcome.text")}
          </p>

          <Link to="/contact" className="text-link">
            {t("home.welcome.button")}
            <FiArrowRight />
          </Link>

        </div>

      </section>


      {/* =====================================================
          ABOUT / WHO WE ARE
      ====================================================== */}

      <section className="section">

        <div className="container about-home">

          <div className="about-image-wrap">
            <img
              src={img("home.who.image", about)}
              alt={`${church.churchName} worship service`}
            />

            <div className="about-badge">
              <strong>Faith</strong>
              <span>Word • Prayer • Worship</span>
            </div>
          </div>

          <div className="about-content">

            <div className="eyebrow">
              {t("home.who.label")}
            </div>

            <h2 className="section-title">
              {t("home.who.title")}
            </h2>

            <p className="section-copy">
              {t("home.who.text1")}
            </p>

            <p className="section-copy">
              {t("home.who.text2")}
            </p>

            <div className="mini-stats">

              {[1, 2, 3].map((n) => (
                <div key={n}>
                  <strong>{t(`home.stat${n}.value`)}</strong>
                  <span>{t(`home.stat${n}.label`)}</span>
                </div>
              ))}

            </div>

            <Link to="/about" className="btn btn-dark">
              Discover Our Church
              <FiArrowRight />
            </Link>

          </div>

        </div>

      </section>


      {/* =====================================================
          SERVICE TIMES
      ====================================================== */}

      <section className="service-times">

        <div className="container">

          <div className="service-heading">

            <div>
              <span className="eyebrow">
                JOIN US THIS WEEK
              </span>

              <h2>
                There is always a place
                <br />
                to connect.
              </h2>
            </div>

            <p>
              Come worship, pray and grow with us.
              We look forward to welcoming you.
            </p>

          </div>


          <div className="service-grid">

            {weeklyEvents.length === 0 && (
              <p className="section-copy">
                Service times will be shown here soon.
              </p>
            )}

            {weeklyEvents.map((event, index) => (
              <div
                className={`service-card${index === 0 ? " featured" : ""}`}
                key={event.id}
              >
                <span>{event.date || "Church Event"}</span>

                <h3>{event.title}</h3>

                {event.time && (
                  <p>
                    <FiClock />
                    {event.time}
                  </p>
                )}
              </div>
            ))}

          </div>


          <div className="service-bottom">

            <FiMapPin />

            <span>
              {church.address}
            </span>

            <Link to="/contact">
              Get Directions
              <FiArrowRight />
            </Link>

          </div>

        </div>

      </section>


      {/* =====================================================
          SERMONS
      ====================================================== */}

      {announcements.length > 0 && (
        <section className="section">
          <div className="container">
            <SectionTitle
              eyebrow="ANNOUNCEMENTS"
              title="Latest Announcements"
              text="Stay up to date with what is happening in church."
            />
            <div className="sermon-grid">
              {announcements.map((a) => (
                <article className="audio-row" key={a.id}>
                  {safeUrl(a.image) && <img src={safeUrl(a.image)} alt={a.title || "Announcement"} />}
                  <div className="audio-info">
                    <h3>{a.title}</h3>
                    <p>{a.message}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section dark-section">

        <div className="container">

          <SectionTitle
            eyebrow="LISTEN & GROW"
            title="Latest Messages"
            text="Grow in faith through God's Word and inspiring messages."
            link="View all sermons"
            href="/sermons"
          />

          <div className="sermon-grid">

            {sermons.length === 0 && (
              <p className="section-copy">
                New messages will be posted here soon.
              </p>
            )}

            {sermons.map((sermon) => (
  <article
    className="audio-row"
    key={sermon.id}
  >
    <img
      src={sermon.image || sermon1}
      alt={sermon.title}
    />

    <div className="audio-info">
      <small>
        Sermon • {sermon.preacher || church.churchName}
      </small>

      <h3>{sermon.title}</h3>

      <p>
        {sermon.date || "Church Service"}
      </p>

      {sermonYoutubeId(sermon) && (
        <YouTubePlayer videoId={sermonYoutubeId(sermon)} title={sermon.title} />
      )}

      {safeUrl(sermon.video) && (
        <video
          controls
          preload="metadata"
          className="sermon-video"
          src={safeUrl(sermon.video)}
        />
      )}

      {safeUrl(sermon.audio) && (
        <audio controls preload="none" style={{ width: "100%" }}>
          <source
            src={safeUrl(sermon.audio)}
            type={audioMimeFromUrl(sermon.audio)}
          />
        </audio>
      )}

      {safeUrl(sermon.link) && (
        <a
          href={safeUrl(sermon.link)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-dark"
        >
          {sermonYoutubeId(sermon) ? "Watch on YouTube" : "Watch Sermon"}
        </a>
      )}
    </div>
  </article>
))}
          </div>

        </div>

      </section>


      {/* =====================================================
          EVENTS
      ====================================================== */}

      <section className="section">

        <div className="container">

          <SectionTitle
            eyebrow="WHAT'S HAPPENING"
            title="Upcoming Events"
            text="Stay connected with what is happening around the church."
            link="See all events"
            href="/events"
          />

          <div className="event-grid">

            {featuredEvents.length === 0 && (
              <p className="section-copy">
                Upcoming events will be shown here soon.
              </p>
            )}

            {featuredEvents.map((event, index) => (
              <article className="feature-event" key={event.id}>

                <img
                  src={safeUrl(event.image) || eventFallbacks[index % 2]}
                  alt={event.title}
                />

                <div>

                  <span>{event.date || "Church Event"}</span>

                  <h3>{event.title}</h3>

                  {event.time && (
                    <p>
                      <FiClock />
                      {event.time}
                    </p>
                  )}

                  <Link to="/events">
                    Event Details
                    <FiArrowRight />
                  </Link>

                </div>

              </article>
            ))}

          </div>

        </div>

      </section>


      {/* =====================================================
          TESTIMONY
      ====================================================== */}

      <section className="testimony-section">

        <div className="container">

          <div className="testimony-inner">

            <span className="eyebrow">
              TESTIMONIES
            </span>

            <div className="quote-mark">
              “
            </div>

            <h2>
              See what God is doing
              <br />
              in people's lives.
            </h2>

            <p>
              Read stories of faith, answered prayers and
              God's faithfulness from our church family.
            </p>

            <Link
              to="/testimonies"
              className="btn btn-dark"
            >
              Read Testimonies
              <FiArrowRight />
            </Link>

          </div>

        </div>

      </section>


      {/* =====================================================
          GALLERY
      ====================================================== */}

      <section className="section gallery-section">

        <div className="container">

          <SectionTitle
            eyebrow="CHURCH LIFE"
            title={`Life at ${church.churchName}`}
            text="Moments from worship, fellowship and the life of our church family."
          />

          <div className="home-gallery">

            {homeGallery.map((photo, index) => (
              <img key={index} src={photo.src} alt={photo.alt} loading="lazy" />
            ))}

          </div>

          <div className="center">

            <Link
              className="btn btn-dark"
              to="/gallery"
            >
              Explore Gallery
              <FiArrowRight />
            </Link>

          </div>

        </div>

      </section>


      {/* =====================================================
          RESOURCES
      ====================================================== */}

      <section className="resource-band">

        <div className="container resource-grid">

          <div>

            <div className="eyebrow">
              GROW BEYOND SUNDAY
            </div>

            <h2>
              Resources to help
              <br />
              you keep growing.
            </h2>

            <p>
              Explore messages, books and prayer resources
              designed to help you stay connected to God's
              Word throughout the week.
            </p>

          </div>


          <div className="resource-links">

            <Link to="/books">

              <FiBookOpen />

              <span>
                <b>e-Book Library</b>
                <small>
                  Read and download books
                </small>
              </span>

              <FiArrowRight />

            </Link>


            <Link to="/prayer">

              <FiHeart />

              <span>
                <b>Prayer Request</b>
                <small>
                  Let us agree with you in prayer
                </small>
              </span>

              <FiArrowRight />

            </Link>


            <Link to="/giving">

              <span className="give-icon">
                ₦
              </span>

              <span>
                <b>Give Online</b>
                <small>
                  Support the work of the ministry
                </small>
              </span>

              <FiArrowRight />

            </Link>

          </div>

        </div>

      </section>


      {/* =====================================================
          FINAL CTA
      ====================================================== */}

      <section className="final-cta">

        <div className="container">

          <span>
            {t("home.cta.label")}
          </span>

          <h2>
            <Lines text={t("home.cta.title")} />
          </h2>

          <p>
            {t("home.cta.text")}
          </p>

          <div>

            <Link
              to="/contact"
              className="btn btn-primary"
            >
              Plan Your Visit
              <FiArrowRight />
            </Link>

            <Link
              to="/prayer"
              className="btn cta-outline"
            >
              Send a Prayer Request
            </Link>

          </div>

        </div>

      </section>

    </div>
  );
}