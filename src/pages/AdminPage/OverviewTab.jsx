import React, { useEffect, useState } from "react";
import { api } from "../../api";

export default function OverviewTab({ user, onNavigate, notify }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    api("/admin/overview")
      .then(setData)
      .catch((err) => notify(err.message));
  }, []);

  if (!data) return <div className="adm-card">Loading overview...</div>;

  return (
    <>
      <div className="adm-page-header">
        <div>
          <div className="adm-kicker">ADMIN WORKSPACE · OVERVIEW</div>
          <h1>Good morning, {user?.username || "Admin"}.</h1>
          <p className="adm-sub">A calm snapshot of your community, sessions and support activity.</p>
        </div>
        <button className="adm-btn-primary" onClick={() => onNavigate("roles-credits")}>
          ✦ New member
        </button>
      </div>

      <div className="adm-grid-4">
        <div className="adm-kpi-card lavender">
          <span className="adm-kpi-icon">👥</span>
          <h2>{data.stats.totalMembers}</h2>
          <strong>Total members</strong>
          <small>{data.stats.studentsCount} students</small>
        </div>
        <div className="adm-kpi-card lavender">
          <span className="adm-kpi-icon">〰️</span>
          <h2>{data.stats.totalSessions}</h2>
          <strong>Total sessions</strong>
          <small>{data.stats.sessionsThisWeek} this week</small>
        </div>
        <div className="adm-kpi-card lavender">
          <span className="adm-kpi-icon">✦</span>
          <h2>{data.stats.creditsEarned.toLocaleString()}</h2>
          <strong>Credits earned</strong>
          <small>{data.stats.creditsSpent} spent</small>
        </div>
        <div className="adm-kpi-card lavender">
          <span className="adm-kpi-icon">⚡</span>
          <h2>{data.stats.activeToday}</h2>
          <strong>Active today</strong>
          <small>{data.stats.institutionsCount} institutions</small>
        </div>
      </div>

      <div className="adm-grid-3">
        <div className="adm-card">
          <div className="adm-card-head">
            <h3>Community mix</h3>
            <button className="adm-link-btn" onClick={() => onNavigate("members")}>
              View members →
            </button>
          </div>
          <div className="adm-mix-body">
            <div className="adm-mix-total">
              <strong>{data.stats.totalMembers}</strong>
              <span>MEMBERS</span>
            </div>
            <ul className="adm-mix-list">
              <li><span>● Students</span><b>{data.communityMix.students}</b></li>
              <li><span>● Therapists</span><b>{data.communityMix.therapists}</b></li>
              <li><span>● SPOCs</span><b>{data.communityMix.spocs}</b></li>
              <li><span>● Experts</span><b>{data.communityMix.experts}</b></li>
              <li><span>● Other</span><b>{data.communityMix.other}</b></li>
            </ul>
          </div>
        </div>

        <div className="adm-card">
          <div className="adm-card-head">
            <h3>Sessions this month</h3>
            <span className="adm-pill-live">● LIVE</span>
          </div>
          <div className="adm-big-stat">
            <strong>{data.stats.totalSessions}</strong>
            <span>total conversations</span>
          </div>
          <div className="adm-bar-chart">
            {["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].map((m, idx) => {
              const val = data.monthlySessions[idx] || 1;
              const max = Math.max(...data.monthlySessions, 1);
              return (
                <div key={m} className="adm-bar-col">
                  <div className="adm-bar-fill" style={{ height: `${Math.max(18, (val / max) * 100)}%` }} />
                  <span>{m}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="adm-card">
          <div className="adm-card-head">
            <h3>System health</h3>
          </div>
          <div className="adm-health-list">
            <div className="adm-health-row">
              <div>
                <strong>Institutions</strong>
                <small>Operating normally</small>
              </div>
              <b>{data.stats.institutionsCount}</b>
            </div>
            <div className="adm-health-row">
              <div>
                <strong>Signups this week</strong>
                <small>Operating normally</small>
              </div>
              <b>{data.stats.signupsThisWeek}</b>
            </div>
            <div className="adm-health-row">
              <div>
                <strong>Escalations</strong>
                <small>{data.stats.openEscalations === 0 ? "All clear" : "Needs review"}</small>
              </div>
              <b>{data.stats.openEscalations}</b>
            </div>
          </div>
        </div>
      </div>

      <div className="adm-grid-2-1">
        <div className="adm-card">
          <h3>Credit economy</h3>
          <div className="adm-credit-highlight">
            <strong>{data.stats.creditsEarned.toLocaleString()}</strong>
            <span>Total earned</span>
          </div>
          <div className="adm-progress-track">
            <div
              className="adm-progress-fill"
              style={{
                width: `${
                  data.stats.creditsEarned
                    ? Math.min(100, (data.stats.creditsSpent / data.stats.creditsEarned) * 100)
                    : 10
                }%`,
              }}
            />
          </div>
          <div className="adm-progress-labels">
            <span>{data.stats.creditsSpent} spent</span>
            <span>{data.stats.creditsRemaining.toLocaleString()} remaining</span>
          </div>
        </div>

        <div className="adm-card">
          <div className="adm-card-head">
            <h3>Recent sessions</h3>
            <button className="adm-link-btn" onClick={() => onNavigate("sessions")}>
              View all →
            </button>
          </div>
          {data.recentSessions.map((s) => (
            <div key={s.id} className="adm-list-row">
              <span className="adm-badge-tag">{s.session_type}</span>
              <div className="adm-row-main">
                <strong>{s.session_type === "BLACKBOX" ? "BlackBox" : "Peer session"}</strong>
                <small>
                  {s.student?.username || "Anonymous"} ↔ {s.provider?.username || "Unassigned"}
                </small>
              </div>
              <span className="adm-muted-date">{new Date(s.scheduled_at).toLocaleDateString()}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="adm-banner-bottom">
        <div>
          <strong>
            {data.stats.openEscalations === 0
              ? "Your community is calm today"
              : `${data.stats.openEscalations} escalations need review`}
          </strong>
          <small>Review sensitive entries and keep every support interaction accountable.</small>
        </div>
        <button className="adm-btn-soft" onClick={() => onNavigate("escalations")}>
          Review safety
        </button>
      </div>
    </>
  );
}