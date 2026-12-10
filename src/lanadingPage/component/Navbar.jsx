import React, { useState, useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import "../style/Navbar.css";
import eterniaLogo from "../../assets/logo.png"; // Or "/eternia-logo.png" if placed in public/

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeHref, setActiveHref] = useState("#home");
  const navRef = useRef(null);

  const navLinks = [
    { name: "Home", href: "#home" },
    { name: "Services", href: "#services" },
    { name: "About", href: "#about" },
    { name: "FAQ", href: "#faq" },
    { name: "Testimonials", href: "#testimonials" },
  ];

  // Add subtle elevation when scrolled
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 18);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close mobile menu on outside click or Escape key
  useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const handleLinkClick = (href) => {
    setActiveHref(href);
    setMenuOpen(false);
  };

  return (
    <header
      ref={navRef}
      className={`navbar-wrapper ${scrolled ? "is-scrolled" : ""}`}
    >
      <nav className="navbar" aria-label="Primary Navigation">
        {/* Left: Eternia Logo */}
        <a href="/" className="navbar-logo" aria-label="Eternia Home">
          <img
            src={eterniaLogo}
            alt="Eternia"
            className="navbar-logo-img"
          />
        </a>

        {/* Center: Navigation Links */}
        <div className={`nav-links ${menuOpen ? "active" : ""}`}>
          {navLinks.map((link) => (
            <a
              key={link.name}
              href={link.href}
              className={`nav-link-item ${
                activeHref === link.href ? "is-active" : ""
              }`}
              onClick={() => handleLinkClick(link.href)}
            >
              {link.name}
            </a>
          ))}

          {/* Mobile-only CTA inside dropdown */}
          <div className="mobile-nav-actions">
            <a
              href="/login"
              className="get-started-btn"
              onClick={() => setMenuOpen(false)}
            >
              <span>Get Started</span>
              <ArrowRight size={15} strokeWidth={2.4} />
            </a>
          </div>
        </div>

        {/* Right: Primary Pill CTA */}
        <div className="nav-actions">
          <a href="/login" className="get-started-btn">
            <span>Get Started</span>
            <ArrowRight size={15} strokeWidth={2.4} />
          </a>
        </div>

        {/* Mobile Hamburger Toggle */}
        <button
          type="button"
          className={`menu-toggle ${menuOpen ? "open" : ""}`}
          onClick={() => setMenuOpen((prev) => !prev)}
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