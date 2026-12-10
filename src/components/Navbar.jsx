
import React from "react";
import { NavLink } from "react-router-dom";
import "../style/Navbar.css";

import avatar from "../assets/avatar.jpg";

const tools = [
  { label: "Expert Connect", path: "/expert-connect" },
  { label: "Peer Connect", path: "/peer-connect" },
  { label: "BlackBox", path: "/blackbox" },
  { label: "Sounds", path: "/sounds" },
  // { label: "Self-Help", path: "/self-help" },
];

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M18 9a6 6 0 0 0-12 0c0 7-2 7-2 9h16c0-2-2-2-2-9M9 21h6" />
    </svg>
  );
}

function WalletIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2.5" y="5" width="19" height="15" rx="2.5" />
      <path d="M3 9h18M16 14h2" />
      <path d="M5 5V3.5h14V5" />
    </svg>
  );
}

export default function Navbar() {
  return (
    <header className="topbar">

      {/* Logo */}
      <NavLink to="/" className="brand" aria-label="Eternia home">
        <span className="brand-symbol">
          e<span>∞</span>
        </span>
        <span className="brand-name">ternia</span>
      </NavLink>

      {/* Navigation */}
      <nav className="main-nav" aria-label="Main navigation">
        {tools.map((tool) => (
          <NavLink
            key={tool.label}
            to={tool.path}
            className={({ isActive }) =>
              isActive ? "nav-link active-link" : "nav-link"
            }
          >
            {tool.label}
          </NavLink>
        ))}
      </nav>

      {/* Header Actions */}
      <div className="header-actions">

        <button
          className="icon-button"
          aria-label="Notifications"
          type="button"
        >
          <BellIcon />
        </button>

        <button
          className="icon-button"
          aria-label="Wallet"
          type="button"
        >
          <WalletIcon />
        </button>

        <button
          className="profile-button"
          aria-label="Your profile"
          type="button"
        >
          <img src={avatar} alt="Profile" />
        </button>

      </div>
    </header>
  );
}
