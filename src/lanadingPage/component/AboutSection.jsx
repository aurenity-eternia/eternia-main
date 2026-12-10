import React from "react";

export default function AboutSection({ illustrationSrc }) {
  const missionPoints = [
    "Mission - Zero stigma wellness",
    "Users - 50,000+ students",
    "Reach - 50+ institutions",
    "Sessions - 100,000+ delivered",
  ];

  const securityPoints = [
    "AES-256 encryption for all personal data",
    "Device-level binding for accountability",
    "Institution-controlled data access",
    "Anonymity in all peer interactions",
    "Formal escalation protocols",
  ];

  return (
    <section className="abt-section" id="about">
      <style>{`
        .abt-section {
          position: relative;
          width: 100%;
          padding: clamp(3.5rem, 7vw, 5.5rem) clamp(1rem, 4vw, 2rem);
          background:
            radial-gradient(circle at 50% 88%, rgba(169, 139, 203, 0.2) 0%, transparent 55%),
            radial-gradient(circle at 12% 20%, rgba(244, 196, 48, 0.14) 0%, transparent 45%),
            linear-gradient(180deg, #ffffff 0%, #faf6fe 55%, #f4edfb 100%);
          color: #160e21;
          overflow: hidden;
          box-sizing: border-box;
          font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }

        .abt-section *,
        .abt-section *::before,
        .abt-section *::after {
          box-sizing: border-box;
        }

        /* Top-Left Portrait Artwork */
        .abt-portrait-wrap {
          position: absolute;
          top: 0.75rem;
          left: max(0px, calc(50% - 620px));
          width: 245px;
          max-width: 34vw;
          pointer-events: none;
          z-index: 1;
          mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0.95) 68%, transparent 100%);
          -webkit-mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0.95) 68%, transparent 100%);
        }
        .abt-portrait-img {
          width: 100%;
          height: auto;
          display: block;
          object-fit: contain;
          filter: drop-shadow(0 16px 32px rgba(169, 139, 203, 0.35));
        }

        .abt-container {
          position: relative;
          z-index: 2;
          max-width: 1080px;
          width: 100%;
          margin: 0 auto;
        }

        /* Centered Top Header & Narrative */
        .abt-header {
          text-align: center;
          max-width: 820px;
          margin: 0 auto clamp(2.5rem, 5vw, 4rem);
        }
        .abt-title {
          margin: 0 0 clamp(1rem, 2.5vw, 1.45rem);
          font-size: clamp(1.75rem, 3.6vw, 2.5rem);
          font-weight: 800;
          letter-spacing: -0.025em;
          line-height: 1.15;
          color: #160e21;
        }
        .abt-title span {
          background: linear-gradient(95deg, #3b2259 0%, #5e388a 55%, #8f5614 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .abt-lead {
          margin: 0 0 clamp(1rem, 2vw, 1.35rem);
          font-size: clamp(0.95rem, 1.45vw, 1.06rem);
          line-height: 1.65;
          color: #1c1329;
          font-weight: 600;
        }
        .abt-sublead {
          margin: 0;
          font-size: clamp(0.9rem, 1.35vw, 1.02rem);
          line-height: 1.65;
          color: #291c3b;
          font-weight: 500;
        }

        /* 2-Column Pillars */
        .abt-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: clamp(1.25rem, 3vw, 2.5rem);
          align-items: stretch;
          margin-bottom: clamp(2.5rem, 5vw, 4.25rem);
        }
        .abt-col {
          display: flex;
          flex-direction: column;
          padding: clamp(1.4rem, 3vw, 2.15rem);
          border-radius: clamp(18px, 2.5vw, 24px);
          background: #ffffff;
          border: 1.5px solid rgba(169, 139, 203, 0.45);
          box-shadow:
            0 16px 36px rgba(169, 139, 203, 0.16),
            inset 0 1px 0 #ffffff;
          transition: transform 0.25s ease, box-shadow 0.25s ease;
        }
        .abt-col:hover {
          transform: translateY(-2px);
          box-shadow: 0 20px 42px rgba(169, 139, 203, 0.22);
        }
        .abt-col:last-child {
          border-color: rgba(244, 196, 48, 0.65);
          background: linear-gradient(165deg, #ffffff 0%, #fdf9ee 100%);
          box-shadow:
            0 16px 36px rgba(244, 196, 48, 0.16),
            0 4px 16px rgba(169, 139, 203, 0.12);
        }
        .abt-col-heading {
          margin: 0 0 1rem;
          font-size: clamp(1.2rem, 2.2vw, 1.65rem);
          font-weight: 800;
          letter-spacing: -0.02em;
          line-height: 1.25;
        }
        .abt-heading-gradient {
          background: linear-gradient(95deg, #160e21 0%, #3b2259 55%, #5e388a 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .abt-heading-split {
          color: #160e21;
        }
        .abt-heading-split span {
          background: linear-gradient(95deg, #4c2c72 0%, #8f5614 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .abt-col-desc {
          margin: 0 0 1.35rem;
          font-size: clamp(0.88rem, 1.25vw, 0.95rem);
          line-height: 1.65;
          color: #241933;
          font-weight: 500;
        }

        .abt-list {
          margin: 0;
          padding-left: 1.25rem;
          display: flex;
          flex-direction: column;
          gap: 0.6rem;
          font-size: clamp(0.88rem, 1.25vw, 0.95rem);
          line-height: 1.55;
          color: #160e21;
          font-weight: 600;
        }
        .abt-list li {
          padding-left: 0.25rem;
        }
        .abt-list li::marker {
          color: #5e388a;
          font-weight: 700;
        }
        .abt-col:last-child .abt-list li::marker {
          color: #9e650d;
        }

        /* Bottom Scale & Trust Footer */
        .abt-footer {
          text-align: center;
          padding-top: 0.25rem;
        }
        .abt-footer-title {
          display: inline-block;
          margin: 0;
          padding: 0.75rem clamp(1.35rem, 3.5vw, 2rem);
          border-radius: 999px;
          background: linear-gradient(135deg, #2b1b42 0%, #241933 100%);
          border: 1.5px solid #f4c430;
          font-size: clamp(1rem, 1.8vw, 1.35rem);
          font-weight: 750;
          letter-spacing: -0.015em;
          color: #ffffff;
          box-shadow:
            0 12px 28px rgba(36, 25, 51, 0.22),
            0 0 18px rgba(244, 196, 48, 0.25);
        }

        /* Tablet & Below */
        @media (max-width: 900px) {
          .abt-portrait-wrap {
            position: relative;
            left: auto;
            top: auto;
            margin: 0 auto 1.25rem;
            width: 170px;
            max-width: 45vw;
          }
          .abt-grid {
            grid-template-columns: 1fr;
          }
        }

        /* Mobile */
        @media (max-width: 600px) {
          .abt-header {
            text-align: left;
          }
          .abt-footer-title {
            display: block;
            width: 100%;
            text-align: center;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .abt-col {
            transition: none;
          }
        }
      `}</style>

      {/* Optional Top-Left Character Illustration */}
      {illustrationSrc && (
        <div className="abt-portrait-wrap" aria-hidden="true">
          {/* <img
            src={illustrationSrc}
            alt=""
            className="abt-portrait-img"
          /> */}
        </div>
      )}

      <div className="abt-container">
        {/* Top Heading & Intro Paragraphs */}
        <header className="abt-header">
          <h2 className="abt-title">
            About <span>Eternia</span>
          </h2>

          <p className="abt-lead">
            Eternia is India&apos;s first fully anonymous, institution-controlled student mental health platform. We believe that
            mental health support should be accessible without fear of judgment or identity exposure.
          </p>

          <p className="abt-sublead">
            Built with privacy-by-design architecture, DPDP 2023 compliance, and a unique ECC (Eternia Care Credits)
            economy. Eternia empowers colleges to provide professional counselling, peer support, and self-help tools to
            every student, anonymously.
          </p>
        </header>

        {/* Two-Column Content */}
        <div className="abt-grid">
          {/* Left Column */}
          <div className="abt-col">
            <h3 className="abt-col-heading abt-heading-gradient">
              You are completely anonymous
            </h3>

            <p className="abt-col-desc">
              No real names. No email. No phone number. Your identity is protected by AES-256 encryption and
              accessible only under formal crisis protocols authorized by your institution.
            </p>

            <ol className="abt-list">
              {missionPoints.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </div>

          {/* Right Column */}
          <div className="abt-col">
            <h3 className="abt-col-heading abt-heading-split">
              Your <span>Data, Your</span> Control
            </h3>

            <p className="abt-col-desc">
              Student identity is encrypted and accessed only under formal crisis protocols.
            </p>

            <ol className="abt-list">
              {securityPoints.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </div>
        </div>

        {/* Bottom Statement */}
        <div className="abt-footer">
          <h3 className="abt-footer-title">Built for scale &amp; trust</h3>
        </div>
      </div>
    </section>
  );
}