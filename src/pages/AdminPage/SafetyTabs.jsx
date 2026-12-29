import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../api";

const SHARED_SAFETY_STYLES = `
  .saf-wrap {
    display: flex;
    flex-direction: column;
    gap: 18px;
    padding-bottom: 2.25rem;
  }
  .saf-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 16px;
    flex-wrap: wrap;
  }
  .saf-kicker {
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.09em;
    text-transform: uppercase;
    color: #8b7ca6;
  }
  .saf-title {
    margin: 2px 0 4px;
    font-size: 2.15rem;
    font-weight: 800;
    color: #160c28;
    letter-spacing: -0.025em;
    line-height: 1.12;
  }
  .saf-sub {
    margin: 0;
    font-size: 0.88rem;
    color: #6b5e82;
  }
  .saf-primary-btn {
    width: auto !important;
    margin: 0 !important;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 10px 20px;
    border-radius: 999px;
    border: none;
    background: linear-gradient(135deg, #3b126e 0%, #24074d 100%);
    color: #ffffff;
    font-size: 0.83rem;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
    box-shadow: 0 8px 18px rgba(36, 7, 77, 0.2);
    transition: transform 0.16s ease, box-shadow 0.16s ease;
  }
  .saf-primary-btn:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 12px 24px rgba(36, 7, 77, 0.28);
  }
  .saf-primary-btn:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }
  .saf-soft-btn {
    width: auto !important;
    margin: 0 !important;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 9px 16px;
    border-radius: 999px;
    border: 1px solid #dfd3f5;
    background: #f5f1fc;
    color: #24074d;
    font-size: 0.8rem;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
    transition: background 0.15s ease, border-color 0.15s ease;
  }
  .saf-soft-btn:hover:not(:disabled) {
    background: #e9defa;
    border-color: #c8b2ef;
  }
  .saf-soft-btn:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }

  /* KPI Strip */
  .saf-kpi-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 14px;
  }
  .saf-kpi-card {
    background: rgba(255, 255, 255, 0.96);
    border-radius: 18px;
    padding: 16px 20px;
    border: 1px solid #ebe2fa;
    box-shadow: 0 8px 22px rgba(45, 16, 84, 0.03);
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .saf-kpi-icon {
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
  .saf-kpi-val {
    font-size: 1.25rem;
    font-weight: 800;
    color: #160c28;
    line-height: 1.15;
  }
  .saf-kpi-lbl {
    font-size: 0.7rem;
    font-weight: 600;
    color: #8b7ca6;
    margin-top: 2px;
  }

  /* Filter Pills */
  .saf-pills {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }
  .saf-pill {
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
  .saf-pill.active {
    background: #24074d;
    color: #ffffff;
    box-shadow: 0 4px 12px rgba(36, 7, 77, 0.22);
  }
  .saf-pill.inactive {
    background: rgba(255, 255, 255, 0.92);
    border: 1px solid #e7ddf7;
    color: #5b4d73;
  }
  .saf-pill.inactive:hover {
    background: #ebe2fa;
    color: #24074d;
  }

  /* Escalation Cards Grid */
  .saf-esc-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
  .saf-esc-card {
    background: rgba(255, 255, 255, 0.97);
    border-radius: 22px;
    padding: 20px 22px;
    border: 1px solid #ebe2fa;
    box-shadow: 0 10px 28px rgba(45, 16, 84, 0.04);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 14px;
  }
  .saf-card-main {
    background: rgba(255, 255, 255, 0.97);
    border-radius: 24px;
    padding: 20px 24px 18px;
    border: 1px solid #ebe2fa;
    box-shadow: 0 12px 32px rgba(45, 16, 84, 0.04);
  }
  .saf-search-box {
    position: relative;
    width: 280px;
    max-width: 100%;
  }
  .saf-search-box svg {
    position: absolute;
    left: 14px;
    top: 50%;
    transform: translateY(-50%);
    color: #8b7ca6;
    pointer-events: none;
  }
  .saf-search-input {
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
  .saf-search-input::placeholder {
    color: #7c6d96;
  }
  .saf-search-input:focus {
    border-color: #6d28d9;
    background: #ffffff;
    box-shadow: 0 0 0 3px rgba(109, 40, 217, 0.09);
  }

  /* Audit Table Grid */
  .saf-log-cols {
    display: grid;
    grid-template-columns: 1.4fr 1.3fr 1fr 1.1fr;
    align-items: center;
    gap: 12px;
  }
  .saf-log-head {
    padding: 0 12px 10px;
    border-bottom: 1px solid #f1eafc;
    font-size: 0.65rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #9687b0;
  }
  .saf-log-row {
    padding: 12px;
    border-bottom: 1px solid #f4effd;
    border-radius: 12px;
    font-size: 0.82rem;
    color: #2b1847;
    transition: background 0.15s ease;
  }
  .saf-log-row:hover {
    background: #faf7ff;
  }
  .saf-log-row:last-child {
    border-bottom: none;
  }
  .saf-code-chip {
    display: inline-block;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 0.73rem;
    font-weight: 700;
    padding: 3px 9px;
    border-radius: 7px;
    background: #f5f1fc;
    color: #4c1d95;
    border: 1px solid #e7ddf7;
  }
  .saf-footer {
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
  .saf-load-btn {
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
  .saf-load-btn:hover {
    text-decoration: underline;
  }

  @media (max-width: 900px) {
    .saf-kpi-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .saf-esc-grid {
      grid-template-columns: 1fr;
    }
    .saf-log-head {
      display: none;
    }
    .saf-log-cols {
      grid-template-columns: 1fr;
      gap: 6px;
    }
  }
  @media (max-width: 560px) {
    .saf-kpi-grid {
      grid-template-columns: 1fr;
    }
  }
`;

