import React from "react";
import { Sparkles, ArrowRight } from "lucide-react";

import blackboxImg from "../../lanadingPage/assest/blackbox.png";
import peerImg from "../../lanadingPage/assest/peer.png";
import expertImg from "../../lanadingPage/assest/mentor.png";
import soundImg from "../../lanadingPage/assest/sound.png";
import saraImg from "../../lanadingPage/assest/saraimage.png";

const PORTAL_CARDS = [
  {
    id: "sara",
    area: "mizu",
    title: "Mizu",
    tag: "AI Companion • Always With You",
    description:
      "Your always-available wellbeing companion for late night overthinking, emotion, and gentle guidance.",
    image: saraImg,
    alt: "Mizu AI wellbeing companion",
    showSparkle: true,
  },
  {
    id: "blackbox",
    area: "blackbox",
    title: "BlackBox",
    tag: "Anonymous • Safe",
    description: "A judgement-free voice space to talk, vent, or just be heard.",
    image: blackboxImg,
    alt: "BlackBox voice space",
  },
  {
    id: "expert-connect",
    area: "expert",
    title: "Expert Connect",
    tag: "Certified • Trusted",
    description: "Book a session with certified mental health experts.",
    image: expertImg,
    alt: "Expert Connect therapy room",
  },
  {
    id: "sound-therapy",
    area: "sounds",
    title: "Sound Therapy",
    tag: "Relax • Focus",
    description: "Heal, focus, and feel calmer with curated sound journeys.",
    image: soundImg,
    alt: "Sound Therapy calming space",
  },
  {
    id: "peer-connect",
    area: "peer",
    title: "Peer Connect",
    tag: "Share • Heal",
    description: "Talk to trained student peers who truly understand.",
    image: peerImg,
    alt: "Peer Connect lounge",
  },
];

