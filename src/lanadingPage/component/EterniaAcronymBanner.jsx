import React, { useEffect, useRef, useState } from "react";

const ACRONYM_ITEMS = [
  {
    id: "empathy",
    letter: "E",
    letterX: 294,
    label: "Empathy",
    labelX: 155,
    labelY: 76,
    curvePath: "M 272 152 Q 225 148 222 104",
    headPath: "M 215 113 L 222 102 L 231 111",
    delay: 0.15,
    floatDelay: "0s",
  },
  {
    id: "trust",
    letter: "T",
    letterX: 363,
    label: "Trust",
    labelX: 275,
    labelY: 256,
    curvePath: "M 352 192 Q 368 232 325 245",
    headPath: "M 332 236 L 323 245 L 336 250",
    delay: 0.28,
    floatDelay: "0.4s",
  },
  {
    id: "safety",
    letter: "E",
    letterX: 432,
    label: "Emotional Safety",
    labelX: 415,
    labelY: 54,
    curvePath: "M 426 116 Q 456 96 446 68",
    headPath: "M 439 76 L 446 66 L 454 74",
    delay: 0.41,
    floatDelay: "0.8s",
  },
  {
    id: "resilience",
    letter: "R",
    letterX: 501,
    label: "Resilience",
    labelX: 460,
    labelY: 274,
    curvePath: "M 492 192 Q 508 224 484 242",
    headPath: "M 484 231 L 483 243 L 494 242",
    delay: 0.54,
    floatDelay: "1.2s",
  },
  {
    id: "nurturing",
    letter: "N",
    letterX: 571,
    label: "Nurturing",
    labelX: 642,
    labelY: 66,
    curvePath: "M 556 116 Q 552 84 574 68",
    headPath: "M 564 66 L 575 67 L 572 78",
    delay: 0.67,
    floatDelay: "1.6s",
  },
  {
    id: "inclusion",
    letter: "I",
    letterX: 632,
    label: "Inclusion",
    labelX: 645,
    labelY: 262,
    curvePath: "M 622 192 Q 616 218 626 232",
    headPath: "M 617 228 L 627 233 L 629 222",
    delay: 0.8,
    floatDelay: "2.0s",
  },
  {
    id: "awareness",
    letter: "A",
    letterX: 695,
    label: "Awareness",
    labelX: 845,
    labelY: 182,
    curvePath: "M 704 192 Q 716 212 744 206",
    headPath: "M 736 200 L 745 206 L 738 214",
    delay: 0.93,
    floatDelay: "2.4s",
  },
];

