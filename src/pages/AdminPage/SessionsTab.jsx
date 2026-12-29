import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../api";

const TYPE_TABS = [
  { id: "ALL", label: "All" },
  { id: "APPOINTMENT", label: "Appointment" },
  { id: "THURSDAY_CLINIC", label: "Thursday Clinic" },
  { id: "PEER", label: "Peer" },
  { id: "BLACKBOX", label: "BlackBox" },
];

const TYPE_STYLES = {
  THURSDAY_CLINIC: { label: "Thursday Clinic", bg: "#dcfce7", color: "#166534", icon: "●" },
  BLACKBOX: { label: "BlackBox", bg: "#ffedd5", color: "#c2410c", icon: "◯" },
  PEER: { label: "Peer", bg: "#ffe4e6", color: "#be123c", icon: "👥" },
  APPOINTMENT: { label: "Appointment", bg: "#ede9fe", color: "#5b21b6", icon: "📅" },
};

const STATUS_STYLES = {
  COMPLETED: { label: "Completed", bg: "#d1fae5", color: "#047857" },
  ACTIVE: { label: "Active", bg: "#dcfce7", color: "#15803d" },
  IN_PROGRESS: { label: "Active", bg: "#dcfce7", color: "#15803d" },
  PENDING: { label: "Pending", bg: "#fef3c7", color: "#b45309" },
  SCHEDULED: { label: "Scheduled", bg: "#e0e7ff", color: "#3730a3" },
  CANCELLED: { label: "Cancelled", bg: "#f3f4f6", color: "#6b7280" },
  FLAGGED: { label: "Flagged", bg: "#fee2e2", color: "#b91c1c" },
};

function formatSessionDate(dateStr) {
  if (!dateStr) return "Unscheduled";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  const datePart = d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const timePart = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return `${datePart} · ${timePart}`;
}

