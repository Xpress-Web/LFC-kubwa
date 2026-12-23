import { useState } from "react";
import { FiDownload, FiHeart, FiShare2 } from "react-icons/fi";

import "../App.css";
import "./Sermons.css";

import sermon1 from "../assets/images/sermon1.jpg";
import sermonsBanner from "../assets/images/sermons-banner.jpg";

import useWebsiteData from "../hooks/useWebsiteData";
import { useChurch } from "../hooks/useChurchInfo";
import YouTubePlayer from "../components/YouTubePlayer";
import PageHero from "../components/PageHero";
import { sermonYoutubeId, uploadsPlaylistEmbed } from "../lib/youtube";
import { safeUrl, audioMimeFromUrl } from "../utils/security";

export default function Sermons() {
  const church = useChurch();
  const { data: sermonRows, loading, error } = useWebsiteData("sermons");
  const [filter, setFilter] = useState("All Messages");

  // =========================================================
  // SERMONS (everything the admin adds shows here, newest first)
  // =========================================================

  const FILTERS = [
    { label: "All Messages", test: () => true },
    { label: "Sunday Service", test: (s) => /sunday/i.test(s.date || "") },
    { label: "Midweek", test: (s) => /mid|wednesday/i.test(s.date || "") },
    {
      label: "Special Services",
      test: (s) => !/sunday|mid|wednesday/i.test(s.date || ""),
    },
  ];

  const activeFilter = FILTERS.find((f) => f.label === filter) || FILTERS[0];
  const sermons = sermonRows.filter(activeFilter.test);

  // =========================================================
  // LIKE
  // =========================================================

  const [liked, setLiked] = useState({});

  const handleLike = (id) => {
    setLiked((previous) => ({
      ...previous,
      [id]: !previous[id],
    }));
  };

  // =========================================================
  // SHARE
  // =========================================================

  const handleShare = async (sermon) => {
    const title =
      sermon.title || `${church.churchName} Sermon`;

    const shareUrl =
      `${window.location.origin}/sermons#sermon-${sermon.id}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text: `Listen to "${title}" from ${church.fullName}.`,
          url: shareUrl,
        });
      } catch (error) {
        if (error.name !== "AbortError") {
          console.log("Share unavailable.");
        }
      }
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl);

        alert(
          "Sermon link copied. You can now share it."
        );
      } catch {
        alert("Unable to copy the sermon link.");
      }
    }
  };

  // =========================================================
  // DOWNLOAD
  // =========================================================

  const handleDownload = (sermon) => {
    const file = safeUrl(
      sermon.audio ||
      sermon.video ||
      sermon.link
    );

    if (!file) {
      alert("There is no downloadable file for this sermon.");
      return;
    }

    const link = document.createElement("a");

    link.href = file;
    link.download =
      `${sermon.title || "sermon"}`
        .replace(/[^a-zA-Z0-9-_ ]/g, "")
        .trim();

    link.target = "_blank";

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);
  };

  // =========================================================
  // PAGE
  // =========================================================

  return (
    <>
      <PageHero id="sermons" image={sermonsBanner} />

      {loading && (
        <div className="sermons-syncing">
          <p>Loading sermons...</p>
        </div>
      )}

      <section className="section sermon-library">
        <div className="container">

          {/* FILTERS */}

          <div className="filter-row">
            {FILTERS.map((f) => (
              <button
                key={f.label}
                type="button"
                className={filter === f.label ? "active" : ""}
                onClick={() => setFilter(f.label)}
              >
                {f.label}
              </button>
            ))}
          </div>

          {!loading && sermonRows.length === 0 && uploadsPlaylistEmbed(church.youtubeChannelId) && (
            <div style={{ position: "relative", aspectRatio: "16 / 9", marginBottom: 24 }}>
              <iframe
                title="Latest sermons on YouTube"
                src={uploadsPlaylistEmbed(church.youtubeChannelId)}
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }}
                allow="encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          )}

          {!loading && sermons.length === 0 && (
            <p className="section-copy">
              {error
                ? "We could not load sermons right now. Please refresh in a moment."
                : "No sermons to show yet. Please check back soon."}
            </p>
          )}

          {/* SERMONS */}

          {sermons.map((sermon, i) => (
            <article
              className="audio-row"
              key={sermon.id || i}
              id={`sermon-${sermon.id || i}`}
            >

              {/* IMAGE */}

              <img
                src={
                  sermon.image ||
                  sermon.cover ||
                  sermon1
                }
                alt={
                  sermon.title ||
                  "Sermon"
                }
              />

              {/* INFORMATION */}

              <div className="audio-info">

                <small>
                  Sermon •{" "}
                  {sermon.preacher ||
                    church.churchName}
                </small>

                <h3>
                  {sermon.title ||
                    "Church Sermon"}
                </h3>

                <p>
                  {sermon.date ||
                    "Church Service"}
                </p>

                {/* MEDIA: show everything the admin added */}

                {sermonYoutubeId(sermon) && (
                  <YouTubePlayer
                    videoId={sermonYoutubeId(sermon)}
                    title={sermon.title}
                  />
                )}

                {safeUrl(sermon.video) && (
                  <video
                    controls
                    preload="metadata"
                    className="sermon-video"
                    src={safeUrl(sermon.video)}
                  >
                    Your browser does not support
                    video playback.
                  </video>
                )}

                {safeUrl(sermon.audio) && (
                  <audio
                    controls
                    preload="none"
                    style={{ width: "100%" }}
                  >
                    <source
                      src={safeUrl(sermon.audio)}
                      type={audioMimeFromUrl(sermon.audio)}
                    />
                    Your browser does not support
                    audio playback.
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

                {!sermonYoutubeId(sermon) &&
                  !safeUrl(sermon.video) &&
                  !safeUrl(sermon.audio) &&
                  !safeUrl(sermon.link) && (
                    <p className="section-copy">
                      No sermon media available yet.
                    </p>
                  )}

                {/* ACTION BUTTONS */}

                <div className="audio-actions">

                  {/* DOWNLOAD */}

                  {(safeUrl(sermon.audio) || safeUrl(sermon.video)) && (
                    <button
                      type="button"
                      onClick={() =>
                        handleDownload(sermon)
                      }
                    >
                      <FiDownload />
                      Download
                    </button>
                  )}

                  {/* LIKE */}

                  <button
                    type="button"
                    className={
                      liked[sermon.id]
                        ? "liked"
                        : ""
                    }
                    onClick={() =>
                      handleLike(sermon.id)
                    }
                  >
                    <FiHeart
                      fill={
                        liked[sermon.id]
                          ? "currentColor"
                          : "none"
                      }
                    />

                    {liked[sermon.id]
                      ? "Liked"
                      : "Like"}
                  </button>

                  {/* SHARE */}

                  <button
                    type="button"
                    onClick={() =>
                      handleShare(sermon)
                    }
                  >
                    <FiShare2 />
                    Share
                  </button>

                </div>

              </div>
            </article>
          ))}

        </div>
      </section>
    </>
  );
}