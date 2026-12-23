import { Link } from "react-router-dom";
import {
  FiMapPin,
  FiPhone,
  FiMail,
  FiFacebook,
  FiYoutube,
  FiInstagram,
} from "react-icons/fi";

import { useChurch } from "../hooks/useChurchInfo";
import { safeUrl } from "../utils/security";
import { useSite } from "../hooks/useSiteContent";

import "./Footer.css";

export default function Footer() {
  const church = useChurch();
  const { t } = useSite();

  const social = [
    { url: church.facebookUrl, label: "Facebook", Icon: FiFacebook },
    { url: church.youtubeUrl, label: "YouTube", Icon: FiYoutube },
    { url: church.instagramUrl, label: "Instagram", Icon: FiInstagram },
  ].filter((item) => safeUrl(item.url));

  return (
    <footer className="footer">

      <div className="container footer-grid">

        {/* ABOUT */}
        <div>
          <h3>{church.churchName}</h3>

          <p>
            {[church.churchName, church.address].filter(Boolean).join(", ")}.
            {" "}{t("footer.text")}
          </p>
        </div>

        {/* LINKS */}
        <div>
          <h4>Explore</h4>

          <Link to="/about">About Us</Link>
          <Link to="/sermons">Sermons</Link>
          <Link to="/events">Events</Link>
          <Link to="/books">e-Books</Link>
          <Link to="/gallery">Gallery</Link>
          <Link to="/testimonies">Testimonies</Link>
          <Link to="/prayer">Prayer Request</Link>
          <Link to="/giving">Give Online</Link>
        </div>

        {/* CONTACT */}
        <div>
          <h4>Connect With Us</h4>

          {church.address && (
            <p>
              <FiMapPin />
              <a href={church.mapsUrl} target="_blank" rel="noopener noreferrer">
                {church.address}
              </a>
            </p>
          )}

          {church.phone && (
            <p>
              <FiPhone />
              <a href={church.phoneHref}>{church.phone}</a>
            </p>
          )}

          {church.email && (
            <p>
              <FiMail />
              <a href={church.emailHref}>{church.email}</a>
            </p>
          )}

          {social.length > 0 && (
            <div className="social">
              {social.map(({ url, label, Icon }) => (
                <a
                  key={label}
                  href={safeUrl(url)}
                  aria-label={label}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Icon />
                </a>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* BOTTOM */}
      <div className="footer-bottom">

        <div className="container footer-bottom-inner">

          <span>
            © {new Date().getFullYear()} {church.churchName}
            {church.branch ? `, ${church.branch}` : ""}. All rights reserved.
          </span>

          <span className="built-by">
            Built by <strong>Martins Abraham</strong>
          </span>

        </div>

      </div>

    </footer>
  );
}