const ESC_STATUS_STYLES = {
  OPEN: { label: "Open", bg: "#fee2e2", color: "#b91c1c" },
  APPROVED: { label: "Approved", bg: "#fef3c7", color: "#b45309" },
  RESOLVED: { label: "Resolved", bg: "#d1fae5", color: "#047857" },
};

function formatDateTime(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  const datePart = d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const timePart = d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${datePart} · ${timePart}`;
}

export function EscalationsTab({ notify }) {
  const [escalations, setEscalations] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  async function loadEscalations(isManual = false) {
    if (isManual) setRefreshing(true);
    try {
      const res = await api("/admin/escalations");
      setEscalations(res.escalations || []);
      if (isManual && notify) notify("Escalation queue refreshed.");
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadEscalations(false);
  }, []);

  const metrics = useMemo(() => {
    const total = escalations.length;
    const open = escalations.filter((e) => e.status === "OPEN").length;
    const approved = escalations.filter((e) => e.status === "APPROVED").length;
    const resolved = escalations.filter((e) => e.status === "RESOLVED").length;
    return { total, open, approved, resolved };
  }, [escalations]);

  const filtered = useMemo(
    () => escalations.filter((e) => (filter === "ALL" ? true : e.status === filter)),
    [escalations, filter]
  );

  async function handleUpdateStatus(esc, status) {
    setUpdatingId(esc.id);
    try {
      await api(`/admin/escalations/${esc.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      if (notify) {
        notify(`Case marked ${ESC_STATUS_STYLES[status]?.label || status}.`);
      }
      await loadEscalations(false);
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleComplaintRefund(esc) {
    const confirmed = window.confirm(`Issue a 100% refund for this session to ${esc.student?.username || "the user"}? This will return the payment to their original payment method or Eternia Money wallet.`);
    if (!confirmed) return;
    setUpdatingId(esc.id);
    try {
      const result = await api(`/admin/escalations/${esc.id}/refund`, { method: "POST" });
      if (notify) notify(result.message || "Full refund issued.");
      await loadEscalations(false);
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="saf-wrap">
      <style>{SHARED_SAFETY_STYLES}</style>

      {/* Header */}
      <div className="saf-header">
        <div>
          <div className="saf-kicker">SAFETY REVIEW</div>
          <h1 className="saf-title">Escalations</h1>
          <p className="saf-sub">
            Review sensitive events and keep every support interaction accountable.
          </p>
        </div>

        <button
          type="button"
          className="saf-primary-btn"
          disabled={refreshing}
          onClick={() => loadEscalations(true)}
        >
          <span>↻</span>
          <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
        </button>
      </div>

      {/* 4 Summary Cards */}
      <div className="saf-kpi-grid">
        <div className="saf-kpi-card">
          <span className="saf-kpi-icon">🛡️</span>
          <div>
            <div className="saf-kpi-val">{loading ? "—" : metrics.total}</div>
            <div className="saf-kpi-lbl">Total cases</div>
          </div>
        </div>

        <div className="saf-kpi-card">
          <span className="saf-kpi-icon">⚠️</span>
          <div>
            <div className="saf-kpi-val">{loading ? "—" : metrics.open}</div>
            <div className="saf-kpi-lbl">Open review</div>
          </div>
        </div>

        <div className="saf-kpi-card">
          <span className="saf-kpi-icon">👁️</span>
          <div>
            <div className="saf-kpi-val">{loading ? "—" : metrics.approved}</div>
            <div className="saf-kpi-lbl">Approved</div>
          </div>
        </div>

        <div className="saf-kpi-card">
          <span className="saf-kpi-icon">✓</span>
          <div>
            <div className="saf-kpi-val">{loading ? "—" : metrics.resolved}</div>
            <div className="saf-kpi-lbl">Resolved</div>
          </div>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="saf-pills">
        {[
          { id: "ALL", label: "All" },
          { id: "OPEN", label: "Open" },
          { id: "APPROVED", label: "Approved" },
          { id: "RESOLVED", label: "Resolved" },
        ].map((st) => (
          <button
            key={st.id}
            type="button"
            className={`saf-pill ${filter === st.id ? "active" : "inactive"}`}
            onClick={() => setFilter(st.id)}
          >
            {st.label}
          </button>
        ))}
      </div>

      {/* Escalation Cards */}
      {loading ? (
        <div className="saf-card-main" style={{ textAlign: "center", color: "#8b7ca6", fontSize: "0.85rem" }}>
          Loading safety escalations...
        </div>
      ) : filtered.length === 0 ? (
        <div className="saf-card-main" style={{ textAlign: "center", padding: "2.5rem 1.5rem", color: "#6b5e82" }}>
          <div style={{ fontSize: "1.6rem", marginBottom: "8px" }}>🛡️</div>
          <strong style={{ display: "block", color: "#160c28", fontSize: "0.98rem" }}>
            No escalations in this queue
          </strong>
          <span style={{ fontSize: "0.83rem" }}>
            All flagged conversations and safety alerts for this filter are clear.
          </span>
        </div>
      ) : (
        <div className="saf-esc-grid">
          {filtered.map((esc) => {
            const stMeta = ESC_STATUS_STYLES[esc.status] || {
              label: esc.status || "Open",
              bg: "#ede9fe",
              color: "#5b21b6",
            };
            const isBusy = updatingId === esc.id;

            return (
              <div key={esc.id} className="saf-esc-card">
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                    <span
                      style={{
                        padding: "4px 11px",
                        borderRadius: "999px",
                        fontSize: "0.71rem",
                        fontWeight: 700,
                        background: stMeta.bg,
                        color: stMeta.color,
                      }}
                    >
                      {stMeta.label}
                    </span>
                    <small style={{ fontSize: "0.73rem", color: "#8b7ca6" }}>
                      {formatDateTime(esc.created_at)}
                    </small>
                  </div>

                  <h4 style={{ margin: "0 0 8px", fontSize: "0.96rem", fontWeight: 800, color: "#160c28", lineHeight: 1.4 }}>
                    {esc.summary}
                  </h4>

                  <div style={{ fontSize: "0.78rem", color: "#6b5e82" }}>
                    Student:{" "}
                    <strong style={{ color: "#24074d" }}>
                      {esc.student?.username || "Anonymous"}
                    </strong>
                    {esc.provider?.username && (
                      <>
                        {" "}
                        · Supporter:{" "}
                        <strong style={{ color: "#24074d" }}>{esc.provider.username}</strong>
                      </>
                    )}
                  </div>
                  {esc.context_details && <p style={{ margin: "10px 0 0", color: "#514363", fontSize: ".78rem", whiteSpace: "pre-wrap" }}>{esc.context_details}</p>}
                  {esc.evidence_data && <img src={esc.evidence_data} alt="Complaint evidence" style={{ display: "block", maxWidth: "100%", maxHeight: 260, objectFit: "contain", marginTop: 10, borderRadius: 12, border: "1px solid #e8def6" }} />}
                </div>

                <div style={{ display: "flex", gap: "8px", paddingTop: "10px", borderTop: "1px solid #f2ebfc" }}>
                  {esc.category === "SESSION_COMPLAINT" && esc.session_id && (
                    <button
                      type="button"
                      className="saf-primary-btn"
                      style={{ flex: 1, padding: "9px 16px", fontSize: "0.8rem", background: "#a31938" }}
                      disabled={isBusy}
                      onClick={() => handleComplaintRefund(esc)}
                    >
                      {isBusy ? "Processing..." : "Confirm & issue full refund"}
                    </button>
                  )}
                  <button
                    type="button"
                    className="saf-soft-btn"
                    style={{ flex: 1 }}
                    disabled={isBusy || esc.status === "APPROVED"}
                    onClick={() => handleUpdateStatus(esc, "APPROVED")}
                  >
                    {esc.status === "APPROVED" ? "✓ Approved" : "Approve"}
                  </button>
                  <button
                    type="button"
                    className="saf-primary-btn"
                    style={{ flex: 1, padding: "9px 16px", fontSize: "0.8rem" }}
                    disabled={isBusy || esc.status === "RESOLVED"}
                    onClick={() => handleUpdateStatus(esc, "RESOLVED")}
                  >
                    {esc.status === "RESOLVED" ? "✓ Resolved" : "Resolve case"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AuditLogsTab({ notify }) {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [visibleCount, setVisibleCount] = useState(12);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api("/admin/audit-logs")
      .then((res) => {
        if (active) setLogs(res.logs || []);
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

  useEffect(() => {
    setVisibleCount(12);
  }, [search, sourceFilter]);

  const sourceOptions = useMemo(() => {
    const unique = Array.from(
      new Set(logs.map((l) => l.source_table).filter(Boolean))
    );
    return unique.slice(0, 5);
  }, [logs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs
      .filter((l) => (sourceFilter === "ALL" ? true : l.source_table === sourceFilter))
      .filter((l) => {
        if (!q) return true;
        return (
          (l.event_type || "").toLowerCase().includes(q) ||
          (l.actor_label || "").toLowerCase().includes(q) ||
          (l.source_table || "").toLowerCase().includes(q)
        );
      });
  }, [logs, sourceFilter, search]);

  const visibleLogs = filtered.slice(0, visibleCount);

  return (
    <div className="saf-wrap">
      <style>{SHARED_SAFETY_STYLES}</style>

      {/* Header */}
      <div className="saf-header">
        <div>
          <div className="saf-kicker">SYSTEM HISTORY</div>
          <h1 className="saf-title">Audit logs</h1>
          <p className="saf-sub">
            Trace administrative actions, account changes, and access events.
          </p>
        </div>
      </div>

      {/* Main Directory Card */}
      <div className="saf-card-main">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "18px", flexWrap: "wrap" }}>
          <div className="saf-pills">
            <button
              type="button"
              className={`saf-pill ${sourceFilter === "ALL" ? "active" : "inactive"}`}
              onClick={() => setSourceFilter("ALL")}
            >
              All ({logs.length})
            </button>
            {sourceOptions.map((src) => (
              <button
                key={src}
                type="button"
                className={`saf-pill ${sourceFilter === src ? "active" : "inactive"}`}
                onClick={() => setSourceFilter(src)}
              >
                {src}
              </button>
            ))}
          </div>

          <div className="saf-search-box">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              className="saf-search-input"
              placeholder="Search event, actor, source..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Column Headers */}
        <div className="saf-log-cols saf-log-head">
          <div>EVENT</div>
          <div>ACTOR</div>
          <div>SOURCE</div>
          <div style={{ textAlign: "right" }}>TIME</div>
        </div>

        {/* Log Rows */}
        {loading ? (
          <div style={{ padding: "2rem", textAlign: "center", color: "#8b7ca6", fontSize: "0.85rem" }}>
            Loading system audit trail...
          </div>
        ) : visibleLogs.length === 0 ? (
          <div style={{ padding: "2.25rem 1rem", textAlign: "center", color: "#6b5e82" }}>
            <strong style={{ display: "block", color: "#160c28", fontSize: "0.95rem" }}>
              No matching audit events
            </strong>
            <span style={{ fontSize: "0.82rem" }}>
              Try clearing your search filter or switching source tables.
            </span>
          </div>
        ) : (
          <div>
            {visibleLogs.map((l) => (
              <div key={l.id} className="saf-log-cols saf-log-row">
                <div>
                  <span
                    style={{
                      display: "inline-block",
                      padding: "4px 11px",
                      borderRadius: "999px",
                      background: "#ede9fe",
                      color: "#5b21b6",
                      fontSize: "0.72rem",
                      fontWeight: 700,
                    }}
                  >
                    {l.event_type}
                  </span>
                </div>

                <div style={{ fontWeight: 600, color: "#160c28" }}>
                  {l.actor_label || "System"}
                </div>

                <div>
                  <code className="saf-code-chip">{l.source_table || "system"}</code>
                </div>

                <div style={{ textAlign: "right", fontSize: "0.75rem", color: "#7c6d96" }}>
                  {formatDateTime(l.created_at)}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer Pagination */}
        <div className="saf-footer">
          <span>
            Showing {visibleLogs.length} of {filtered.length} events
          </span>

          {visibleCount < filtered.length ? (
            <button
              type="button"
              className="saf-load-btn"
              onClick={() => setVisibleCount((prev) => prev + 12)}
            >
              Load more
            </button>
          ) : (
            filtered.length > 12 && (
              <button
                type="button"
                className="saf-load-btn"
                onClick={() => setVisibleCount(12)}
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
