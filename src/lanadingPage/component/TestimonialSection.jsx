import { useMemo, useState } from "react";

const TESTIMONIALS = [
  {
    id: "patrick",
    name: "Patrick Nawrocki",
    role: "UX Manager at Superhabits",
    avatar:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80",
    image:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80",
    quote:
      "The lovely team at Eternia has provided our campus with significant leverage. Their check-ins are thoughtful, and the onboarding feels effortless and calm.",
  },
  {
    id: "pri",
    name: "Pri Patel",
    role: "Product Designer at Lightdash",
    avatar:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=160&q=80",
    image:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
    quote:
      "Zero-identity campus access made opening up feel safe from day one, and the response times across our team have been remarkable.",
  },
  {
    id: "rob",
    name: "Rob West",
    role: "CEO of Kingdom Advisors",
    avatar:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=80",
    image:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80",
    quote:
      "Eternia has greatly exceeded our expectations. The communication is clear, the turnaround is quick, and the sanctuary experience feels genuinely human.",
  },
  {
    id: "dom",
    name: "Dom Tyler",
    role: "Lead Mentor at CampusCare",
    avatar:
      "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=160&q=80",
    image:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80",
    quote:
      "Fast SPOC verification with privacy intact. Students actually stick with the program because the interface stays calm.",
  },
];

const cssText = `
  @keyframes eterniaMarqueeLtr {
    0% {
      transform: translate3d(-50%, 0, 0);
    }
    100% {
      transform: translate3d(0%, 0, 0);
    }
  }

  .et-test-section {
    width: 100%;
    max-width: 1180px;
    margin: 48px auto 0;
    padding: 12px 4px 24px;
    --et-gap: 20px;
    --et-visible-max: 4;
  }

  .et-test-header {
    margin-bottom: 24px;
  }

  .et-test-eyebrow {
    display: inline-block;
    margin-bottom: 8px;
    font-size: 0.72rem;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #6d28d9;
  }

  .et-test-heading {
    margin: 0;
    font-size: clamp(1.8rem, 4vw, 2.75rem);
    font-weight: 850;
    letter-spacing: -0.03em;
    line-height: 1.12;
    color: #21113d;
  }

  .et-test-heading-sub {
    display: block;
    color: #756789;
    font-weight: 700;
  }

  .et-test-viewport {
    position: relative;
    width: 100%;
    overflow: hidden;
    padding: 6px 4px 18px;
    -webkit-mask-image: linear-gradient(
      to right,
      transparent 0%,
      #000 3%,
      #000 97%,
      transparent 100%
    );
    mask-image: linear-gradient(
      to right,
      transparent 0%,
      #000 3%,
      #000 97%,
      transparent 100%
    );
  }

  .et-test-track {
    display: flex;
    width: max-content;
    animation: eterniaMarqueeLtr 34s linear infinite;
    will-change: transform;
  }

  .et-test-viewport:hover .et-test-track,
  .et-test-viewport:focus-within .et-test-track {
    animation-play-state: paused;
  }

  .et-test-group {
    display: flex;
    gap: var(--et-gap);
    padding-right: var(--et-gap);
    flex-shrink: 0;
  }

  /* Shows at most 4 cards across the viewport on desktop */
  .et-test-card {
    position: relative;
    display: flex;
    flex-direction: column;
    flex: 0 0 calc((min(1172px, 100vw - 24px) - (var(--et-gap) * 3)) / 4);
    min-width: 245px;
    max-width: 310px;
    min-height: 390px;
    padding: 26px;
    border-radius: 22px;
    overflow: hidden;
    outline: none;
    background-color: rgba(255, 255, 255, 0.92);
    backdrop-filter: blur(18px);
    border: 1px solid rgba(109, 40, 217, 0.12);
    box-shadow: 0 14px 34px rgba(52, 20, 96, 0.07);
    transition:
      transform 0.35s cubic-bezier(0.22, 1, 0.36, 1),
      box-shadow 0.35s cubic-bezier(0.22, 1, 0.36, 1),
      border-color 0.25s ease;
  }

  .et-test-card.is-hovered {
    transform: translateY(-6px);
    border-color: rgba(255, 255, 255, 0.35);
    box-shadow: 0 24px 52px rgba(52, 20, 96, 0.22);
  }

  .et-test-photo {
    position: absolute;
    inset: 0;
    z-index: 1;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center 20%;
    pointer-events: none;
    transition:
      opacity 0.45s cubic-bezier(0.22, 1, 0.36, 1),
      transform 0.7s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .et-test-scrim {
    position: absolute;
    inset: 0;
    z-index: 2;
    pointer-events: none;
    background: linear-gradient(
      to top,
      rgba(18, 9, 34, 0.88) 0%,
      rgba(18, 9, 34, 0.2) 55%,
      rgba(18, 9, 34, 0.35) 100%
    );
    transition: opacity 0.4s ease;
  }

  .et-test-content {
    position: relative;
    z-index: 3;
    display: flex;
    flex-direction: column;
    flex: 1;
  }

  .et-test-avatar {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    object-fit: cover;
    border: 2px solid #ffffff;
    box-shadow: 0 4px 12px rgba(33, 17, 61, 0.15);
    flex-shrink: 0;
  }

  .et-test-quote {
    margin: 20px 0 auto;
    font-size: 0.92rem;
    line-height: 1.62;
    color: #2c1b47;
    transition: opacity 0.3s ease, transform 0.35s ease;
  }

  .et-test-meta {
    margin-top: 24px;
    padding-top: 14px;
    border-top: 1px solid rgba(109, 40, 217, 0.09);
    transition: border-color 0.35s ease;
  }

  .et-test-signature {
    font-family: "Caveat", "Brush Script MT", cursive;
    font-size: 1.55rem;
    line-height: 1.05;
    font-weight: 600;
    color: #21113d;
    transition: color 0.35s ease;
  }

  .et-test-role {
    margin-top: 3px;
    font-size: 0.76rem;
    color: #756789;
    transition: color 0.35s ease;
  }

  @media (prefers-reduced-motion: reduce) {
    .et-test-track {
      animation: none;
    }
  }
`;

