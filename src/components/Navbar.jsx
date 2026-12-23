import { useState } from "react";
import { useChurch } from "../hooks/useChurchInfo";
import { NavLink, Link } from "react-router-dom";
import { FiMenu, FiX } from "react-icons/fi";
import logo from "../assets/images/logo.jpg";
import "./Navbar.css";

const links = [
  ["Home", "/"],
  ["About", "/about"],
  ["Testimonies", "/testimonies"],
  ["Sermons", "/sermons"],
  ["Events", "/events"],
  ["e-Books", "/books"],
  ["Gallery", "/gallery"],
  ["Ministries", "/ministries"],
  ["Prayer", "/prayer"],
  ["Contact", "/contact"],
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const church = useChurch();

  return (
    <header className="site-nav">
      <div className="nav-top">
        <div className="container nav-top-inner">
          <span>{church.tagline}</span>
          <span>Faith • Word • Worship</span>
        </div>
      </div>

      <div className="nav-main">
        <div className="container nav-inner">
          <Link to="/" className="brand" onClick={() => setOpen(false)}>
            <img src={logo} alt={`${church.churchName} logo`} />
            <span>
              <strong>{church.churchName}</strong>
              <small>{church.branch}</small>
            </span>
          </Link>

          <button
            className="menu-btn"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            {open ? <FiX /> : <FiMenu />}
          </button>

          <nav className={open ? "nav-links open" : "nav-links"}>
            {links.map(([name, path]) => (
              <NavLink key={path} to={path} onClick={() => setOpen(false)}>
                {name}
              </NavLink>
            ))}
            <Link className="nav-give" to="/giving" onClick={() => setOpen(false)}>
              Give Online
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
}