export default function SessionsTab({ notify }) {
  const [sessions, setSessions] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(7);
  const [expandedId, setExpandedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [peerSettings, setPeerSettings] = useState({ session_minutes: 30, request_timeout_minutes: 5 });

  useEffect(() => {
    let active = true;
    api("/admin/sessions")
      .then((res) => {
        if (active) setSessions(res.sessions || []);
      })
      .catch((err) => {
        if (notify) notify(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => { api("/admin/peer-connect/settings").then((res) => setPeerSettings(res.settings)).catch((err) => notify?.(err.message)); }, []);

  async function savePeerSettings(e) {
    e.preventDefault();
    try { const res = await api("/admin/peer-connect/settings", { method: "PATCH", body: JSON.stringify(peerSettings) }); setPeerSettings(res.settings); notify?.("Peer Connect settings saved."); }
    catch (err) { notify?.(err.message); }
  }

  useEffect(() => {
    setVisibleCount(7);
  }, [filter, statusFilter, search]);

  const metrics = useMemo(() => {
    const total = sessions.length;
    const activeNow = sessions.filter((s) =>
      ["ACTIVE", "IN_PROGRESS", "ONGOING"].includes((s.status || "").toUpperCase())
    ).length;
    const flagged = sessions.filter(
      (s) => s.is_flagged || (s.status || "").toUpperCase() === "FLAGGED"
    ).length;

    const durations = sessions
      .map((s) => Number(s.duration_minutes))
      .filter((n) => !Number.isNaN(n) && n > 0);
    let avgLabel = "45m";
    if (durations.length > 0) {
      const avgMins = Math.round(durations.reduce((a, b) => a + b, 0) / durations.length);
      const hrs = Math.floor(avgMins / 60);
      const mins = avgMins % 60;
      avgLabel = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
    }

    return { total, activeNow, flagged, avgLabel };
  }, [sessions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sessions
      .filter((s) => (filter === "ALL" ? true : (s.session_type || "").toUpperCase() === filter))
      .filter((s) =>
        statusFilter === "ALL" ? true : (s.status || "").toUpperCase() === statusFilter
      )
      .filter((s) => {
        if (!q) return true;
        const studentName = (s.student?.username || "Anonymous").toLowerCase();
        const providerName = (s.provider?.username || "Unassigned").toLowerCase();
        const typeStr = (s.session_type || "").toLowerCase();
        return studentName.includes(q) || providerName.includes(q) || typeStr.includes(q);
      });
  }, [sessions, filter, statusFilter, search]);

  const visibleSessions = filtered.slice(0, visibleCount);

  return (
    <div className="ses-wrap">
      <section style={{ background: "#fff", border: "1px solid #e7ddf7", borderRadius: 18, padding: 18 }}>
        <h3 style={{ margin: "0 0 6px" }}>Peer Connect timing</h3>
        <p style={{ margin: "0 0 14px", color: "#756887", fontSize: ".86rem" }}>Set accepted chat length and the peer response window.</p>
        <form onSubmit={savePeerSettings} style={{ display: "flex", gap: 12, alignItems: "end", flexWrap: "wrap" }}>
          <label>Chat length (minutes)<input type="number" min="5" max="180" value={peerSettings.session_minutes} onChange={(e) => setPeerSettings({ ...peerSettings, session_minutes: Number(e.target.value) })} /></label>
          <label>Acceptance window (minutes)<input type="number" min="1" max="30" value={peerSettings.request_timeout_minutes} onChange={(e) => setPeerSettings({ ...peerSettings, request_timeout_minutes: Number(e.target.value) })} /></label>
          <button type="submit" className="ses-filter-btn active">Save timing</button>
        </form>
      </section>
      <style>{`
        .ses-wrap {
          display: flex;
          flex-direction: column;
          gap: 18px;
          padding-bottom: 2.25rem;
        }
        .ses-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 16px;
          flex-wrap: wrap;
        }
        .ses-kicker {
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.09em;
          text-transform: uppercase;
          color: #8b7ca6;
        }
        .ses-title {
          margin: 2px 0 4px;
          font-size: 2.15rem;
          font-weight: 800;
          color: #160c28;
          letter-spacing: -0.025em;
          line-height: 1.12;
        }
        .ses-sub {
          margin: 0;
          font-size: 0.88rem;
          color: #6b5e82;
        }
        .ses-sched-btn {
          width: auto !important;
          margin: 0 !important;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 11px 20px;
          border-radius: 999px;
          border: none;
          background: linear-gradient(135deg, #3b126e 0%, #24074d 100%);
          color: #ffffff;
          font-size: 0.84rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          box-shadow: 0 10px 22px rgba(36, 7, 77, 0.22);
          transition: transform 0.18s ease, box-shadow 0.18s ease;
        }
        .ses-sched-btn:hover {
          transform: translateY(-1px);
          box-shadow: 0 14px 26px rgba(36, 7, 77, 0.3);
        }

        /* 4 White Rounded Stat Cards */
        .ses-kpi-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
        }
        .ses-kpi-card {
          background: rgba(255, 255, 255, 0.96);
          border-radius: 18px;
          padding: 16px 20px;
          border: 1px solid #ebe2fa;
          box-shadow: 0 8px 22px rgba(45, 16, 84, 0.03);
          display: flex;
          align-items: center;
          gap: 14px;
        }
        .ses-kpi-icon {
          width: 34px;
          height: 34px;
          border-radius: 10px;
          background: #efe7fb;
          color: #4c1d95;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .ses-kpi-val {
          font-size: 1.25rem;
          font-weight: 800;
          color: #160c28;
          line-height: 1.15;
        }
        .ses-kpi-lbl {
          font-size: 0.7rem;
          font-weight: 600;
          color: #8b7ca6;
          margin-top: 2px;
        }

        /* Main Activity Card */
        .ses-main-card {
          background: rgba(255, 255, 255, 0.96);
          border-radius: 24px;
          padding: 20px 24px 18px;
          border: 1px solid #ebe2fa;
          box-shadow: 0 12px 32px rgba(45, 16, 84, 0.04);
        }
        .ses-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 18px;
        }
        .ses-pills {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }
        .ses-pill {
          width: auto !important;
          margin: 0 !important;
          padding: 7px 16px;
          border-radius: 999px;
          border: none;
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
          white-space: nowrap;
          transition: all 0.16s ease;
        }
        .ses-pill.active {
          background: #24074d;
          color: #ffffff;
          box-shadow: 0 4px 12px rgba(36, 7, 77, 0.22);
        }
        .ses-pill.inactive {
          background: #f5f1fc;
          color: #5b4d73;
        }
        .ses-pill.inactive:hover {
          background: #ebe2fa;
          color: #24074d;
        }
        .ses-search-wrap {
          position: relative;
          flex: 1;
          min-width: 220px;
        }
        .ses-search-wrap svg {
          position: absolute;
          left: 14px;
          top: 50%;
          transform: translateY(-50%);
          color: #8b7ca6;
          pointer-events: none;
        }
        .ses-search-input {
          width: 100%;
          padding: 9px 14px 9px 38px;
          border-radius: 999px;
          border: 1px solid #e7ddf7;
          background: #ebe4f5;
          color: #160c28;
          font-size: 0.82rem;
          outline: none;
          box-sizing: border-box;
          transition: border-color 0.16s ease, background 0.16s ease;
        }
        .ses-search-input::placeholder {
          color: #7c6d96;
        }
        .ses-search-input:focus {
          border-color: #6d28d9;
          background: #ffffff;
          box-shadow: 0 0 0 3px rgba(109, 40, 217, 0.09);
        }
        .ses-status-select {
          width: auto !important;
          margin: 0 !important;
          padding: 8px 16px;
          border-radius: 999px;
          border: 1px solid #e7ddf7;
          background: #f5f1fc;
          color: #3f2d5c;
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
          outline: none;
        }

        /* Session Rows */
        .ses-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .ses-row-box {
          border-radius: 16px;
          border: 1px solid #f2ebfc;
          background: #fcfaff;
          transition: background 0.15s ease, border-color 0.15s ease;
          overflow: hidden;
        }
        .ses-row-box:hover {
          background: #f7f2fd;
          border-color: #dfd2f7;
        }
        .ses-row-main {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          padding: 13px 16px;
          cursor: pointer;
        }
        .ses-type-icon {
          width: 34px;
          height: 34px;
          border-radius: 10px;
          background: #eee6fb;
          color: #4c1d95;
          font-size: 0.85rem;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .ses-badges-right {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }
        .ses-tag-pill {
          padding: 4px 11px;
          border-radius: 999px;
          font-size: 0.7rem;
          font-weight: 700;
          white-space: nowrap;
        }
        .ses-chevron {
          color: #8b7ca6;
          font-size: 0.8rem;
          margin-left: 4px;
          transition: transform 0.18s ease;
        }
        .ses-drawer {
          padding: 10px 16px 14px 64px;
          border-top: 1px dashed #e6dcf6;
          background: #faf7ff;
          display: flex;
          flex-wrap: wrap;
          gap: 18px;
          font-size: 0.76rem;
          color: #5b4d73;
        }

        /* Footer */
        .ses-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-top: 16px;
          padding-top: 12px;
          border-top: 1px solid #f1eafc;
          font-size: 0.75rem;
          color: #8b7ca6;
        }
        .ses-load-btn {
          width: auto !important;
          margin: 0 !important;
          background: transparent;
          border: none;
          padding: 4px 8px;
          color: #4c1d95;
          font-size: 0.76rem;
          font-weight: 700;
          cursor: pointer;
        }
        .ses-load-btn:hover {
          text-decoration: underline;
        }

        @media (max-width: 900px) {
          .ses-kpi-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 560px) {
          .ses-kpi-grid {
            grid-template-columns: 1fr;
          }
          .ses-row-main {
            flex-direction: column;
            align-items: flex-start;
          }
        }
      `}</style>

      {/* PAGE HEADER */}
      <div className="ses-header">
        <div>
          <div className="ses-kicker">COMMUNITY ACTIVITY</div>
          <h1 className="ses-title">Sessions</h1>
          <p className="ses-sub">
            Monitor appointments, peer conversations, and anonymous support.
          </p>
        </div>

        <button
          type="button"
          className="ses-sched-btn"
          onClick={() =>
            notify && notify("Live session scheduling is managed via student & provider bookings.")
          }
        >
          <span>📅</span>
          <span>Schedule session</span>
        </button>
      </div>

      {/* 4 STAT CARDS */}
      <div className="ses-kpi-grid">
        <div className="ses-kpi-card">
          <span className="ses-kpi-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          </span>
          <div>
            <div className="ses-kpi-val">{loading ? "—" : metrics.total}</div>
            <div className="ses-kpi-lbl">Total sessions</div>
          </div>
        </div>

        <div className="ses-kpi-card">
          <span className="ses-kpi-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
            </svg>
          </span>
          <div>
            <div className="ses-kpi-val">{loading ? "—" : metrics.activeNow}</div>
            <div className="ses-kpi-lbl">Active now</div>
          </div>
        </div>

        <div className="ses-kpi-card">
          <span className="ses-kpi-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
            </svg>
          </span>
          <div>
            <div className="ses-kpi-val">{loading ? "—" : metrics.flagged}</div>
            <div className="ses-kpi-lbl">Flagged</div>
          </div>
        </div>

        <div className="ses-kpi-card">
          <span className="ses-kpi-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </span>
          <div>
            <div className="ses-kpi-val">{loading ? "—" : metrics.avgLabel}</div>
            <div className="ses-kpi-lbl">Average</div>
          </div>
        </div>
      </div>

      {/* MAIN SESSIONS LIST CARD */}
      <div className="ses-main-card">
        {/* Toolbar: Type Pills + Search Input + Status Dropdown */}
        <div className="ses-toolbar">
          <div className="ses-pills">
            {TYPE_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`ses-pill ${filter === t.id ? "active" : "inactive"}`}
                onClick={() => setFilter(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="ses-search-wrap">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              className="ses-search-input"
              placeholder="Search sessions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="ses-status-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All statuses</option>
            <option value="COMPLETED">Completed</option>
            <option value="PENDING">Pending</option>
            <option value="ACTIVE">Active</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="FLAGGED">Flagged</option>
          </select>
        </div>

        {/* Rows */}
        {loading ? (
          <div style={{ padding: "2rem", textAlign: "center", color: "#8b7ca6", fontSize: "0.85rem" }}>
            Loading community sessions...
          </div>
        ) : visibleSessions.length === 0 ? (
          <div style={{ padding: "2.25rem 1rem", textAlign: "center", color: "#6b5e82" }}>
            <strong style={{ display: "block", color: "#160c28", fontSize: "0.95rem" }}>
              No sessions match your filters
            </strong>
            <span style={{ fontSize: "0.82rem" }}>
              Try resetting the session type, status filter, or search query.
            </span>
          </div>
        ) : (
          <div className="ses-list">
            {visibleSessions.map((s) => {
              const rawType = (s.session_type || "APPOINTMENT").toUpperCase();
              const typeMeta = TYPE_STYLES[rawType] || {
                label: s.session_type || "Session",
                bg: "#ede9fe",
                color: "#5b21b6",
                icon: "📅",
              };

              const rawStatus = (s.status || "PENDING").toUpperCase();
              const statusMeta = STATUS_STYLES[rawStatus] || {
                label: s.status || "Pending",
                bg: "#f3f4f6",
                color: "#4b5563",
              };

              const isExpanded = expandedId === s.id;

              return (
                <div key={s.id} className="ses-row-box">
                  <div
                    className="ses-row-main"
                    onClick={() => setExpandedId(isExpanded ? null : s.id)}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
                      <span className="ses-type-icon">{typeMeta.icon}</span>
                      <div style={{ minWidth: 0 }}>
                        <strong
                          style={{
                            display: "block",
                            fontSize: "0.86rem",
                            color: "#160c28",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {s.student?.username || "Anonymous"} →{" "}
                          {s.provider?.username || "Unassigned"}
                        </strong>
                        <small style={{ display: "block", fontSize: "0.72rem", color: "#8b7ca6" }}>
                          {formatSessionDate(s.scheduled_at)}
                        </small>
                      </div>
                    </div>

                    <div className="ses-badges-right">
                      <span
                        className="ses-tag-pill"
                        style={{ background: typeMeta.bg, color: typeMeta.color }}
                      >
                        {typeMeta.label}
                      </span>
                      <span
                        className="ses-tag-pill"
                        style={{ background: statusMeta.bg, color: statusMeta.color }}
                      >
                        {statusMeta.label}
                      </span>
                      <span
                        className="ses-chevron"
                        style={{ transform: isExpanded ? "rotate(180deg)" : "none" }}
                      >
                        ⌄
                      </span>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="ses-drawer">
                      <span>
                        <strong>Session ID:</strong> #{String(s.id).slice(0, 8)}
                      </span>
                      <span>
                        <strong>Mode:</strong> {typeMeta.label}
                      </span>
                      <span>
                        <strong>Status:</strong> {statusMeta.label}
                      </span>
                      {s.notes && (
                        <span>
                          <strong>Notes:</strong> {s.notes}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Footer Pagination */}
        <div className="ses-footer">
          <span>
            Showing {visibleSessions.length} of {filtered.length} sessions
          </span>

          {visibleCount < filtered.length ? (
            <button
              type="button"
              className="ses-load-btn"
              onClick={() => setVisibleCount((prev) => prev + 7)}
            >
              Load more
            </button>
          ) : (
            filtered.length > 7 && (
              <button
                type="button"
                className="ses-load-btn"
                onClick={() => setVisibleCount(7)}
              >
                Show less
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
}
