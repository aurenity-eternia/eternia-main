import React, { useEffect, useState } from "react";

const DEFAULT_ITEMS = [
  {
    id: "work-1",
    src: "https://images.unsplash.com/photo-1523580846011-d3a5bc25702b?auto=format&fit=crop&w=1200&q=80",
    title: "Campus Wellness Onboarding",
    category: "Campuses",
    caption: "SPOC code & QR rollout across partner colleges with zero personal PII.",
  },
  {
    id: "work-2",
    src: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80",
    title: "BlackBox Voice Rooms",
    category: "Sessions",
    caption: "Anonymous 30-minute voice-only peer listening sessions.",
  },
  {
    id: "work-3",
    src: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1200&q=80",
    title: "ECC Care Credits Ledger",
    category: "Governance",
    caption: "Institution-sponsored counselling credits without student paywalls.",
  },
  {
    id: "work-4",
    src: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=1200&q=80",
    title: "Mizu & Sound Therapy",
    category: "Wellness",
    caption: "Guided reflection and audio decompression built for exam weeks.",
  },
  {
    id: "work-5",
    src: "https://images.unsplash.com/photo-1555949963-aa79dcee981c?auto=format&fit=crop&w=1200&q=80",
    title: "DPDP 2023 Vault Controls",
    category: "Governance",
    caption: "AES-256 protection with formal crisis escalation gates.",
  },
  {
    id: "work-6",
    src: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1200&q=80",
    title: "Peer Supporter Workshops",
    category: "Campuses",
    caption: "Student-led circles backed by certified counselors.",
  },
];