export default function TestimonialSection({ items = TESTIMONIALS }) {
  const [hoveredKey, setHoveredKey] = useState(null);

  const loopedGroups = useMemo(() => {
    const base = items.length ? items : TESTIMONIALS;
    return [0, 1];
  }, [items]);

  return (
    <section
      className="et-test-section"
      aria-labelledby="eternia-testimonials-heading"
      id="testimonials"
    >
      <style>{cssText}</style>

      <div className="et-test-header">
        <span className="et-test-eyebrow">Testimonials</span>
        <h2 id="eternia-testimonials-heading" className="et-test-heading">
          Don&apos;t take our word for it!
          <span className="et-test-heading-sub">Hear it from our partners.</span>
        </h2>
      </div>

      <div className="et-test-viewport" aria-roledescription="carousel">
        <div className="et-test-track" role="list">
          {loopedGroups.map((groupIdx) => (
            <div
              key={groupIdx}
              className="et-test-group"
              aria-hidden={groupIdx === 1 ? "true" : undefined}
            >
              {items.map((item) => {
                const cardKey = `${groupIdx}-${item.id}`;
                const isHovered = hoveredKey === cardKey;

                return (
                  <article
                    key={cardKey}
                    role="listitem"
                    tabIndex={groupIdx === 0 ? 0 : -1}
                    onMouseEnter={() => setHoveredKey(cardKey)}
                    onMouseLeave={() => setHoveredKey(null)}
                    onFocus={() => setHoveredKey(cardKey)}
                    onBlur={() => setHoveredKey(null)}
                    className={`et-test-card${isHovered ? " is-hovered" : ""}`}
                  >
                    <img
                      src={item.image}
                      alt={groupIdx === 0 ? `${item.name} portrait` : ""}
                      loading="lazy"
                      className="et-test-photo"
                      style={{
                        opacity: isHovered ? 1 : 0,
                        transform: isHovered ? "scale(1.07)" : "scale(1)",
                      }}
                    />
                    <div
                      aria-hidden="true"
                      className="et-test-scrim"
                      style={{ opacity: isHovered ? 1 : 0 }}
                    />

                    <div className="et-test-content">
                      <img
                        src={item.avatar}
                        alt={groupIdx === 0 ? item.name : ""}
                        loading="lazy"
                        className="et-test-avatar"
                      />

                      <p
                        className="et-test-quote"
                        style={{
                          opacity: isHovered ? 0 : 1,
                          transform: isHovered
                            ? "translateY(-8px)"
                            : "translateY(0)",
                          pointerEvents: isHovered ? "none" : "auto",
                        }}
                      >
                        &ldquo;{item.quote}&rdquo;
                      </p>

                      <footer
                        className="et-test-meta"
                        style={{
                          borderTopColor: isHovered
                            ? "rgba(255, 255, 255, 0.25)"
                            : "rgba(109, 40, 217, 0.09)",
                        }}
                      >
                        <div
                          className="et-test-signature"
                          style={{ color: isHovered ? "#ffffff" : "#21113d" }}
                        >
                          {item.name}
                        </div>
                        <div
                          className="et-test-role"
                          style={{
                            color: isHovered
                              ? "rgba(255, 255, 255, 0.8)"
                              : "#756789",
                          }}
                        >
                          {item.role}
                        </div>
                      </footer>
                    </div>
                  </article>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}