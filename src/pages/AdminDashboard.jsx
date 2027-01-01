import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import ProfileMenu from "../components/ProfileMenu";
import usePersistedDashboardTab from "../hooks/usePersistedDashboardTab";
import "../style/AdminDashboard.css";
import eterniaLogo from "../assets/logo.png";

import OverviewTab from "./AdminPage/OverviewTab";
import SiteAnalyticsTab from "./AdminPage/SiteAnalyticsTab";
import MembersTab from "./AdminPage/MembersTab";
import RolesCreditsTab from "./AdminPage/RolesCreditsTab";
import SessionsTab from "./AdminPage/SessionsTab";
import InstitutionsTab from "./AdminPage/InstitutionsTab";
import InquiriesTab from "./AdminPage/InquiriesTab";
import { TrainingTab, SoundsTab, QuestCardsTab } from "./AdminPage/ContentTabs";
import { EscalationsTab, AuditLogsTab } from "./AdminPage/SafetyTabs";
import RefundsTab from "./AdminPage/RefundsTab";
import SessionBundlesTab from "./AdminPage/SessionBundlesTab";
import SessionRecordingsTab from "./AdminPage/SessionRecordingsTab";
import LandingContentTab from "./AdminPage/LandingContentTab";

const NAV_GROUPS = [
  {
    key: "overview",
    label: "Overview",
    items: [
      { id: "overview", label: "Overview" },
      { id: "site-analytics", label: "Site analytics" },
    ],
  },
  {
    key: "people",
    label: "People",
    items: [
      { id: "members", label: "Members" },
      { id: "roles-credits", label: "Roles, pricing & credits" },
    ],
  },
  {
    key: "activity",
    label: "Activity",
    items: [
      { id: "sessions", label: "Sessions" },
      { id: "session-bundles", label: "Bundles & allocations" },
      { id: "refunds", label: "Refunds" },
    ],
  },
  {
    key: "institute",
    label: "Institute",
    items: [
      { id: "institutions", label: "SPOC / Institutions" },
      { id: "inquiries", label: "Inquiries" },
    ],
  },
  {
    key: "content",
    label: "Content",
    items: [
      { id: "landing-content", label: "Landing page" },
      { id: "training", label: "Training" },
      { id: "sounds", label: "Sounds (Free / Paid)" },
      { id: "quest-cards", label: "Quest cards" },
    ],
  },
  {
    key: "safety",
    label: "Safety",
    items: [
      { id: "escalations", label: "Escalations" },
      { id: "session-recordings", label: "Session recordings" },
      { id: "audit-logs", label: "Audit logs" },
    ],
  },
];
const ADMIN_TAB_IDS = new Set(NAV_GROUPS.flatMap((group) => group.items.map((item) => item.id)));

