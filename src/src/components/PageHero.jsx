import { useChurch } from "../hooks/useChurchInfo";
import { useSite, Lines } from "../hooks/useSiteContent";

// The picture + heading at the top of a page. The admin can change all
// three from Admin -> Site Content; `image` is only the built-in picture.
export default function PageHero({ id, image }) {
  const church = useChurch();
  const { t, img } = useSite();

  return (
    <section
      className="page-hero"
      style={{
        backgroundImage: `linear-gradient(90deg,rgba(12,18,32,.82),rgba(12,18,32,.25)),url(${img(`${id}.hero.image`, image)})`,
      }}
    >
      <div className="container">
        <div className="eyebrow" style={{ color: "#f0bd38" }}>
          {church.tagline}
        </div>

        <h1>
          <Lines text={t(`${id}.hero.title`)} />
        </h1>
        <p>
          <Lines text={t(`${id}.hero.text`)} />
        </p>
      </div>
    </section>
  );
}
