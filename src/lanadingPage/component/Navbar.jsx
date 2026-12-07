import React, { useState } from "react";
import "../style/Navbar.css";

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);

  const navLinks = [
    { name: "Product", href: "#product" },
    { name: "About", href: "#about" },
    { name: "FAQ", href: "#faq" },
    { name: "Testimonials", href: "#testimonials" },
  ];

  return (
    <header className="navbar-wrapper">
      <nav className="navbar" aria-label="Primary Navigation">
        {/* Left: Eternia Logo */}
        <a href="/" className="navbar-logo">
          <span className="logo-symbol" aria-hidden="true">
            ℒ
          </span>
          <span className="logo-text">Eternia</span>
        </a>

        {/* Center: Navigation Links */}
        <div className={`nav-links ${menuOpen ? "active" : ""}`}>
          {navLinks.map((link) => (
            <a
              key={link.name}
              href={link.href}
              className="nav-link-item"
              onClick={() => setMenuOpen(false)}
            >
              {link.name}
            </a>
          ))}

          {/* Mobile-only auth actions inside dropdown */}
          <div className="mobile-nav-actions">
            {/* <a
              href="/login"
              className="signin-btn"
              onClick={() => setMenuOpen(false)}
            >
              Sign in
            </a> */}
            <a
              href="/login"
              className="get-started-btn"
              onClick={() => setMenuOpen(false)}
            >
              Get Started
            </a>
          </div>
        </div>

        {/* Right: Sign in + White Capsule Get Started CTA */}
        <div className="nav-actions">
          {/* <a href="/login" className="signin-btn">
            Sign in
          </a> */}
          <a href="/login" className="get-started-btn">
            Get Started
          </a>
        </div>

        {/* Mobile Hamburger Toggle */}
        <button
          type="button"
          className={`menu-toggle ${menuOpen ? "open" : ""}`}
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          <span></span>
          <span></span>
          <span></span>
        </button>
      </nav>
    </header>
  );
};

export default Navbar;