export default function ServicesSection({ onSelectService }) {
  const handleSelect = (serviceId) => {
    if (onSelectService) onSelectService(serviceId);
  };

  return (
    <section className="srv-section" id="services">
      <style>{`
        .srv-section {
          width: 100%;
          height: 100dvh;
          min-height: 640px;
          padding: clamp(14px, 2vh, 22px) clamp(12px, 2vw, 24px);
          // background: linear-gradient(180deg, #f7f4fc 0%, #f3eef2 100%);
          // color: #1c1930;
          box-sizing: border-box;
          font-family: "Inter", "Poppins", -apple-system, BlinkMacSystemFont, sans-serif;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
        }

        .srv-section *,
        .srv-section *::before,
        .srv-section *::after {
          box-sizing: border-box;
        }

        .srv-container {
          width: 100%;
          max-width: 1240px;
          height: 100%;
          margin: 0 auto;
          display: flex;
          min-height: 0;
        }

        .srv-mp-shell {
          width: 100%;
          height: 100%;
          min-height: 0;
          padding: clamp(18px, 2.4vh, 32px);
          // border-radius: 28px;
          // background:
          //   radial-gradient(circle at 96% 6%, rgba(216, 198, 245, 0.42) 0%, transparent 32%),
          //   linear-gradient(180deg, #faf9fc 0%, #f3eff9 100%);
          // border: 1px solid #e7e1f0;
          // box-shadow: 0 16px 40px rgba(24, 14, 46, 0.06);
          display: flex;
          flex-direction: column;
          // margin-: clamp(2.5rem, 4vw, 3.5rem);
        }

        .srv-mp-grid {
          flex: 1 1 auto;
          min-height: 0;
          height: 100%;
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          grid-template-rows: auto minmax(0, 1fr) minmax(0, 1fr);
          grid-template-areas:
            "mizu header header"
            "mizu blackbox expert"
            "sounds peer peer";
          gap: clamp(12px, 1.5vh, 20px);
          align-items: stretch;
        }

        .srv-mp-header {
          grid-area: header;
          display: flex;
          flex-direction: column;
          justify-content: center;
          padding: 4px 14px;
          min-height: 0;
        }

        .srv-mp-title {
          margin: 0;
          font-family: "Barlow Condensed", "Oswald", "Arial Narrow", "Impact", sans-serif;
          font-size: clamp(2.1rem, 4.2vh, 3.45rem);
          font-weight: 900;
          line-height: 0.94;
          letter-spacing: -0.01em;
          text-transform: uppercase;
          color: #141218;
        }

        .srv-mp-subtitle {
          margin: 6px 0 0;
          font-size: clamp(0.72rem, 1.05vh, 0.84rem);
          font-weight: 600;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: #8f8a9d;
        }

        .srv-mp-tagline {
          margin: 6px 0 0;
          max-width: 62ch;
          font-size: clamp(0.78rem, 1.15vh, 0.88rem);
          line-height: 1.4;
          color: #5b5070;
        }

        .srv-mp-card {
          position: relative;
          display: flex;
          flex-direction: column;
          background: #ffffff;
          border: 1px solid #e6e2ec;
          border-radius: 22px;
          padding: clamp(9px, 1.1vh, 12px) clamp(9px, 1.1vh, 12px) clamp(11px, 1.4vh, 16px);
          text-align: left;
          cursor: pointer;
          overflow: hidden;
          min-height: 0;
          height: 100%;
          box-shadow: 0 10px 26px rgba(24, 14, 46, 0.05);
          transition: transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease;
        }

        .srv-mp-card:hover {
          transform: translateY(-4px);
          border-color: #c7b6e8;
          box-shadow: 0 18px 36px rgba(36, 7, 77, 0.11);
        }

        .srv-mp-card--mizu { grid-area: mizu; }
        .srv-mp-card--blackbox { grid-area: blackbox; }
        .srv-mp-card--expert { grid-area: expert; }
        .srv-mp-card--sounds { grid-area: sounds; }
        .srv-mp-card--peer {
          grid-area: peer;
          flex-direction: row;
          align-items: stretch;
          gap: 18px;
          padding: clamp(9px, 1.1vh, 12px) clamp(14px, 1.8vh, 20px) clamp(9px, 1.1vh, 12px) clamp(9px, 1.1vh, 12px);
        }

        .srv-mp-media-shell {
          position: relative;
          width: 100%;
          flex: 1 1 auto;
          min-height: 0;
          border-radius: 16px;
          overflow: hidden;
          background: #ede6fa;
        }

        .srv-mp-card--peer .srv-mp-media-shell {
          width: 57%;
          flex: 0 0 57%;
          height: 100%;
        }

        .srv-mp-media-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.35s ease;
        }

        .srv-mp-card:hover .srv-mp-media-img {
          transform: scale(1.03);
        }

        .srv-mp-media-shell::after {
          content: "";
          position: absolute;
          left: -10%;
          right: -10%;
          bottom: -20px;
          height: 32px;
          background: #f5c400;
          transform: rotate(-8.5deg);
          pointer-events: none;
          z-index: 2;
        }

        .srv-mp-notch {
          position: absolute;
          right: 0;
          top: 24%;
          width: 13px;
          height: 52%;
          background: #f5c400;
          clip-path: polygon(0 14%, 100% 0, 100% 100%, 0 86%);
          z-index: 3;
          pointer-events: none;
        }

        .srv-mp-body {
          position: relative;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          flex: 0 0 auto;
          padding: clamp(8px, 1.2vh, 14px) 6px 2px;
          min-width: 0;
        }

        .srv-mp-card--peer .srv-mp-body {
          flex: 1 1 auto;
          padding: 8px 4px;
          justify-content: center;
        }

        .srv-mp-sparkle {
          color: #6d4aff;
          margin-bottom: 4px;
        }

        .srv-mp-heading-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .srv-mp-card-title {
          margin: 0;
          font-family: "Barlow Condensed", "Oswald", "Arial Narrow", "Impact", sans-serif;
          font-size: clamp(1.45rem, 2.6vh, 2rem);
          font-weight: 900;
          line-height: 0.96;
          text-transform: uppercase;
          color: #141218;
        }

        .srv-mp-dots {
          width: 72px;
          height: 20px;
          flex-shrink: 0;
          background-image: radial-gradient(#c6bdd6 1.6px, transparent 1.6px);
          background-size: 7.5px 7.5px;
          opacity: 0.9;
        }

        .srv-mp-pill {
          display: inline-flex;
          align-items: center;
          align-self: flex-start;
          margin-top: 7px;
          padding: 4px 12px;
          border-radius: 999px;
          background: #b59fd9;
          color: #221636;
          font-size: 0.65rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .srv-mp-footer {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 12px;
          margin-top: 8px;
        }

        .srv-mp-card--peer .srv-mp-footer {
          flex-direction: column;
          align-items: flex-start;
          margin-top: 10px;
        }

        .srv-mp-desc {
          margin: 0;
          font-size: clamp(0.76rem, 1.15vh, 0.85rem);
          line-height: 1.4;
          color: #4b4658;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .srv-mp-arrow-btn {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          border: 1.5px solid #2b2438;
          background: #ffffff;
          color: #141218;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: background 0.18s ease, color 0.18s ease, transform 0.18s ease;
        }

        .srv-mp-card:hover .srv-mp-arrow-btn {
          background: #24074d;
          border-color: #24074d;
          color: #ffffff;
          transform: translateX(2px);
        }

        .srv-mp-card--peer .srv-mp-arrow-btn {
          align-self: flex-end;
        }

        @media (max-width: 980px) {
          .srv-section {
            height: auto;
            min-height: 100dvh;
            overflow: visible;
          }

          .srv-container,
          .srv-mp-shell {
            height: auto;
          }

          .srv-mp-shell {
            padding: 22px 18px;
          }

          .srv-mp-grid {
            height: auto;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            grid-template-rows: auto;
            grid-template-areas:
              "header header"
              "mizu blackbox"
              "expert sounds"
              "peer peer";
          }

          .srv-mp-media-shell {
            flex: none;
            height: 164px;
          }

          .srv-mp-card--mizu .srv-mp-media-shell {
            height: 240px;
          }

          .srv-mp-card--peer {
            flex-direction: row;
            align-items: center;
          }

          .srv-mp-card--peer .srv-mp-media-shell {
            width: 48%;
            flex: 0 0 48%;
            height: 176px;
          }
        }

        @media (max-width: 680px) {
          .srv-mp-shell {
            padding: 16px 12px;
            border-radius: 22px;
          }

          .srv-mp-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            grid-template-areas:
              "header header"
              "mizu mizu"
              "blackbox expert"
              "sounds peer";
            gap: 12px;
          }

          .srv-mp-card {
            padding: 8px 8px 12px;
            border-radius: 18px;
          }

          .srv-mp-card--mizu .srv-mp-media-shell {
            height: 184px;
            border-radius: 14px;
          }

          .srv-mp-card--blackbox .srv-mp-media-shell,
          .srv-mp-card--expert .srv-mp-media-shell,
          .srv-mp-card--sounds .srv-mp-media-shell,
          .srv-mp-card--peer .srv-mp-media-shell {
            width: 100%;
            flex: none;
            height: 124px;
            border-radius: 14px;
          }

          .srv-mp-dots,
          .srv-mp-desc {
            display: none;
          }

          .srv-mp-card--mizu .srv-mp-desc {
            display: -webkit-box;
          }

          .srv-mp-card--peer {
            flex-direction: column;
            align-items: stretch;
            gap: 0;
          }

          .srv-mp-card--peer .srv-mp-footer {
            flex-direction: row;
            align-items: flex-end;
            justify-content: flex-end;
          }
        }
      `}</style>

      <div className="srv-container">
        <div className="srv-mp-shell">
          <div className="srv-mp-grid">
            <header className="srv-mp-header">
              <h2 className="srv-mp-title">Explore Services</h2>
              <p className="srv-mp-subtitle">
                Mental Health Ecosystem &bull; Calm. Supportive. Together.
              </p>
              <p className="srv-mp-tagline">
                Five core portals under one anonymous identity with institution-controlled care.
              </p>
            </header>

            {PORTAL_CARDS.map((portal) => (
              <button
                key={portal.id}
                type="button"
                className={`srv-mp-card srv-mp-card--${portal.area}`}
                onClick={() => handleSelect(portal.id)}
              >
                <div className="srv-mp-media-shell">
                  <img
                    src={portal.image}
                    alt={portal.alt}
                    className="srv-mp-media-img"
                    loading="lazy"
                  />
                  <span className="srv-mp-notch" aria-hidden="true" />
                </div>

                <div className="srv-mp-body">
                  {portal.showSparkle && (
                    <Sparkles
                      size={18}
                      className="srv-mp-sparkle"
                      aria-hidden="true"
                    />
                  )}

                  <div className="srv-mp-heading-row">
                    <h3 className="srv-mp-card-title">{portal.title}</h3>
                    <span className="srv-mp-dots" aria-hidden="true" />
                  </div>

                  <span className="srv-mp-pill">{portal.tag}</span>

                  <div className="srv-mp-footer">
                    <p className="srv-mp-desc">{portal.description}</p>
                    <span className="srv-mp-arrow-btn" aria-hidden="true">
                      <ArrowRight size={16} strokeWidth={2.2} />
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}