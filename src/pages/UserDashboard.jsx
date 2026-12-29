import React, { useEffect, useState } from "react";
import {
  Sparkles,
  Video,
  Mic,
  Users,
  Headphones,
  MessageSquare,
  Sprout,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api } from "../api";
import "../style/UserDashboard.css";
import "../style/global.css";
import eterniaLogo from "../assets/logo.png";

import mizuArt from "../assets/mizu.png";
import expertArt from "../assets/expert.png";
import blackboxArt from "../assets/blackox.png";
import peerArt from "../assets/peer.png";
import soundArt from "../assets/sound.png";

import ThinkingLoader from "../lanadingPage/component/ThinkingLoader";
import BlackboxTab from "../pages/UserPages/BlackboxTab";
import SoundTherapyTab from "../pages/UserPages/SoundTherapyTab";
import SelfHelpTab from "../pages/UserPages/SelfHelpTab";
import WalletTab from "../pages/UserPages/WalletTab";
import ExpertConnectTab from "../pages/UserPages/ExpertConnectTabs";
import PeerConnectTab from "../pages/UserPages/PeerConnectTab";
import ThursdayClinicTab from "../pages/UserPages/ThursdayClinicTab";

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
];

function SessionActivityIcon({ tab }) {
  switch (tab) {
    case "blackbox":
      return <Mic size={18} strokeWidth={1.9} />;
    case "peer":
      return <MessageSquare size={18} strokeWidth={1.9} />;
    case "sara":
      return <Sparkles size={18} strokeWidth={1.9} />;
    default:
      return <Video size={18} strokeWidth={1.9} />;
  }
}

