import React from "react";

export default function Footer({ logoSrc }) {
  const platformLinks = [
    { label: "BlackBox Voice", href: "#services" },
    { label: "Peer Connect", href: "#services" },
    { label: "Expert Connect", href: "#services" },
    { label: "Sound Therapy", href: "#services" },
    { label: "SARA Companion", href: "#services" },
  ];

  const companyLinks = [
    { label: "About Eternia", href: "#about" },
    { label: "For Institutions", href: "#about" },
    { label: "DPDP 2023 Compliance", href: "#about" },
    { label: "FAQs", href: "#faq" },
  ];

  const legalLinks = [
    { label: "Privacy Policy", href: "#privacy" },
    { label: "Terms of Use", href: "#terms" },
    { label: "Crisis Protocol", href: "#safety" },
    { label: "Security & AES-256", href: "#security" },
  ];

  return (
    <footer className="ftr-section">
      <style>{`
        .ftr-section {
          position: relative;
          width: 100%;
          padding: 4.25rem 1.5rem 2.25rem;
          background:
            radial-gradient(circle at 14% 25%, rgba(88, 28, 135, 0.2) 0%, transparent 45%),
            radial-gradient(circle at 86% 80%, rgba(76, 29, 149, 0.16) 0%, transparent 50%),
            linear-gradient(180deg, #0b0514 0%, #0e0619 55%, #08030f 100%);
          border-top: 1px solid rgba(196, 168, 255, 0.12);
          color: #ffffff;
          box-sizing: border-box;
          font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }

        .ftr-container {
          max-width: 1140px;
          margin: 0 auto;
        }

        /* Main Grid */
        .ftr-grid {
          display: grid;
          grid-template-columns: minmax(250px, 1.35fr) repeat(3, minmax(0, 1fr));
          gap: 2.75rem;
          padding-bottom: 3rem;
          border-bottom: 1px solid rgba(196, 168, 255, 0.1);
        }

        /* Brand Column */
        .ftr-brand-col {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
        }
        .ftr-logo-link {
          display: inline-flex;
          align-items: center;
          text-decoration: none;
          margin-bottom: 1.1rem;
        }
        .ftr-logo-img {
          height: 58px;
          width: auto;
          display: block;
          object-fit: contain;
        }
        .ftr-brand-desc {
          margin: 0 0 1.25rem;
          max-width: 290px;
          font-size: 0.88rem;
          line-height: 1.65;
          color: #a99ec0;
        }
        .ftr-trust-pill {
          display: inline-flex;
          align-items: center;
          gap: 0.45rem;
          padding: 0.4rem 0.9rem;
          border-radius: 999px;
          background: rgba(147, 51, 234, 0.14);
          border: 1px solid rgba(192, 132, 252, 0.24);
          font-size: 0.75rem;
          font-weight: 600;
          color: #dfd3f5;
        }
        .ftr-trust-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #34d399;
          box-shadow: 0 0 8px rgba(52, 211, 153, 0.7);
        }

        /* Link Columns */
        .ftr-col-title {
          margin: 0 0 1.05rem;
          font-size: 0.78rem;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #e9d5ff;
        }
        .ftr-link-list {
          list-style: none;
          margin: 0;
          padding: 0;
          display: flex;
          flex-direction: column;
          gap: 0.7rem;
        }
        .ftr-link {
          font-size: 0.88rem;
          color: #9e91b8;
          text-decoration: none;
          transition: color 0.18s ease, transform 0.18s ease;
          display: inline-block;
        }
        .ftr-link:hover {
          color: #ffffff;
          transform: translateX(2px);
        }

        /* Bottom Bar */
        .ftr-bottom {
          padding-top: 1.65rem;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          flex-wrap: wrap;
          font-size: 0.8rem;
          color: #84769e;
        }
        .ftr-helpline {
          padding: 0.4rem 0.95rem;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(196, 168, 255, 0.12);
          color: #cbbfe0;
          font-size: 0.78rem;
        }
        .ftr-helpline strong {
          color: #e9d5ff;
          font-weight: 700;
        }

        @media (max-width: 900px) {
          .ftr-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 2.25rem;
          }
        }
        @media (max-width: 560px) {
          .ftr-grid {
            grid-template-columns: 1fr;
            gap: 2rem;
          }
          .ftr-bottom {
            flex-direction: column;
            align-items: flex-start;
          }
        }
      `}</style>

      <div className="ftr-container">
        <div className="ftr-grid">
          {/* Brand Column (Left) */}
          <div className="ftr-brand-col">
            <a href="#home" className="ftr-logo-link" aria-label="Eternia Home">
              {logoSrc ? (
                <img src={logoSrc} alt="Eternia" className="ftr-logo-img" />
              ) : (
                /* Built-in SVG matching your Eternia cursive E + cyan-to-violet infinity mark */
                <svg
                  width="164"
                  height="68"
                  viewBox="0 0 210 86"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-label="Eternia"
                >
                  <defs>
                    <linearGradient
                      id="eterniaInfinityGrad"
                      x1="44"
                      y1="52"
                      x2="132"
                      y2="66"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop offset="0%" stopColor="#67E8F9" />
                      <stop offset="52%" stopColor="#A78BFA" />
                      <stop offset="100%" stopColor="#C084FC" />
                    </linearGradient>
                  </defs>

                  {/* Gradient Infinity Loop passing through the lower loop of E */}
                  <path
                    d="M68 56C60 47 45 47 45 57C45 67 60 67 68 58L82 46C90 37 105 37 105 47C105 57 90 57 82 48"
                    stroke="url(#eterniaInfinityGrad)"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M46 54C44 63 57 69 67 59L83 45C93 35 107 40 105 50C103 60 89 60 81 51L69 41C60 34 48 39 46 49"
                    stroke="url(#eterniaInfinityGrad)"
                    strokeWidth="3.1"
                    strokeLinecap="round"
                  />

                  {/* Cursive White Capital "E" */}
                  <path
                    d="M52 24C57 16 53 7 43 8C31 9 23 23 27 32C30 38 39 39 45 36C36 37 25 43 24 55C23 67 34 73 48 69C57 66 64 60 69 54"
                    stroke="#FFFFFF"
                    strokeWidth="3.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M15 36C22 36 32 36 42 35"
                    stroke="#FFFFFF"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />

                  {/* Clean Geometric "ternia" Wordmark */}
                  <text
                    x="66"
                    y="43"
                    fill="#F8FAFC"
                    fontFamily="'Plus Jakarta Sans', 'Inter', sans-serif"
                    fontSize="27"
                    fontWeight="400"
                    letterSpacing="0.8"
                  >
                    ternia
                  </text>
                </svg>
              )}
            </a>

            <p className="ftr-brand-desc">
              India&apos;s first anonymous, institution-controlled student mental
              wellbeing sanctuary. Talk, share, and heal without fear.
            </p>

            <div className="ftr-trust-pill">
              <span className="ftr-trust-dot" />
              <span>DPDP 2023 Compliant · AES-256</span>
            </div>
          </div>

          {/* Column 2: Wellness Modules */}
          <div>
            <h4 className="ftr-col-title">Wellness Modules</h4>
            <ul className="ftr-link-list">
              {platformLinks.map((item) => (
                <li key={item.label}>
                  <a href={item.href} className="ftr-link">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Institution & About */}
          <div>
            <h4 className="ftr-col-title">Platform</h4>
            <ul className="ftr-link-list">
              {companyLinks.map((item) => (
                <li key={item.label}>
                  <a href={item.href} className="ftr-link">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Privacy & Trust */}
          <div>
            <h4 className="ftr-col-title">Privacy &amp; Safety</h4>
            <ul className="ftr-link-list">
              {legalLinks.map((item) => (
                <li key={item.label}>
                  <a href={item.href} className="ftr-link">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Copyright & 24/7 Helpline Note */}
        <div className="ftr-bottom">
          <span>© {new Date().getFullYear()} Eternia Wellbeing. All rights reserved.</span>
          <div className="ftr-helpline">
            24/7 India Crisis Helpline: <strong>Tele-MANAS 14416</strong> · <strong>KIRAN 1800-599-0019</strong>
          </div>
        </div>
      </div>
    </footer>
  );
}