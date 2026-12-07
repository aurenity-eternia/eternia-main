import React from "react";

export default function ServicesSection({ onSelectService }) {
  const handleSelect = (serviceId) => {
    if (onSelectService) onSelectService(serviceId);
  };

  return (
    <section className="srv-section">
      <style>{`
        .srv-section {
          width: 100%;
          min-height: 100vh;
          padding: 4.5rem 1.5rem 5rem;
          background: radial-gradient(circle at 50% 0%, #1d1035 0%, #0d0719 55%, #07030f 100%);
          color: #ffffff;
          box-sizing: border-box;
          font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }

        .srv-container {
          max-width: 1120px;
          margin: 0 auto;
        }

        /* Header */
        .srv-header {
          text-align: center;
          max-width: 680px;
          margin: 0 auto 3rem;
        }
        .srv-title {
          margin: 0 0 0.65rem;
          font-size: clamp(1.85rem, 3vw, 2.35rem);
          font-weight: 800;
          letter-spacing: -0.025em;
          color: #ffffff;
        }
        .srv-subtitle {
          margin: 0 0 0.35rem;
          font-size: 0.98rem;
          font-weight: 500;
          color: #c4b8db;
        }
        .srv-tagline {
          margin: 0;
          font-size: 0.9rem;
          line-height: 1.5;
          color: #9e91b8;
        }

        /* 3-Column Asymmetric Bento Grid */
        .srv-bento {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 1.25rem;
          align-items: stretch;
        }

        .srv-col {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }

        /* Base Card */
        .srv-card {
          position: relative;
          border-radius: 18px;
          overflow: hidden;
          border: 1px solid rgba(196, 168, 255, 0.16);
          background: #150c26;
          padding: 1.5rem 1.55rem;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          cursor: pointer;
          text-align: left;
          box-shadow: 0 18px 40px rgba(0, 0, 0, 0.45);
          transition: transform 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease;
        }
        .srv-card:hover {
          transform: translateY(-3px);
          border-color: rgba(168, 85, 247, 0.55);
          box-shadow: 0 24px 50px rgba(88, 28, 135, 0.32);
        }

        /* Card Heights */
        .srv-card-blackbox {
          min-height: 225px;
          background:
            radial-gradient(circle at 68% 72%, rgba(217, 119, 255, 0.26) 0%, transparent 45%),
            radial-gradient(circle at 20% 20%, rgba(109, 40, 217, 0.38) 0%, transparent 60%),
            linear-gradient(160deg, #21103d 0%, #110822 100%);
        }
        .srv-card-peer {
          min-height: 275px;
          flex: 1;
          background:
            radial-gradient(circle at 60% 45%, rgba(192, 132, 252, 0.25) 0%, transparent 48%),
            radial-gradient(circle at 30% 80%, rgba(126, 34, 206, 0.35) 0%, transparent 60%),
            linear-gradient(165deg, #241242 0%, #100720 100%);
        }
        .srv-card-expert {
          min-height: 315px;
          flex: 1;
          background:
            radial-gradient(circle at 75% 58%, rgba(251, 191, 36, 0.22) 0%, transparent 42%),
            radial-gradient(circle at 35% 70%, rgba(147, 51, 234, 0.32) 0%, transparent 58%),
            linear-gradient(160deg, #23113f 0%, #120924 100%);
        }
        .srv-card-sound {
          min-height: 185px;
          background:
            radial-gradient(circle at 50% 80%, rgba(45, 212, 191, 0.2) 0%, transparent 50%),
            radial-gradient(circle at 20% 25%, rgba(16, 185, 129, 0.16) 0%, transparent 55%),
            linear-gradient(160deg, #102624 0%, #0a1418 100%);
        }
        .srv-card-sara {
          min-height: 520px;
          height: 100%;
          border: 2px solid #9333ea;
          box-shadow: 0 0 28px rgba(147, 51, 234, 0.32), 0 22px 48px rgba(0, 0, 0, 0.5);
          background:
            radial-gradient(circle at 68% 28%, rgba(196, 181, 253, 0.22) 0%, transparent 36%),
            radial-gradient(circle at 45% 65%, rgba(59, 130, 246, 0.3) 0%, transparent 55%),
            linear-gradient(175deg, #131c42 0%, #0c122e 52%, #090d24 100%);
        }
        .srv-card-sara:hover {
          border-color: #a855f7;
          box-shadow: 0 0 36px rgba(168, 85, 247, 0.46), 0 26px 54px rgba(0, 0, 0, 0.58);
        }

        /* Optional Background Artwork Layer (if you pass image URLs) */
        .srv-bg-art {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          opacity: 0.55;
          pointer-events: none;
          transition: transform 0.35s ease, opacity 0.25s ease;
        }
        .srv-card:hover .srv-bg-art {
          transform: scale(1.03);
          opacity: 0.65;
        }
        .srv-scrim {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            180deg,
            rgba(13, 7, 26, 0.72) 0%,
            rgba(13, 7, 26, 0.25) 55%,
            rgba(10, 5, 20, 0.78) 100%
          );
          pointer-events: none;
        }

        /* Card Typography & Header */
        .srv-card-top {
          position: relative;
          z-index: 2;
        }
        .srv-card-heading {
          display: flex;
          align-items: center;
          gap: 0.55rem;
          margin: 0 0 0.5rem;
          font-size: 1.25rem;
          font-weight: 700;
          color: #ffffff;
          letter-spacing: -0.015em;
        }
        .srv-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .srv-card-desc {
          margin: 0;
          font-size: 0.88rem;
          line-height: 1.48;
          color: rgba(235, 228, 248, 0.85);
          max-width: 260px;
        }

        /* Bottom Action Buttons */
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
          padding: 0.52rem 1.05rem;
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.35);
          background: rgba(24, 14, 44, 0.62);
          backdrop-filter: blur(8px);
          color: #ffffff;
          font-size: 0.82rem;
          font-weight: 600;
          transition: background 0.18s ease, border-color 0.18s ease;
        }
        .srv-card:hover .srv-pill-cta {
          background: rgba(126, 34, 206, 0.68);
          border-color: rgba(233, 213, 255, 0.75);
        }

        .srv-circle-cta {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          border: 1px solid rgba(255, 255, 255, 0.35);
          background: rgba(20, 12, 38, 0.58);
          backdrop-filter: blur(8px);
          color: #ffffff;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: background 0.18s ease, border-color 0.18s ease, transform 0.18s ease;
        }
        .srv-card:hover .srv-circle-cta {
          background: rgba(126, 34, 206, 0.72);
          border-color: rgba(233, 213, 255, 0.8);
          transform: translateX(2px);
        }

        /* Subtle Ambient Illustrations for Cards */
        .srv-ambient-glow {
          position: absolute;
          pointer-events: none;
          z-index: 1;
        }

        @media (max-width: 960px) {
          .srv-bento {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .srv-col-sara {
            grid-column: span 2;
          }
          .srv-card-sara {
            min-height: 340px;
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

      <div className="srv-container">
        {/* Section Heading */}
        <header className="srv-header">
          <h2 className="srv-title">Services</h2>
          <p className="srv-subtitle">Your wellness toolkit</p>
          <p className="srv-tagline">
            Eight powerful modules. One anonymous identity. Complete institutional control.
          </p>
        </header>

        {/* Bento Grid */}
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
              <div className="srv-scrim" />
              <div className="srv-card-top">
                <h3 className="srv-card-heading">
                  <span className="srv-icon" aria-hidden="true">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                      <rect x="3" y="9" width="2.2" height="6" rx="1.1" fill="#FACC15" />
                      <rect x="7" y="5" width="2.2" height="14" rx="1.1" fill="#FACC15" />
                      <rect x="11" y="7" width="2.2" height="10" rx="1.1" fill="#FACC15" />
                      <rect x="15" y="4" width="2.2" height="12" rx="1.1" fill="#FACC15" />
                      <path
                        d="M19.5 14L20.3 16.2L22.5 17L20.3 17.8L19.5 20L18.7 17.8L16.5 17L18.7 16.2L19.5 14Z"
                        fill="#FDE047"
                      />
                    </svg>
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
                  <span aria-hidden="true">→</span>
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
              <div className="srv-scrim" />
              <div className="srv-card-top">
                <h3 className="srv-card-heading">
                  <span className="srv-icon" aria-hidden="true">
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#E9D5FF"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="9" cy="8" r="3" />
                      <circle cx="16" cy="9" r="2.5" />
                      <path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5" />
                      <path d="M14.5 14.5c2.2.3 4 1.9 4 4.5" />
                    </svg>
                  </span>
                  <span>Peer Connect</span>
                </h3>
                <p className="srv-card-desc">
                  Talk to trained student peers who truly understand.
                </p>
              </div>

              <div className="srv-card-bottom">
                <span className="srv-circle-cta" aria-label="Open Peer Connect">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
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
              <div className="srv-scrim" />
              <div className="srv-card-top">
                <h3 className="srv-card-heading">
                  <span className="srv-icon" aria-hidden="true">
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#F3E8FF"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3" />
                      <path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4" />
                      <circle cx="20" cy="10" r="2" />
                    </svg>
                  </span>
                  <span>Expert Connect</span>
                </h3>
                <p className="srv-card-desc">
                  Book a session with certified mental health experts.
                </p>
              </div>

              <div className="srv-card-bottom">
                <span className="srv-circle-cta" aria-label="Open Expert Connect">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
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
              <div className="srv-scrim" />
              <div className="srv-card-top">
                <h3 className="srv-card-heading">
                  <span className="srv-icon" aria-hidden="true">
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M12 4c2.2 2.6 3.2 5.2 3.2 7.8 0 2.5-1.4 4.5-3.2 5.7-1.8-1.2-3.2-3.2-3.2-5.7C8.8 9.2 9.8 6.6 12 4Z" />
                      <path d="M6.2 9.5c2.4.7 4.2 2.4 4.9 4.8-1.9 1.2-4.3 1.3-6.4.2-1.2-1.8-.8-3.8 1.5-5Z" />
                      <path d="M17.8 9.5c-2.4.7-4.2 2.4-4.9 4.8 1.9 1.2 4.3 1.3 6.4.2 1.2-1.8.8-3.8-1.5-5Z" />
                    </svg>
                  </span>
                  <span>Sound Therapy</span>
                </h3>
                <p className="srv-card-desc">
                  Heal, focus, and feel calmer with curated sound journeys.
                </p>
              </div>

              <div className="srv-card-bottom">
                <span className="srv-circle-cta" aria-label="Open Sound Therapy">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                </span>
              </div>
            </div>
          </div>

          {/* Column 3: Full-Height SARA Card */}
          <div className="srv-col srv-col-sara">
            <div
              role="button"
              tabIndex={0}
              className="srv-card srv-card-sara"
              onClick={() => handleSelect("sara")}
              onKeyDown={(e) => e.key === "Enter" && handleSelect("sara")}
            >
              {/* Crescent Moon & Starry Ambient Accent */}
              <svg
                className="srv-ambient-glow"
                style={{ right: "24px", top: "28px", opacity: 0.75 }}
                width="140"
                height="140"
                viewBox="0 0 140 140"
                fill="none"
              >
                <path
                  d="M96 36a24 24 0 1 0 22 33 19 19 0 1 1-22-33Z"
                  fill="rgba(226, 232, 255, 0.25)"
                />
                <circle cx="32" cy="24" r="1.5" fill="#E0E7FF" />
                <circle cx="64" cy="18" r="1.2" fill="#C7D2FE" />
                <circle cx="118" cy="22" r="1.6" fill="#FFFFFF" />
                <circle cx="48" cy="54" r="1.3" fill="#A5B4FC" />
              </svg>

              <div className="srv-card-top">
                <h3 className="srv-card-heading">
                  <span className="srv-icon" aria-hidden="true">
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#E9D5FF"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M12 2L14.6 9.4L22 12L14.6 14.6L12 22L9.4 14.6L2 12L9.4 9.4L12 2Z" />
                    </svg>
                  </span>
                  <span>SARA</span>
                </h3>
                <p className="srv-card-desc">
                  Your always-available wellbeing companion
                </p>
              </div>

              <div className="srv-card-bottom">
                <span className="srv-circle-cta" aria-label="Open SARA">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}