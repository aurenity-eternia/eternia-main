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
          padding: 5rem 1.5rem 5.5rem;
          background:
            radial-gradient(circle at 50% 88%, rgba(88, 28, 135, 0.24) 0%, transparent 55%),
            radial-gradient(circle at 12% 20%, rgba(126, 34, 206, 0.16) 0%, transparent 45%),
            linear-gradient(180deg, #07040d 0%, #0d0618 55%, #120722 100%);
          color: #ffffff;
          overflow: hidden;
          box-sizing: border-box;
          font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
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
          filter: drop-shadow(0 16px 32px rgba(0, 0, 0, 0.65));
        }

        .abt-container {
          position: relative;
          z-index: 2;
          max-width: 1080px;
          margin: 0 auto;
        }

        /* Centered Top Header & Narrative */
        .abt-header {
          text-align: center;
          max-width: 820px;
          margin: 0 auto 4rem;
        }
        .abt-title {
          margin: 0 0 1.45rem;
          font-size: clamp(1.85rem, 3vw, 2.35rem);
          font-weight: 800;
          letter-spacing: -0.025em;
          color: #ffffff;
        }
        .abt-title span {
          background: linear-gradient(95deg, #c084fc 0%, #9333ea 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .abt-lead {
          margin: 0 0 1.35rem;
          font-size: clamp(0.95rem, 1.3vw, 1.04rem);
          line-height: 1.65;
          color: #e4dff0;
        }
        .abt-sublead {
          margin: 0;
          font-size: clamp(0.92rem, 1.25vw, 1.01rem);
          line-height: 1.65;
          color: #d6cfe6;
        }

        /* 2-Column Pillars */
        .abt-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 3.5rem;
          align-items: start;
          margin-bottom: 4.25rem;
        }
        .abt-col {
          display: flex;
          flex-direction: column;
        }
        .abt-col-heading {
          margin: 0 0 1.15rem;
          font-size: clamp(1.3rem, 2.1vw, 1.65rem);
          font-weight: 800;
          letter-spacing: -0.02em;
          line-height: 1.2;
        }
        .abt-heading-gradient {
          background: linear-gradient(95deg, #f3e8ff 0%, #d8b4fe 45%, #a855f7 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .abt-heading-split {
          color: #ffffff;
        }
        .abt-heading-split span {
          background: linear-gradient(95deg, #c084fc 0%, #9333ea 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .abt-col-desc {
          margin: 0 0 1.45rem;
          font-size: 0.94rem;
          line-height: 1.65;
          color: #dcd5eb;
          max-width: 440px;
        }

        .abt-list {
          margin: 0;
          padding-left: 1.35rem;
          display: flex;
          flex-direction: column;
          gap: 0.45rem;
          font-size: 0.94rem;
          line-height: 1.6;
          color: #e9e4f5;
        }
        .abt-list li::marker {
          color: #c084fc;
          font-weight: 600;
        }

        /* Bottom Scale & Trust Footer */
        .abt-footer {
          text-align: center;
          padding-top: 0.5rem;
        }
        .abt-footer-title {
          margin: 0;
          font-size: clamp(1.35rem, 2.2vw, 1.7rem);
          font-weight: 800;
          letter-spacing: -0.02em;
          color: #ffffff;
        }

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
            gap: 2.5rem;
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