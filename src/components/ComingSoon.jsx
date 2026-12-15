import React, { useState } from "react";
import { Link } from "react-router-dom";

export default function ComingSoon({
  title = "Something Calm & Extraordinary is on the Way",
  subtitle = "We are crafting a new wellbeing experience for Eternia. Stay tuned for guided tools, deeper insights, and seamless support.",
  badgeText = "COMING SOON",
  backLink = "/login",
  backLabel = "← Back to Login",
}) {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  function handleNotify(e) {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  }

  return (
    <div className="etn-cs-shell">
      <style>{`
        .etn-cs-shell {
          position: relative;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          padding: 5.5rem 16px 3rem;
          font-family: inherit;
          background:
            radial-gradient(circle at 15% 20%, rgba(168, 85, 247, 0.18), transparent 38%),
            radial-gradient(circle at 85% 80%, rgba(109, 40, 217, 0.16), transparent 42%),
            linear-gradient(160deg, #faf7ff 0%, #f1e8ff 50%, #e7d9ff 100%);
        }

        /* Floating Ambient Orbs */
        .etn-cs-orb {
          position: fixed;
          border-radius: 50%;
          filter: blur(70px);
          pointer-events: none;
          z-index: 0;
          animation: etnFloatOrb 9s ease-in-out infinite alternate;
        }
        .etn-cs-orb-1 {
          width: 340px;
          height: 340px;
          top: -80px;
          right: -60px;
          background: rgba(168, 85, 247, 0.26);
        }
        .etn-cs-orb-2 {
          width: 300px;
          height: 300px;
          bottom: -90px;
          left: -70px;
          background: rgba(91, 33, 182, 0.2);
          animation-delay: -4.5s;
        }
        .etn-cs-orb-3 {
          width: 220px;
          height: 220px;
          top: 42%;
          left: 14%;
          background: rgba(192, 132, 252, 0.16);
          animation-duration: 12s;
        }

        @keyframes etnFloatOrb {
          0% {
            transform: translate(0, 0) scale(1);
          }
          50% {
            transform: translate(18px, -22px) scale(1.06);
          }
          100% {
            transform: translate(-14px, 16px) scale(0.96);
          }
        }

        /* Top Navigation Bar */
        .etn-cs-topbar {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          z-index: 20;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 18px 36px;
          pointer-events: none;
        }
        .etn-cs-topbar > * {
          pointer-events: auto;
        }
        .etn-cs-brand {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 9px 18px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.88);
          backdrop-filter: blur(14px);
          border: 1px solid rgba(109, 40, 217, 0.16);
          color: #24074d;
          font-weight: 800;
          font-size: 1.05rem;
          text-decoration: none;
          box-shadow: 0 8px 24px rgba(36, 7, 77, 0.08);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .etn-cs-brand:hover {
          transform: translateY(-1px);
          box-shadow: 0 12px 28px rgba(36, 7, 77, 0.12);
        }
        .etn-cs-brand-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: linear-gradient(135deg, #6d28d9, #c084fc);
          box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.22);
        }
        .etn-cs-back-link {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 9px 18px;
          border-radius: 999px;
          background: #24074d;
          color: #ffffff;
          font-size: 0.82rem;
          font-weight: 800;
          text-decoration: none;
          box-shadow: 0 10px 24px rgba(36, 7, 77, 0.22);
          transition: transform 0.18s ease, box-shadow 0.18s ease;
        }
        .etn-cs-back-link:hover {
          transform: translateY(-1px);
          box-shadow: 0 14px 28px rgba(36, 7, 77, 0.3);
        }

        /* Main Glass Card */
        .etn-cs-card {
          position: relative;
          z-index: 5;
          width: 100%;
          max-width: 540px;
          text-align: center;
          background: rgba(255, 255, 255, 0.92);
          backdrop-filter: blur(22px);
          border: 1px solid #ffffff;
          border-radius: 32px;
          padding: 44px 36px 38px;
          box-shadow:
            0 30px 65px rgba(36, 7, 77, 0.13),
            0 2px 12px rgba(109, 40, 217, 0.06);
          animation: etnCardEnter 0.55s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        @keyframes etnCardEnter {
          from {
            opacity: 0;
            transform: translateY(18px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        /* Pulsing Halo Emblem */
        .etn-cs-halo-wrap {
          position: relative;
          width: 84px;
          height: 84px;
          margin: 0 auto 22px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .etn-cs-halo-ring {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          border: 2px solid rgba(124, 58, 237, 0.35);
          animation: etnPulseRing 2.8s cubic-bezier(0.22, 1, 0.36, 1) infinite;
        }
        .etn-cs-halo-ring-2 {
          animation-delay: 1.4s;
        }
        @keyframes etnPulseRing {
          0% {
            transform: scale(0.78);
            opacity: 0.9;
          }
          100% {
            transform: scale(1.55);
            opacity: 0;
          }
        }
        .etn-cs-core-icon {
          position: relative;
          z-index: 2;
          width: 64px;
          height: 64px;
          border-radius: 22px;
          background: linear-gradient(135deg, #5b21b6 0%, #24074d 100%);
          color: #ffffff;
          font-size: 1.7rem;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 14px 28px rgba(36, 7, 77, 0.28);
          animation: etnCoreBreathe 3.6s ease-in-out infinite;
        }
        @keyframes etnCoreBreathe {
          0%, 100% {
            transform: translateY(0) rotate(0deg);
          }
          50% {
            transform: translateY(-4px) rotate(4deg);
          }
        }

        /* Status Pill with Blinking Live Dot */
        .etn-cs-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 14px;
          border-radius: 999px;
          background: linear-gradient(135deg, #f5effd, #ede2ff);
          border: 1px solid #dfd2f7;
          color: #5b21b6;
          font-size: 0.72rem;
          font-weight: 800;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          margin-bottom: 16px;
        }
        .etn-cs-live-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #7c3aed;
          animation: etnBlink 1.5s ease-in-out infinite;
        }
        @keyframes etnBlink {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.35; transform: scale(0.75); }
        }

        /* Animated Shimmer Title */
        .etn-cs-title {
          margin: 0 0 12px;
          font-size: 1.95rem;
          font-weight: 800;
          line-height: 1.22;
          letter-spacing: -0.02em;
          background: linear-gradient(90deg, #180733 0%, #6d28d9 45%, #a855f7 60%, #180733 100%);
          background-size: 220% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          animation: etnTextShimmer 5s linear infinite;
        }
        @keyframes etnTextShimmer {
          0% { background-position: 0% center; }
          100% { background-position: 220% center; }
        }

        .etn-cs-subtitle {
          margin: 0 auto 26px;
          max-width: 430px;
          font-size: 0.93rem;
          color: #5b4d75;
          line-height: 1.6;
        }

        /* Animated Progress Bar */
        .etn-cs-progress-box {
          background: #faf7ff;
          border: 1px solid #e6daf9;
          border-radius: 18px;
          padding: 14px 18px;
          margin-bottom: 24px;
          text-align: left;
        }
        .etn-cs-progress-head {
          display: flex;
          justify-content: space-between;
          font-size: 0.76rem;
          font-weight: 700;
          color: #3b126e;
          margin-bottom: 8px;
        }
        .etn-cs-progress-track {
          width: 100%;
          height: 8px;
          border-radius: 999px;
          background: #ebe0ff;
          overflow: hidden;
        }
        .etn-cs-progress-bar {
          width: 78%;
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #5b21b6, #9333ea, #c084fc, #5b21b6);
          background-size: 200% 100%;
          animation: etnProgressSlide 2.6s linear infinite;
        }
        @keyframes etnProgressSlide {
          0% { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }

        /* Notify Form */
        .etn-cs-form {
          display: flex;
          gap: 8px;
          width: 100%;
        }
        .etn-cs-input {
          flex: 1;
          padding: 13px 16px;
          border-radius: 15px;
          border: 1.5px solid #e2d6f8;
          background: #fcfaff;
          color: #180733;
          font-size: 0.9rem;
          outline: none;
          transition: border-color 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
        }
        .etn-cs-input:focus {
          background: #ffffff;
          border-color: #7c3aed;
          box-shadow: 0 0 0 4px rgba(124, 58, 237, 0.12);
        }
        .etn-cs-btn {
          padding: 13px 20px;
          border-radius: 15px;
          border: none;
          background: linear-gradient(135deg, #5b21b6 0%, #24074d 100%);
          color: #ffffff;
          font-size: 0.86rem;
          font-weight: 800;
          cursor: pointer;
          white-space: nowrap;
          box-shadow: 0 10px 22px rgba(36, 7, 77, 0.24);
          transition: transform 0.18s ease, box-shadow 0.18s ease;
        }
        .etn-cs-btn:hover {
          transform: translateY(-1.5px);
          box-shadow: 0 14px 28px rgba(36, 7, 77, 0.32);
        }

        .etn-cs-success {
          padding: 13px 16px;
          border-radius: 15px;
          background: #ecfdf5;
          border: 1px solid #a7f3d0;
          color: #065f46;
          font-size: 0.85rem;
          font-weight: 700;
          animation: etnCardEnter 0.3s ease;
        }

        /* Feature Preview Pills */
        .etn-cs-pills {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 8px;
          margin-top: 24px;
          padding-top: 20px;
          border-top: 1px dashed #e2d6f8;
        }
        .etn-cs-pill {
          padding: 5px 12px;
          border-radius: 999px;
          background: #f7f2ff;
          border: 1px solid #e4d6f8;
          color: #4c1d95;
          font-size: 0.75rem;
          font-weight: 700;
        }

        @media (max-width: 640px) {
          .etn-cs-topbar {
            padding: 14px 16px;
          }
          .etn-cs-card {
            padding: 34px 22px 28px;
            border-radius: 26px;
          }
          .etn-cs-title {
            font-size: 1.58rem;
          }
          .etn-cs-form {
            flex-direction: column;
          }
        }
      `}</style>

      {/* Ambient Floating Orbs */}
      <div className="etn-cs-orb etn-cs-orb-1" />
      <div className="etn-cs-orb etn-cs-orb-2" />
      <div className="etn-cs-orb etn-cs-orb-3" />

      {/* Top Navigation */}
      <header className="etn-cs-topbar">
        <Link to="/" className="etn-cs-brand">
          <span className="etn-cs-brand-dot" />
          Eternia
        </Link>
        <Link to={backLink} className="etn-cs-back-link">
          {backLabel}
        </Link>
      </header>

      {/* Main Glass Card */}
      <main className="etn-cs-card">
        <div className="etn-cs-halo-wrap">
          <span className="etn-cs-halo-ring" />
          <span className="etn-cs-halo-ring etn-cs-halo-ring-2" />
          <div className="etn-cs-core-icon">✦</div>
        </div>

        <div className="etn-cs-badge">
          <span className="etn-cs-live-dot" />
          <span>{badgeText}</span>
        </div>

        <h1 className="etn-cs-title">{title}</h1>
        <p className="etn-cs-subtitle">{subtitle}</p>

        {/* Animated Progress Indicator */}
        <div className="etn-cs-progress-box">
          <div className="etn-cs-progress-head">
            <span>Building Your Sanctuary</span>
            <span>78% Ready</span>
          </div>
          <div className="etn-cs-progress-track">
            <div className="etn-cs-progress-bar" />
          </div>
        </div>

        {/* Notify Me Form */}
        {!subscribed ? (
          <form className="etn-cs-form" onSubmit={handleNotify}>
            <input
              type="email"
              className="etn-cs-input"
              placeholder="Enter email for launch alert..."
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <button type="submit" className="etn-cs-btn">
              Notify Me →
            </button>
          </form>
        ) : (
          <div className="etn-cs-success">
            ✓ You&apos;re on the list! We&apos;ll notify you as soon as this feature launches.
          </div>
        )}

        {/* Feature Highlights */}
        <div className="etn-cs-pills">
          <span className="etn-cs-pill">🌿 Guided Calm</span>
          <span className="etn-cs-pill">🤖 Mizu AI Insights</span>
          <span className="etn-cs-pill">🔒 100% Private</span>
        </div>
      </main>
    </div>
  );
}