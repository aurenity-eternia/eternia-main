import { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  Video,
  Mic,
  MessageSquare,
  Sprout,
  ArrowRight,
  ArrowLeft,
  Calendar,
  ChevronDown,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import ProfileMenu from "../components/ProfileMenu";
import ProfileAvatar from "../components/ProfileAvatar";
import usePersistedDashboardTab from "../hooks/usePersistedDashboardTab";
import { api } from "../api";
import "../style/UserDashboard.css";
import "../style/global.css";
import eterniaLogo from "../assets/logo.png";
import blackroomLogo from "../assets/logo-white.png";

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
import SessionBundleCart from "../pages/UserPages/SessionBundleCart";

import { MizuAuthProvider } from "../features/auth/AuthContext";
import CompanionDashboard from "../features/companion/CompanionDashboard";

const ALLOWED_PEER_ROLES = new Set(["PEER_TO_PEER", "PEER"]);

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "sara", label: "Mizu" },
  { id: "expert", label: "Expert Connect" },
  { id: "peer", label: "Peer Connect" },
  { id: "blackbox", label: "BlackRoom" },
  { id: "clinic", label: "Thursday Clinic" },
  { id: "sounds", label: "Sound Therapy" },
  { id: "cart", label: "Cart" },
];
const SERVICE_TAB_IDS = new Set(["expert", "peer", "blackbox"]);
const USER_TAB_IDS = new Set([...TABS.map((tab) => tab.id), "profile", "selfhelp"]);
const SPOC_USER_TAB_IDS = new Set([...USER_TAB_IDS, "wallet"]);

const PORTAL_CARDS = [
  {
    id: "sara",
    area: "mizu",
    title: "Mizu",
    tag: "AI Companion • Always With You",
    description:
      "Your always-available wellbeing companion for late night overthinking, emotion, and gentle guidance.",
    image: mizuArt,
    showSparkle: true,
  },
  {
    id: "blackbox",
    area: "blackbox",
    title: "BlackRoom",
    tag: "Anonymous • Safe",
    description:
      "A judgement-free voice space to talk, vent, or just be heard.",
    image: blackboxArt,
  },
  {
    id: "expert",
    area: "expert",
    title: "Expert Connect",
    tag: "Certified • Trusted",
    description:
      "Book a session with certified mental health experts.",
    image: expertArt,
  },
  {
    id: "sounds",
    area: "sounds",
    title: "Sound Therapy",
    tag: "Relax • Focus",
    description:
      "Heal, focus, and feel calmer with curated sound journeys.",
    image: soundArt,
  },
  {
    id: "peer",
    area: "peer",
    title: "Peer Connect",
    tag: "Share • Heal",
    description:
      "Talk to trained student peers who truly understand.",
    image: peerArt,
  },
];

function getTimeGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return "Good Morning";
  if (hour >= 12 && hour < 17) return "Good Afternoon";
  if (hour >= 17 && hour < 22) return "Good Evening";
  return "Good Night";
}

const DAILY_QUOTES = [
  "You do not have to do everything today; one kind step is enough.",
  "Rest is part of the journey, not a detour from it.",
  "Small moments of care can make room for brighter days.",
  "You are allowed to begin again, as many times as you need.",
  "Progress can be quiet and still be meaningful.",
  "Be patient with yourself while you grow.",
  "Your feelings deserve space, and so do you.",
];

function getDailyQuote(date = new Date()) {
  const dayNumber = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
  );
  return DAILY_QUOTES[dayNumber % DAILY_QUOTES.length];
}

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
    return { label: "BlackRoom Audio Session", tab: "blackbox" };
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

