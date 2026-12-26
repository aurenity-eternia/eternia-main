import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../api";
import "../style/UserDashboard.css";
import "../style/global.css";
import eterniaLogo from "../assets/logo.png";

import ThinkingLoader from "../lanadingPage/component/ThinkingLoader";
import BlackboxTab from "../pages/UserPages/BlackboxTab";
import SoundTherapyTab from "../pages/UserPages/SoundTherapyTab";
import SelfHelpTab from "../pages/UserPages/SelfHelpTab";
import WalletTab from "../pages/UserPages/WalletTab";
import ExpertConnectTab from "../pages/UserPages/ExpertConnectTabs";
import PeerConnectTab from "../pages/UserPages/PeerConnectTab";

import { MizuAuthProvider } from "../features/auth/AuthContext";
import CompanionDashboard from "../features/companion/CompanionDashboard";

const ALLOWED_PEER_ROLES = new Set(["PEER_TO_PEER", "PEER"]);

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "sara", label: "Mizu" },
  { id: "expert", label: "Expert Connect" },
  { id: "peer", label: "Peer Connect" },
  { id: "blackbox", label: "BlackBox" },
  { id: "sounds", label: "Sound Therapy" },
  // { id: "wallet", label: "Eternian Wallet" },
];

function getSessionMeta(type = "") {
  const upper = type.toUpperCase();
  if (upper.includes("BLACKBOX")) {
    return {
      label: "BlackBox Audio Session",
      tab: "blackbox",
      icon: "🎙️",
    };
  }
  if (upper.includes("PEER")) {
    return {
      label: "Peer Connect Chat",
      tab: "peer",
      icon: "💬",
    };
  }
  if (upper.includes("SARA")) {
    return {
      label: "Mizu AI Companion",
      tab: "sara",
      icon: "✨",
    };
  }
  return {
    label: "Expert Video Counseling",
    tab: "expert",
    icon: "🩺",
  };
}

function getStatusStyle(status = "") {
  const s = status.toUpperCase();
  if (s === "COMPLETED") {
    return { bg: "#dcfce7", color: "#15803d", border: "#bbf7d0" };
  }
  if (s === "ACTIVE" || s === "IN_PROGRESS" || s === "CONFIRMED" || s === "APPROVED") {
    return { bg: "#ede9fe", color: "#5b21b6", border: "#ddd6fe" };
  }
  if (s === "CANCELLED") {
    return { bg: "#fee2e2", color: "#b91c1c", border: "#fecaca" };
  }
  return { bg: "#fef3c7", color: "#b45309", border: "#fde68a" };
}

function FeatureComingSoon({
  featureType,
  onExploreAlternative,
  onBackOverview,
  notify,
}) {
  const [contact, setContact] = useState("");
  const [notified, setNotified] = useState(false);

  const isExpert = featureType === "expert";

  const config = isExpert
    ? {
        badge: "EXPERT CONNECT · COMING SOON",
        icon: "🩺",
        title: "1-on-1 Video Counseling is Arriving Soon",
        subtitle:
          "We are onboarding certified psychologists and licensed mental health specialists for private, confidential video sessions inside your sanctuary.",
        progress: "85%",
        progressWidth: "85%",
        pills: ["🔒 Confidential Video", "🧠 Certified Psychologists", "📅 Instant Scheduling"],
        altTab: "sara",
        altLabel: "Talk to Mizu AI Now ",
      }
    : {
        badge: "PEER CONNECT · COMING SOON",
        icon: "💬",
        title: "Trained Student Peer Listeners are Almost Here",
        subtitle:
          "We are certifying empathetic campus peer listeners so you can share openly with fellow students who truly understand what you are going through.",
        progress: "80%",
        progressWidth: "80%",
        pills: ["🤝 Empathetic Peers", "🛡️ Safe & Anonymous", "💬 Guided Chat"],
        altTab: "blackbox",
        altLabel: "Try BlackBox Audio ",
      };

  function handleNotifySubmit(e) {
    e.preventDefault();
    if (!contact.trim()) return;
    setNotified(true);
    setContact("");
    if (notify) {
      notify(`You'll be notified when ${isExpert ? "Expert Connect" : "Peer Connect"} launches!`);
    }
  }

  return (
    <div className="etn-tab-cs-wrap">
      <div className="etn-tab-cs-orb etn-tab-cs-orb-1" />
      <div className="etn-tab-cs-orb etn-tab-cs-orb-2" />

      <div className="etn-tab-cs-card">
        <div className="etn-tab-cs-halo">
          <span className="etn-tab-cs-ring" />
          <span className="etn-tab-cs-ring etn-tab-cs-ring-2" />
          <div className="etn-tab-cs-core">{config.icon}</div>
        </div>

        <div className="etn-tab-cs-badge">
          <span className="etn-tab-cs-dot" />
          <span>{config.badge}</span>
        </div>

        <h2 className="etn-tab-cs-title">{config.title}</h2>
        <p className="etn-tab-cs-sub">{config.subtitle}</p>

        <div className="etn-tab-cs-progress">
          <div className="etn-tab-cs-progress-head">
            <span>Sanctuary Setup Progress</span>
            <span>{config.progress} Ready</span>
          </div>
          <div className="etn-tab-cs-track">
            <div
              className="etn-tab-cs-bar"
              style={{ width: config.progressWidth }}
            />
          </div>
        </div>

        {/* {!notified ? (
          <form className="etn-tab-cs-form" onSubmit={handleNotifySubmit}>
            <input
              type="email"
              className="etn-tab-cs-input"
              placeholder="Enter email for early access alert..."
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              required
            />
            <button type="submit" className="etn-tab-cs-submit">
              Notify Me →
            </button>
          </form>
        ) : (
          <div className="etn-tab-cs-done">
            ✓ You&apos;re on the priority list! We&apos;ll alert you as soon as it goes live.
          </div>
        )} */}

        <div className="etn-tab-cs-pills">
          {config.pills.map((p) => (
            <span key={p} className="etn-tab-cs-pill">
              {p}
            </span>
          ))}
        </div>

        <div className="etn-tab-cs-actions">
          <button
            type="button"
            className="usr-btn-primary"
            onClick={() => onExploreAlternative(config.altTab)}
          >
            {config.altLabel}
          </button>
          <button
            type="button"
            className="usr-btn-soft"
            onClick={onBackOverview}
          >
            Back to Overview
          </button>
        </div>
      </div>
    </div>
  );
}

