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
      "No. Conversations with Peer Supporters, Expert Mentors, BlackBox listeners, and Mizu remain strictly private. Identity access can only occur under formal, authorized student safety protocols.",
  },
  {
    question: "How do BlackBox voice sessions and Expert Connect work?",
    answer:
      "BlackBox connects you to a trained anonymous listener for a 30-minute voice-only vent session with your identity completely hidden. Expert Connect lets you schedule private 1-on-1 video sessions with certified mental health counselors.",
  },
  {
    question: "Is Eternia free for students at partner institutions?",
    answer:
      "Yes. Once you onboard using your campus SPOC code or QR link, all wellness modules—including Mizu, Sound Therapy, Peer Connect, and counselor sessions—are covered by your institution.",
  },
];

export default function FaqSection({
  subtitle = "Everything you need to know before getting started",
  faqs = DEFAULT_FAQS,
}) {
  const [openIndex, setOpenIndex] = useState(null);

  const toggleItem = (idx) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <section className="faq-section" id="faq" aria-labelledby="faq-heading">
      <style>{`
        .faq-section {
          width: 100%;
          // margin-top: clamp(2.5rem, 4vw, 3.5rem);
          padding: clamp(4.5rem, 4vw, 6.5rem) clamp(1.25rem, 2vw, 2rem);
          background: #ffffff;
          color: #0b0b0d;
          box-sizing: border-box;
          font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }

        .faq-section *,
        .faq-section *::before,
        .faq-section *::after {
          box-sizing: border-box;
        }

        .faq-container {
          max-width: 820px;
          margin: 0 auto;
        }

        .faq-header {
          text-align: center;
          margin-bottom: clamp(2.75rem, 5vw, 4rem);
        }

        .faq-heading {
          margin: 0;
          font-size: clamp(2.35rem, 5.4vw, 4rem);
          font-weight: 800;
          letter-spacing: -0.04em;
          line-height: 1.02;
          color: #0b0b0d;
        }

        .faq-subtitle {
          margin: 1rem 0 0;
          font-size: clamp(0.95rem, 1.3vw, 1.06rem);
          font-weight: 400;
          color: #5b5b66;
        }

        .faq-list {
          border-top: 1px solid rgba(11, 11, 13, 0.14);
        }

        .faq-item {
          border-bottom: 1px solid rgba(11, 11, 13, 0.14);
        }

        .faq-trigger {
          width: 100%;
          padding: clamp(1.25rem, 2.4vw, 1.65rem) 0.25rem;
          background: transparent;
          border: none;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1.5rem;
          text-align: left;
          cursor: pointer;
          color: #0b0b0d;
          font-size: clamp(1rem, 1.45vw, 1.18rem);
          font-weight: 700;
          letter-spacing: -0.015em;
          line-height: 1.4;
          transition: color 0.18s ease;
        }

        .faq-trigger:hover {
          color: #563282;
        }

        .faq-plus {
          position: relative;
          flex: 0 0 18px;
          width: 18px;
          height: 18px;
          color: #0b0b0d;
        }

        .faq-plus::before,
        .faq-plus::after {
          content: "";
          position: absolute;
          left: 50%;
          top: 50%;
          background: currentColor;
          transform: translate(-50%, -50%);
          transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease;
        }

        .faq-plus::before {
          width: 16px;
          height: 2px;
        }

        .faq-plus::after {
          width: 2px;
          height: 16px;
        }

        .faq-trigger[aria-expanded="true"] .faq-plus::after {
          transform: translate(-50%, -50%) rotate(90deg);
          opacity: 0;
        }

        .faq-panel {
          display: grid;
          grid-template-rows: 0fr;
          transition: grid-template-rows 0.3s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .faq-item.is-open .faq-panel {
          grid-template-rows: 1fr;
        }

        .faq-panel > div {
          overflow: hidden;
        }

        .faq-answer {
          margin: 0;
          padding: 0 2.5rem 1.45rem 0.25rem;
          font-size: clamp(0.94rem, 1.25vw, 1.02rem);
          line-height: 1.7;
          color: #4a4854;
        }

        @media (prefers-reduced-motion: reduce) {
          .faq-trigger,
          .faq-plus::before,
          .faq-plus::after,
          .faq-panel {
            transition: none !important;
          }
          .faq-item.is-open .faq-panel {
            grid-template-rows: 1fr;
          }
        }
      `}</style>

      <div className="faq-container">
        <header className="faq-header">
          <h2 className="faq-heading" id="faq-heading">
            Frequently
            <br />
            Asked Questions
          </h2>
          {subtitle && <p className="faq-subtitle">{subtitle}</p>}
        </header>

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
                  <span>{item.question}</span>
                  <span className="faq-plus" aria-hidden="true" />
                </button>

                <div className="faq-panel">
                  <div>
                    <p className="faq-answer">{item.answer}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}