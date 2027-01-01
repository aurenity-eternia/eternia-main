import { useEffect, useMemo, useState } from "react";
import { api } from "../../api";

const STATUS_TABS = [
  { id: "ALL", label: "All" },
  { id: "NEW", label: "New" },
  { id: "UNDER_REVIEW", label: "Under review" },
  { id: "APPROVED", label: "Approved" },
  { id: "INFO_REQUESTED", label: "Info requested" },
];

const STATUS_STYLES = {
  NEW: { label: "New", bg: "#ede9fe", color: "#5b21b6" },
  UNDER_REVIEW: { label: "Under review", bg: "#fef3c7", color: "#b45309" },
  APPROVED: { label: "Approved", bg: "#d1fae5", color: "#047857" },
  INFO_REQUESTED: { label: "Info requested", bg: "#ffedd5", color: "#c2410c" },
};

function formatInquiryDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default function InquiriesTab({ notify }) {
  const [inquiries, setInquiries] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [expandedId, setExpandedId] = useState(null);

  async function loadInquiries() {
    try {
      const res = await api("/admin/inquiries");
      setInquiries(res.inquiries || []);
    } catch (err) {
      if (notify) notify(err.message || "Failed to load inquiries.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    api("/admin/inquiries")
      .then((res) => {
        if (active) {
          setInquiries(res.inquiries || []);
          setLoadError("");
        }
      })
      .catch((err) => {
        if (active) setLoadError(err.message || "Failed to load inquiries.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const metrics = useMemo(() => {
    const total = inquiries.length;
    const fresh = inquiries.filter((i) => i.status === "NEW").length;
    const reviewing = inquiries.filter((i) => i.status === "UNDER_REVIEW").length;
    const approved = inquiries.filter((i) => i.status === "APPROVED").length;
    return { total, fresh, reviewing, approved };
  }, [inquiries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inquiries
      .filter((i) => (filter === "ALL" ? true : i.status === filter))
      .filter((i) => {
        if (!q) return true;
        const ticket = (i.ticket_code || "").toLowerCase();
        const inst = (i.institution_name || "").toLowerCase();
        const contact = (i.contact_person || "").toLowerCase();
        const email = (i.email || i.contact_email || "").toLowerCase();
        return (
          ticket.includes(q) ||
          inst.includes(q) ||
          contact.includes(q) ||
          email.includes(q)
        );
      });
  }, [inquiries, filter, search]);

  async function handleStatusChange(inq, newStatus) {
    setUpdatingId(inq.id);
    try {
      await api(`/admin/inquiries/${inq.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus, inquiry_type: inq.inquiry_type }),
      });
      if (notify) {
        notify(
          `Updated ${inq.institution_name || inq.name} to ${
            STATUS_STYLES[newStatus]?.label || newStatus
          }.`
        );
      }
      await loadInquiries();
    } catch (err) {
      if (notify) notify(err.message || "Failed to update inquiry status.");
    } finally {
      setUpdatingId(null);
    }
  }

  function getInitials(name) {
    const words = (name || "IN").trim().split(/\s+/);
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }
    return (name || "IN").slice(0, 2).toUpperCase();
  }

  return (
    <div className="inq-wrap">
      <style>{`
        .inq-wrap {
          display: flex;
          flex-direction: column;
          gap: 18px;
          padding-bottom: 2.25rem;
        }
        .inq-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 16px;
          flex-wrap: wrap;
        }
        .inq-kicker {
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.09em;
          text-transform: uppercase;
          color: #8b7ca6;
        }
        .inq-title {
          margin: 2px 0 4px;
          font-size: 2.15rem;
          font-weight: 800;
          color: #160c28;
          letter-spacing: -0.025em;
          line-height: 1.12;
        }
        .inq-sub {
          margin: 0;
          font-size: 0.88rem;
          color: #6b5e82;
        }

        /* 4 White Rounded Stat Cards */
        .inq-kpi-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
        }
        .inq-kpi-card {
          background: rgba(255, 255, 255, 0.96);
          border-radius: 18px;
          padding: 16px 20px;
          border: 1px solid #ebe2fa;
          box-shadow: 0 8px 22px rgba(45, 16, 84, 0.03);
          display: flex;
          align-items: center;
          gap: 14px;
        }
        .inq-kpi-icon {
          width: 34px;
          height: 34px;
          border-radius: 10px;
          background: #efe7fb;
          color: #4c1d95;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 0.9rem;
          flex-shrink: 0;
        }
        .inq-kpi-val {
          font-size: 1.25rem;
          font-weight: 800;
          color: #160c28;
          line-height: 1.15;
        }
        .inq-kpi-lbl {
          font-size: 0.7rem;
          font-weight: 600;
          color: #8b7ca6;
          margin-top: 2px;
        }

        /* Main Card */
        .inq-main-card {
          background: rgba(255, 255, 255, 0.96);
          border-radius: 24px;
          padding: 20px 24px 20px;
          border: 1px solid #ebe2fa;
          box-shadow: 0 12px 32px rgba(45, 16, 84, 0.04);
        }
        .inq-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 18px;
        }
        .inq-pills {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }
        .inq-pill {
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
        .inq-pill.active {
          background: #24074d;
          color: #ffffff;
          box-shadow: 0 4px 12px rgba(36, 7, 77, 0.22);
        }
        .inq-pill.inactive {
          background: #f5f1fc;
          color: #5b4d73;
        }
        .inq-pill.inactive:hover {
          background: #ebe2fa;
          color: #24074d;
        }
        .inq-search-box {
          position: relative;
          width: 280px;
          max-width: 100%;
        }
        .inq-search-box svg {
          position: absolute;
          left: 14px;
          top: 50%;
          transform: translateY(-50%);
          color: #8b7ca6;
          pointer-events: none;
        }
        .inq-search-input {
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
        .inq-search-input::placeholder {
          color: #7c6d96;
        }
        .inq-search-input:focus {
          border-color: #6d28d9;
          background: #ffffff;
          box-shadow: 0 0 0 3px rgba(109, 40, 217, 0.09);
        }

        /* Inquiry Rows */
        .inq-list {
          display: flex;
          flex-direction: column;
          gap: 9px;
        }
        .inq-row-box {
          border-radius: 16px;
          border: 1px solid #f2ebfc;
          background: #fcfaff;
          overflow: hidden;
          transition: background 0.15s ease, border-color 0.15s ease;
        }
        .inq-row-box:hover {
          background: #f7f2fd;
          border-color: #dfd2f7;
        }
        .inq-row-main {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          padding: 14px 16px;
          flex-wrap: wrap;
        }
        .inq-emblem {
          width: 36px;
          height: 36px;
          border-radius: 11px;
          background: #eee6fb;
          color: #4c1d95;
          font-size: 0.75rem;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .inq-ticket-chip {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 0.69rem;
          font-weight: 700;
          padding: 2px 8px;
          border-radius: 6px;
          background: #efe7fb;
          color: #4c1d95;
        }
        .inq-right-controls {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .inq-status-badge {
          padding: 4px 11px;
          border-radius: 999px;
          font-size: 0.71rem;
          font-weight: 700;
          white-space: nowrap;
        }
        .inq-status-select {
          width: auto !important;
          margin: 0 !important;
          padding: 6px 12px;
          border-radius: 999px;
          border: 1px solid #dfd3f5;
          background: #ffffff;
          color: #24074d;
          font-size: 0.76rem;
          font-weight: 600;
          cursor: pointer;
          outline: none;
          transition: border-color 0.15s ease;
        }
        .inq-status-select:focus {
          border-color: #6d28d9;
        }
        .inq-expand-btn {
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
          transition: background 0.15s ease, transform 0.18s ease;
        }
        .inq-expand-btn:hover {
          background: #efe7fb;
          color: #24074d;
        }
        .inq-drawer {
          padding: 12px 16px 14px 64px;
          border-top: 1px dashed #e6dcf6;
          background: #faf7ff;
          display: flex;
          flex-wrap: wrap;
          gap: 16px;
          font-size: 0.77rem;
          color: #5b4d73;
        }
        .inq-footer {
          margin-top: 16px;
          padding-top: 12px;
          border-top: 1px solid #f1eafc;
          font-size: 0.75rem;
          color: #8b7ca6;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        @media (max-width: 900px) {
          .inq-kpi-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 560px) {
          .inq-kpi-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {/* PAGE HEADER */}
      <div className="inq-header">
        <div>
          <div className="inq-kicker">SUPPORT & INSTITUTION NETWORK</div>
          <h1 className="inq-title">Inquiries</h1>
          <p className="inq-sub">
            Review public support requests and institution partnership inquiries.
          </p>
        </div>
        {loadError && <p role="alert" style={{ color: "#b42318" }}>{loadError}</p>}
      </div>

      {/* 4 STAT CARDS */}
      <div className="inq-kpi-grid">
        <div className="inq-kpi-card">
          <span className="inq-kpi-icon">📨</span>
          <div>
            <div className="inq-kpi-val">{loading ? "—" : metrics.total}</div>
            <div className="inq-kpi-lbl">Total inquiries</div>
          </div>
        </div>

        <div className="inq-kpi-card">
          <span className="inq-kpi-icon">✨</span>
          <div>
            <div className="inq-kpi-val">{loading ? "—" : metrics.fresh}</div>
            <div className="inq-kpi-lbl">New requests</div>
          </div>
        </div>

        <div className="inq-kpi-card">
          <span className="inq-kpi-icon">🔍</span>
          <div>
            <div className="inq-kpi-val">{loading ? "—" : metrics.reviewing}</div>
            <div className="inq-kpi-lbl">Under review</div>
          </div>
        </div>

        <div className="inq-kpi-card">
          <span className="inq-kpi-icon">✓</span>
          <div>
            <div className="inq-kpi-val">{loading ? "—" : metrics.approved}</div>
            <div className="inq-kpi-lbl">Approved</div>
          </div>
        </div>
      </div>

      {/* MAIN DIRECTORY CARD */}
      <div className="inq-main-card">
        <div className="inq-toolbar">
          <div className="inq-pills">
            {STATUS_TABS.map((st) => (
              <button
                key={st.id}
                type="button"
                className={`inq-pill ${filter === st.id ? "active" : "inactive"}`}
                onClick={() => setFilter(st.id)}
              >
                {st.label}
              </button>
            ))}
          </div>

          <div className="inq-search-box">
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
              className="inq-search-input"
              placeholder="Search ticket, name, email, or inquiry..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div style={{ padding: "2rem", textAlign: "center", color: "#8b7ca6", fontSize: "0.85rem" }}>
            Loading partnership inquiries...
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: "2.25rem 1rem", textAlign: "center", color: "#6b5e82" }}>
            <strong style={{ display: "block", color: "#160c28", fontSize: "0.95rem" }}>
              No inquiries found
            </strong>
            <span style={{ fontSize: "0.82rem" }}>
              Try switching status filters or clearing your search query.
            </span>
          </div>
        ) : (
          <div className="inq-list">
            {filtered.map((inq) => {
              const statusMeta = STATUS_STYLES[inq.status] || {
                label: inq.status || "New",
                bg: "#ede9fe",
                color: "#5b21b6",
              };
              const isExpanded = expandedId === inq.id;
              const createdLabel = formatInquiryDate(inq.created_at);

              return (
                <div key={inq.id} className="inq-row-box">
                  <div className="inq-row-main">
                    {/* Left Info */}
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
                      <div className="inq-emblem">{getInitials(inq.institution_name || inq.name)}</div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                          {inq.ticket_code && (
                            <span className="inq-ticket-chip">{inq.ticket_code}</span>
                          )}
                          {inq.inquiry_type === "USER" && (
                            <span className="inq-ticket-chip">PUBLIC USER</span>
                          )}
                          <strong style={{ fontSize: "0.9rem", color: "#160c28" }}>
                            {inq.institution_name || inq.name}
                          </strong>
                        </div>
                        <small style={{ display: "block", fontSize: "0.74rem", color: "#7c6d96", marginTop: "3px" }}>
                          {inq.contact_person || "Contact pending"}
                          {inq.email || inq.contact_email
                            ? ` · ${inq.email || inq.contact_email}`
                            : ""}
                          {createdLabel ? ` · ${createdLabel}` : ""}
                        </small>
                      </div>
                    </div>

                    {/* Right Status & Action */}
                    <div className="inq-right-controls">
                      <span
                        className="inq-status-badge"
                        style={{ background: statusMeta.bg, color: statusMeta.color }}
                      >
                        {statusMeta.label}
                      </span>

                      <select
                        className="inq-status-select"
                        value={inq.status}
                        disabled={updatingId === inq.id}
                        onChange={(e) => handleStatusChange(inq, e.target.value)}
                      >
                        <option value="NEW">New</option>
                        <option value="UNDER_REVIEW">Under review</option>
                        <option value="APPROVED">Approved</option>
                        <option value="INFO_REQUESTED">Info requested</option>
                      </select>

                      <button
                        type="button"
                        className="inq-expand-btn"
                        title="Toggle inquiry details"
                        onClick={() => setExpandedId(isExpanded ? null : inq.id)}
                        style={{ transform: isExpanded ? "rotate(180deg)" : "none" }}
                      >
                        ⌄
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="inq-drawer">
                      {inq.phone && (
                        <span>
                          <strong>Phone:</strong> {inq.phone}
                        </span>
                      )}
                      {inq.city && (
                        <span>
                          <strong>City:</strong> {inq.city}
                        </span>
                      )}
                      {inq.student_count && (
                        <span>
                          <strong>Est. Students:</strong> {inq.student_count}
                        </span>
                      )}
                      {inq.message && (
                        <span style={{ width: "100%" }}>
                          <strong>Notes:</strong> {inq.message}
                        </span>
                      )}
                      {!inq.phone && !inq.city && !inq.student_count && !inq.message && (
                        <span>Ticket #{inq.ticket_code || inq.id} — Ready for onboarding review.</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="inq-footer">
          <span>
            Showing {filtered.length} of {inquiries.length} inquiries
          </span>
        </div>
      </div>
    </div>
  );
}