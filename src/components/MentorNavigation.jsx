import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ProfileMenu from "./ProfileMenu";
import "../style/MentorNavigation.css";
import eterniaLogo from "../assets/logo.png";

export default function MentorNavigation() {
  const { user } = useAuth();

  return (
    <div className="mnt-topbar-wrap">
      <header className="mnt-topbar">
        <img src={eterniaLogo} alt="Eternia" className="mnt-brand" />
        <nav className="mnt-primary-nav" aria-label="Mentor workspace">
          <NavLink to="/mentor/dashboard" end>
            Overview
          </NavLink>
          <NavLink to="/mentor/clinic">
            Thursday Clinic
          </NavLink>
        </nav>
        <div className="mnt-topbar-actions">
          {user?.publicId && <span className="mnt-id-chip">{user.publicId}</span>}
          <ProfileMenu />
        </div>
      </header>
    </div>
  );
}
