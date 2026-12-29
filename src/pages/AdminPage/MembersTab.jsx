import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../api";

const ROLE_LABELS = {
  USER: "Student",
  MENTOR: "Therapist",
  SPOC: "SPOC",
  PEER_TO_PEER: "Intern",
  BLACKBOX_MENTOR: "Expert",
  ADMIN: "Admin",
};

const ROLE_BADGE_STYLES = {
  SPOC: { bg: "#ede9fe", color: "#5b21b6" },
  USER: { bg: "#fef3c7", color: "#b45309" },
  MENTOR: { bg: "#d1fae5", color: "#047857" },
  PEER_TO_PEER: { bg: "#ffe4e6", color: "#be123c" },
  BLACKBOX_MENTOR: { bg: "#e0e7ff", color: "#3730a3" },
  ADMIN: { bg: "#f3e8ff", color: "#6b21a8" },
};

const FILTER_TABS = [
  { id: "ALL", label: "All" },
  { id: "SPOC", label: "SPOC" },
  { id: "USER", label: "Student" },
  { id: "PEER_TO_PEER", label: "Intern" },
  { id: "MENTOR", label: "Therapist" },
];

export default function MembersTab({ onNavigate, notify }) {
  const [members, setMembers] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(8);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);

  async function fetchMembers() {
    try {
      const res = await api("/admin/members");
      setMembers(res.members || []);
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchMembers();
  }, []);

  useEffect(() => {
    setVisibleCount(8);
  }, [filter, search]);

  const counts = useMemo(() => {
    const total = members.length;
    const students = members.filter((m) => m.role === "USER").length;
    const therapists = members.filter((m) => m.role === "MENTOR").length;
    const spocs = members.filter((m) => m.role === "SPOC").length;
    return { total, students, therapists, spocs };
  }, [members]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members
      .filter((m) => (filter === "ALL" ? true : m.role === filter))
      .filter((m) => {
        if (!q) return true;
        const uname = (m.username || "").toLowerCase();
        const org = (m.spocs?.name || m.registration_type || "").toLowerCase();
        return uname.includes(q) || org.includes(q);
      });
  }, [members, filter, search]);

  const visibleMembers = filtered.slice(0, visibleCount);

  async function handleToggleStatus(member) {
    setTogglingId(member.id);
    try {
      await api(`/admin/members/${member.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: !member.is_active }),
      });
      if (notify) {
        notify(`${member.username} ${member.is_active ? "disabled" : "enabled"}.`);
      }
      await fetchMembers();
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="mem-wrap">
      <style>{`
        .mem-wrap {
          display: flex;
          flex-direction: column;
          gap: 18px;
          padding-bottom: 2rem;
        }
        .mem-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 16px;
          flex-wrap: wrap;
        }
        .mem-kicker {
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.09em;
          text-transform: uppercase;
          color: #8b7ca6;
        }
        .mem-title {
          margin: 2px 0 4px;
          font-size: 2.15rem;
          font-weight: 800;
          color: #160c28;
          letter-spacing: -0.025em;
          line-height: 1.12;
        }
        .mem-sub {
          margin: 0;
          font-size: 0.88rem;
          color: #6b5e82;
        }
        .mem-add-btn {
          width: auto !important;
          margin: 0 !important;
          display: inline-flex;
          align-items: center;
          gap: 7px;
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
        .mem-add-btn:hover {
          transform: translateY(-1px);
          box-shadow: 0 14px 26px rgba(36, 7, 77, 0.3);
        }

        /* 4-Column Lavender Summary Strip */
        .mem-stats-strip {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          border-radius: 20px;
          background: linear-gradient(90deg, #eae1f7 0%, #e4d8f5 50%, #ebe3f7 100%);
          border: 1px solid rgba(255, 255, 255, 0.78);
          box-shadow: 0 8px 24px rgba(45, 16, 84, 0.04);
          overflow: hidden;
        }
        .mem-stat-cell {
          padding: 18px 24px;
          border-right: 1px solid rgba(139, 124, 166, 0.18);
        }
        .mem-stat-cell:last-child {
          border-right: none;
        }
        .mem-stat-num {
          font-size: 1.45rem;
          font-weight: 800;
          color: #160c28;
          line-height: 1.15;
        }
        .mem-stat-lbl {
          font-size: 0.72rem;
          font-weight: 600;
          color: #6b5e82;
          margin-top: 3px;
        }

        /* Main Directory Card */
        .mem-directory-card {
          background: rgba(255, 255, 255, 0.96);
          border-radius: 24px;
          padding: 20px 24px 18px;
          border: 1px solid #ebe2fa;
          box-shadow: 0 12px 32px rgba(45, 16, 84, 0.04);
        }
        .mem-toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 14px;
          flex-wrap: wrap;
          margin-bottom: 18px;
        }
        .mem-pills {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }
        .mem-pill {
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
        .mem-pill.active {
          background: #24074d;
          color: #ffffff;
          box-shadow: 0 4px 12px rgba(36, 7, 77, 0.22);
        }
        .mem-pill.inactive {
          background: #f5f1fc;
          color: #5b4d73;
        }
        .mem-pill.inactive:hover {
          background: #ebe2fa;
          color: #24074d;
        }
        .mem-search-box {
          position: relative;
          width: 280px;
          max-width: 100%;
        }
        .mem-search-box svg {
          position: absolute;
          left: 14px;
          top: 50%;
          transform: translateY(-50%);
          color: #8b7ca6;
          pointer-events: none;
        }
        .mem-search-input {
          width: 100%;
          padding: 9px 14px 9px 38px;
          border-radius: 999px;
          border: 1px solid #e7ddf7;
          background: #f7f4fc;
          color: #160c28;
          font-size: 0.82rem;
          outline: none;
          box-sizing: border-box;
          transition: border-color 0.18s ease, background 0.18s ease;
        }
        .mem-search-input:focus {
          border-color: #6d28d9;
          background: #ffffff;
          box-shadow: 0 0 0 3px rgba(109, 40, 217, 0.09);
        }

        /* Directory Table Header & Rows */
        .mem-grid-cols {
          display: grid;
          grid-template-columns: 2.2fr 1fr 1fr 1fr auto;
          align-items: center;
          gap: 12px;
        }
        .mem-table-head {
          padding: 0 12px 10px;
          border-bottom: 1px solid #f1eafc;
          font-size: 0.65rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #9687b0;
        }
        .mem-row {
          padding: 13px 12px;
          border-bottom: 1px solid #f4effd;
          border-radius: 14px;
          transition: background 0.15s ease;
        }
        .mem-row:hover {
          background: #faf7ff;
        }
        .mem-row:last-child {
          border-bottom: none;
        }
        .mem-member-cell {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
        }
        .mem-avatar {
          width: 34px;
          height: 34px;
          border-radius: 10px;
          background: #eee6fb;
          color: #4c1d95;
          font-size: 0.72rem;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .mem-role-tag {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 4px 11px;
          border-radius: 999px;
          font-size: 0.72rem;
          font-weight: 700;
          white-space: nowrap;
          width: fit-content;
        }
        .mem-status-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 0.76rem;
          font-weight: 600;
          white-space: nowrap;
        }
        .mem-action-group {
          display: inline-flex;
          align-items: center;
          justify-content: flex-end;
          gap: 8px;
        }
        .mem-toggle-btn {
          width: auto !important;
          margin: 0 !important;
          padding: 5px 12px;
          border-radius: 999px;
          border: 1px solid #e3d7f7;
          background: #ffffff;
          color: #3f2d5c;
          font-size: 0.74rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          transition: all 0.16s ease;
        }
        .mem-toggle-btn:hover:not(:disabled) {
          background: #24074d;
          border-color: #24074d;
          color: #ffffff;
        }
        .mem-arrow-btn {
          width: 28px !important;
          min-width: 28px;
          height: 28px;
          padding: 0 !important;
          margin: 0 !important;
          border-radius: 50%;
          border: none;
          background: transparent;
          color: #7c6d96;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background 0.15s ease, color 0.15s ease;
        }
        .mem-arrow-btn:hover {
          background: #efe7fb;
          color: #24074d;
        }

        /* Footer Pagination Bar */
        .mem-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-top: 14px;
          padding-top: 12px;
          border-top: 1px solid #f1eafc;
          font-size: 0.75rem;
          color: #8b7ca6;
        }
        .mem-load-btn {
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
        .mem-load-btn:hover {
          text-decoration: underline;
        }

        @media (max-width: 860px) {
          .mem-stats-strip {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .mem-stat-cell:nth-child(2) {
            border-right: none;
          }
          .mem-stat-cell:nth-child(1),
          .mem-stat-cell:nth-child(2) {
            border-bottom: 1px solid rgba(139, 124, 166, 0.18);
          }
          .mem-table-head {
            display: none;
          }
          .mem-grid-cols {
            grid-template-columns: 1fr auto;
            gap: 8px;
          }
        }
      `}</style>

      {/* PAGE HEADER */}
      <div className="mem-header">
        <div>
          <div className="mem-kicker">PEOPLE DIRECTORY</div>
          <h1 className="mem-title">Members</h1>
          <p className="mem-sub">Manage the people who make up your support community.</p>
        </div>

        <button
          type="button"
          className="mem-add-btn"
          onClick={() => onNavigate && onNavigate("roles-credits")}
        >
          <span>+</span>
          <span>Add member</span>
        </button>
      </div>

      {/* 4-COLUMN LAVENDER SUMMARY STRIP */}
      <div className="mem-stats-strip">
        <div className="mem-stat-cell">
          <div className="mem-stat-num">{loading ? "—" : counts.total}</div>
          <div className="mem-stat-lbl">Total members</div>
        </div>
        <div className="mem-stat-cell">
          <div className="mem-stat-num">{loading ? "—" : counts.students}</div>
          <div className="mem-stat-lbl">Students</div>
        </div>
        <div className="mem-stat-cell">
          <div className="mem-stat-num">{loading ? "—" : counts.therapists}</div>
          <div className="mem-stat-lbl">Therapists</div>
        </div>
        <div className="mem-stat-cell">
          <div className="mem-stat-num">{loading ? "—" : counts.spocs}</div>
          <div className="mem-stat-lbl">SPOCs</div>
        </div>
      </div>

      {/* DIRECTORY CARD */}
      <div className="mem-directory-card">
        {/* Filter Pills + Search */}
        <div className="mem-toolbar">
          <div className="mem-pills">
            {FILTER_TABS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`mem-pill ${filter === f.id ? "active" : "inactive"}`}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="mem-search-box">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              className="mem-search-input"
              placeholder="Search members..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Column Headers */}
        <div className="mem-grid-cols mem-table-head">
          <div>MEMBER</div>
          <div>ROLE</div>
          <div>SESSIONS</div>
          <div>STATUS</div>
          <div style={{ textAlign: "right" }}>ACTION</div>
        </div>

        {/* Member Rows */}
        {loading ? (
          <div style={{ padding: "2rem", textAlign: "center", color: "#8b7ca6", fontSize: "0.85rem" }}>
            Loading community members...
          </div>
        ) : visibleMembers.length === 0 ? (
          <div style={{ padding: "2.25rem 1rem", textAlign: "center", color: "#6b5e82" }}>
            <strong style={{ display: "block", color: "#160c28", fontSize: "0.95rem" }}>
              No matching members found
            </strong>
            <span style={{ fontSize: "0.82rem" }}>
              Try switching role filters or clearing your search query.
            </span>
          </div>
        ) : (
          <div>
            {visibleMembers.map((m) => {
              const roleStyle = ROLE_BADGE_STYLES[m.role] || {
                bg: "#f3ecfc",
                color: "#4c1d95",
              };
              const subLabel =
                m.spocs?.name ||
                (m.registration_type === "INSTITUTION"
                  ? "Institution linked"
                  : m.registration_type === "PRIVATE"
                  ? "Private practice"
                  : m.registration_type || "Independent member");
              const sessionCount = m.sessions_count ?? m.sessions?.length ?? 0;

              return (
                <div key={m.id} className="mem-grid-cols mem-row">
                  {/* Member Info */}
                  <div className="mem-member-cell">
                    <div className="mem-avatar">
                      {(m.username || "US").slice(0, 2).toUpperCase()}
                    </div>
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
                        {m.username}
                      </strong>
                      <small
                        style={{
                          display: "block",
                          fontSize: "0.72rem",
                          color: "#8b7ca6",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {subLabel}
                      </small>
                      {m.full_name && m.full_name !== m.username && (
                        <small style={{ display: "block", marginTop: 3, color: "#6b5e82", fontSize: ".7rem" }}>
                          Name: {m.full_name}
                        </small>
                      )}
                      {m.emergency_contact_number && (
                        <small style={{ display: "block", marginTop: 3, color: "#5b3d82", fontSize: ".7rem" }}>
                          Emergency: {m.emergency_contact_number}
                        </small>
                      )}
                    </div>
                  </div>

                  {/* Role Badge */}
                  <div>
                    <span
                      className="mem-role-tag"
                      style={{ background: roleStyle.bg, color: roleStyle.color }}
                    >
                      {ROLE_LABELS[m.role] || m.role}
                    </span>
                  </div>

                  {/* Sessions Count */}
                  <div style={{ fontSize: "0.78rem", color: "#6b5e82", fontWeight: 500 }}>
                    {sessionCount} {sessionCount === 1 ? "session" : "sessions"}
                  </div>

                  {/* Status Dot */}
                  <div>
                    <span
                      className="mem-status-pill"
                      style={{ color: m.is_active ? "#059669" : "#9ca3af" }}
                    >
                      <span
                        style={{
                          width: "6px",
                          height: "6px",
                          borderRadius: "50%",
                          background: m.is_active ? "#10b981" : "#9ca3af",
                        }}
                      />
                      {m.is_active ? "Active" : "Disabled"}
                    </span>
                  </div>

                  {/* Action Controls */}
                  <div className="mem-action-group">
                    <button
                      type="button"
                      className="mem-toggle-btn"
                      disabled={togglingId === m.id}
                      onClick={() => handleToggleStatus(m)}
                    >
                      {togglingId === m.id
                        ? "..."
                        : m.is_active
                        ? "Disable"
                        : "Enable"}
                    </button>
                    <button
                      type="button"
                      className="mem-arrow-btn"
                      title={m.is_active ? "Disable member" : "Enable member"}
                      onClick={() => handleToggleStatus(m)}
                    >
                      →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer Pagination */}
        <div className="mem-footer">
          <span>
            Showing {visibleMembers.length} of {filtered.length} members
          </span>

          {visibleCount < filtered.length ? (
            <button
              type="button"
              className="mem-load-btn"
              onClick={() => setVisibleCount((prev) => prev + 8)}
            >
              Load more
            </button>
          ) : (
            filtered.length > 8 && (
              <button
                type="button"
                className="mem-load-btn"
                onClick={() => setVisibleCount(8)}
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