export default function GallerySection({
  subtitle = "Click any frame to inspect or step through our campus work.",
  items = DEFAULT_ITEMS,
}) {
  const [activeCategory, setActiveCategory] = useState("All");
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const categories = ["All", ...Array.from(new Set(items.map((i) => i.category).filter(Boolean)))];
  const visibleItems =
    activeCategory === "All" ? items : items.filter((i) => i.category === activeCategory);

  const currentLightbox =
    lightboxIndex !== null ? visibleItems[lightboxIndex] || null : null;

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowRight") {
        setLightboxIndex((prev) => (prev + 1) % visibleItems.length);
      }
      if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) => (prev - 1 + visibleItems.length) % visibleItems.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, visibleItems.length]);

  const handleCategoryChange = (cat) => {
    setActiveCategory(cat);
    setLightboxIndex(null);
  };

  return (
    <section className="gal-wall" id="gallery" aria-labelledby="gal-wall-title">
      <style>{`
        .gal-wall {
          --bg: #ffffff;
          --surface: #f7f4fb;
          --ink: #191124;
          --muted: #5a4b70;
          --accent: #f4c430;
          --plum: #563282;
          --line: rgba(25, 17, 36, 0.14);
          width: 100%;
          padding: clamp(4.25rem, 8vw, 6.5rem) clamp(1.25rem, 4vw, 2.5rem);
          background: var(--bg);
          color: var(--ink);
          font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          box-sizing: border-box;
        }

        .gal-wall *,
        .gal-wall *::before,
        .gal-wall *::after {
          box-sizing: border-box;
        }

        .gal-wall-inner {
          max-width: 1180px;
          margin: 0 auto;
        }

        /* Centered light header with single-row filters */
        .gal-wall-head {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          margin-bottom: clamp(2rem, 4vw, 3rem);
        }

        .gal-wall-title {
          margin: 0;
          font-size: clamp(2.1rem, 4.6vw, 3.35rem);
          font-weight: 800;
          letter-spacing: -0.035em;
          line-height: 1.05;
        }

        .gal-wall-title span {
          color: var(--plum);
        }

        .gal-wall-sub {
          margin: 0.75rem 0 1.5rem;
          max-width: 48ch;
          font-size: 0.98rem;
          color: var(--muted);
        }

        .gal-wall-pills {
          display: flex;
          flex-wrap: nowrap;
          justify-content: center;
          align-items: center;
          gap: 0.5rem;
          max-width: 100%;
          overflow-x: auto;
          scrollbar-width: none;
          padding-bottom: 2px;
        }

        .gal-wall-pills::-webkit-scrollbar {
          display: none;
        }

        .gal-wall-pill {
          flex: 0 0 auto;
          white-space: nowrap;
          padding: 0.5rem 1.05rem;
          border-radius: 999px;
          border: 1px solid var(--line);
          background: var(--surface);
          color: var(--ink);
          font-size: 0.82rem;
          font-weight: 600;
          cursor: pointer;
          transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease;
        }

        .gal-wall-pill:hover {
          border-color: var(--plum);
          color: var(--plum);
        }

        .gal-wall-pill[aria-pressed="true"] {
          background: var(--accent);
          border-color: var(--accent);
          color: #191124;
        }

        /* Contact-sheet photo wall with hover overlays */
        .gal-wall-grid {
          display: grid;
          grid-template-columns: repeat(12, minmax(0, 1fr));
          gap: 0.9rem;
        }

        .gal-tile {
          position: relative;
          grid-column: span 4;
          aspect-ratio: 4 / 3;
          border-radius: 14px;
          overflow: hidden;
          background: var(--surface);
          border: 1px solid var(--line);
          padding: 0;
          cursor: pointer;
          text-align: left;
        }

        .gal-tile:nth-child(6n + 1) {
          grid-column: span 7;
          aspect-ratio: 16 / 10;
        }

        .gal-tile:nth-child(6n + 2) {
          grid-column: span 5;
          aspect-ratio: auto;
          min-height: 100%;
        }

        .gal-tile img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), filter 0.35s ease;
        }

        .gal-tile:hover img,
        .gal-tile:focus-visible img {
          transform: scale(1.05);
          filter: brightness(0.76);
        }

        .gal-tile-scrim {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          padding: 1.25rem;
          background: linear-gradient(
            180deg,
            transparent 40%,
            rgba(20, 13, 30, 0.88) 100%
          );
          opacity: 0;
          transform: translateY(6px);
          transition: opacity 0.28s ease, transform 0.28s ease;
          pointer-events: none;
        }

        .gal-tile:hover .gal-tile-scrim,
        .gal-tile:focus-visible .gal-tile-scrim {
          opacity: 1;
          transform: translateY(0);
        }

        .gal-tile-cat {
          font-size: 0.7rem;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: var(--accent);
          margin-bottom: 0.25rem;
        }

        .gal-tile-title {
          font-size: 1.08rem;
          font-weight: 700;
          color: #ffffff;
        }

        .gal-tile-cap {
          margin-top: 0.25rem;
          font-size: 0.84rem;
          color: #ece6f5;
          line-height: 1.45;
        }

        /* Lightbox with prev/next */
        .gal-modal {
          position: fixed;
          inset: 0;
          z-index: 999;
          background: rgba(16, 11, 24, 0.78);
          backdrop-filter: blur(8px);
          display: grid;
          place-items: center;
          padding: 1.25rem;
        }

        .gal-modal-box {
          width: 100%;
          max-width: 920px;
          background: #ffffff;
          color: var(--ink);
          border: 1px solid var(--line);
          border-radius: 16px;
          overflow: hidden;
        }

        .gal-modal-img {
          width: 100%;
          max-height: 68vh;
          object-fit: cover;
          display: block;
        }

        .gal-modal-bar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          padding: 1rem 1.25rem;
        }

        .gal-modal-title {
          margin: 0;
          font-size: 1.05rem;
          font-weight: 700;
        }

        .gal-modal-cap {
          margin: 0.2rem 0 0;
          font-size: 0.88rem;
          color: var(--muted);
        }

        .gal-modal-actions {
          display: flex;
          gap: 0.5rem;
        }

        .gal-modal-btn {
          padding: 0.45rem 0.85rem;
          border-radius: 8px;
          border: 1px solid var(--line);
          background: var(--surface);
          color: var(--ink);
          font-size: 0.82rem;
          font-weight: 600;
          cursor: pointer;
        }

        .gal-modal-btn:hover {
          border-color: var(--plum);
          color: var(--plum);
        }

        @media (max-width: 860px) {
          .gal-tile,
          .gal-tile:nth-child(6n + 1),
          .gal-tile:nth-child(6n + 2) {
            grid-column: span 6;
            aspect-ratio: 4 / 3;
            min-height: 0;
          }
        }

        @media (max-width: 560px) {
          .gal-wall-pills {
            justify-content: flex-start;
          }
          .gal-tile,
          .gal-tile:nth-child(6n + 1),
          .gal-tile:nth-child(6n + 2) {
            grid-column: span 12;
          }
          .gal-tile-scrim {
            opacity: 1;
            transform: none;
          }
        }
      `}</style>

      <div className="gal-wall-inner">
        <header className="gal-wall-head">
          <h2 className="gal-wall-title" id="gal-wall-title">
            Work <span>Gallery</span>
          </h2>
          {subtitle && <p className="gal-wall-sub">{subtitle}</p>}

          {/* <div className="gal-wall-pills" role="group" aria-label="Filter gallery">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className="gal-wall-pill"
                aria-pressed={activeCategory === cat}
                onClick={() => handleCategoryChange(cat)}
              >
                {cat}
              </button>
            ))}
          </div> */}
        </header>

        <div className="gal-wall-grid">
          {visibleItems.map((item, idx) => (
            <button
              key={item.id || idx}
              type="button"
              className="gal-tile"
              onClick={() => setLightboxIndex(idx)}
              aria-label={`Open ${item.title}`}
            >
              <img src={item.src} alt={item.title} loading="lazy" />
              <div className="gal-tile-scrim">
                {item.category && <span className="gal-tile-cat">{item.category}</span>}
                <span className="gal-tile-title">{item.title}</span>
                {item.caption && <span className="gal-tile-cap">{item.caption}</span>}
              </div>
            </button>
          ))}
        </div>
      </div>

      {currentLightbox && (
        <div
          className="gal-modal"
          role="dialog"
          aria-modal="true"
          aria-label={currentLightbox.title}
          onClick={() => setLightboxIndex(null)}
        >
          <div className="gal-modal-box" onClick={(e) => e.stopPropagation()}>
            <img
              src={currentLightbox.src}
              alt={currentLightbox.title}
              className="gal-modal-img"
            />
            <div className="gal-modal-bar">
              <div>
                <h3 className="gal-modal-title">{currentLightbox.title}</h3>
                {currentLightbox.caption && (
                  <p className="gal-modal-cap">{currentLightbox.caption}</p>
                )}
              </div>
              <div className="gal-modal-actions">
                <button
                  type="button"
                  className="gal-modal-btn"
                  onClick={() =>
                    setLightboxIndex((prev) => (prev - 1 + visibleItems.length) % visibleItems.length)
                  }
                >
                  Prev
                </button>
                <button
                  type="button"
                  className="gal-modal-btn"
                  onClick={() => setLightboxIndex((prev) => (prev + 1) % visibleItems.length)}
                >
                  Next
                </button>
                <button
                  type="button"
                  className="gal-modal-btn"
                  onClick={() => setLightboxIndex(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}