export default function UserDashboard() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dash, setDash] = useState({
    profile: {},
    mentors: [],
    peers: [],
    sounds: [],
    quests: [],
    completedQuestIds: [],
    journal: [],
    sessions: [],
    transactions: [],
    pricing: {},
  });
  const [toast, setToast] = useState("");

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  }

  function handleSelectTab(tabId) {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
  }

  async function loadDashboard() {
    try {
      const res = await api("/user/dashboard");
      const currentId = res.profile?.id || user?.id;
      const verifiedPeers = (res.peers || []).filter(
        (p) =>
          p.id !== currentId &&
          ALLOWED_PEER_ROLES.has(String(p.role || "").trim().toUpperCase())
      );

      setDash({
        ...res,
        mentors: res.mentors || [],
        peers: verifiedPeers,
        sessions: res.sessions || [],
        sounds: res.sounds || [],
        transactions: res.transactions || [],
      });
    } catch (err) {
      notify(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <ThinkingLoader
        fullScreen
        message="Preparing your sanctuary..."
        subtext="Syncing your wallet, sessions, and wellbeing tools"
      />
    );
  }

  const activeUser = dash.profile?.id ? { ...user, ...dash.profile } : user;
  const isSpocAccount = String(activeUser?.registration_type || "").toUpperCase() === "SPOC";
  const visibleTabs = isSpocAccount
    ? [...TABS, { id: "wallet", label: "Eternian Wallet" }]
    : TABS;
  const balance = dash.profile?.credits_balance ?? 0;
  const currentStreak = dash.profile?.current_streak ?? user?.current_streak ?? 0;
  const longestStreak = dash.profile?.longest_streak ?? user?.longest_streak ?? 0;

  return (
    <div className="usr-shell">
      <style>{`
        /* Keep Mizu Companion contained cleanly inside the Eternia tab */
        .saara-tab-wrapper .saara-screen {
          min-height: 76vh;
          border-radius: 24px;
          overflow: hidden;
          border: 1px solid #e7ddf7;
          box-shadow: 0 14px 36px rgba(45, 16, 84, 0.08);
        }

        /* Nav Soon Badge */
        .etn-nav-soon-tag {
          margin-left: 6px;
          padding: 2px 7px;
          border-radius: 999px;
          font-size: 0.62rem;
          font-weight: 800;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          background: rgba(124, 58, 237, 0.14);
          color: #6d28d9;
          vertical-align: middle;
        }
        .usr-nav-btn.active .etn-nav-soon-tag,
        .usr-mobile-nav-item.active .etn-nav-soon-tag {
          background: rgba(255, 255, 255, 0.22);
          color: #ffffff;
        }

        /* Bento Coming Soon Badge */
        .etn-bento-soon-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 0.68rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          padding: 4px 11px;
          border-radius: 999px;
          background: rgba(250, 204, 21, 0.18);
          border: 1px solid rgba(250, 204, 21, 0.48);
          color: #fef08a;
          white-space: nowrap;
        }
        .etn-bento-soon-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #facc15;
          animation: etnCsBlink 1.5s ease-in-out infinite;
        }

        /* 12-Column Editorial Bento Grid */
        .etn-bento-shell {
          margin-top: 0.85rem;
          background: rgba(255, 255, 255, 0.76);
          backdrop-filter: blur(12px);
          border: 1px solid #e7ddf7;
          border-radius: 24px;
          padding: 22px;
          box-shadow: 0 10px 30px rgba(45, 16, 84, 0.05);
        }
        .etn-bento-grid12 {
          display: grid;
          grid-template-columns: repeat(12, minmax(0, 1fr));
          gap: 18px;
          margin-top: 16px;
        }
        .etn-span-5 {
          grid-column: span 5;
          min-height: 235px;
        }
        .etn-span-7 {
          grid-column: span 7;
          min-height: 235px;
        }
        .etn-span-4 {
          grid-column: span 4;
          min-height: 215px;
        }
        .etn-bento-card {
          position: relative;
          border-radius: 20px;
          padding: 24px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          overflow: hidden;
          cursor: pointer;
          border: 1px solid rgba(255, 255, 255, 0.16);
          box-shadow:
            0 14px 30px rgba(24, 9, 48, 0.2),
            inset 0 1px 0 rgba(255, 255, 255, 0.22);
          transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1),
                      box-shadow 0.24s ease,
                      border-color 0.24s ease;
          color: #ffffff;
          box-sizing: border-box;
        }
        .etn-bento-card::before {
          content: "";
          position: absolute;
          bottom: -35%;
          right: -15%;
          width: 220px;
          height: 220px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(255, 255, 255, 0.12) 0%, transparent 70%);
          pointer-events: none;
          transition: transform 0.35s ease;
        }
        .etn-bento-card:hover {
          transform: translateY(-4px);
          box-shadow:
            0 22px 42px rgba(36, 7, 77, 0.32),
            inset 0 1px 0 rgba(255, 255, 255, 0.35);
          border-color: rgba(255, 255, 255, 0.42);
        }
        .etn-bento-card:hover::before {
          transform: scale(1.2) translate(-10px, -10px);
        }
        .etn-bento-top-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 14px;
        }
        .etn-bento-icon-box {
          width: 42px;
          height: 42px;
          border-radius: 13px;
          background: rgba(255, 255, 255, 0.1);
          border: 1px solid rgba(255, 255, 255, 0.2);
          backdrop-filter: blur(8px);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: transform 0.22s ease, background 0.22s ease;
        }
        .etn-bento-card:hover .etn-bento-icon-box {
          transform: scale(1.06);
          background: rgba(255, 255, 255, 0.16);
        }
        .etn-bento-tag {
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          padding: 4px 11px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.1);
          border: 1px solid rgba(255, 255, 255, 0.18);
          color: rgba(255, 255, 255, 0.92);
          white-space: nowrap;
        }
        .etn-bento-title h4 {
          margin: 0 0 6px;
          font-size: 1.26rem;
          font-weight: 700;
          letter-spacing: -0.01em;
          color: #ffffff;
        }
        .etn-bento-desc {
          margin: 0;
          font-size: 0.9rem;
          line-height: 1.5;
          color: rgba(255, 255, 255, 0.84);
          max-width: 36ch;
        }
        .etn-bento-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-top: 12px;
        }
        .etn-bento-mini-chip {
          font-size: 0.72rem;
          padding: 3px 9px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.14);
          color: rgba(255, 255, 255, 0.85);
        }
        .etn-bento-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          margin-top: 18px;
          padding-top: 12px;
          border-top: 1px solid rgba(255, 255, 255, 0.1);
          position: relative;
          z-index: 2;
        }
        .etn-bento-hint {
          font-size: 0.77rem;
          color: rgba(255, 255, 255, 0.72);
          font-weight: 500;
        }
        .etn-bento-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 7px 15px;
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.42);
          background: rgba(15, 10, 28, 0.48);
          backdrop-filter: blur(8px);
          color: #ffffff;
          font-size: 0.82rem;
          font-weight: 600;
          white-space: nowrap;
          transition: background 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
        }
        .etn-bento-card:hover .etn-bento-pill {
          background: rgba(255, 255, 255, 0.18);
          border-color: #ffffff;
          transform: translateX(2px);
        }
        .etn-bento-circle {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          border: 1px solid rgba(255, 255, 255, 0.42);
          background: rgba(15, 10, 28, 0.45);
          backdrop-filter: blur(8px);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: #ffffff;
          font-size: 0.95rem;
          flex-shrink: 0;
          transition: background 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
        }
        .etn-bento-card:hover .etn-bento-circle {
          background: rgba(255, 255, 255, 0.2);
          border-color: #ffffff;
          transform: translateX(3px);
        }

        /* Enhanced Recent Activity Timeline */
        .etn-activity-shell {
          margin-top: 1.5rem;
          background: rgba(255, 255, 255, 0.96);
          border-radius: 20px;
          padding: 1.5rem;
          border: 1px solid #e7ddf7;
          box-shadow: 0 10px 28px rgba(45, 16, 84, 0.06);
        }
        .etn-activity-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          margin-bottom: 1rem;
          gap: 12px;
        }
        .etn-activity-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .etn-activity-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          padding: 14px 16px;
          border-radius: 14px;
          background: linear-gradient(90deg, #faf7ff 0%, #f4effd 100%);
          border: 1px solid #ebe2fa;
          transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
        }
        .etn-activity-item:hover {
          transform: translateX(3px);
          border-color: #cbb5f2;
          box-shadow: 0 6px 16px rgba(59, 18, 110, 0.07);
        }
        .etn-activity-icon {
          width: 42px;
          height: 42px;
          border-radius: 12px;
          background: linear-gradient(135deg, #2d1847 0%, #150b21 100%);
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.15rem;
          flex-shrink: 0;
          box-shadow: 0 6px 14px rgba(24, 9, 48, 0.2);
        }

        /* Animated Coming Soon View inside Expert & Peer Tabs */
        .etn-tab-cs-wrap {
          position: relative;
          min-height: 70vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 2rem 1rem;
          border-radius: 26px;
          overflow: hidden;
          background:
            radial-gradient(circle at 18% 20%, rgba(168, 85, 247, 0.14), transparent 42%),
            radial-gradient(circle at 82% 80%, rgba(109, 40, 217, 0.12), transparent 45%),
            linear-gradient(160deg, #faf7ff 0%, #f3ebff 100%);
          border: 1px solid #e7ddf7;
        }
        .etn-tab-cs-orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(55px);
          pointer-events: none;
          animation: etnCsOrbFloat 8s ease-in-out infinite alternate;
        }
        .etn-tab-cs-orb-1 {
          width: 260px;
          height: 260px;
          top: -50px;
          right: -40px;
          background: rgba(168, 85, 247, 0.22);
        }
        .etn-tab-cs-orb-2 {
          width: 240px;
          height: 240px;
          bottom: -60px;
          left: -40px;
          background: rgba(91, 33, 182, 0.16);
          animation-delay: -4s;
        }
        @keyframes etnCsOrbFloat {
          0% { transform: translate(0, 0) scale(1); }
          100% { transform: translate(16px, -18px) scale(1.08); }
        }

        .etn-tab-cs-card {
          position: relative;
          z-index: 2;
          width: 100%;
          max-width: 540px;
          text-align: center;
          background: rgba(255, 255, 255, 0.94);
          backdrop-filter: blur(18px);
          border: 1px solid #ffffff;
          border-radius: 28px;
          padding: 40px 32px 34px;
          box-shadow: 0 24px 54px rgba(36, 7, 77, 0.11);
          animation: etnCsCardIn 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        @keyframes etnCsCardIn {
          from { opacity: 0; transform: translateY(14px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        .etn-tab-cs-halo {
          position: relative;
          width: 80px;
          height: 80px;
          margin: 0 auto 20px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .etn-tab-cs-ring {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          border: 2px solid rgba(124, 58, 237, 0.35);
          animation: etnCsRing 2.8s cubic-bezier(0.22, 1, 0.36, 1) infinite;
        }
        .etn-tab-cs-ring-2 {
          animation-delay: 1.4s;
        }
        @keyframes etnCsRing {
          0% { transform: scale(0.78); opacity: 0.9; }
          100% { transform: scale(1.55); opacity: 0; }
        }
        .etn-tab-cs-core {
          position: relative;
          z-index: 2;
          width: 62px;
          height: 62px;
          border-radius: 20px;
          background: linear-gradient(135deg, #5b21b6 0%, #24074d 100%);
          color: #ffffff;
          font-size: 1.65rem;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 12px 24px rgba(36, 7, 77, 0.25);
          animation: etnCsFloatIcon 3.4s ease-in-out infinite;
        }
        @keyframes etnCsFloatIcon {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }

        .etn-tab-cs-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 14px;
          border-radius: 999px;
          background: linear-gradient(135deg, #f5effd, #ede2ff);
          border: 1px solid #dfd2f7;
          color: #5b21b6;
          font-size: 0.71rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          margin-bottom: 14px;
        }
        .etn-tab-cs-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #7c3aed;
          animation: etnCsBlink 1.5s ease-in-out infinite;
        }
        @keyframes etnCsBlink {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.35; transform: scale(0.75); }
        }

        .etn-tab-cs-title {
          margin: 0 0 10px;
          font-size: 1.72rem;
          font-weight: 800;
          line-height: 1.24;
          background: linear-gradient(90deg, #180733 0%, #6d28d9 45%, #a855f7 60%, #180733 100%);
          background-size: 220% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          animation: etnCsShimmer 5s linear infinite;
        }
        @keyframes etnCsShimmer {
          0% { background-position: 0% center; }
          100% { background-position: 220% center; }
        }

        .etn-tab-cs-sub {
          margin: 0 auto 22px;
          max-width: 440px;
          font-size: 0.91rem;
          color: #5b4d75;
          line-height: 1.58;
        }

        .etn-tab-cs-progress {
          background: #faf7ff;
          border: 1px solid #e6daf9;
          border-radius: 16px;
          padding: 13px 16px;
          margin-bottom: 20px;
          text-align: left;
        }
        .etn-tab-cs-progress-head {
          display: flex;
          justify-content: space-between;
          font-size: 0.76rem;
          font-weight: 700;
          color: #3b126e;
          margin-bottom: 8px;
        }
        .etn-tab-cs-track {
          width: 100%;
          height: 8px;
          border-radius: 999px;
          background: #ebe0ff;
          overflow: hidden;
        }
        .etn-tab-cs-bar {
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #5b21b6, #9333ea, #c084fc, #5b21b6);
          background-size: 200% 100%;
          animation: etnCsBarSlide 2.6s linear infinite;
        }
        @keyframes etnCsBarSlide {
          0% { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }

        .etn-tab-cs-form {
          display: flex;
          gap: 8px;
          width: 100%;
        }
        .etn-tab-cs-input {
          flex: 1;
          padding: 12px 15px;
          border-radius: 14px;
          border: 1.5px solid #e2d6f8;
          background: #fcfaff;
          color: #180733;
          font-size: 0.89rem;
          outline: none;
        }
        .etn-tab-cs-input:focus {
          background: #ffffff;
          border-color: #7c3aed;
          box-shadow: 0 0 0 4px rgba(124, 58, 237, 0.12);
        }
        .etn-tab-cs-submit {
          padding: 12px 18px;
          border-radius: 14px;
          border: none;
          background: linear-gradient(135deg, #5b21b6 0%, #24074d 100%);
          color: #ffffff;
          font-size: 0.85rem;
          font-weight: 800;
          cursor: pointer;
          white-space: nowrap;
          box-shadow: 0 10px 20px rgba(36, 7, 77, 0.22);
        }
        .etn-tab-cs-done {
          padding: 12px 16px;
          border-radius: 14px;
          background: #ecfdf5;
          border: 1px solid #a7f3d0;
          color: #065f46;
          font-size: 0.84rem;
          font-weight: 700;
        }
        .etn-tab-cs-pills {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 8px;
          margin-top: 20px;
          padding-top: 18px;
          border-top: 1px dashed #e2d6f8;
        }
        .etn-tab-cs-pill {
          padding: 5px 12px;
          border-radius: 999px;
          background: #f7f2ff;
          border: 1px solid #e4d6f8;
          color: #4c1d95;
          font-size: 0.75rem;
          font-weight: 700;
        }
        .etn-tab-cs-actions {
          display: flex;
          justify-content: center;
          gap: 10px;
          flex-wrap: wrap;
          margin-top: 20px;
        }

        @media (max-width: 960px) {
          .etn-bento-grid12 {
            grid-template-columns: 1fr;
            gap: 14px;
          }
          .etn-span-5, .etn-span-7, .etn-span-4 {
            grid-column: span 1;
            min-height: 190px;
          }
          .etn-activity-item {
            flex-direction: column;
            align-items: flex-start;
          }
        }

        @media (max-width: 600px) {
          .etn-bento-shell,
          .etn-activity-shell {
            padding: 16px;
            border-radius: 18px;
          }
          .etn-bento-card {
            padding: 18px;
            border-radius: 16px;
            min-height: 175px;
          }
          .etn-bento-title h4 {
            font-size: 1.12rem;
          }
          .etn-bento-desc {
            font-size: 0.84rem;
          }
          .saara-tab-wrapper .saara-screen {
            min-height: 68vh;
            border-radius: 18px;
          }
          .etn-tab-cs-card {
            padding: 30px 20px 26px;
            border-radius: 22px;
          }
          .etn-tab-cs-title {
            font-size: 1.45rem;
          }
          .etn-tab-cs-form {
            flex-direction: column;
          }
        }
      `}</style>

      {/* TOPBAR WITH ETERNIA LOGO + HAMBURGER MENU ON MOBILE */}
      <header className="usr-topbar">
        <div
          className="usr-brand"
          onClick={() => handleSelectTab("overview")}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === "Enter" && handleSelectTab("overview")}
        >
          <img
            src={eterniaLogo}
            alt="Eternia"
            className="usr-brand-logo"
          />
        </div>

        {/* Desktop Inline Nav */}
        <nav className="usr-nav usr-nav-desktop" aria-label="Primary Navigation">
          {visibleTabs.map((t) => {
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                className={`usr-nav-btn ${isActive ? "active" : ""}`}
                onClick={() => handleSelectTab(t.id)}
              >
                {t.label}
                {/* {t.comingSoon && <span className="etn-nav-soon-tag">Soon</span>} */}
              </button>
            );
          })}
        </nav>

        <div className="usr-topbar-right">
          {String(activeUser?.registration_type || "").toUpperCase() === "SPOC" && (
            <button
              type="button"
              className="usr-credit-chip"
              onClick={() => handleSelectTab("wallet")}
              title="Open Eternian Wallet"
            >
              {balance} ETN
            </button>
          )}

          <button
            type="button"
            className="usr-avatar-btn"
            onClick={logout}
            title="Sign Out"
          >
            {activeUser?.username?.slice(0, 2).toUpperCase() || "US"}
          </button>

          <button
            type="button"
            className="usr-hamburger-btn"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>

        {/* Mobile Hamburger Dropdown Menu */}
        {mobileMenuOpen && (
          <nav className="usr-mobile-drawer" aria-label="Mobile Navigation">
            {visibleTabs.map((t) => {
              const isActive = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  className={`usr-mobile-nav-item ${isActive ? "active" : ""}`}
                  onClick={() => handleSelectTab(t.id)}
                >
                  <span>
                    {t.label}
                    {t.comingSoon && <span className="etn-nav-soon-tag">Soon</span>}
                  </span>
                  {isActive && <span className="usr-mobile-active-dot">●</span>}
                </button>
              );
            })}
            <button
              type="button"
              className="usr-mobile-logout-btn"
              onClick={logout}
            >
              Sign Out ({activeUser?.username})
            </button>
          </nav>
        )}
      </header>

      {toast && <div className="usr-toast">{toast}</div>}

      <main className="usr-container">
        {activeTab === "overview" && (
          <div className="usr-section">
            <div className="usr-header">
              <div className="usr-kicker">WELLBEING SANCTUARY</div>
              <h1>Welcome back, {activeUser?.username}</h1>
            </div>

            {/* 4 KPI CARDS */}
            {/* <div className="usr-grid-4">
              <div className="usr-kpi lavender">
                <span>ETERNIAN WALLET</span>
                <h3>{balance} ETN</h3>
                <small>₹1 = 1 Eternian Money</small>
              </div>
              <div className="usr-kpi lavender">
                <span>WELLBEING XP</span>
                <h3>{dash.profile?.xp_points ?? 0} XP</h3>
                <small>Earned from quests</small>
              </div>
              <div className="usr-kpi lavender">
                <span>MY SESSIONS</span>
                <h3>{(dash.sessions || []).length}</h3>
                <small>Video, Peer &amp; BlackBox</small>
              </div>
              <div className="usr-kpi lavender">
                <span>DAY STREAK</span>
                <h3>
                  {currentStreak} {currentStreak === 1 ? "Day" : "Days"} 🔥
                </h3>
                <small>
                  Best: {longestStreak} {longestStreak === 1 ? "day" : "days"}
                </small>
              </div>
            </div> */}

            {/* QUICK CARE ACCESS — 12-COLUMN ASYMMETRIC BENTO */}
            <div className="etn-bento-shell">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "10px",
                }}
              >
                <div>
                  <span className="usr-kicker">INSTANT SUPPORT</span>
                  <h3 style={{ margin: "2px 0 0", color: "#1c0b36", fontSize: "1.18rem" }}>
                    Quick Care Access
                  </h3>
                </div>
                {isSpocAccount && <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", width: "100%", maxWidth: "420px" }}>
                  <button
                    type="button"
                    className="usr-btn-soft"
                    style={{ flex: 1 }}
                    onClick={() => handleSelectTab("wallet")}
                  >
                    + Add Eternian Money
                  </button>
                </div>}
              </div>

              <div className="etn-bento-grid12">
                {/* TOP ROW LEFT (5 COLS): Mizu AI Companion */}
                <div
                  className="etn-bento-card etn-span-5"
                  onClick={() => handleSelectTab("sara")}
                  style={{
                    background:
                      "radial-gradient(circle at 70% 28%, rgba(96, 165, 250, 0.34), transparent 56%), linear-gradient(165deg, #0d1d3a 0%, #173261 55%, #0a152b 100%)",
                  }}
                >
                  <div style={{ position: "relative", zIndex: 2 }}>
                    <div className="etn-bento-top-row">
                      <span className="etn-bento-icon-box">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#93c5fd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
                        </svg>
                      </span>
                      <span className="etn-bento-tag">24/7 AI Guide</span>
                    </div>
                    <div className="etn-bento-title">
                      <h4>Mizu</h4>
                    </div>
                    <p className="etn-bento-desc">
                      Your always-available wellbeing companion for instant grounding and reflection.
                    </p>
                  </div>
                  <div className="etn-bento-footer">
                    <span className="etn-bento-hint">Always online</span>
                    <span className="etn-bento-pill">Talk to Mizu →</span>
                  </div>
                </div>

                {/* TOP ROW RIGHT (7 COLS): Expert Connect */}
                <div
                  className="etn-bento-card etn-span-7"
                  onClick={() => handleSelectTab("expert")}
                  style={{
                    background:
                      "radial-gradient(circle at 75% 42%, rgba(244, 114, 182, 0.24), transparent 52%), linear-gradient(155deg, #25133b 0%, #432266 58%, #1a0e2b 100%)",
                  }}
                >
                  <div style={{ position: "relative", zIndex: 2 }}>
                    <div className="etn-bento-top-row">
                      <span className="etn-bento-icon-box">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e9d5ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3" />
                          <path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4" />
                          <circle cx="20" cy="10" r="2" />
                        </svg>
                      </span>
                      <span className="etn-bento-tag">1-on-1 Video</span>
                    </div>
                    <div className="etn-bento-title">
                      <h4>Expert Connect</h4>
                    </div>
                    <p className="etn-bento-desc">
                      Confidential 1-on-1 video sessions with certified mental health experts and psychologists.
                    </p>
                    <div className="etn-bento-chips">
                      <span className="etn-bento-mini-chip">Stress &amp; Anxiety</span>
                      <span className="etn-bento-mini-chip">Academic Pressure</span>
                      <span className="etn-bento-mini-chip">Confidential Video</span>
                    </div>
                  </div>
                  <div className="etn-bento-footer">
                    <span className="etn-bento-hint">Private & Confidential</span>
                    <span className="etn-bento-pill">Connect Now →</span>
                  </div>
                </div>

                {/* BOTTOM ROW 1 (4 COLS): BlackBox */}
                <div
                  className="etn-bento-card etn-span-4"
                  onClick={() => handleSelectTab("blackbox")}
                  style={{
                    background:
                      "radial-gradient(circle at 60% 80%, rgba(250, 204, 21, 0.25), transparent 52%), linear-gradient(145deg, #1a0f29 0%, #2d1847 58%, #150b21 100%)",
                  }}
                >
                  <div style={{ position: "relative", zIndex: 2 }}>
                    <div className="etn-bento-top-row">
                      <span className="etn-bento-icon-box">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#facc15" strokeWidth="2.2" strokeLinecap="round">
                          <path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4" />
                        </svg>
                      </span>
                      <span className="etn-bento-tag">1-on-1 Audio</span>
                    </div>
                    <div className="etn-bento-title">
                      <h4>BlackBox</h4>
                    </div>
                    <p className="etn-bento-desc">
                      Book a 30-minute voice-only counseling session with a BlackBox audio expert.
                    </p>
                  </div>
                  <div className="etn-bento-footer">
                    <span className="etn-bento-hint">Voice-Only</span>
                    <span className="etn-bento-pill">Enter Blackbox →</span>
                  </div>
                </div>

                {/* BOTTOM ROW 2 (4 COLS): Peer Connect */}
                <div
                  className="etn-bento-card etn-span-4"
                  onClick={() => handleSelectTab("peer")}
                  style={{
                    background:
                      "radial-gradient(circle at 50% 68%, rgba(192, 132, 252, 0.28), transparent 56%), linear-gradient(155deg, #24113b 0%, #3d1c63 58%, #180b29 100%)",
                  }}
                >
                  <div style={{ position: "relative", zIndex: 2 }}>
                    <div className="etn-bento-top-row">
                      <span className="etn-bento-icon-box">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e9d5ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                          <circle cx="9" cy="7" r="4" />
                          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                        </svg>
                      </span>
                      <span className="etn-bento-tag">Student Support</span>
                    </div>
                    <div className="etn-bento-title">
                      <h4>Peer Connect</h4>
                    </div>
                    <p className="etn-bento-desc">
                      Talk to trained student peers who truly understand.
                    </p>
                  </div>
                  <div className="etn-bento-footer">
                    <span className="etn-bento-hint">Safe &amp; Anonymous</span>
                    <span className="etn-bento-pill">Chat Now →</span>
                  </div>
                </div>

                {/* BOTTOM ROW 3 (4 COLS): Sound Therapy */}
                <div
                  className="etn-bento-card etn-span-4"
                  onClick={() => handleSelectTab("sounds")}
                  style={{
                    background:
                      "radial-gradient(circle at 50% 62%, rgba(52, 211, 153, 0.26), transparent 56%), linear-gradient(145deg, #0e221d 0%, #193b32 58%, #0b1a16 100%)",
                  }}
                >
                  <div style={{ position: "relative", zIndex: 2 }}>
                    <div className="etn-bento-top-row">
                      <span className="etn-bento-icon-box">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#a7f3d0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 3c-2.5 3-4 5.5-4 8a4 4 0 0 0 8 0c0-2.5-1.5-5-4-8Z" />
                          <path d="M5 12c-1.5 2-2 3.5-2 5a4 4 0 0 0 6 3.4" />
                          <path d="M19 12c1.5 2 2 3.5 2 5a4 4 0 0 1-6 3.4" />
                        </svg>
                      </span>
                      <span className="etn-bento-tag">Audio Sanctuary</span>
                    </div>
                    <div className="etn-bento-title">
                      <h4>Sound Therapy</h4>
                    </div>
                    <p className="etn-bento-desc">
                      Heal, focus, and feel calmer with curated sound journeys.
                    </p>
                  </div>
                  <div className="etn-bento-footer">
                    <span className="etn-bento-hint">Listen &amp; unwind</span>
                    <span className="etn-bento-circle">→</span>
                  </div>
                </div>
              </div>
            </div>

            {/* ENHANCED RECENT ACTIVITY */}
            <div className="etn-activity-shell">
              <div className="etn-activity-header">
                <div>
                  <span className="usr-kicker">WELLBEING HISTORY</span>
                  <h3 style={{ margin: "2px 0 0", fontSize: "1.18rem", color: "#1c0b36" }}>
                    Recent Activity
                  </h3>
                </div>
                {(dash.sessions || []).length > 0 && (
                  <span
                    style={{
                      background: "#efe7fb",
                      color: "#3b126e",
                      padding: "5px 12px",
                      borderRadius: "999px",
                      fontSize: "0.78rem",
                      fontWeight: 700,
                    }}
                  >
                    {dash.sessions.length} Total Session{dash.sessions.length === 1 ? "" : "s"}
                  </span>
                )}
              </div>

              {(dash.sessions || []).length === 0 ? (
                <div
                  style={{
                    textAlign: "center",
                    padding: "2rem 1rem",
                    borderRadius: "16px",
                    background: "linear-gradient(135deg, #f9f6ff 0%, #f1eafc 100%)",
                    border: "1px dashed #d5c3f5",
                  }}
                >
                  <div style={{ fontSize: "2rem", marginBottom: "8px" }}>🌿</div>
                  <strong style={{ display: "block", color: "#24074d", fontSize: "1rem" }}>
                    Your sanctuary journey starts here
                  </strong>
                  <p className="usr-sub" style={{ maxWidth: "42ch", margin: "4px auto 14px" }}>
                    You haven&apos;t booked a session yet. Talk to Mizu AI anytime or explore BlackBox audio care.
                  </p>
                  <div style={{ display: "flex", justifyContent: "center", gap: "10px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="usr-btn-primary"
                      onClick={() => handleSelectTab("sara")}
                    >
                      Chat with Mizu
                    </button>
                    <button
                      type="button"
                      className="usr-btn-soft"
                      onClick={() => handleSelectTab("blackbox")}
                    >
                      Explore BlackBox
                    </button>
                  </div>
                </div>
              ) : (
                <div className="etn-activity-list">
                  {dash.sessions.slice(0, 5).map((s) => {
                    const meta = getSessionMeta(s.session_type);
                    const badge = getStatusStyle(s.status);
                    const dateSource = s.scheduled_at || s.created_at;
                    const formattedDate = new Date(dateSource).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    });
                    const formattedTime = new Date(dateSource).toLocaleTimeString("en-IN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    });

                    return (
                      <div key={s.id} className="etn-activity-item">
                        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                          <div className="etn-activity-icon">{meta.icon}</div>
                          <div>
                            <strong
                              style={{
                                display: "block",
                                color: "#1c0b36",
                                fontSize: "0.96rem",
                              }}
                            >
                              {meta.label}
                            </strong>
                            <small style={{ color: "#6b5e82", fontSize: "0.82rem" }}>
                              {formattedDate} at {formattedTime}
                              {s.provider?.username ? ` · with ${s.provider.username}` : ""}
                            </small>
                          </div>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                          <span
                            style={{
                              padding: "4px 12px",
                              borderRadius: "999px",
                              fontSize: "0.74rem",
                              fontWeight: 700,
                              background: badge.bg,
                              color: badge.color,
                              border: `1px solid ${badge.border}`,
                              letterSpacing: "0.4px",
                            }}
                          >
                            {s.status}
                          </span>

                          <button
                            type="button"
                            className="usr-btn-soft"
                            onClick={() => handleSelectTab(meta.tab)}
                            style={{ padding: "5px 12px", fontSize: "0.78rem" }}
                          >
                            Open →
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "sara" && (
          <div className="saara-tab-wrapper">
            <MizuAuthProvider eterniaUser={activeUser}>
              <CompanionDashboard />
            </MizuAuthProvider>
          </div>
        )}

        {activeTab === "expert" && (
          <ExpertConnectTab
            user={activeUser}
            sessions={dash.sessions || []}
            balance={balance}
            pricing={{
              ...(dash.pricing?.EXPERT_VIDEO || {}),
              price: dash.pricing?.EXPERT_VIDEO?.price_eternian ?? 10,
            }}
            onRefresh={loadDashboard}
            notify={notify}
          />
        )}

        {activeTab === "peer" && (
          <PeerConnectTab
            user={activeUser}
            peers={dash.peers || []}
            sessions={dash.sessions || []}
            balance={balance}
            pricing={{
              ...(dash.pricing?.PEER_CHAT || {}),
              price: dash.pricing?.PEER_CHAT?.price_eternian ?? 5,
            }}
            onRefresh={loadDashboard}
            notify={notify}
          />
        )}

        {activeTab === "blackbox" && (
          <BlackboxTab
            user={activeUser}
            sessions={dash.sessions || []}
            onRefresh={loadDashboard}
            notify={notify}
          />
        )}

        {activeTab === "sounds" && (
          <SoundTherapyTab
            profile={activeUser}
            sounds={dash.sounds || []}
            unlockedIds={dash.unlockedSoundIds || []}
            balance={balance}
            globalFree={dash.pricing?.SOUND_THERAPY?.is_free}
            onRefresh={loadDashboard}
            notify={notify}
          />
        )}

        {activeTab === "selfhelp" && (
          <SelfHelpTab
            quests={dash.quests || []}
            completedQuestIds={dash.completedQuestIds || []}
            journal={dash.journal || []}
            onRefresh={loadDashboard}
            notify={notify}
          />
        )}

        {isSpocAccount && activeTab === "wallet" && (
          <WalletTab
            balance={balance}
            xp={
              dash?.xp_points ??
              dash?.xp ??
              dash?.user?.xp_points ??
              dash?.user?.xp ??
              dash?.profile?.xp_points ??
              dash?.profile?.xp ??
              0
            }
            transactions={dash.transactions || []}
            onRefresh={loadDashboard}
            notify={notify}
          />
        )}
      </main>
    </div>
  );
}
