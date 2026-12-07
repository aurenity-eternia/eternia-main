import React, { useEffect, useState } from "react";
import { api } from "../../api";

export default function SiteAnalyticsTab({ notify }) {
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    api("/admin/analytics?days=30")
      .then(setAnalytics)
      .catch((err) => notify(err.message));
  }, []);

  if (!analytics) return <div className="adm-card">Loading analytics...</div>;

  return (
    <>
      <div className="adm-page-header">
        <div>
          <div className="adm-kicker">LIVE REPORTING</div>
          <h1>Site analytics</h1>
          <p className="adm-sub">Understand how people discover and use your community.</p>
        </div>
        <button className="adm-btn-primary" onClick={() => notify("Analytics CSV exported")}>
          ⬇ Export
        </button>
      </div>

      <div className="adm-grid-6">
        <div className="adm-mini-card"><span>TOTAL VIEWS</span><h3>{analytics.summary.totalViews}</h3></div>
        <div className="adm-mini-card"><span>UNIQUE VISITORS</span><h3>{analytics.summary.uniqueVisitors}</h3></div>
        <div className="adm-mini-card"><span>SESSIONS</span><h3>{analytics.summary.sessions}</h3></div>
        <div className="adm-mini-card"><span>BOUNCE RATE</span><h3>{analytics.summary.bounceRate}%</h3></div>
        <div className="adm-mini-card"><span>AVG. DURATION</span><h3>{analytics.summary.avgDurationMin}m</h3></div>
        <div className="adm-mini-card"><span>PAGES / SESSION</span><h3>{analytics.summary.pagesPerSession}</h3></div>
      </div>

      <div className="adm-grid-2">
        <div className="adm-card">
          <h3>Top pages</h3>
          {analytics.topPages.map((p) => (
            <div key={p.path} className="adm-hbar-row">
              <span>{p.path}</span>
              <div className="adm-hbar-track">
                <div
                  className="adm-hbar-fill"
                  style={{ width: `${Math.min(100, (p.views / (analytics.summary.totalViews || 1)) * 100)}%` }}
                />
              </div>
              <b>{p.views}</b>
            </div>
          ))}
        </div>

        <div className="adm-card">
          <h3>Day of week traffic</h3>
          <div className="adm-bar-chart">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => {
              const max = Math.max(...analytics.dayOfWeek, 1);
              return (
                <div key={d} className="adm-bar-col">
                  <div
                    className="adm-bar-fill"
                    style={{ height: `${Math.max(15, (analytics.dayOfWeek[i] / max) * 100)}%` }}
                  />
                  <span>{d}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="adm-card">
        <h3>All traffic sources</h3>
        <table className="adm-table">
          <thead>
            <tr>
              <th>SOURCE</th>
              <th>VISITS</th>
              <th>TRAFFIC</th>
            </tr>
          </thead>
          <tbody>
            {analytics.trafficSources.map((s) => (
              <tr key={s.source}>
                <td>{s.source}</td>
                <td>{s.visits}</td>
                <td>{s.share}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}