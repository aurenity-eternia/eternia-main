import React from "react";
import { Link } from "react-router-dom";
import {
  Shield,
  Star,
  AudioLines,
  Play,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import heroVideo from "../assest/hero-video.mp4"; // Update with your video filename in src/assest/
import heroImg from "../assest/image1.png"; // Fallback poster while video loads
import heroMobileImg from "../assest/mobile-hero.png";
import "../style/Hero.css";
import { usePageSeo } from "../../hooks/usePageSeo";

const Hero = () => {
  usePageSeo({
    title: "Eternia - Anonymous Emotional Support & Student Wellbeing Platform",
    description:
      "Feeling lonely, overwhelmed, or looking for someone to talk to? Explore private emotional support, peer connections, expert appointments and wellbeing experiences with Eternia.",
    keywords:
      "Anonymous emotional support, Online emotional support, Student mental health support, Mental wellbeing platform, I need someone to talk to, Anonymous mental health support online, Peer support for students, Emotional support for students, Safe space to talk online, Mental wellness for students, College student wellbeing, Talk to someone anonymously, Student emotional support, Online peer support, Academic stress support, Overthinking help, Someone to talk to online, Student wellbeing platform, Support for young adults, Judgement free support",
    path: "/",
  });

  const trustItems = [
    {
      icon: Shield,
      label: "DPDP Compliant",
      className: "trust-shield",
    },
    {
      icon: Star,
      label: "4.9/5 Rating",
      className: "trust-star",
    },
    {
      icon: AudioLines,
      label: "5 min setup",
      className: "trust-audio",
    },
  ];

  const partners = [
    "Parul University",
    "IIT Bombay Wellness",
    "NMIMS Campus Care",
    "Symbiosis Student Cell",
    "Manipal Wellbeing",
  ];

  return (
    <section
      className="hero-section hero-enhanced"
      id="home"
      style={{
        "--desktop-bg": `url(${heroImg})`,
        "--mobile-bg": `url(${heroMobileImg})`,
      }}
    >
      <style>{`
        .hero-enhanced {
          position: relative;
          min-height: 100vh;
          min-height: 100dvh;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          background: #ffffff;
          color: #160e21;
          overflow: hidden;
        }

        .hero-enhanced *,
        .hero-enhanced *::before,
        .hero-enhanced *::after {
          box-sizing: border-box;
        }

        /* Desktop & Tablet Background Video */
        .hero-enhanced .hero-video-bg {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center;
          z-index: 0;
          pointer-events: none;
        }

        /* Desktop fallback background (hidden behind video, shown on mobile) */
        .hero-enhanced .hero-background {
          display: none;
          position: absolute;
          inset: 0;
          z-index: 0;
          background-image: var(--desktop-bg);
          background-size: cover;
          background-position: center;
          background-repeat: no-repeat;
          pointer-events: none;
        }

        .hero-enhanced .hero-overlay {
          display: block;
          position: absolute;
          inset: 0;
          z-index: 1;
          pointer-events: none;
          // background: linear-gradient(
          //   90deg,
          //   rgba(255, 255, 255, 0.88) 0%,
          //   rgba(255, 255, 255, 0.62) 48%,
          //   rgba(255, 255, 255, 0.12) 100%
          // );
        }

        .hero-enhanced .hero-vignette {
          display: block;
          position: absolute;
          inset: 0;
          z-index: 2;
          pointer-events: none;
          background: linear-gradient(
            0deg,
            rgba(255, 255, 255, 0.88) 0%,
            rgba(255, 255, 255, 0.2) 22%,
            transparent 50%
          );
        }

        .hero-enhanced .hero-container {
          position: relative;
          z-index: 3;
          max-width: 1200px;
          width: 100%;
          margin: 0 auto;
          padding: clamp(6.5rem, 12vh, 8rem) clamp(1.25rem, 6.5vw, 5rem) clamp(2rem, 5vh, 3.5rem);
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          text-align: left;
        }

        .hero-enhanced .hero-content {
          max-width: 560px;
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          text-align: left;
        }

        .hero-enhanced .hero-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 0.45rem;
          padding: 0.45rem 1.05rem;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.94);
          border: 1px solid rgba(169, 139, 203, 0.45);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          box-shadow: 0 4px 16px rgba(169, 139, 203, 0.16);
          font-size: 0.72rem;
          font-weight: 700;
          font-style: normal;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #462c63;
          margin: 0 0 1.25rem;
        }

        .hero-enhanced .hero-title {
          margin: 0 0 1.15rem;
          font-size: clamp(2.35rem, 5vw, 4.15rem);
          font-weight: 800;
          line-height: 1.08;
          letter-spacing: -0.03em;
          color: #160e21;
        }

        .hero-enhanced .hero-title span {
          display: block;
          background: linear-gradient(
            120deg,
            #2e1a47 0%,
            #4c2c72 52%,
            #7a4912 100%
          );
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
          filter: drop-shadow(0 1px 10px rgba(255, 255, 255, 0.55));
        }

        .hero-enhanced .hero-description {
          margin: 0 0 2rem;
          max-width: 500px;
          font-size: clamp(0.95rem, 1.4vw, 1.1rem);
          font-weight: 600;
          line-height: 1.6;
          color: #1c1329;
          text-shadow: 0 1px 12px rgba(255, 255, 255, 0.8);
        }

        .hero-enhanced .hero-buttons {
          display: flex;
          align-items: center;
          justify-content: flex-start;
          gap: 0.85rem;
          flex-wrap: wrap;
          margin-bottom: 2rem;
          width: 100%;
        }

        .hero-enhanced .primary-cta {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.55rem;
          padding: 0.9rem 1.85rem;
          border-radius: 999px;
          background: #9674bd;
          border: 1px solid #825eaa;
          color: #ffffff;
          font-size: 0.94rem;
          font-weight: 700;
          text-decoration: none;
          box-shadow: 0 10px 26px rgba(150, 116, 189, 0.45);
          transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
        }

        .hero-enhanced .primary-cta:hover {
          background: #825eaa;
          transform: translateY(-2px);
          box-shadow: 0 14px 32px rgba(130, 94, 170, 0.55);
        }

        .hero-enhanced .secondary-cta {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.65rem;
          padding: 0.78rem 1.6rem 0.78rem 0.78rem;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.94);
          border: 1px solid rgba(169, 139, 203, 0.55);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          color: #160e21;
          font-size: 0.94rem;
          font-weight: 600;
          text-decoration: none;
          box-shadow: 0 8px 22px rgba(169, 139, 203, 0.16);
          transition: background 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
        }

        .hero-enhanced .secondary-cta:hover {
          background: #ffffff;
          border-color: #825eaa;
          transform: translateY(-2px);
        }

        .hero-enhanced .play-icon {
          width: 30px;
          height: 30px;
          border-radius: 50%;
          background: #f4c430;
          color: #160e21;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          box-shadow: 0 2px 8px rgba(244, 196, 48, 0.45);
        }

        .hero-enhanced .trust-indicators {
          display: inline-flex;
          align-items: center;
          justify-content: flex-start;
          gap: 1.5rem;
          padding: 0.75rem 1.45rem;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.94);
          border: 1px solid rgba(169, 139, 203, 0.4);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          box-shadow: 0 10px 28px rgba(169, 139, 203, 0.18);
        }

        .hero-enhanced .trust-item {
          display: inline-flex;
          flex-direction: row;
          align-items: center;
          gap: 0.45rem;
          font-size: 0.84rem;
          font-weight: 600;
          color: #160e21;
        }

        .hero-enhanced .trust-item span {
          font-size: 0.84rem;
          font-weight: 600;
          color: #160e21;
          white-space: nowrap;
        }

        .hero-enhanced .trust-shield { color: #7a58a1; }
        .hero-enhanced .trust-star { color: #e5b318; }
        .hero-enhanced .trust-audio { color: #7a58a1; }

        /* Desktop Partners Section */
        .hero-enhanced .partners-section {
          position: relative;
          z-index: 3;
          max-width: 1200px;
          width: 100%;
          margin: 0 auto;
          padding: 1.5rem clamp(1.25rem, 6.5vw, 5rem) 2.5rem;
          border-top: 1px solid rgba(169, 139, 203, 0.25);
          text-align: center;
        }

        .hero-enhanced .partners-section h2 {
          margin: 0 0 1rem;
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: #462c63;
        }

        .hero-enhanced .partners-list {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.65rem;
          flex-wrap: wrap;
        }

        .hero-enhanced .partner-item {
          padding: 0.5rem 1.05rem;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.94);
          border: 1px solid rgba(169, 139, 203, 0.35);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          color: #221830;
          font-size: 0.82rem;
          font-weight: 600;
          letter-spacing: 0.01em;
          box-shadow: 0 4px 14px rgba(169, 139, 203, 0.1);
          transition: color 0.2s ease, border-color 0.2s ease, background 0.2s ease, transform 0.2s ease;
        }

        .hero-enhanced .partner-item:hover {
          color: #160e21;
          border-color: #825eaa;
          background: #ffffff;
          transform: translateY(-1px);
        }

        /* =====================================
           TABLET (<= 900px) — KEEPS VIDEO
        ===================================== */
        @media (max-width: 900px) {
          .hero-enhanced .hero-content {
            max-width: 480px;
          }
          .hero-enhanced .hero-overlay {
            // background: linear-gradient(
            //   90deg,
            //   rgba(255, 255, 255, 0.86) 0%,
            //   rgba(255, 255, 255, 0.62) 55%,
            //   rgba(169, 139, 203, 0.14) 100%
            // );
          }
        }

        /* =====================================
           MOBILE (<= 680px) — HIDES VIDEO & USES MOBILE IMAGE
        ===================================== */
        @media (max-width: 680px) {
          .hero-enhanced {
            min-height: 100dvh;
            min-height: 100svh;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
          }

          /* Disable video on mobile */
          .hero-enhanced .hero-video-bg {
            display: none !important;
          }

          /* Use static portrait image on mobile */
          .hero-enhanced .hero-background {
            display: block !important;
            inset: 0 !important;
            width: 100% !important;
            height: 100% !important;
            background-image: var(--mobile-bg) !important;
            background-size: cover !important;
            background-position: center bottom !important;
            background-repeat: no-repeat !important;
          }

          .hero-enhanced .hero-overlay {
            display: block !important;
            // background: linear-gradient(
            //   180deg,
            //   rgba(250, 246, 254, 0.84) 0%,
            //   rgba(250, 246, 254, 0.62) 48%,
            //   rgba(250, 246, 254, 0.52) 78%,
            //   rgba(255, 255, 255, 0.88) 100%
            // ) !important;
          }

          .hero-enhanced .hero-vignette {
            display: none !important;
          }

          .hero-enhanced .hero-container {
            flex: 1;
            display: flex !important;
            flex-direction: column !important;
            justify-content: center !important;
            padding: 5.5rem 1.35rem 1.25rem !important;
            align-items: center !important;
            text-align: center !important;
          }

          .hero-enhanced .hero-content {
            flex: 1;
            max-width: 100% !important;
            width: 100% !important;
            padding: 0 !important;
            border-radius: 0 !important;
            background: transparent !important;
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
            border: none !important;
            box-shadow: none !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-evenly !important;
            align-items: center !important;
            text-align: center !important;
          }

          .hero-enhanced .hero-eyebrow {
            font-size: 0.68rem !important;
            padding: 0.44rem 1rem !important;
            margin: 0 !important;
            background: rgba(255, 255, 255, 0.92) !important;
            box-shadow: 0 4px 16px rgba(46, 26, 71, 0.1) !important;
          }

          .hero-enhanced .hero-title {
            font-size: 2.35rem !important;
            line-height: 1.08 !important;
            margin: 0 !important;
            text-shadow: 0 2px 18px rgba(255, 255, 255, 0.95);
          }

          .hero-enhanced .hero-description {
            font-size: 0.94rem !important;
            line-height: 1.55 !important;
            margin: 0 !important;
            color: #160e21 !important;
            text-shadow: 0 1px 16px rgba(255, 255, 255, 0.98) !important;
          }

          .hero-enhanced .hero-buttons {
            display: flex !important;
            flex-direction: column !important;
            align-items: stretch !important;
            width: 100% !important;
            gap: 0.7rem !important;
            margin: 0 !important;
          }

          .hero-enhanced .primary-cta,
          .hero-enhanced .secondary-cta {
            width: 100% !important;
            min-height: 48px !important;
            padding: 0.75rem 1.2rem !important;
            justify-content: center !important;
            font-size: 0.95rem !important;
          }

          .hero-enhanced .play-icon {
            width: 28px !important;
            height: 28px !important;
          }

          .hero-enhanced .trust-indicators {
            display: grid !important;
            grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
            width: 100% !important;
            gap: 0.25rem !important;
            padding: 0.75rem 0.5rem !important;
            border-radius: 18px !important;
            background: rgba(255, 255, 255, 0.9) !important;
            backdrop-filter: blur(12px) !important;
            -webkit-backdrop-filter: blur(12px) !important;
            border: 1px solid rgba(169, 139, 203, 0.4) !important;
            box-shadow: 0 8px 24px rgba(46, 26, 71, 0.12) !important;
            margin: 0 !important;
          }

          .hero-enhanced .trust-item {
            display: flex !important;
            flex-direction: column !important;
            align-items: center !important;
            justify-content: center !important;
            gap: 0.28rem !important;
            min-width: 0 !important;
          }

          .hero-enhanced .trust-item span {
            font-size: 0.72rem !important;
            font-weight: 700 !important;
            white-space: nowrap !important;
          }

          .hero-enhanced .partners-section {
            width: 100% !important;
            padding: 0.9rem 1.25rem 1.35rem !important;
            border-top: 1px solid rgba(169, 139, 203, 0.28) !important;
            background: rgba(255, 255, 255, 0.78) !important;
            backdrop-filter: blur(12px) !important;
            -webkit-backdrop-filter: blur(12px) !important;
          }

          .hero-enhanced .partners-section h2 {
            font-size: 0.65rem !important;
            letter-spacing: 0.13em !important;
            margin-bottom: 0.65rem !important;
            color: #3a2257 !important;
          }

          .hero-enhanced .partners-list {
            display: flex !important;
            flex-wrap: wrap !important;
            justify-content: center !important;
            gap: 0.45rem !important;
          }

          .hero-enhanced .partner-item {
            font-size: 0.73rem !important;
            padding: 0.38rem 0.85rem !important;
            background: rgba(255, 255, 255, 0.94) !important;
            border: 1px solid rgba(169, 139, 203, 0.38) !important;
            box-shadow: 0 2px 8px rgba(46, 26, 71, 0.06) !important;
          }
        }
      `}</style>

      {/* Desktop & Tablet Background Video */}
      <video
        className="hero-video-bg"
        src={heroVideo}
        poster={heroImg}
        autoPlay
        loop
        muted
        playsInline
      />

      {/* Mobile Background Image */}
      <div className="hero-background" />
      <div className="hero-overlay" />
      <div className="hero-vignette" />

      {/* Hero Content */}
      <div className="hero-container">
        <div className="hero-content">
          <p className="hero-eyebrow">
            <Sparkles size={14} color="#f4c430" />
            <span>YOUR SAFE SPACE IN CAMPUS...</span>
          </p>

          <h1 className="hero-title">
            Talk . Share . Heal
            <span>Anonymously.</span>
          </h1>

          <p className="hero-description">
            Anonymous counselling, peer support, emotional tools &amp; sound
            therapy—institution-controlled and DPDP-compliant.
          </p>

          <div className="hero-buttons">
            <Link to="/register" className="primary-cta">
              Find My Space
              <ArrowRight size={16} />
            </Link>

            <Link to="/how-it-works" className="secondary-cta">
              <span className="play-icon">
                <Play size={12} fill="currentColor" />
              </span>
              See How It Works
            </Link>
          </div>

          <div className="trust-indicators">
            {trustItems.map((item) => {
              const Icon = item.icon;
              return (
                <div className="trust-item" key={item.label}>
                  <Icon
                    className={item.className}
                    size={17}
                    strokeWidth={2}
                  />
                  <span>{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Partners (Desktop & Mobile) */}
      <div className="partners-section">
        <h2>Our Partners &amp; Clients</h2>
        <div className="partners-list">
          {partners.map((partner, index) => (
            <div className="partner-item" key={index}>
              {partner}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Hero;