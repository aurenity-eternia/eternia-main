import React, { useState } from "react";

const DEFAULT_FAQS = [
  {
    question: "Is my identity really 100% anonymous on Eternia?",
    answer:
      "Yes. You sign up using only your institution's SPOC invite code and a custom username—no personal email, phone number, or real name is ever required. All sessions are encrypted with AES-256.",
  },
  {
    question: "Can my college faculty or administration see my chats?",
    answer:
      "No. Conversations with Peer Supporters, Expert Mentors, BlackBox listeners, and SARA remain strictly private. Identity access can only occur under formal, authorized student safety protocols.",
  },
  {
    question: "How do BlackBox voice sessions and Expert Connect work?",
    answer:
      "BlackBox connects you to a trained anonymous listener for a 30-minute voice-only vent session with your identity completely hidden. Expert Connect lets you schedule private 1-on-1 video sessions with certified mental health counselors.",
  },
  {
    question: "Is Eternia free for students at partner institutions?",
    answer:
      "Yes. Once you onboard using your campus SPOC code or QR link, all wellness modules—including SARA, Sound Therapy, Peer Connect, and counselor sessions—are covered by your institution.",
  },
];

export default function FaqSection({
  backgroundImage,
  faqs = DEFAULT_FAQS,
}) {
  const [openIndex, setOpenIndex] = useState(null);

  const toggleItem = (idx) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <section className="faq-section" id="faq">
      <style>{`
        .faq-section {
          position: relative;
          width: 100%;
          min-height: 560px;
          padding: 4.5rem 1.5rem 5.5rem;
          background:
            radial-gradient(circle at 12% 18%, rgba(169, 139, 203, 0.16) 0%, transparent 45%),
            radial-gradient(circle at 88% 85%, rgba(244, 196, 48, 0.14) 0%, transparent 48%),
            #000;
          color: #241933;
          overflow: hidden;
          box-sizing: border-box;
          font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }

        /* Full-Bleed Background Artwork */
        .faq-bg-img {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: right center;
          pointer-events: none;
          z-index: 0;
          opacity: 2;
        }

        /* Light Frosted Left-Side Readability Scrim (#ffffff + #a98bcb) */
        .faq-scrim {
          position: absolute;
          inset: 0;
          background:
            linear-gradient(
              90deg,
              rgba(255, 255, 255, 0.96) 0%,
              rgba(255, 255, 255, 0.86) 48%,
              rgba(248, 243, 253, 0.52) 78%,
              rgba(255, 255, 255, 0.35) 100%
            ),
            linear-gradient(
              180deg,
              rgba(255, 255, 255, 0.85) 0%,
              transparent 22%,
              transparent 80%,
              rgba(246, 240, 253, 0.9) 100%
            );
          pointer-events: none;
          z-index: 1;
        }

        .faq-container {
          position: relative;
          z-index: 2;
          max-width: 1140px;
          margin: 0 auto;
        }

        /* Centered Section Heading */
        .faq-heading {
          margin: 0 0 3.5rem;
          text-align: center;
          font-size: clamp(1.75rem, 3vw, 2.3rem);
          font-weight: 800;
          letter-spacing: -0.025em;
          color: #241933;
        }

        .faq-heading span {
          background: linear-gradient(90deg, #7d5ea3 0%, #a98bcb 55%, #e0ad14 100%);
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        /* Left-Aligned Accordion Column */
        .faq-list {
          max-width: 560px;
          display: flex;
          flex-direction: column;
          gap: 1.15rem;
        }

        .faq-item {
          border-radius: 18px;
          padding: 0.75rem 1.1rem;
          background: rgba(255, 255, 255, 0.88);
          border: 1.5px solid rgba(169, 139, 203, 0.38);
          box-shadow: 0 8px 24px rgba(169, 139, 203, 0.14);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          transition: border-color 0.22s ease, box-shadow 0.22s ease, background 0.22s ease;
        }

        .faq-item:hover {
          border-color: #a98bcb;
          box-shadow: 0 12px 28px rgba(169, 139, 203, 0.24);
        }

        .faq-item.is-open {
          background: linear-gradient(155deg, #ffffff 0%, #fdf8e7 100%);
          border-color: #f4c430;
          box-shadow:
            0 14px 32px rgba(244, 196, 48, 0.22),
            0 4px 16px rgba(169, 139, 203, 0.16);
        }

        .faq-trigger {
          width: 100%;
          padding: 0.35rem 0.2rem;
          background: transparent;
          border: none;
          display: flex;
          align-items: center;
          gap: 1rem;
          text-align: left;
          cursor: pointer;
          color: #2d1f40;
          font-size: clamp(0.98rem, 1.35vw, 1.1rem);
          font-weight: 600;
          line-height: 1.45;
          transition: color 0.18s ease;
        }

        .faq-trigger:hover {
          color: #7d5ea3;
        }

        .faq-trigger[aria-expanded="true"] {
          color: #241933;
          font-weight: 700;
        }

        /* Lavender-to-Gold Chevron Dart Icon */
        .faq-arrow {
          flex-shrink: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.24s ease, filter 0.24s ease;
        }

        .faq-trigger:hover .faq-arrow {
          filter: drop-shadow(0 2px 8px rgba(169, 139, 203, 0.55));
        }

        .faq-trigger[aria-expanded="true"] .faq-arrow {
          transform: rotate(90deg);
          filter: drop-shadow(0 2px 10px rgba(244, 196, 48, 0.65));
        }

        /* Expandable Answer */
        .faq-answer {
          margin: 0.65rem 0 0.25rem 2.35rem;
          padding: 0.9rem 1.1rem;
          border-radius: 12px;
          background: #ffffff;
          border: 1px solid rgba(244, 196, 48, 0.55);
          font-size: 0.9rem;
          line-height: 1.62;
          color: #46375c;
        }

        @media (max-width: 820px) {
          .faq-section {
            padding: 3.5rem 1.25rem 4.5rem;
          }
          .faq-bg-img {
            object-position: 72% center;
            opacity: 0.25;
          }
          .faq-list {
            max-width: 100%;
          }
        }
      `}</style>

      {/* Background Image (pass your imported asset via backgroundImage prop) */}
      {backgroundImage && (
        <img
          src={backgroundImage}
          alt=""
          aria-hidden="true"
          className="faq-bg-img"
        />
      )}
      <div className="faq-scrim" aria-hidden="true" />

      <div className="faq-container">
        <h2 className="faq-heading">
          Frequently Asked Questions<span></span>
        </h2>

        <div className="faq-list">
          {faqs.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={idx} className={`faq-item ${isOpen ? "is-open" : ""}`}>
                <button
                  type="button"
                  className="faq-trigger"
                  aria-expanded={isOpen}
                  onClick={() => toggleItem(idx)}
                >
                  <span className="faq-arrow" aria-hidden="true">
                    <svg
                      width="20"
                      height="22"
                      viewBox="0 0 22 24"
                      fill="none"
                    >
                      <path
                        d="M2 2L20 12L2 22L5.8 12L2 2Z"
                        fill={isOpen ? "url(#faqDartGold)" : "url(#faqDartGrad)"}
                      />
                      <defs>
                        <linearGradient
                          id="faqDartGrad"
                          x1="2"
                          y1="2"
                          x2="20"
                          y2="22"
                          gradientUnits="userSpaceOnUse"
                        >
                          <stop stopColor="#a98bcb" />
                          <stop offset="1" stopColor="#7d5ea3" />
                        </linearGradient>
                        <linearGradient
                          id="faqDartGold"
                          x1="2"
                          y1="2"
                          x2="20"
                          y2="22"
                          gradientUnits="userSpaceOnUse"
                        >
                          <stop stopColor="#f4c430" />
                          <stop offset="1" stopColor="#e0ad14" />
                        </linearGradient>
                      </defs>
                    </svg>
                  </span>
                  <span>{item.question}</span>
                </button>

                {isOpen && (
                  <div className="faq-answer">{item.answer}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}