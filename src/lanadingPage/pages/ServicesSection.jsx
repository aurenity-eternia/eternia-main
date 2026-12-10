import React from "react";
import {
  AudioLines,
  Users,
  Stethoscope,
  Music,
  Sparkles,
  ArrowRight,
} from "lucide-react";

import blackboxImg from "../../lanadingPage/assest/blackbox.png";
import peerImg from "../../lanadingPage/assest/peer.png";
import expertImg from "../../lanadingPage/assest/mentor.png";
import soundImg from "../../lanadingPage/assest/sound.png";
import saraImg from "../../lanadingPage/assest/saraimage.png";

export default function ServicesSection({ onSelectService }) {
  const handleSelect = (serviceId) => {
    if (onSelectService) onSelectService(serviceId);
  };

  return (
    <section className="srv-section" id="services">
      <style>{`
        .srv-section {
          width: 100%;
          min-height: 100vh;
          padding: 5.5rem 1.5rem 6rem;
          background: #ffffff;
          color: #221830;
          box-sizing: border-box;
          font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          position: relative;
          overflow: hidden;
        }

        .srv-container {
          max-width: 1180px;
          margin: 0 auto;
          position: relative;
          z-index: 2;
        }

        /* Header */
        .srv-header {
          text-align: center;
          max-width: 680px;
          margin: 0 auto 3.5rem;
        }
        .srv-title {
          margin: 0 0 0.65rem;
          font-size: clamp(2rem, 3.5vw, 2.65rem);
          font-weight: 800;
          letter-spacing: -0.025em;
          color: #221830;
        }
        .srv-title span {
          color: #f4c430;
        }
        .srv-subtitle {
          margin: 0 0 0.45rem;
          font-size: 0.85rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.15em;
          color: #8c6bb1;
        }
        .srv-tagline {
          margin: 0;
          font-size: 0.95rem;
          line-height: 1.6;
          color: #5b4d70;
        }

        /* 3-Column Bento Grid */
        .srv-bento {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 1.35rem;
          align-items: stretch;
        }

        .srv-col {
          display: flex;
          flex-direction: column;
          gap: 1.35rem;
        }

        /* Base Image Card with Blackish Backdrop */
        .srv-card {
          position: relative;
          border-radius: 24px;
          overflow: hidden;
          border: 1px solid rgba(255, 255, 255, 0.14);
          background-color: #08060c;
          padding: 1.65rem;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          cursor: pointer;
          text-align: left;
          color: #ffffff;
          box-shadow: 0 16px 38px rgba(8, 6, 14, 0.24);
          transition: transform 0.28s ease, border-color 0.28s ease, box-shadow 0.28s ease;
        }

        .srv-card:hover {
          transform: translateY(-4px);
          border-color: #f4c430;
          box-shadow: 0 22px 46px rgba(8, 6, 14, 0.34);
        }

        /* Blurred & Dimmed Background Image Layer */
        .srv-card-bg {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          z-index: 0;
          filter: blur(1px) brightness(1);
          transform: scale(1.06);
          transition: transform 0.45s ease, filter 0.35s ease;
        }

        .srv-card:hover .srv-card-bg {
          filter: blur(0.5px) brightness(0.82);
          transform: scale(1.1);
        }

        /* Deep Blackish Gradient Overlay */
        .srv-card-scrim {
          position: absolute;
          inset: 0;
          z-index: 1;
          background: linear-gradient(
            180deg,
            rgba(7, 5, 11, 0.66) 0%,
            rgba(9, 7, 14, 0.49) 50%,
            rgba(6, 4, 10, 0.59) 100%
          );
          pointer-events: none;
        }

        /* Card Heights */
        .srv-card-blackbox {
          min-height: 245px;
        }

        .srv-card-peer {
          min-height: 285px;
          flex: 1;
        }

        .srv-card-expert {
          min-height: 315px;
          flex: 1;
        }

        .srv-card-sound {
          min-height: 215px;
        }

        .srv-card-sara {
          min-height: 550px;
          height: 100%;
          border: 1.5px solid rgba(255, 255, 255, 0.2);
        }

        /* Crisp Unboxed Card Typography */
        .srv-card-top {
          position: relative;
          z-index: 2;
        }

        .srv-card-heading {
          display: flex;
          align-items: center;
          gap: 0.6rem;
          margin: 0 0 0.55rem;
          font-size: 1.3rem;
          font-weight: 700;
          color: #ffffff;
          letter-spacing: -0.015em;
          text-shadow: 0 2px 12px rgba(0, 0, 0, 0.75);
        }

        .srv-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: #f4c430;
          flex-shrink: 0;
        }

        .srv-card-desc {
          margin: 0;
          font-size: 0.9rem;
          line-height: 1.5;
          color: rgba(255, 255, 255, 0.92);
          max-width: 270px;
          text-shadow: 0 1px 10px rgba(0, 0, 0, 0.75);
        }

        /* Card Bottom CTAs */
        .srv-card-bottom {
          position: relative;
          z-index: 2;
          display: flex;
          justify-content: flex-end;
          align-items: center;
          margin-top: 1.25rem;
        }

        .srv-pill-cta {
          display: inline-flex;
          align-items: center;
          gap: 0.45rem;
          padding: 0.55rem 1.15rem;
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.28);
          background: rgba(10, 8, 15, 0.76);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          color: #ffffff;
          font-size: 0.84rem;
          font-weight: 600;
          transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease, transform 0.2s ease;
        }

        .srv-card:hover .srv-pill-cta {
          background: #f4c430;
          border-color: #f4c430;
          color: #160e21;
          transform: translateX(2px);
        }

        .srv-circle-cta {
          width: 42px;
          height: 42px;
          border-radius: 50%;
          border: 1px solid rgba(255, 255, 255, 0.28);
          background: rgba(10, 8, 15, 0.76);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          color: #ffffff;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease, transform 0.2s ease;
        }

        .srv-card:hover .srv-circle-cta {
          background: #f4c430;
          border-color: #f4c430;
          color: #160e21;
          transform: translateX(2px);
        }

        /* Responsive */
        @media (max-width: 960px) {
          .srv-bento {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .srv-col-sara {
            grid-column: span 2;
          }
          .srv-card-sara {
            min-height: 360px;
          }
        }

        @media (max-width: 640px) {
          .srv-bento {
            grid-template-columns: 1fr;
          }
          .srv-col-sara {
            grid-column: span 1;
          }
        }
      `}</style>

      <div className="srv-container" id="services">
        {/* Section Heading */}
        <header className="srv-header">
          <h2 className="srv-title">
            Explore <span>Services</span>
          </h2>
          <p className="srv-subtitle">Your wellness toolkit</p>
          <p className="srv-tagline">
            Eight powerful modules. One anonymous identity. Complete institutional control.
          </p>
        </header>

        {/* 3-Column Bento Grid */}
        <div className="srv-bento">
          {/* Column 1: BlackBox + Peer Connect */}
          <div className="srv-col">
            {/* BlackBox Card */}
            <div
              role="button"
              tabIndex={0}
              className="srv-card srv-card-blackbox"
              onClick={() => handleSelect("blackbox")}
              onKeyDown={(e) => e.key === "Enter" && handleSelect("blackbox")}
            >
              <img src={blackboxImg} alt="BlackBox voice space" className="srv-card-bg" />
              <div className="srv-card-scrim" />

              <div className="srv-card-top">
                <h3 className="srv-card-heading">
                  <span className="srv-icon" aria-hidden="true">
                    <AudioLines size={22} />
                  </span>
                  <span>BlackBox</span>
                </h3>
                <p className="srv-card-desc">
                  A judgement-free voice space to talk, vent, or just be heard.
                </p>
              </div>

              <div className="srv-card-bottom">
                <span className="srv-pill-cta">
                  <span>Enter Blackbox</span>
                  <ArrowRight size={15} />
                </span>
              </div>
            </div>

            {/* Peer Connect Card */}
            <div
              role="button"
              tabIndex={0}
              className="srv-card srv-card-peer"
              onClick={() => handleSelect("peer-connect")}
              onKeyDown={(e) => e.key === "Enter" && handleSelect("peer-connect")}
            >
              <img src={peerImg} alt="Peer Connect lounge" className="srv-card-bg" />
              <div className="srv-card-scrim" />

              <div className="srv-card-top">
                <h3 className="srv-card-heading">
                  <span className="srv-icon" aria-hidden="true">
                    <Users size={22} />
                  </span>
                  <span>Peer Connect</span>
                </h3>
                <p className="srv-card-desc">
                  Talk to trained student peers who truly understand.
                </p>
              </div>

              <div className="srv-card-bottom">
                <span className="srv-circle-cta" aria-label="Open Peer Connect">
                  <ArrowRight size={17} />
                </span>
              </div>
            </div>
          </div>

          {/* Column 2: Expert Connect + Sound Therapy */}
          <div className="srv-col">
            {/* Expert Connect Card */}
            <div
              role="button"
              tabIndex={0}
              className="srv-card srv-card-expert"
              onClick={() => handleSelect("expert-connect")}
              onKeyDown={(e) => e.key === "Enter" && handleSelect("expert-connect")}
            >
              <img src={expertImg} alt="Expert Connect therapy room" className="srv-card-bg" />
              <div className="srv-card-scrim" />

              <div className="srv-card-top">
                <h3 className="srv-card-heading">
                  <span className="srv-icon" aria-hidden="true">
                    <Stethoscope size={22} />
                  </span>
                  <span>Expert Connect</span>
                </h3>
                <p className="srv-card-desc">
                  Book a session with certified mental health experts.
                </p>
              </div>

              <div className="srv-card-bottom">
                <span className="srv-circle-cta" aria-label="Open Expert Connect">
                  <ArrowRight size={17} />
                </span>
              </div>
            </div>

            {/* Sound Therapy Card */}
            <div
              role="button"
              tabIndex={0}
              className="srv-card srv-card-sound"
              onClick={() => handleSelect("sound-therapy")}
              onKeyDown={(e) => e.key === "Enter" && handleSelect("sound-therapy")}
            >
              <img src={soundImg} alt="Sound Therapy calming space" className="srv-card-bg" />
              <div className="srv-card-scrim" />

              <div className="srv-card-top">
                <h3 className="srv-card-heading">
                  <span className="srv-icon" aria-hidden="true">
                    <Music size={22} />
                  </span>
                  <span>Sound Therapy</span>
                </h3>
                <p className="srv-card-desc">
                  Heal, focus, and feel calmer with curated sound journeys.
                </p>
              </div>

              <div className="srv-card-bottom">
                <span className="srv-circle-cta" aria-label="Open Sound Therapy">
                  <ArrowRight size={17} />
                </span>
              </div>
            </div>
          </div>

          {/* Column 3: Full-Height Mizu Card */}
          <div className="srv-col srv-col-sara">
            <div
              role="button"
              tabIndex={0}
              className="srv-card srv-card-sara"
              onClick={() => handleSelect("sara")}
              onKeyDown={(e) => e.key === "Enter" && handleSelect("sara")}
            >
              <img src={saraImg} alt="Mizu AI wellbeing companion" className="srv-card-bg" />
              <div className="srv-card-scrim" />

              <div className="srv-card-top">
                <h3 className="srv-card-heading">
                  <span className="srv-icon" aria-hidden="true">
                    <Sparkles size={22} />
                  </span>
                  <span>Mizu</span>
                </h3>
                <p className="srv-card-desc">
                  Your always-available wellbeing companion for late night overthinking, emotion, and gentle guidance.
                </p>
              </div>

              <div className="srv-card-bottom">
                <span className="srv-pill-cta">
                  <span>Chat with Mizu</span>
                  <ArrowRight size={15} />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}