import React, { useEffect, useRef, useState } from "react";

const PILLARS = [
  {
    id: "anonymity",
    num: "01",
    tab: "Zero-Identity Shield",
    heading: "No names. No inbox. No trail.",
    summary:
      "Students enter without emails, phone numbers, or public handles. AES-256 encryption keeps personal records sealed, with identity disclosure strictly gated behind institution-authorized crisis protocols.",
    metrics: [
      { label: "Mission", value: "Zero-stigma wellness" },
      { label: "Reach", value: "50,000+ students" },
      { label: "Campuses", value: "50+ institutions" },
      { label: "Volume", value: "100,000+ sessions" },
    ],
  },
  {
    id: "governance",
    num: "02",
    tab: "DPDP 2023 Vault",
    heading: "Your data stays under campus command.",
    summary:
      "Privacy-by-design architecture pairs with the ECC (Eternia Care Credits) economy so colleges can fund counselling, peer circles, and self-care without surrendering student privacy.",
    controls: [
      "AES-256 encryption for all personal data",
      "Device-level binding for accountability",
      "Institution-controlled data access",
      "Anonymity in all peer interactions",
      "Formal escalation protocols",
    ],
  },
];

export default function AboutSection() {
  const sectionRef = useRef(null);
  const [inView, setInView] = useState(false);
  const [activeId, setActiveId] = useState("anonymity");
  const activePillar = PILLARS.find((p) => p.id === activeId) || PILLARS[0];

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
      { threshold: 0.16 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      className={`abt-section ${inView ? "is-visible" : ""}`}
      id="about"
      aria-labelledby="abt-heading"
    >
      <style>{`
        @import url("https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=IBM+Plex+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap");

        .abt-section {
          --ink: #191124;
          --muted: #55446d;
          --plum: #563282;
          --gold: #9a6012;
          --rule: rgba(25, 17, 36, 0.14);
          --paper: #faf7fd;
          --font-display: "Cormorant Garamond", Georgia, "Times New Roman", serif;
          --font-body: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif;
          --font-mono: "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
          position: relative;
          width: 100%;
          padding: clamp(4rem, 8vw, 6.5rem) clamp(1.25rem, 4vw, 2.5rem);
          color: var(--ink);
          margin-top: clamp(2.5rem, 4vw, 3.5rem);
          // background: linear-gradient(180deg, #ffffff 0%, #f8f4fc 100%);
          font-family: var(--font-body);
          font-variant-numeric: tabular-nums;
          overflow: hidden;
          box-sizing: border-box;
          
        }

        .abt-section *,
        .abt-section *::before,
        .abt-section *::after {
          box-sizing: border-box;
        }

        .abt-inner {
          position: relative;
          z-index: 2;
          max-width: 1120px;
          margin: 0 auto;
        }

        /* Editorial Masthead */
        .abt-masthead {
          position: relative;
          display: grid;
          grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
          gap: clamp(2rem, 5vw, 4.5rem);
          align-items: end;
          padding-bottom: clamp(2rem, 4vw, 3rem);
          opacity: 0;
          transform: translateY(18px);
          transition: opacity 0.7s ease, transform 0.75s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .abt-masthead::after {
          content: "";
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          height: 1.5px;
          background: var(--ink);
          transform: scaleX(0);
          transform-origin: left;
          transition: transform 0.85s cubic-bezier(0.22, 1, 0.36, 1) 0.15s;
        }

        .abt-section.is-visible .abt-masthead {
          opacity: 1;
          transform: translateY(0);
        }

        .abt-section.is-visible .abt-masthead::after {
          transform: scaleX(1);
        }

        .abt-kicker {
          display: inline-flex;
          align-items: center;
          gap: 0.65rem;
          font-family: var(--font-mono);
          font-size: 0.74rem;
          font-weight: 500;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: var(--plum);
          margin-bottom: 0.9rem;
        }

        .abt-kicker::before {
          content: "";
          width: 28px;
          height: 1.5px;
          background: var(--gold);
          transform: scaleX(0);
          transform-origin: left;
          transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.25s;
        }

        .abt-section.is-visible .abt-kicker::before {
          transform: scaleX(1);
        }

        .abt-title {
          margin: 0;
          font-family: var(--font-display);
          font-size: clamp(2.85rem, 6vw, 4.75rem);
          font-weight: 600;
          letter-spacing: -0.025em;
          line-height: 0.96;
          color: var(--ink);
        }

        .abt-title em {
          font-style: italic;
          font-weight: 500;
          color: var(--plum);
          font-size: 1.08em;
          padding-right: 0.08em;
        }

        .abt-copy {
          display: flex;
          flex-direction: column;
          gap: 0.95rem;
        }

        .abt-copy p {
          margin: 0;
          font-size: clamp(0.95rem, 1.25vw, 1.04rem);
          line-height: 1.75;
          color: var(--muted);
        }

        .abt-copy p strong {
          color: var(--ink);
          font-weight: 600;
        }

        /* Metrics Ribbon */
        .abt-ribbon {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          border-bottom: 1px solid var(--rule);
        }

        .abt-stat {
          padding: 1.35rem 1.25rem 1.35rem 0;
          border-right: 1px solid var(--rule);
          opacity: 0;
          transform: translateY(14px);
          transition:
            opacity 0.55s ease var(--stat-delay, 0s),
            transform 0.6s cubic-bezier(0.22, 1, 0.36, 1) var(--stat-delay, 0s);
        }

        .abt-section.is-visible .abt-stat {
          opacity: 1;
          transform: translateY(0);
        }

        .abt-stat:not(:first-child) {
          padding-left: 1.25rem;
        }

        .abt-stat:last-child {
          border-right: 0;
          padding-right: 0;
        }

        .abt-stat-num {
          display: block;
          font-family: var(--font-display);
          font-size: clamp(1.9rem, 3.2vw, 2.75rem);
          font-weight: 600;
          letter-spacing: -0.02em;
          color: var(--ink);
          line-height: 1.02;
        }

        .abt-stat-label {
          display: block;
          margin-top: 0.45rem;
          font-family: var(--font-mono);
          font-size: 0.71rem;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: var(--muted);
          font-weight: 500;
        }

        /* Interactive Split Stage */
        .abt-stage {
          display: grid;
          grid-template-columns: minmax(0, 0.42fr) minmax(0, 0.58fr);
          gap: clamp(2rem, 4vw, 3.5rem);
          padding-top: clamp(2.25rem, 4.5vw, 3.5rem);
          align-items: start;
          opacity: 0;
          transform: translateY(16px);
          transition: opacity 0.65s ease 0.32s, transform 0.65s cubic-bezier(0.22, 1, 0.36, 1) 0.32s;
        }

        .abt-section.is-visible .abt-stage {
          opacity: 1;
          transform: translateY(0);
        }

        .abt-selector {
          display: flex;
          flex-direction: column;
        }

        .abt-tab {
          position: relative;
          display: flex;
          align-items: baseline;
          gap: 1rem;
          width: 100%;
          text-align: left;
          background: transparent;
          border: 0;
          border-bottom: 1px solid var(--rule);
          padding: 1.25rem 0.5rem;
          cursor: pointer;
          color: var(--muted);
          transition: color 0.25s ease, padding-left 0.28s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .abt-tab::after {
          content: "";
          position: absolute;
          left: 0;
          bottom: -1px;
          width: 100%;
          height: 2px;
          background: linear-gradient(90deg, var(--plum), var(--gold));
          transform: scaleX(0);
          transform-origin: left;
          transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .abt-tab:hover,
        .abt-tab[aria-selected="true"] {
          color: var(--ink);
          padding-left: 1rem;
        }

        .abt-tab[aria-selected="true"]::after {
          transform: scaleX(1);
        }

        .abt-tab-num {
          font-family: var(--font-mono);
          font-size: 0.76rem;
          font-weight: 600;
          letter-spacing: 0.14em;
          color: var(--gold);
          transition: transform 0.25s ease;
        }

        .abt-tab[aria-selected="true"] .abt-tab-num {
          transform: translateX(2px);
        }

        .abt-tab-title {
          font-family: var(--font-display);
          font-size: clamp(1.5rem, 2.3vw, 1.95rem);
          font-weight: 600;
          letter-spacing: -0.015em;
          line-height: 1.1;
        }

        .abt-detail {
          padding-left: clamp(0rem, 2.5vw, 2.25rem);
          border-left: 1px solid var(--rule);
        }

        .abt-detail-swap {
          animation: abtPaneEnter 0.36s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        @keyframes abtPaneEnter {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .abt-detail-heading {
          margin: 0 0 0.85rem;
          font-family: var(--font-display);
          font-size: clamp(1.9rem, 3vw, 2.65rem);
          font-weight: 600;
          letter-spacing: -0.02em;
          line-height: 1.06;
          color: var(--ink);
        }

        .abt-detail-summary {
          margin: 0 0 1.75rem;
          font-size: 0.98rem;
          line-height: 1.75;
          color: var(--muted);
        }

        .abt-kv {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 1rem 1.75rem;
          margin: 0;
        }

        .abt-kv div {
          padding-top: 0.75rem;
          border-top: 1px solid var(--rule);
          opacity: 0;
          animation: abtItemReveal 0.4s cubic-bezier(0.22, 1, 0.36, 1) var(--item-delay, 0s) forwards;
        }

        .abt-kv dt {
          font-family: var(--font-mono);
          font-size: 0.69rem;
          text-transform: uppercase;
          letter-spacing: 0.16em;
          color: var(--plum);
          font-weight: 500;
        }

        .abt-kv dd {
          margin: 0.3rem 0 0;
          font-size: 1rem;
          font-weight: 600;
          color: var(--ink);
        }

        .abt-controls {
          margin: 0;
          padding: 0;
          list-style: none;
          display: grid;
          gap: 0.7rem;
        }

        .abt-controls li {
          display: flex;
          align-items: center;
          gap: 0.85rem;
          padding-bottom: 0.7rem;
          border-bottom: 1px solid var(--rule);
          font-size: 0.94rem;
          font-weight: 500;
          color: var(--ink);
          opacity: 0;
          animation: abtItemReveal 0.4s cubic-bezier(0.22, 1, 0.36, 1) var(--item-delay, 0s) forwards;
          transition: transform 0.22s ease;
        }

        .abt-controls li:hover {
          transform: translateX(4px);
        }

        .abt-controls li::before {
          content: "";
          width: 7px;
          height: 7px;
          flex: 0 0 7px;
          transform: rotate(45deg);
          background: var(--gold);
        }

        @keyframes abtItemReveal {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (max-width: 900px) {
          .abt-masthead,
          .abt-stage {
            grid-template-columns: 1fr;
          }

          .abt-detail {
            padding-left: 0;
            border-left: 0;
            padding-top: 0.5rem;
          }

          .abt-ribbon {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .abt-stat:nth-child(2) {
            border-right: 0;
          }
        }

        @media (max-width: 560px) {
          .abt-ribbon,
          .abt-kv {
            grid-template-columns: 1fr;
          }

          .abt-stat {
            border-right: 0;
            padding: 1rem 0 !important;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .abt-masthead,
          .abt-masthead::after,
          .abt-kicker::before,
          .abt-stat,
          .abt-stage,
          .abt-tab,
          .abt-tab::after,
          .abt-detail-swap,
          .abt-kv div,
          .abt-controls li {
            animation: none !important;
            transition: none !important;
            opacity: 1 !important;
            transform: none !important;
          }
        }
      `}</style>

      <div className="abt-inner">
        <header className="abt-masthead">
          <div>
            <div className="abt-kicker">About Eternia</div>
            <h2 className="abt-title" id="abt-heading">
              Care without <em>exposure</em>.
            </h2>
          </div>

          <div className="abt-copy">
            <p>
              India&apos;s first anonymous, institution-controlled student mental health platform—built so asking for
              help never requires giving up your identity.
            </p>
            <p>
              Grounded in <strong>DPDP 2023</strong> compliance and the <strong>ECC (Eternia Care Credits)</strong>{" "}
              economy, colleges can fund counselling, peer spaces, and self-care across campus.
            </p>
          </div>
        </header>

        <div className="abt-ribbon" role="list" aria-label="Platform scale">
          {[
            { num: "50,000+", label: "Students reached" },
            { num: "50+", label: "Partner institutions" },
            { num: "100,000+", label: "Sessions delivered" },
            { num: "Zero-Stigma", label: "Core mission" },
          ].map((stat, i) => (
            <div
              className="abt-stat"
              role="listitem"
              key={stat.label}
              style={{ "--stat-delay": `${0.18 + i * 0.08}s` }}
            >
              <span className="abt-stat-num">{stat.num}</span>
              <span className="abt-stat-label">{stat.label}</span>
            </div>
          ))}
        </div>

        <div className="abt-stage">
          <div className="abt-selector" role="tablist" aria-label="Core architecture pillars">
            {PILLARS.map((pillar) => {
              const selected = pillar.id === activeId;
              return (
                <button
                  key={pillar.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className="abt-tab"
                  onClick={() => setActiveId(pillar.id)}
                >
                  <span className="abt-tab-num">{pillar.num}</span>
                  <span className="abt-tab-title">{pillar.tab}</span>
                </button>
              );
            })}
          </div>

          <div className="abt-detail" role="tabpanel">
            <div key={activePillar.id} className="abt-detail-swap">
              <h3 className="abt-detail-heading">{activePillar.heading}</h3>
              <p className="abt-detail-summary">{activePillar.summary}</p>

              {activePillar.metrics ? (
                <dl className="abt-kv">
                  {activePillar.metrics.map((m, i) => (
                    <div key={m.label} style={{ "--item-delay": `${i * 0.06}s` }}>
                      <dt>{m.label}</dt>
                      <dd>{m.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <ul className="abt-controls">
                  {activePillar.controls.map((item, i) => (
                    <li key={item} style={{ "--item-delay": `${i * 0.06}s` }}>
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}