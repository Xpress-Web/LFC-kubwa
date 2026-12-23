import { Link } from "react-router-dom";
import { FiArrowRight } from "react-icons/fi";

import PageHero from "../components/PageHero";
import { useSite } from "../hooks/useSiteContent";

import drama from "../assets/images/drama.jpg";
import gallery2 from "../assets/images/gallery2.jpg";
import gallery4 from "../assets/images/gallery4.jpg";
import gallery5 from "../assets/images/gallery5.jpg";

import "./SimplePages.css";

// Built-in pictures, used until the admin uploads their own.
const DEFAULT_PICTURES = [gallery2, drama, gallery5, gallery4];

export default function Ministries() {
  const { t, img } = useSite();

  const ministries = [1, 2, 3, 4].map((n) => ({
    id: n,
    name: t(`ministries.m${n}.name`),
    text: t(`ministries.m${n}.text`),
    image: img(`ministries.m${n}.image`, DEFAULT_PICTURES[n - 1]),
  }));

  return (
    <>
      <PageHero id="ministries" image={drama} />

      <section className="section">
        <div className="container grid-4">
          {ministries.map((m) => (
            <article className="ministry-card" key={m.id}>
              <img src={m.image} alt={m.name} />

              <div>
                <div className="eyebrow">Ministry</div>

                <h3>{m.name}</h3>

                <p>{m.text}</p>

                <Link to="/contact">
                  Learn more <FiArrowRight />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