function getSessionMeta(type = "") {
  const upper = type.toUpperCase();
  if (upper.includes("THURSDAY_CLINIC")) {
    return { label: "Thursday Clinic", tab: "clinic" };
  }
  if (upper.includes("BLACKBOX")) {
    return { label: "BlackBox Audio Session", tab: "blackbox" };
  }
  if (upper.includes("PEER")) {
    return { label: "Peer Connect Chat", tab: "peer" };
  }
  if (upper.includes("SARA")) {
    return { label: "Mizu AI Companion", tab: "sara" };
  }
  return { label: "Expert Video Counseling", tab: "expert" };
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

export default function UserDashboard() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [profileBusy, setProfileBusy] = useState(false);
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

  async function submitPasswordChange(event) {
    event.preventDefault();
    if (newPassword.length < 8) return notify("New password must be at least 8 characters.");
    if (newPassword !== confirmNewPassword) return notify("New passwords do not match.");
    setProfileBusy(true);
    try {
      const result = await api("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      notify(result.message || "Password changed.");
    } catch (error) {
      notify(error.message);
    } finally {
      setProfileBusy(false);
    }
  }

  async function submitAccountDeletion(event) {
    event.preventDefault();
    if (!deletePassword) return notify("Enter your password to delete your account.");
    if (!window.confirm("Delete your account permanently? You will be signed out.")) return;
    setProfileBusy(true);
    try {
      await api("/auth/account", {
        method: "DELETE",
        body: JSON.stringify({ currentPassword: deletePassword }),
      });
      setProfileOpen(false);
      logout();
    } catch (error) {
      notify(error.message);
    } finally {
      setProfileBusy(false);
    }
  }

  return (
    <div className="usr-shell">
      <header className="usr-topbar">
        <div
          className="usr-brand"
          onClick={() => handleSelectTab("overview")}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === "Enter" && handleSelectTab("overview")}
        >
          <img src={eterniaLogo} alt="Eternia" className="usr-brand-logo" />
        </div>

        <nav className="usr-nav usr-nav-desktop" aria-label="Primary Navigation">
          {visibleTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`usr-nav-btn ${activeTab === t.id ? "active" : ""}`}
              onClick={() => handleSelectTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="usr-topbar-right">
          {isSpocAccount && (
            <button
              type="button"
              className="usr-credit-chip"
              onClick={() => handleSelectTab("wallet")}
              title="Open Eternian Wallet"
            >
              {balance} ETN
            </button>
          )}

          <div style={{ position: "relative" }}>
            <button
              type="button"
              className="usr-avatar-btn"
              onClick={() => setProfileMenuOpen((open) => !open)}
              title="Open profile menu"
              aria-label="Open profile menu"
              aria-expanded={profileMenuOpen}
            >
              {activeUser?.username?.slice(0, 2).toUpperCase() || "US"}
            </button>
            {profileMenuOpen && (
              <div style={{ position: "absolute", zIndex: 30, right: 0, top: "calc(100% + 10px)", width: 190, padding: 8, borderRadius: 14, background: "#fff", border: "1px solid #e7ddf4", boxShadow: "0 14px 40px rgba(36,7,77,.16)" }}>
                <button type="button" onClick={() => { setProfileMenuOpen(false); setProfileOpen(true); }} style={{ display: "block", width: "100%", border: 0, borderRadius: 9, padding: "11px 12px", textAlign: "left", background: "transparent", color: "#24074d", fontWeight: 700, cursor: "pointer" }}>
                  Profile
                </button>
                <button type="button" onClick={() => { setProfileMenuOpen(false); handleSelectTab("clinic"); }} style={{ display: "block", width: "100%", border: 0, borderRadius: 9, padding: "11px 12px", textAlign: "left", background: "transparent", color: "#24074d", fontWeight: 700, cursor: "pointer" }}>
                  Thursday Clinic
                </button>
                <button type="button" onClick={() => { setProfileMenuOpen(false); logout(); }} style={{ display: "block", width: "100%", border: 0, borderRadius: 9, padding: "11px 12px", textAlign: "left", background: "transparent", color: "#6b5e82", fontWeight: 700, cursor: "pointer" }}>
                  Sign out
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            className="usr-hamburger-btn"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? "✕" : "☰"}
          </button>
        </div>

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
                  <span>{t.label}</span>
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

      {profileOpen && (
        <div
          role="presentation"
          onClick={(event) => { if (event.target === event.currentTarget) setProfileOpen(false); }}
          style={{ position: "fixed", inset: 0, zIndex: 1000, display: "grid", placeItems: "center", padding: 16, background: "rgba(20, 9, 35, .56)" }}
        >
          <section role="dialog" aria-modal="true" aria-labelledby="account-profile-title" style={{ width: "min(760px, 100%)", maxHeight: "90vh", overflowY: "auto", borderRadius: 22, padding: "clamp(18px, 4vw, 30px)", background: "#fff", boxShadow: "0 24px 90px rgba(15, 6, 30, .3)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 20 }}>
              <div>
                <div className="usr-kicker">ACCOUNT</div>
                <h2 id="account-profile-title" style={{ margin: "5px 0", color: "#24074d" }}>Your profile</h2>
                <p className="usr-sub" style={{ margin: 0 }}>Your account details and complete session history.</p>
              </div>
              <button type="button" onClick={() => setProfileOpen(false)} aria-label="Close profile" style={{ border: 0, borderRadius: 999, width: 38, height: 38, background: "#f3eef9", color: "#24074d", fontSize: 20, cursor: "pointer" }}>×</button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 10, marginBottom: 24 }}>
              {[
                ["Name", activeUser?.full_name || activeUser?.username || "—"],
                ["Username", activeUser?.username ? `@${activeUser.username}` : "—"],
                ["Account type", activeUser?.registration_type || "Individual"],
                ["Emergency contact", activeUser?.emergency_contact_number || "Not added"],
                ["Eternia ID", activeUser?.public_id || "—"],
              ].map(([label, value]) => (
                <div key={label} style={{ padding: "12px 14px", borderRadius: 12, background: "#f8f5fc", border: "1px solid #eee6f8" }}>
                  <small style={{ display: "block", marginBottom: 4, color: "#827393", fontWeight: 700 }}>{label}</small>
                  <strong style={{ color: "#24074d", overflowWrap: "anywhere" }}>{value}</strong>
                </div>
              ))}
            </div>

            <h3 style={{ color: "#24074d", margin: "0 0 10px" }}>All sessions ({dash.sessions?.length || 0})</h3>
            <div style={{ display: "grid", gap: 8, maxHeight: 240, overflowY: "auto", marginBottom: 24 }}>
              {!dash.sessions?.length ? (
                <p className="usr-sub" style={{ padding: 14, margin: 0, borderRadius: 12, background: "#f8f5fc" }}>No sessions yet.</p>
              ) : dash.sessions.map((session) => {
                const meta = getSessionMeta(session.session_type);
                const dateValue = session.scheduled_at || session.created_at;
                return (
                  <div key={session.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", padding: "11px 13px", border: "1px solid #eee6f8", borderRadius: 12 }}>
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ display: "block", color: "#24074d" }}>{meta.label}</strong>
                      <small style={{ color: "#827393" }}>
                        {dateValue ? new Date(dateValue).toLocaleString() : "Date unavailable"}
                        {(session.provider?.username || session.requested_peer?.username) ? ` · with ${session.provider?.username || session.requested_peer.username}` : ""}
                      </small>
                    </div>
                    <span style={{ flexShrink: 0, padding: "4px 9px", borderRadius: 999, background: getStatusStyle(session.status).bg, color: getStatusStyle(session.status).color, fontSize: ".72rem", fontWeight: 800 }}>{session.status}</span>
                  </div>
                );
              })}
            </div>

            <form onSubmit={submitPasswordChange} style={{ display: "grid", gap: 9, padding: 16, borderRadius: 15, background: "#f8f5fc", marginBottom: 14 }}>
              <h3 style={{ color: "#24074d", margin: "0 0 3px" }}>Change password</h3>
              <input className="usr-input" type="password" autoComplete="current-password" placeholder="Current password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required />
              <input className="usr-input" type="password" autoComplete="new-password" placeholder="New password (at least 8 characters)" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={8} required />
              <input className="usr-input" type="password" autoComplete="new-password" placeholder="Confirm new password" value={confirmNewPassword} onChange={(event) => setConfirmNewPassword(event.target.value)} minLength={8} required />
              <button type="submit" className="usr-btn-primary" disabled={profileBusy}>{profileBusy ? "Please wait..." : "Update password"}</button>
            </form>

            <form onSubmit={submitAccountDeletion} style={{ display: "grid", gap: 9, padding: 16, borderRadius: 15, border: "1px solid #fecaca", background: "#fff8f8" }}>
              <h3 style={{ color: "#991b1b", margin: 0 }}>Delete account</h3>
              <p style={{ color: "#7f1d1d", margin: 0, fontSize: ".85rem" }}>This permanently removes your account. Enter your password to confirm.</p>
              <input className="usr-input" type="password" autoComplete="current-password" placeholder="Your password" value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} required />
              <button type="submit" disabled={profileBusy} style={{ justifySelf: "start", border: 0, borderRadius: 999, padding: "10px 16px", background: "#a31938", color: "#fff", fontWeight: 800, cursor: "pointer" }}>{profileBusy ? "Please wait..." : "Delete my account"}</button>
            </form>
          </section>
        </div>
      )}

      {toast && <div className="usr-toast">{toast}</div>}

      <main className="usr-container">
        {activeTab === "clinic" && (
          <ThursdayClinicTab sessions={dash.sessions || []} onRefresh={loadDashboard} onOpenSession={() => handleSelectTab("expert")} notify={notify} />
        )}
        {activeTab === "overview" && (
          <div className="usr-section">
            <div className="nc2-shell">
              <div className="nc2-header">
                <div className="nc2-badge">
                  <div className="nc2-badge-dot" />
                  <div className="nc2-badge-text">INSTANT SUPPORT</div>
                </div>
                <div className="nc2-title">Quick Care Access</div>
                <div className="nc2-subtitle">What kind of support do you need right now?</div>
                {activeUser?.emergency_contact_number && (
                  <div style={{ marginTop: 10, fontSize: ".8rem", color: "#6b5e82" }}>
                    Your emergency contact: <strong style={{ color: "#3f2577" }}>{activeUser.emergency_contact_number}</strong>
                  </div>
                )}
              </div>

              <div className="nc2-row-top">
                <button
                  type="button"
                  className="nc2-card nc2-card--sara"
                  onClick={() => handleSelectTab("sara")}
                >
                  <img
                    src={mizuArt}
                    alt=""
                    aria-hidden="true"
                    className="nc2-art-img nc2-art-img--top"
                  />
                  <div className="nc2-card-body">
                    <div className="nc2-kicker-row">
                      <div className="nc2-icon-box" style={{ background: "#E8DDF9" }}>
                        <Sparkles size={18} strokeWidth={1.9} color="#65418E" />
                      </div>
                      <div className="nc2-kicker" style={{ color: "#3F2577" }}>AI CHAT</div>
                    </div>
                    <div className="nc2-copy-top">
                      <div className="nc2-card-title-top">Mizu</div>
                      <div className="nc2-card-desc">
                        An always-available wellbeing companion for instant grounding and reflection.
                      </div>
                    </div>
                  </div>
                  <div className="nc2-card-footer">
                    <div className="nc2-divider" style={{ background: "#D8CAEC" }} />
                    <div className="nc2-footer-row">
                      <div className="nc2-hint-top">Always online</div>
                      <div className="nc2-cta" style={{ background: "#3F2577" }}>
                        <span>Talk to Mizu</span>
                        <ArrowRight size={14} strokeWidth={2.2} />
                      </div>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  className="nc2-card nc2-card--expert"
                  onClick={() => handleSelectTab("expert")}
                >
                  <img
                    src={expertArt}
                    alt=""
                    aria-hidden="true"
                    className="nc2-art-img nc2-art-img--top"
                  />
                  <div className="nc2-card-body">
                    <div className="nc2-kicker-row">
                      <div className="nc2-icon-box" style={{ background: "#EFD9ED" }}>
                        <Video size={18} strokeWidth={1.9} color="#784678" />
                      </div>
                      <div className="nc2-kicker" style={{ color: "#662D64" }}>VIDEO COUNSELING</div>
                    </div>
                    <div className="nc2-copy-top">
                      <div className="nc2-card-title-top">Expert Connect</div>
                      <div className="nc2-card-desc">
                        Confidential 1-on-1 video sessions with certified mental health experts and psychologists.
                      </div>
                    </div>
                  </div>
                  <div className="nc2-card-footer">
                    <div className="nc2-divider" style={{ background: "#E3CBE1" }} />
                    <div className="nc2-footer-row">
                      <div className="nc2-hint-top">Private &amp; confidential</div>
                      <div className="nc2-cta" style={{ background: "#662D64" }}>
                        <span>Book a video session</span>
                        <ArrowRight size={14} strokeWidth={2.2} />
                      </div>
                    </div>
                  </div>
                </button>
              </div>

              <div className="nc2-row-bottom">
                <button
                  type="button"
                  className="nc2-card nc2-card--blackbox"
                  onClick={() => handleSelectTab("blackbox")}
                >
                  <img
                    src={blackboxArt}
                    alt=""
                    aria-hidden="true"
                    className="nc2-art-img nc2-art-img--bottom"
                  />
                  <div className="nc2-card-body">
                    <div className="nc2-kicker-row">
                      <div className="nc2-icon-box" style={{ background: "#F5E6CA" }}>
                        <Mic size={18} strokeWidth={1.9} color="#80501E" />
                      </div>
                      <div className="nc2-kicker" style={{ color: "#744810" }}>VOICE-ONLY COUNSELING</div>
                    </div>
                    <div className="nc2-copy-bottom">
                      <div className="nc2-card-title-bottom">BlackBox</div>
                      <div className="nc2-card-desc">
                        Book a 30-minute voice-only counseling session with a BlackBox audio expert.
                      </div>
                    </div>
                  </div>
                  <div className="nc2-card-footer">
                    <div className="nc2-divider" style={{ background: "#E9D4B5" }} />
                    <div className="nc2-footer-row">
                      <div className="nc2-hint-bottom">30-minute sessions</div>
                      <div className="nc2-cta" style={{ background: "#744510" }}>
                        <span>Book an audio session</span>
                        <ArrowRight size={14} strokeWidth={2.2} />
                      </div>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  className="nc2-card nc2-card--peer"
                  onClick={() => handleSelectTab("peer")}
                >
                  <img
                    src={peerArt}
                    alt=""
                    aria-hidden="true"
                    className="nc2-art-img nc2-art-img--bottom"
                  />
                  <div className="nc2-card-body">
                    <div className="nc2-kicker-row">
                      <div className="nc2-icon-box" style={{ background: "#EEE0F7" }}>
                        <Users size={18} strokeWidth={1.9} color="#5E4984" />
                      </div>
                      <div className="nc2-kicker" style={{ color: "#5E397E" }}>PEER SUPPORT</div>
                    </div>
                    <div className="nc2-copy-bottom">
                      <div className="nc2-card-title-bottom">Peer Connect</div>
                      <div className="nc2-card-desc">
                        Talk to trained student peers who understand what you’re going through.
                      </div>
                    </div>
                  </div>
                  <div className="nc2-card-footer">
                    <div className="nc2-divider" style={{ background: "#E0CDEC" }} />
                    <div className="nc2-footer-row">
                      <div className="nc2-hint-bottom">Anonymous support</div>
                      <div className="nc2-cta" style={{ background: "#5C347D" }}>
                        <span>Chat with a peer</span>
                        <ArrowRight size={14} strokeWidth={2.2} />
                      </div>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  className="nc2-card nc2-card--sounds"
                  onClick={() => handleSelectTab("sounds")}
                >
                  <img
                    src={soundArt}
                    alt=""
                    aria-hidden="true"
                    className="nc2-art-img nc2-art-img--bottom"
                  />
                  <div className="nc2-card-body">
                    <div className="nc2-kicker-row">
                      <div className="nc2-icon-box" style={{ background: "#E0F0E7" }}>
                        <Headphones size={18} strokeWidth={1.9} color="#2E6C55" />
                      </div>
                      <div className="nc2-kicker" style={{ color: "#235F4C" }}>SELF-GUIDED AUDIO</div>
                    </div>
                    <div className="nc2-copy-bottom">
                      <div className="nc2-card-title-bottom">Sound Therapy</div>
                      <div className="nc2-card-desc">
                        Listen to curated sound journeys to unwind, focus, or feel calmer.
                      </div>
                    </div>
                  </div>
                  <div className="nc2-card-footer">
                    <div className="nc2-divider" style={{ background: "#CBDFD5" }} />
                    <div className="nc2-footer-row">
                      <div className="nc2-hint-bottom">Listen at your own pace</div>
                      <div className="nc2-cta" style={{ background: "#255B49" }}>
                        <span>Explore sounds</span>
                        <ArrowRight size={14} strokeWidth={2.2} />
                      </div>
                    </div>
                  </div>
                </button>
              </div>
            </div>

            <div className="etn-activity-shell">
              <div className="etn-activity-header">
                <div>
                  <div className="etn-activity-badge">
                    <span className="etn-activity-badge-dot" />
                    <span>WELLBEING HISTORY</span>
                  </div>
                  <h3 className="etn-activity-title">Recent Activity</h3>
                </div>
                {(dash.sessions || []).length > 0 && (
                  <span className="etn-activity-count">
                    {dash.sessions.length} Total Session{dash.sessions.length === 1 ? "" : "s"}
                  </span>
                )}
              </div>

              {(dash.sessions || []).length === 0 ? (
                <div className="etn-activity-empty">
                  <div className="etn-activity-empty-icon" aria-hidden="true">
                    <Sprout size={21} strokeWidth={1.9} />
                  </div>
                  <strong className="etn-activity-empty-title">
                    Your sanctuary journey starts here
                  </strong>
                  <p className="usr-sub" style={{ maxWidth: "42ch", margin: "6px auto 16px" }}>
                    You haven&apos;t booked a session yet. Talk to Mizu AI anytime or explore BlackBox audio care.
                  </p>
                  <div className="etn-activity-empty-actions">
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
                      <div
                        key={s.id}
                        className={`etn-activity-item etn-activity-item--${meta.tab}`}
                      >
                        <div className="etn-activity-main">
                          <div className="etn-activity-icon" aria-hidden="true">
                            <SessionActivityIcon tab={meta.tab} />
                          </div>
                          <div>
                            <strong className="etn-activity-item-title">{meta.label}</strong>
                            <small className="etn-activity-item-meta">
                              {formattedDate} at {formattedTime}
                              {s.provider?.username ? ` · with ${s.provider.username}` : ""}
                            </small>
                          </div>
                        </div>

                        <div className="etn-activity-actions">
                          <span
                            className="etn-activity-status"
                            style={{
                              background: badge.bg,
                              color: badge.color,
                              border: `1px solid ${badge.border}`,
                            }}
                          >
                            {s.status}
                          </span>

                          <button
                            type="button"
                            className="etn-activity-open-btn"
                            onClick={() => handleSelectTab(meta.tab)}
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
