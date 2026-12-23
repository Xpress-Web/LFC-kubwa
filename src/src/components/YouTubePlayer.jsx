import { useState } from "react";

// Click-to-play: the page only shows a thumbnail until the visitor presses play.
// That keeps the sermon list fast, and YouTube sets no cookies until then
// (privacy-enhanced youtube-nocookie.com address).

const box = {
  position: "relative",
  width: "100%",
  aspectRatio: "16 / 9",
  borderRadius: 10,
  overflow: "hidden",
  background: "#000",
};

export default function YouTubePlayer({ videoId, title = "Sermon video" }) {
  const [playing, setPlaying] = useState(false);

  if (!/^[A-Za-z0-9_-]{11}$/.test(videoId || "")) return null;

  if (playing) {
    return (
      <div style={box}>
        <iframe
          title={title}
          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }}
          allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={`Play ${title}`}
      style={{ ...box, padding: 0, border: 0, cursor: "pointer" }}
    >
      <img
        src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
        alt=""
        loading="lazy"
        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
      />
      <span
        aria-hidden="true"
        style={{
          position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)",
          width: 64, height: 64, borderRadius: "50%", background: "rgba(0,0,0,.7)",
          color: "#fff", fontSize: 28, display: "flex", alignItems: "center", justifyContent: "center",
        }}
      >
        ▶
      </span>
    </button>
  );
}
