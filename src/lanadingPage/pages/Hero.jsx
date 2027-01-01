import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Play, ArrowRight, Sparkles } from "lucide-react";
import heroVideo from "../assest/hero-video.mp4";
import heroImg from "../assest/image1.png";
import heroMobileImg from "../assest/mobile-hero.png";
import clientLogo from "../../assets/logo.png";
import { usePageSeo } from "../../hooks/usePageSeo";

const FLIP_WORDS = ["CAMPUS", "UNIVERSITY", "SCHOOL"];

const PARTNERS = [
  { name: "Partner 1", logo: clientLogo },
  { name: "Partner 2", logo: clientLogo },
  { name: "Partner 3", logo: clientLogo },
  { name: "Partner 4", logo: clientLogo },
  { name: "Partner 5", logo: clientLogo },
];

const Hero = () => {
  const [wordIndex, setWordIndex] = useState(0);

  usePageSeo({
    title: "Eternia - Anonymous Emotional Support & Student Wellbeing Platform",
    description:
      "Feeling lonely, overwhelmed, or looking for someone to talk to? Explore private emotional support, peer connections, expert appointments and wellbeing experiences with Eternia.",
    keywords:
      "Anonymous emotional support, Online emotional support, Student mental health support, Mental wellbeing platform, I need someone to talk to, Anonymous mental health support online, Peer support for students, Emotional support for students, Safe space to talk online, Mental wellness for students, College student wellbeing, Talk to someone anonymously, Student emotional support, Online peer support, Academic stress support, Overthinking help, Someone to talk to online, Student wellbeing platform, Support for young adults, Judgement free support",
    path: "/",
  });

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const timer = setInterval(() => {
      setWordIndex((prev) => (prev + 1) % FLIP_WORDS.length);
    }, 2400);

    return () => clearInterval(timer);
  }, []);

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
        }

        .hero-enhanced .hero-vignette {
          display: block;
          position: absolute;
          inset: 0;
          z-index: 2;
          pointer-events: none;
          background: linear-gradient(
            180deg,
            transparent 0%,
            transparent 62%,
            rgba(255, 255, 255, 0.35) 80%,
            rgba(255, 255, 255, 0.92) 95%,
            #ffffff 100%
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
          max-width: 580px;
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          text-align: left;
        }

        .hero-enhanced .hero-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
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
          perspective: 600px;
        }

        .hero-flip-word {
          display: inline-block;
          color: #24074d;
          font-weight: 800;
          transform-origin: 50% 60%;
          transform-style: preserve-3d;
          animation: wordFlipIn 0.55s cubic-bezier(0.22, 1, 0.36, 1);
        }

        @keyframes wordFlipIn {
          0% {
            opacity: 0;
            transform: rotateX(-85deg) translateY(4px);
          }
          100% {
            opacity: 1;
            transform: rotateX(0deg) translateY(0);
          }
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

        /* Static Partners Circular Logo Row */
        .hero-enhanced .partners-section {
          position: relative;
          z-index: 3;
          width: 100%;
          max-width: none;
          margin: 0;
          padding: 1.4rem 1.25rem 2rem;
          background: linear-gradient(
            180deg,
            rgba(255, 255, 255, 0) 0%,
            rgba(255, 255, 255, 0.72) 45%,
            #ffffff 100%
          );
          text-align: center;
        }

        .hero-enhanced .partners-section h2 {
          margin: 0 0 0.95rem;
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: #462c63;
        }

        .hero-enhanced .partners-static-row,
        .hero-enhanced .partners-static-row * {
          animation: none !important;
          transition: none !important;
        }

        .hero-enhanced .partners-static-row {
          position: static !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          flex-wrap: wrap !important;
          gap: 1.35rem !important;
          width: 100% !important;
          transform: none !important;
        }

        .hero-enhanced .partner-logo-item {
          position: static !important;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 64px;
          height: 64px;
          padding: 6px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.94);
          border: 1px solid rgba(169, 139, 203, 0.42);
          box-shadow: 0 6px 18px rgba(46, 26, 71, 0.1);
          overflow: hidden;
          flex-shrink: 0;
          transform: none !important;
        }

        .hero-enhanced .partner-logo-img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          border-radius: 50%;
          display: block;
          transform: none !important;
        }

        @media (prefers-reduced-motion: reduce) {
          .hero-flip-word {
            animation: none !important;
          }
        }

        @media (max-width: 680px) {
          .hero-enhanced .hero-video-bg {
            display: none !important;
          }

          .hero-enhanced .hero-background {
            display: block !important;
            background-image: var(--mobile-bg) !important;
            background-size: cover !important;
            background-position: center bottom !important;
          }

          .hero-enhanced .hero-vignette {
            display: none !important;
          }

          .hero-enhanced .hero-container {
            flex: 1;
            justify-content: center !important;
            padding: 5.5rem 1.25rem 1.25rem !important;
            align-items: center !important;
            text-align: center !important;
          }

          .hero-enhanced .hero-content {
            align-items: center !important;
            text-align: center !important;
          }

          .hero-enhanced .hero-eyebrow {
            flex-wrap: wrap;
            justify-content: center;
            font-size: 0.68rem !important;
          }

          .hero-enhanced .hero-title {
            font-size: 2.35rem !important;
          }

          .hero-enhanced .hero-buttons {
            flex-direction: column !important;
            align-items: stretch !important;
          }

          .hero-enhanced .primary-cta,
          .hero-enhanced .secondary-cta {
            width: 100% !important;
            min-height: 48px !important;
            justify-content: center !important;
          }

          .hero-enhanced .partners-section {
            padding: 0.9rem 1rem 1.35rem !important;
            background: linear-gradient(
              180deg,
              rgba(255, 255, 255, 0.25) 0%,
              rgba(255, 255, 255, 0.92) 55%,
              #ffffff 100%
            ) !important;
            backdrop-filter: blur(12px) !important;
          }

          .hero-enhanced .partner-logo-item {
            width: 56px;
            height: 56px;
          }
        }
      `}</style>

      <video
        className="hero-video-bg"
        src={heroVideo}
        poster={heroImg}
        autoPlay
        loop
        muted
        playsInline
      />

      <div className="hero-background" />
      <div className="hero-overlay" />
      <div className="hero-vignette" />

      <div className="hero-container">
        <div className="hero-content">
          <p className="hero-eyebrow">
            <Sparkles size={14} color="#f4c430" />
            <span>YOUR SAFE SPACE IN</span>
            <span key={FLIP_WORDS[wordIndex]} className="hero-flip-word">
              {FLIP_WORDS[wordIndex]}
            </span>
            <span>...</span>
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
            <Link to="/inquiry" className="primary-cta">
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
        </div>
      </div>

      <div className="partners-section">
        <h2>Our Partners &amp; Clients</h2>
        <div
          className="partners-static-row"
          style={{ animation: "none", transform: "none" }}
        >
          {PARTNERS.map((partner) => (
            <div
              className="partner-logo-item"
              key={partner.name}
              title={partner.name}
              style={{ animation: "none", transform: "none" }}
            >
              <img
                src={partner.logo}
                alt={partner.name}
                className="partner-logo-img"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Hero;