export default function EterniaAcronymBanner({
  variant = "light", // "light" (#ffffff) | "lavender" (soft #a98bcb tint) | "transparent"
  tagline = "Where every emotion is heard, held, and honored.",
}) {
  const sectionRef = useRef(null);
  const [inView, setInView] = useState(false);
  const [activeId, setActiveId] = useState(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const bgStyle =
    variant === "light"
      ? "#ffffff"
      : variant === "lavender"
      ? "linear-gradient(135deg, #ffffff 0%, #f5f0fa 50%, #ede3f7 100%)"
      : "transparent";

  return (
    <section
      ref={sectionRef}
      className="etn-acronym-section"
      style={{ background: bgStyle }}
      aria-label="Eternia Core Values"
    >
      <style>{`
        @keyframes etnDrawStroke {
          from {
            stroke-dashoffset: 140;
            opacity: 0;
          }
          20% {
            opacity: 1;
          }
          to {
            stroke-dashoffset: 0;
            opacity: 1;
          }
        }

        @keyframes etnPopIn {
          0% {
            opacity: 0;
            transform: translateY(10px) scale(0.94);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes etnGentleFloat {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-4px);
          }
        }

        @keyframes etnOrbPulse {
          0%, 100% {
            opacity: 0.45;
            transform: scale(1);
          }
          50% {
            opacity: 0.8;
            transform: scale(1.08);
          }
        }

        .etn-acronym-section {
          position: relative;
          width: 100%;
          padding: 3rem 1rem;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          margin-bottom: clamp(2.5rem, 5vw, 4rem);
        }

        .etn-ambient-glow {
          position: absolute;
          width: 560px;
          height: 240px;
          border-radius: 50%;
          background: radial-gradient(
            circle,
            rgba(169, 139, 203, 0.24) 0%,
            rgba(244, 196, 48, 0.14) 48%,
            rgba(255, 255, 255, 0) 74%
          );
          pointer-events: none;
          animation: etnOrbPulse 5s ease-in-out infinite;
        }

        .etn-acronym-svg {
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: 1020px;
          height: auto;
          display: block;
          font-family: "Inter", -apple-system, BlinkMacSystemFont, sans-serif;
          user-select: none;
        }

        .etn-letter {
          fill: #241933;
          font-size: 68px;
          font-weight: 800;
          cursor: pointer;
          opacity: 0;
          transform-box: fill-box;
          transform-origin: center;
          transition: fill 0.22s ease, filter 0.22s ease;
        }

        .etn-acronym-svg.is-visible .etn-letter {
          animation: etnPopIn 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        .etn-letter.is-active {
          fill: #a98bcb;
          filter: drop-shadow(0 4px 14px rgba(169, 139, 203, 0.55));
        }

        .etn-label-group {
          cursor: pointer;
          opacity: 0;
          transform-box: fill-box;
          transform-origin: center;
        }

        .etn-acronym-svg.is-visible .etn-label-group {
          animation:
            etnPopIn 0.5s cubic-bezier(0.22, 1, 0.36, 1) forwards,
            etnGentleFloat 3.6s ease-in-out infinite;
        }

        .etn-pill-label {
          fill: #3d2c54;
          font-size: 23px;
          font-weight: 700;
          letter-spacing: -0.01em;
          transition: fill 0.22s ease, filter 0.22s ease;
        }

        /* Cursive font style for each acronym item's id/label */
        .etn-id-cursive {
          font-family: "Brush Script MT", "Segoe Script", "Lucida Handwriting", cursive;
          font-style: italic;
          font-weight: 600;
          letter-spacing: 0.01em;
        }

        .etn-label-group.is-active .etn-pill-label {
          fill: #8462ad;
          filter: drop-shadow(0 2px 10px rgba(169, 139, 203, 0.45));
        }

        .etn-arrow-curve {
          fill: none;
          stroke: #a98bcb;
          stroke-width: 2.6;
          stroke-linecap: round;
          stroke-linejoin: round;
          stroke-dasharray: 140;
          stroke-dashoffset: 140;
          opacity: 0;
          transition: stroke 0.22s ease, stroke-width 0.22s ease, filter 0.22s ease;
        }

        .etn-arrow-head {
          fill: none;
          stroke: #a98bcb;
          stroke-width: 2.6;
          stroke-linecap: round;
          stroke-linejoin: round;
          stroke-dasharray: 50;
          stroke-dashoffset: 50;
          opacity: 0;
          transition: stroke 0.22s ease, stroke-width 0.22s ease, filter 0.22s ease;
        }

        .etn-acronym-svg.is-visible .etn-arrow-curve {
          animation: etnDrawStroke 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        .etn-acronym-svg.is-visible .etn-arrow-head {
          animation: etnDrawStroke 0.32s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        .etn-arrow-active {
          stroke: #f4c430;
          stroke-width: 3.4;
          filter: drop-shadow(0 0 8px rgba(244, 196, 48, 0.75));
        }

        .etn-tagline {
          position: relative;
          z-index: 1;
          margin: 0.75rem 0 0;
          font-family: "Inter", -apple-system, BlinkMacSystemFont, sans-serif;
          font-size: clamp(0.98rem, 1.6vw, 1.2rem);
          font-weight: 800;
          letter-spacing: 0.02em;
          color: #4b3866;
          text-align: center;
          opacity: 1;
          transform: translateY(8px);
          transition: opacity 0.65s ease 0.9s, transform 0.65s ease 0.9s;
        }

        .etn-acronym-section.is-visible .etn-tagline {
          opacity: 1;
          transform: translateY(0);
        }

        @media (prefers-reduced-motion: reduce) {
          .etn-ambient-glow,
          .etn-letter,
          .etn-label-group,
          .etn-arrow-curve,
          .etn-arrow-head,
          .etn-tagline {
            animation: none !important;
            transition: none !important;
            opacity: 1 !important;
            transform: none !important;
            stroke-dashoffset: 0 !important;
          }
        }
      `}</style>

      <div className="etn-ambient-glow" aria-hidden="true" />

      <svg
        className={`etn-acronym-svg ${inView ? "is-visible" : ""}`}
        viewBox="0 0 1000 310"
        role="img"
        aria-labelledby="etn-acronym-title"
      >
        <title id="etn-acronym-title">
          ETERNIA — Empathy, Trust, Emotional Safety, Resilience, Nurturing, Inclusion, Awareness
        </title>

        {ACRONYM_ITEMS.map((item, idx) => {
          const isActive = activeId === item.id;
          const letterDelay = `${idx * 0.08}s`;
          const arrowDelay = `${item.delay}s`;
          const headDelay = `${item.delay + 0.35}s`;
          const labelDelay = `${item.delay + 0.42}s`;

          return (
            <g
              key={item.id}
              data-id={item.id}
              onMouseEnter={() => setActiveId(item.id)}
              onMouseLeave={() => setActiveId(null)}
            >
              <text
                x={item.letterX}
                y="175"
                textAnchor="middle"
                className={`etn-letter ${isActive ? "is-active" : ""}`}
                style={{ animationDelay: letterDelay }}
              >
                {item.letter}
              </text>

              <path
                d={item.curvePath}
                className={`etn-arrow-curve ${isActive ? "etn-arrow-active" : ""}`}
                style={{ animationDelay: arrowDelay }}
              />

              <path
                d={item.headPath}
                className={`etn-arrow-head ${isActive ? "etn-arrow-active" : ""}`}
                style={{ animationDelay: headDelay }}
              />

              <g
                className={`etn-label-group ${isActive ? "is-active" : ""}`}
                style={{
                  animationDelay: `${labelDelay}, ${item.floatDelay}`,
                }}
              >
                <text
                  id={item.id}
                  x={item.labelX}
                  y={item.labelY}
                  textAnchor="middle"
                  className="etn-pill-label etn-id-cursive"
                >
                  {item.label}
                </text>
              </g>
            </g>
          );
        })}
      </svg>

      {tagline && (
        <p className={`etn-tagline ${inView ? "is-visible" : ""}`}>
          {tagline}
        </p>
      )}
    </section>
  );
}