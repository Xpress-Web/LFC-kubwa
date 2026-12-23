import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

import { safeUrl } from "../utils/security";

import "./HeroCarousel.css";

const AUTOPLAY_MS = 6000;
const SLIDE_MS = 800; // must match the transition time in HeroCarousel.css
const SWIPE_PX = 50;

function isVideoUrl(url) {
  const ext = (url.split("?")[0].split(".").pop() || "").toLowerCase();
  return ["mp4", "webm", "mov"].includes(ext);
}

function SlideButton({ label, link, focusable }) {
  if (!label || !link) return null;

  const tabIndex = focusable ? undefined : -1;

  if (/^\/[A-Za-z0-9/_-]*$/.test(link)) {
    return (
      <Link to={link} className="hb-btn" tabIndex={tabIndex}>
        {label}
      </Link>
    );
  }

  const url = safeUrl(link);
  if (!url) return null;

  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="hb-btn" tabIndex={tabIndex}>
      {label}
    </a>
  );
}

export default function HeroCarousel({ slides }) {
  const count = slides.length;

  const [pos, setPos] = useState(1);
  const [animate, setAnimate] = useState(true);
  const touchStart = useRef(null);
  const lastMove = useRef(Date.now());

  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const safePos = Math.min(Math.max(pos, 0), count + 1);
  const current = count > 0 ? (((safePos - 1) % count) + count) % count : 0;

  const move = useCallback(
    (step) => {
      if (count < 2) return;
      lastMove.current = Date.now();
      setAnimate(true);
      setPos((p) => Math.min(Math.max(p + step, 0), count + 1));
    },
    [count]
  );

  const goTo = useCallback((i) => {
    lastMove.current = Date.now();
    setAnimate(true);
    setPos(i + 1);
  }, []);

  // After gliding onto a copy, jump (without animation) to the real slide.
  useEffect(() => {
    if (count < 2 || (safePos !== 0 && safePos !== count + 1)) return undefined;

    const jump = window.setTimeout(() => {
      setAnimate(false);
      setPos(safePos === 0 ? count : 1);
    }, SLIDE_MS);

    return () => window.clearTimeout(jump);
  }, [safePos, count]);

  // ...and switch the gliding back on a moment later.
  useEffect(() => {
    if (animate) return undefined;

    const reopen = window.setTimeout(() => setAnimate(true), 60);
    return () => window.clearTimeout(reopen);
  }, [animate]);

  // Keeps sliding all the time. It never pauses for the mouse, clicks or focus.
  useEffect(() => {
    if (count < 2 || reducedMotion) return undefined;

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") move(1);
    }, AUTOPLAY_MS);

    // Browsers freeze timers in a hidden tab. When the visitor comes back,
    // move on straight away if the slide has been showing long enough.
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - lastMove.current >= AUTOPLAY_MS) {
        move(1);
      }
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [count, reducedMotion, move, current]);

  const onKeyDown = (e) => {
    if (e.key === "ArrowLeft") move(-1);
    if (e.key === "ArrowRight") move(1);
  };

  const onTouchEnd = (e) => {
    if (touchStart.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStart.current;
    touchStart.current = null;
    if (Math.abs(delta) > SWIPE_PX) move(delta < 0 ? 1 : -1);
  };

  const track =
    count > 1
      ? [
          { slide: slides[count - 1], index: count - 1, copy: true },
          ...slides.map((slide, index) => ({ slide, index, copy: false })),
          { slide: slides[0], index: 0, copy: true },
        ]
      : slides.map((slide, index) => ({ slide, index, copy: false }));

  const shift = count > 1 ? safePos : 0;

  return (
    <section
      className="hb"
      aria-roledescription="carousel"
      aria-label="Featured announcements"
      onKeyDown={onKeyDown}
      onTouchStart={(e) => (touchStart.current = e.touches[0].clientX)}
      onTouchEnd={onTouchEnd}
    >
      <div className="hb-viewport">
        <div
          className={`hb-track${animate ? "" : " hb-no-anim"}`}
          style={{ transform: `translateX(-${shift * 100}%)` }}
          aria-live="off"
        >
          {track.map(({ slide, index, copy }, n) => {
            const isCurrent = !copy && index === current;
            const picture = safeUrl(slide.image);

            return (
              <div
                key={`${copy ? "copy" : "slide"}-${n}-${slide.id}`}
                className={`hb-slide${picture ? "" : " hb-slide--plain"}${isCurrent ? " is-active" : ""}`}
                data-copy={copy ? "true" : undefined}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${count}`}
                aria-hidden={isCurrent ? undefined : "true"}
              >
                {picture &&
                  (isVideoUrl(picture) ? (
                    <video
                      className="hb-bg"
                      src={picture}
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="auto"
                      aria-hidden="true"
                      tabIndex={-1}
                    />
                  ) : (
                    <img className="hb-bg" src={picture} alt="" aria-hidden="true" decoding="async" />
                  ))}

                <div className="hb-inner">
                  {slide.label && <span className="hb-label">{slide.label}</span>}

                  <h1>{slide.title}</h1>

                  {slide.text && <p>{slide.text}</p>}

                  <SlideButton label={slide.buttonLabel} link={slide.buttonLink} focusable={isCurrent} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            className="hb-arrow hb-arrow-prev"
            onClick={() => move(-1)}
            aria-label="Previous slide"
          >
            <FiChevronLeft />
          </button>

          <button
            type="button"
            className="hb-arrow hb-arrow-next"
            onClick={() => move(1)}
            aria-label="Next slide"
          >
            <FiChevronRight />
          </button>

          <div className="hb-dots">
            {slides.map((slide, i) => (
              <button
                key={slide.id}
                type="button"
                className={i === current ? "hb-on" : ""}
                onClick={() => goTo(i)}
                aria-label={`Go to slide ${i + 1}: ${slide.title}`}
                aria-current={i === current ? "true" : undefined}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