function SessionHistoryPage({ activeUser, sessions = [], onBack }) {
  return (
    <section className="usr-section mp-profile-page" aria-labelledby="session-history-title">
      <div className="mp-profile-topbar">
        <button type="button" className="usr-btn-soft mp-back-btn" onClick={onBack}>
          <ArrowLeft size={16} strokeWidth={2.2} aria-hidden="true" />
          <span>Back to Overview</span>
        </button>
      </div>

      <div className="mp-profile-card">
        <div className="mp-profile-header">
          <div>
            <div className="usr-kicker">ACCOUNT HISTORY</div>
            <h1 id="session-history-title" className="mp-profile-title">Session history</h1>
            <p className="usr-sub">Review your account details and past Eternia sessions.</p>
          </div>
          <ProfileAvatar user={activeUser} className="mp-profile-avatar" size={56} />
        </div>

        <div className="mp-profile-grid">
          {[
            ["Name", activeUser?.full_name || activeUser?.fullName || activeUser?.username || "—"],
            ["Username", activeUser?.username ? `@${activeUser.username}` : "—"],
            ["Account type", activeUser?.registration_type || "Individual"],
            ["Emergency contact", activeUser?.emergency_contact_number || activeUser?.emergency_contact_email || "Not added"],
            ["Eternia ID", activeUser?.public_id || activeUser?.publicId || "—"],
          ].map(([label, value]) => (
            <div key={label} className="mp-profile-meta-card">
              <small>{label}</small>
              <strong>{value}</strong>
            </div>
          ))}
        </div>

        <div className="mp-profile-section">
          <h2 className="mp-profile-section-title">All sessions ({sessions.length})</h2>
          <div className="mp-profile-sessions">
            {!sessions.length ? (
              <p className="usr-sub mp-profile-empty">No sessions yet.</p>
            ) : sessions.map((session) => {
              const meta = getSessionMeta(session.session_type);
              const statusStyle = getStatusStyle(session.status);
              const dateValue = session.scheduled_at || session.created_at;
              const providerName = session.provider?.username || session.requested_peer?.username;

              return (
                <div key={session.id} className="mp-profile-session-row">
                  <div className="mp-profile-session-info">
                    <strong>{meta.label}</strong>
                    <small>
                      {dateValue ? new Date(dateValue).toLocaleString() : "Date unavailable"}
                      {providerName ? ` · with ${providerName}` : ""}
                    </small>
                  </div>
                  <span
                    className="mp-profile-status"
                    style={{
                      background: statusStyle.bg,
                      color: statusStyle.color,
                      border: `1px solid ${statusStyle.border}`,
                    }}
                  >
                    {session.status}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function ServicesDropdown({ tabs, activeTab, onSelect, mobile = false }) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);
  const isServiceActive = tabs.some((tab) => tab.id === activeTab);

  useEffect(() => {
    if (!open) return undefined;

    const handleClickOutside = (event) => {
      if (!dropdownRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={dropdownRef}
      className={`usr-services-dropdown ${mobile ? "usr-services-dropdown--mobile" : ""}`}
    >
      <button
        type="button"
        className={`${mobile ? "usr-mobile-nav-item" : "usr-nav-btn"} usr-services-toggle ${
          isServiceActive ? "active" : ""
        }`}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span>Services</span>
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      {open && (
        <div className="usr-services-options">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`usr-services-option ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => {
                onSelect(tab.id);
                setOpen(false);
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function UserDashboard() {
  const { user, logout } = useAuth();
  const validTabs = String(user?.registrationType || user?.registration_type || "").toUpperCase() === "SPOC"
    ? SPOC_USER_TAB_IDS
    : USER_TAB_IDS;
  const [activeTab, setActiveTab] = usePersistedDashboardTab("user", user?.id, validTabs);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bundleCartCount, setBundleCartCount] = useState(0);
  const [bundleCartItems, setBundleCartItems] = useState({
    EXPERT_VIDEO: 0,
    PEER_CHAT: 0,
    BLACKBOX_VOICE: 0,
    MIZU_SESSION: 0,
  });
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
  const displayName = activeUser?.full_name || activeUser?.username || "Friend";
  const greeting = getTimeGreeting();
  const isSpocAccount = String(activeUser?.registration_type || "").toUpperCase() === "SPOC";
  const visibleTabs = isSpocAccount
    ? [...TABS, { id: "wallet", label: "Eternian Wallet" }]
    : TABS;
  const serviceTabs = visibleTabs.filter((tab) => SERVICE_TAB_IDS.has(tab.id));
  const navigationTabs = visibleTabs.reduce((tabs, tab) => {
    if (SERVICE_TAB_IDS.has(tab.id)) {
      if (!tabs.some((item) => item.id === "services")) {
        tabs.push({ id: "services", label: "Services" });
      }
    } else {
      tabs.push(tab);
    }
    return tabs;
  }, []);
  const balance = dash.profile?.credits_balance ?? 0;
  const sessionsList = dash.sessions || [];
  const dailyQuote = getDailyQuote();

  return (
    <div
      className={`usr-shell ${activeTab === "sara" ? "usr-shell--mizu" : ""} ${
        activeTab === "blackbox" ? "usr-shell--blackroom" : ""
      }`}
    >
      <header className="usr-topbar">
        <div
          className="usr-brand"
          onClick={() => handleSelectTab("overview")}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === "Enter" && handleSelectTab("overview")}
        >
          <img
            key={activeTab === "blackbox" ? "blackroom-logo" : "eternia-logo"}
            src={activeTab === "blackbox" ? blackroomLogo : eterniaLogo}
            alt={activeTab === "blackbox" ? "BlackRoom" : "Eternia"}
            className={`usr-brand-logo ${
              activeTab === "blackbox" ? "usr-brand-logo--blackroom" : ""
            }`}
          />
        </div>

        <nav className="usr-nav usr-nav-desktop" aria-label="Primary Navigation">
          {navigationTabs.map((tab) =>
            tab.id === "services" ? (
              <ServicesDropdown
                key="services"
                tabs={serviceTabs}
                activeTab={activeTab}
                onSelect={handleSelectTab}
              />
            ) : (
              <button
                key={tab.id}
                type="button"
                className={`usr-nav-btn ${activeTab === tab.id ? "active" : ""}`}
                onClick={() => handleSelectTab(tab.id)}
              >
                {tab.label}
                {tab.id === "cart" && bundleCartCount > 0 && (
                  <span className="usr-nav-cart-count">{bundleCartCount}</span>
                )}
              </button>
            )
          )}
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

          <ProfileMenu
            onAccount={() => handleSelectTab("profile")}
            onProfileUpdated={(profile) => setDash((current) => ({ ...current, profile: { ...current.profile, ...profile } }))}
          />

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
            {navigationTabs.map((tab) =>
              tab.id === "services" ? (
                <ServicesDropdown
                  key="services-mobile"
                  tabs={serviceTabs}
                  activeTab={activeTab}
                  onSelect={handleSelectTab}
                  mobile
                />
              ) : (
                <button
                  key={tab.id}
                  type="button"
                  className={`usr-mobile-nav-item ${activeTab === tab.id ? "active" : ""}`}
                  onClick={() => handleSelectTab(tab.id)}
                >
                  <span>{tab.label}</span>
                  {tab.id === "cart" && bundleCartCount > 0 && (
                    <span className="usr-nav-cart-count">{bundleCartCount}</span>
                  )}
                  {activeTab === tab.id && <span className="usr-mobile-active-dot">●</span>}
                </button>
              )
            )}
            <button
              type="button"
              className="usr-mobile-nav-item"
              onClick={() => handleSelectTab("profile")}
            >
              <span>Session history</span>
              {activeTab === "profile" && <span className="usr-mobile-active-dot">●</span>}
            </button>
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

      <main className={`usr-container ${activeTab === "sara" ? "usr-container--mizu" : ""}`}>
        {activeTab === "cart" && (
          <SessionBundleCart
            user={activeUser}
            items={bundleCartItems}
            onItemsChange={setBundleCartItems}
            onCartCountChange={setBundleCartCount}
            onOpenMizu={() => handleSelectTab("sara")}
            onRefreshDashboard={loadDashboard}
            notify={notify}
          />
        )}

        {activeTab === "profile" && (
          <SessionHistoryPage
            activeUser={activeUser}
            sessions={dash.sessions || []}
            onBack={() => handleSelectTab("overview")}
          />
        )}

        {activeTab === "clinic" && (
          <ThursdayClinicTab sessions={dash.sessions || []} onRefresh={loadDashboard} onOpenSession={() => handleSelectTab("expert")} notify={notify} />
        )}

        {activeTab === "overview" && (
          <div className="usr-section">
            <section className="mp-greeting-banner" aria-label="Welcome greeting">
              <h1 className="mp-greeting-title">
                {greeting}
              </h1>
              <p className="mp-greeting-sub">
                Take a breath and pick whatever feels right today—quiet AI reflection, anonymous venting, or guided care.
              </p>
            </section>

            <section className="mp-glance-wrap" aria-label="At a glance">
              <div className="mp-glance-heading-row">
                <h2 className="mp-glance-heading">At a glance</h2>
                <span className="mp-glance-rule" aria-hidden="true" />
              </div>

              <div className="mp-glance-grid">
                <div className="mp-stat-card mp-stat-card--featured">
                  <div className="mp-stat-top">
                    <span className="mp-stat-label">Total sessions</span>
                    <span className="mp-stat-icon" aria-hidden="true">
                      <Calendar size={18} strokeWidth={2} />
                    </span>
                  </div>
                  <strong className="mp-stat-value">{sessionsList.length}</strong>
                  <span className="mp-stat-sub">Across your wellbeing history</span>
                </div>

                <article className="mp-stat-card mp-quote-card">
                  <div className="mp-stat-top">
                    <span className="mp-stat-label">Quote of the day</span>
                    <span className="mp-stat-icon mp-stat-icon--lavender" aria-hidden="true">
                      <Sparkles size={18} strokeWidth={2} />
                    </span>
                  </div>
                  <blockquote className="mp-quote-text">{dailyQuote}</blockquote>
                  <span className="mp-stat-sub">A gentle thought for today</span>
                </article>
              </div>
            </section>

            <section className="mp-shell" aria-label="Mizu Portals">
              <div className="mp-grid">
                <div className="mp-hero-header">
                  <h2 className="mp-title">Mizu Portals</h2>
                  <p className="mp-subtitle">
                    Mental Health Ecosystem &bull; Calm. Supportive. Together.
                  </p>
                  {(activeUser?.emergency_contact_number || activeUser?.emergency_contact_email) && (
                    <div className="mp-emergency-chip">
                      Emergency contact:{" "}
                      <strong>{activeUser.emergency_contact_number || activeUser.emergency_contact_email}</strong>
                    </div>
                  )}
                </div>

                {PORTAL_CARDS.map((portal) => (
                  <button
                    key={portal.id}
                    type="button"
                    className={`mp-card mp-card--${portal.area}`}
                    onClick={() => handleSelectTab(portal.id)}
                  >
                    <div className="mp-media-shell">
                      <img
                        src={portal.image}
                        alt={portal.title}
                        className="mp-media-img"
                        loading="lazy"
                      />
                      <span className="mp-notch" aria-hidden="true" />
                    </div>

                    <div className="mp-body">
                      {portal.showSparkle && (
                        <Sparkles
                          size={18}
                          className="mp-sparkle"
                          aria-hidden="true"
                        />
                      )}

                      <div className="mp-heading-row">
                        <h3 className="mp-card-title">{portal.title}</h3>
                        <span className="mp-dots" aria-hidden="true" />
                      </div>

                      <span className="mp-pill">{portal.tag}</span>

                      <div className="mp-footer">
                        <p className="mp-desc">{portal.description}</p>
                        <span className="mp-arrow-btn" aria-hidden="true">
                          <ArrowRight size={16} strokeWidth={2.2} />
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>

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
                    You haven&apos;t booked a session yet. Talk to Mizu AI anytime or explore BlackRoom audio care.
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
                      Explore BlackRoom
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