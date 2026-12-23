import { Link } from "react-router-dom";
import { FiArrowRight, FiClock } from "react-icons/fi";
import useWebsiteData from "../hooks/useWebsiteData";
import PageHero from "../components/PageHero";
import { safeUrl } from "../utils/security";

import event1 from "../assets/images/event-sunday.jpg";

import "./SimplePages.css";

export default function Events() {
  const { data: events, loading, error } = useWebsiteData("events");

  return (
    <>
      <PageHero id="events" image={event1} />

      <section className="section">
        <div className="container event-list">

          {loading && (
            <div className="events-loading">
              Loading events...
            </div>
          )}

          {!loading && events.length === 0 && (
            <p className="section-copy">
              {error
                ? "We could not load events right now. Please refresh in a moment."
                : "No events to show yet. Please check back soon."}
            </p>
          )}

          {events.map((event) => (
            <article
              className="event-detail"
              key={event.id || event.title}
            >
              <div className="event-detail-image">
                <img
                  src={safeUrl(event.image) || event1}
                  alt={event.title}
                />
              </div>

              <div className="event-detail-content">
                <div className="eyebrow">
                  {event.date || "Church Event"}
                </div>

                <h2>{event.title}</h2>

                {event.time && (
                  <p>
                    <FiClock /> {event.time}
                  </p>
                )}

                {event.location && (
                  <p className="event-location">
                    📍 {event.location}
                  </p>
                )}

                <p className="section-copy">
                  {event.description ||
                    "Come ready to worship, learn, connect and experience God's presence."}
                </p>

                <Link className="btn btn-dark" to="/contact">
                  Plan to Attend <FiArrowRight />
                </Link>
              </div>
            </article>
          ))}

        </div>
      </section>
    </>
  );
}