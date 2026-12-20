import { NavLink } from "react-router-dom";
import Icon from "../Icon/Icon";
import logoUrl from "../../assets/huntly-logo.svg";
import "./Navbar.scss";

const LINKS = [
  { to: "/jobs", icon: "search", label: "Jobs" },
  { to: "/cv", icon: "file", label: "CV" },
];

/** Brand, page links and the profile button that opens the settings sidenav. */
export default function Navbar({ initial = "P", name = "", menuOpen = false, onOpenMenu }) {
  return (
    <header className="navbar">
      <div className="brand">
        <img src={logoUrl} width="40" height="40" alt="" aria-hidden="true" />
        <span>Huntly</span>
      </div>

      <nav aria-label="Main navigation" data-tour="nav">
        {LINKS.map(({ to, icon, label }) => (
          <NavLink key={to} to={to} className={({ isActive }) => (isActive ? "navlink on" : "navlink")}>
            <Icon name={icon} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <button
        type="button"
        className="profile-btn"
        data-tour="profile"
        onClick={onOpenMenu}
        aria-label="Open profile and settings"
        aria-haspopup="dialog"
        aria-expanded={menuOpen}
      >
        <span className="profile-avatar" aria-hidden="true">{initial}</span>
        <span className="profile-name">{name || "Profile"}</span>
      </button>
    </header>
  );
}