import "./About.css";
import { useChurch } from "../hooks/useChurchInfo";
import { useSite, Lines } from "../hooks/useSiteContent";

import about from "../assets/images/about.jpg";
import pastor from "../assets/images/pastor.webp";

export default function About() {
  const church = useChurch();
  const { t, img } = useSite();

  return (
    <main className="about-page">

      {/* ABOUT HERO */}
      <section className="about-hero">
        <div className="about-hero-image">
          <img src={img("about.hero.image", about)} alt={church.churchName} />
        </div>

        <div className="about-hero-content">
          <span className="about-label">{t("about.hero.label")}</span>

          <h1>
            {t("about.hero.title1")}
            <span> {t("about.hero.title2")}</span>
          </h1>

          <p>{t("about.hero.text")}</p>

          <a href="#our-story" className="about-button">
            Discover Our Story
          </a>
        </div>
      </section>


      {/* OUR STORY */}
      <section className="about-story" id="our-story">
        <div className="about-container">

          <div className="story-heading">
            <span className="about-label">{t("about.story.label")}</span>

            <h2>
              <Lines text={t("about.story.title")} />
            </h2>
          </div>

          <div className="story-content">
            <p>{t("about.story.text1")}</p>
            <p>{t("about.story.text2")}</p>
          </div>

        </div>
      </section>


      {/* OUR VALUES */}
      <section className="about-values">
        <div className="about-container">

          <div className="values-title">
            <span className="about-label">{t("about.values.label")}</span>

            <h2>{t("about.values.title")}</h2>
          </div>

          <div className="values-grid">
            {[1, 2, 3].map((n) => (
              <div className="value-card" key={n}>
                <div className="value-number">{String(n).padStart(2, "0")}</div>
                <h3>{t(`about.v${n}.title`)}</h3>
                <p>{t(`about.v${n}.text`)}</p>
              </div>
            ))}
          </div>

        </div>
      </section>


      {/* LEADERSHIP */}
      <section className="about-leadership">
        <div className="about-container">

          <div className="leadership-image">
            <img src={img("about.leader.image", pastor)} alt="Church leadership" />
          </div>

          <div className="leadership-content">

            <span className="about-label">{t("about.leader.label")}</span>

            <h2>
              <Lines text={t("about.leader.title")} />
            </h2>

            <p className="leadership-highlight">{t("about.leader.highlight")}</p>

            <p>{t("about.leader.text")}</p>

            <a href="/contact" className="about-button dark">
              Visit Us
            </a>

          </div>

        </div>
      </section>

    </main>
  );
}
