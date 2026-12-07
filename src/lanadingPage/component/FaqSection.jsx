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
          background-color: #120822;
          color: #ffffff;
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
        }

        /* Subtle Left-Side Readability Scrim */
        .faq-scrim {
          position: absolute;
          inset: 0;
          background:
            linear-gradient(
              90deg,
              rgba(16, 8, 30, 0.86) 0%,
              rgba(16, 8, 30, 0.56) 46%,
              rgba(16, 8, 30, 0.14) 76%,
              rgba(16, 8, 30, 0.22) 100%
            ),
            linear-gradient(
              180deg,
              rgba(12, 6, 24, 0.55) 0%,
              transparent 24%,
              transparent 82%,
              rgba(10, 5, 20, 0.72) 100%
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
          font-size: clamp(1.65rem, 2.8vw, 2.15rem);
          font-weight: 700;
          letter-spacing: -0.02em;
          color: #b8afc8;
        }

        /* Left-Aligned Accordion Column */
        .faq-list {
          max-width: 530px;
          display: flex;
          flex-direction: column;
          gap: 1.55rem;
        }

        .faq-item {
          border-radius: 14px;
          transition: background 0.2s ease;
        }

        .faq-trigger {
          width: 100%;
          padding: 0.35rem 0.25rem;
          background: transparent;
          border: none;
          display: flex;
          align-items: center;
          gap: 1.15rem;
          text-align: left;
          cursor: pointer;
          color: #b8afc8;
          font-size: clamp(0.98rem, 1.35vw, 1.12rem);
          font-weight: 500;
          line-height: 1.45;
          transition: color 0.18s ease, transform 0.18s ease;
        }

        .faq-trigger:hover {
          color: #f3e8ff;
        }

        .faq-trigger[aria-expanded="true"] {
          color: #ffffff;
          font-weight: 600;
        }

        /* Purple Chevron Dart Icon */
        .faq-arrow {
          flex-shrink: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.24s ease, filter 0.24s ease;
        }

        .faq-trigger:hover .faq-arrow {
          filter: drop-shadow(0 0 8px rgba(168, 85, 247, 0.55));
        }

        .faq-trigger[aria-expanded="true"] .faq-arrow {
          transform: rotate(90deg);
          filter: drop-shadow(0 0 10px rgba(192, 132, 252, 0.7));
        }

        /* Expandable Answer */
        .faq-answer {
          margin: 0.55rem 0 0.25rem 2.55rem;
          padding: 0.85rem 1.05rem;
          border-radius: 12px;
          background: rgba(24, 12, 46, 0.72);
          border: 1px solid rgba(192, 132, 252, 0.2);
          backdrop-filter: blur(10px);
          font-size: 0.9rem;
          line-height: 1.6;
          color: #dfd6f0;
        }

        @media (max-width: 820px) {
          .faq-section {
            padding: 3.5rem 1.25rem 4.5rem;
          }
          .faq-bg-img {
            object-position: 72% center;
            opacity: 0.42;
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
        <h2 className="faq-heading">Frequently asked Questions</h2>

        <div className="faq-list">
          {faqs.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={idx} className="faq-item">
                <button
                  type="button"
                  className="faq-trigger"
                  aria-expanded={isOpen}
                  onClick={() => toggleItem(idx)}
                >
                  <span className="faq-arrow" aria-hidden="true">
                    <svg
                      width="22"
                      height="24"
                      viewBox="0 0 22 24"
                      fill="none"
                    >
                      <path
                        d="M2 2L20 12L2 22L5.8 12L2 2Z"
                        fill="url(#faqDartGrad)"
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
                          <stop stopColor="#9333EA" />
                          <stop offset="1" stopColor="#6B21A8" />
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