export default function AdminDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = usePersistedDashboardTab("admin", user?.id, ADMIN_TAB_IDS);
  const [openMenu, setOpenMenu] = useState(null);
  const [toast, setToast] = useState("");

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  }

  const currentGroup = NAV_GROUPS.find((g) => g.items.some((i) => i.id === activeTab));
  const currentItem =
    currentGroup?.items.find((i) => i.id === activeTab) || { label: "Overview" };

  return (
    <div className="adm-shell" onClick={() => setOpenMenu(null)}>
      <style>{`
        .adm-shell {
          min-height: 100vh;
          background: #f5f2fa;
          color: #160c28;
        }
        .adm-topbar-calm {
          max-width: 1240px;
          margin: 0 auto;
          padding: 20px 24px 10px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          flex-wrap: wrap;
        }
        .adm-workspace-label {
          display: flex;
          align-items: center;
          gap: 12px;
          cursor: pointer;
          min-width: 150px;
        }
        .adm-workspace-logo {
          width: 136px;
          height: 38px;
          object-fit: contain;
        }
        .adm-workspace-kicker {
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.09em;
          text-transform: uppercase;
          color: #8b7ca6;
          line-height: 1.2;
        }
        .adm-workspace-section {
          font-size: 1.02rem;
          font-weight: 800;
          color: #160c28;
          margin-top: 3px;
          line-height: 1.2;
        }
        .adm-nav-dock {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 6px 8px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.94);
          backdrop-filter: blur(12px);
          border: 1px solid #e6dcf6;
          box-shadow: 0 8px 24px rgba(45, 16, 84, 0.05);
          flex-wrap: wrap;
        }
        .adm-nav-item-box {
          position: relative;
          display: inline-flex;
          align-items: center;
        }
        .adm-dock-btn {
          width: auto !important;
          margin: 0 !important;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          white-space: nowrap;
          padding: 8px 18px;
          border-radius: 999px;
          border: none;
          font-size: 0.85rem;
          font-weight: 600;
          line-height: 1;
          cursor: pointer;
          transition: background 0.18s ease, color 0.18s ease, box-shadow 0.18s ease;
        }
        .adm-dock-btn.active {
          background: #24074d;
          color: #ffffff;
          box-shadow: 0 4px 14px rgba(36, 7, 77, 0.24);
        }
        .adm-dock-btn.inactive {
          background: transparent;
          color: #564a6e;
        }
        .adm-dock-btn.inactive:hover,
        .adm-dock-btn.inactive.menu-open {
          background: #f2ebfc;
          color: #24074d;
        }
        .adm-caret-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          opacity: 0.72;
          transition: transform 0.2s ease;
        }
        .adm-dock-btn.menu-open .adm-caret-icon {
          transform: rotate(180deg);
          opacity: 1;
        }
        .adm-dock-menu {
          position: absolute;
          top: calc(100% + 10px);
          left: 50%;
          transform: translateX(-50%);
          min-width: 215px;
          background: #ffffff;
          border-radius: 18px;
          padding: 7px;
          border: 1px solid #e7ddf7;
          box-shadow: 0 20px 40px rgba(36, 7, 77, 0.14);
          display: flex;
          flex-direction: column;
          gap: 3px;
          z-index: 120;
        }
        .adm-dock-menu-item {
          width: 100% !important;
          margin: 0 !important;
          text-align: left;
          padding: 10px 14px;
          border-radius: 12px;
          border: none;
          background: transparent;
          color: #3f2d5c;
          font-size: 0.84rem;
          font-weight: 600;
          cursor: pointer;
          white-space: nowrap;
          transition: background 0.15s ease, color 0.15s ease;
        }
        .adm-dock-menu-item:hover {
          background: #f5effd;
          color: #24074d;
        }
        .adm-dock-menu-item.selected {
          background: #efe7fb;
          color: #24074d;
          font-weight: 700;
        }
        .adm-topbar-actions {
          display: inline-flex;
          align-items: center;
          justify-content: flex-end;
          gap: 10px;
          min-width: 150px;
        }
        .adm-action-circle {
          position: relative;
          width: 40px !important;
          min-width: 40px;
          height: 40px;
          padding: 0 !important;
          margin: 0 !important;
          border-radius: 50%;
          border: 1px solid #e6dcf6;
          background: #ffffff;
          color: #24074d;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          box-shadow: 0 4px 14px rgba(45, 16, 84, 0.05);
          transition: transform 0.16s ease, background 0.16s ease;
        }
        .adm-action-circle:hover {
          background: #efe7fb;
          transform: translateY(-1px);
        }
        .adm-bell-dot {
          position: absolute;
          top: 9px;
          right: 10px;
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #7c3aed;
        }
        .adm-avatar-circle {
          width: 40px !important;
          min-width: 40px;
          height: 40px;
          padding: 0 !important;
          margin: 0 !important;
          border-radius: 50%;
          border: 2px solid #e6dcf6;
          background: #24074d;
          color: #ffffff;
          font-size: 0.82rem;
          font-weight: 800;
          letter-spacing: 0.03em;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          box-shadow: 0 6px 16px rgba(36, 7, 77, 0.2);
          transition: transform 0.16s ease, background 0.16s ease;
        }
        .adm-avatar-circle:hover {
          background: #3b126e;
          transform: translateY(-1px);
        }
        @media (max-width: 900px) {
          .adm-workspace-label,
          .adm-topbar-actions {
            min-width: auto;
          }
        }
      `}</style>

      <header className="adm-topbar-calm" onClick={(e) => e.stopPropagation()}>
        <div
          className="adm-workspace-label"
          onClick={() => setActiveTab("overview")}
          title="Return to Overview"
        >
          <img src={eterniaLogo} alt="Eternia" className="adm-workspace-logo" />
          <span className="adm-workspace-section">{currentItem.label}</span>
        </div>

        <nav className="adm-nav-dock">
          {NAV_GROUPS.map((group) => {
            const isActiveGroup = currentGroup?.key === group.key;
            const isMenuOpen = openMenu === group.key;

            return (
              <div key={group.key} className="adm-nav-item-box">
                <button
                  type="button"
                  className={`adm-dock-btn ${isActiveGroup ? "active" : "inactive"} ${
                    isMenuOpen ? "menu-open" : ""
                  }`}
                  onClick={() => setOpenMenu(isMenuOpen ? null : group.key)}
                >
                  <span>{group.label}</span>
                  <span className="adm-caret-icon">
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </span>
                </button>
                {isMenuOpen && (
                  <div className="adm-dock-menu">
                    {group.items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`adm-dock-menu-item ${activeTab === item.id ? "selected" : ""}`}
                        onClick={() => {
                          setActiveTab(item.id);
                          setOpenMenu(null);
                        }}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="adm-topbar-actions">
          <button
            type="button"
            className="adm-action-circle"
            onClick={() => setActiveTab("escalations")}
            title="Safety Alerts"
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
              <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
            </svg>
            <span className="adm-bell-dot" />
          </button>

          <ProfileMenu />
        </div>
      </header>

      {toast && <div className="adm-toast">{toast}</div>}

      <main className="adm-container" style={{ paddingTop: "0.75rem" }}>
        {activeTab === "overview" && (
          <OverviewTab user={user} onNavigate={setActiveTab} notify={notify} />
        )}
        {activeTab === "site-analytics" && <SiteAnalyticsTab notify={notify} />}
        {activeTab === "members" && <MembersTab onNavigate={setActiveTab} notify={notify} />}
        {activeTab === "roles-credits" && <RolesCreditsTab notify={notify} />}
        {activeTab === "sessions" && <SessionsTab notify={notify} />}
        {activeTab === "session-bundles" && <SessionBundlesTab notify={notify} />}
        {activeTab === "refunds" && <RefundsTab notify={notify} />}
        {activeTab === "institutions" && <InstitutionsTab notify={notify} />}
        {activeTab === "inquiries" && <InquiriesTab notify={notify} />}
        {activeTab === "training" && <TrainingTab notify={notify} />}
        {activeTab === "sounds" && <SoundsTab notify={notify} />}
        {activeTab === "quest-cards" && <QuestCardsTab notify={notify} />}
        {activeTab === "landing-content" && <LandingContentTab notify={notify} />}
        {activeTab === "escalations" && <EscalationsTab notify={notify} />}
        {activeTab === "session-recordings" && <SessionRecordingsTab notify={notify} />}
        {activeTab === "audit-logs" && <AuditLogsTab notify={notify} />}
      </main>
    </div>
  );
}
