import { useEffect, useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { useAuth } from "../context/AuthContext";
import ProfileMenu from "../components/ProfileMenu";
import usePersistedDashboardTab from "../hooks/usePersistedDashboardTab";
import { api } from "../api";
import "../style/UserDashboard.css";
import eterniaLogo from "../assets/logo.png";

const TABS = [
  { id: "overview", label: "Overview & QR" },
  { id: "students", label: "Institute Students" },
  { id: "escalations", label: "Support Alerts" },
  { id: "recovery", label: "Account Recovery" },
];
const SPOC_TAB_IDS = new Set(TABS.map((tab) => tab.id));

export default function SpocDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = usePersistedDashboardTab("spoc", user?.id, SPOC_TAB_IDS);
  const [dash, setDash] = useState({
    spoc: null,
    institute: null,
    students: [],
    escalations: [],
    stats: {},
  });
  const [recoveryCodes, setRecoveryCodes] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [issuedCodeBanner, setIssuedCodeBanner] = useState(null);
  const [generatingCode, setGeneratingCode] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const qrWrapperRef = useRef(null);

  function notify(msg) {
    if (!msg) return;
    setToast(msg);
    setTimeout(() => setToast(""), 3800);
  }

  async function loadRecoveryCodes() {
    try {
      const res = await api("/spoc/recovery-codes");
      setRecoveryCodes(Array.isArray(res.codes) ? res.codes : []);
    } catch (err) {
      notify(err.message || "Failed to load recovery codes.");
    }
  }

  async function loadSpocDashboard() {
    try {
      const res = await api("/spoc/dashboard");
      setDash({
        spoc: res.spoc || {},
        institute: res.institute || res.spoc?.institute || {},
        students: Array.isArray(res.students) ? res.students : [],
        escalations: Array.isArray(res.escalations) ? res.escalations : [],
        stats: res.stats || {},
      });
    } catch (err) {
      notify(err.message || "Failed to load SPOC dashboard.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSpocDashboard();
  }, []);

  useEffect(() => {
    if (!loading) loadRecoveryCodes();
  }, [loading]);

  const spocCode = dash.spoc?.spoc_code || "NOT-ASSIGNED";
  const instituteName =
    dash.institute?.name || dash.spoc?.institute?.name || dash.spoc?.name || "Partner Institute";
  const instituteCity = dash.institute?.city || dash.spoc?.institute?.city || "";
  const inviteUrl = `${window.location.origin}/register?spoc=${encodeURIComponent(spocCode)}`;

  function handleCopyLink() {
    navigator.clipboard.writeText(inviteUrl);
    notify("Student QR invite link copied to clipboard!");
  }

  function handleCopyCode() {
    navigator.clipboard.writeText(spocCode);
    notify(`SPOC Code ${spocCode} copied!`);
  }

  function handleDownloadQr() {
    const canvas = qrWrapperRef.current?.querySelector("canvas");
    if (!canvas) return;
    const pngUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = pngUrl;
    link.download = `${spocCode}-Eternia-QR.png`;
    link.click();
    notify("QR code downloaded!");
  }

  async function handleGenerateRecoveryCode(e) {
    e.preventDefault();
    if (!selectedStudentId) {
      notify("Select a student first.");
      return;
    }
    setGeneratingCode(true);
    try {
      const res = await api("/spoc/recovery-codes", {
        method: "POST",
        body: JSON.stringify({ studentId: selectedStudentId, expiresInHours: 24 }),
      });
      setIssuedCodeBanner({
        code: res.recoveryCode,
        ...res.record,
      });
      notify("10-digit recovery code generated. Share it once with the student.");
      await loadRecoveryCodes();
    } catch (err) {
      notify(err.message || "Could not generate recovery code.");
    } finally {
      setGeneratingCode(false);
    }
  }

  async function handleRevokeRecoveryCode(codeId) {
    try {
      await api(`/spoc/recovery-codes/${codeId}/revoke`, { method: "POST" });
      notify("Recovery code revoked.");
      await loadRecoveryCodes();
    } catch (err) {
      notify(err.message || "Could not revoke code.");
    }
  }

  const filteredStudents = (dash.students || []).filter(
    (s) =>
      (s.username || "").toLowerCase().includes(search.toLowerCase()) ||
      (s.public_id || "").toLowerCase().includes(search.toLowerCase())
  );
  const recoveryEligibleStudents = (dash.students || []).filter((student) => {
    const instituteId = dash.institute?.id || dash.spoc?.institute_id;
    return (
      Boolean(instituteId) &&
      student.institute_id === instituteId &&
      (!student.spoc_id || student.spoc_id === dash.spoc?.id)
    );
  });

  return (
    <div className="spoc-shell">
      <style>{`
        .spoc-shell {
          min-height: 100vh;
          background: #f5f2fa;
          color: #160c28;
          padding-bottom: 2.75rem;
        }
        .spoc-topbar-wrap {
          max-width: 1200px;
          margin: 0 auto;
          padding: 16px 24px 6px;
        }
        .spoc-topbar {
          display: flex;
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 10px 22px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(12px);
          border: 1px solid #e7ddf7;
          box-shadow: 0 8px 26px rgba(45, 16, 84, 0.05);
          flex-wrap: wrap;
        }
        .spoc-brand {
          display: flex;
          align-items: center;
          cursor: pointer;
          flex-shrink: 0;
        }
        .spoc-brand img {
          display: block;
          width: auto;
          height: 38px;
          max-width: 140px;
          object-fit: contain;
        }
        .spoc-nav {
          display: flex;
          flex-direction: row;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }
        .spoc-nav-btn {
          width: auto !important;
          margin: 0 !important;
          padding: 8px 18px;
          border-radius: 999px;
          border: none;
          white-space: nowrap;
          cursor: pointer;
          font-size: 0.86rem;
          transition: all 0.16s ease;
        }
        .spoc-nav-btn.active {
          font-weight: 700;
          background: #24074d;
          color: #ffffff;
          box-shadow: 0 4px 12px rgba(36, 7, 77, 0.22);
        }
        .spoc-nav-btn.inactive {
          font-weight: 500;
          background: transparent;
          color: #5b4d73;
        }
        .spoc-nav-btn.inactive:hover {
          background: #f2ebfc;
          color: #24074d;
        }
        .spoc-code-pill {
          width: auto !important;
          margin: 0 !important;
          padding: 7px 14px;
          border-radius: 999px;
          border: 1px solid #e2d6f5;
          background: #efe7fb;
          color: #3b126e;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-weight: 800;
          font-size: 0.8rem;
          cursor: pointer;
          white-space: nowrap;
          transition: background 0.15s ease;
        }
        .spoc-code-pill:hover {
          background: #e4d6f8;
        }
        .spoc-avatar-btn {
          width: 38px !important;
          min-width: 38px;
          height: 38px;
          padding: 0 !important;
          margin: 0 !important;
          border-radius: 50%;
          border: 2px solid #e6dcf6;
          background: #24074d;
          color: #ffffff;
          font-weight: 800;
          font-size: 0.8rem;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(36, 7, 77, 0.18);
        }

        .spoc-container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 16px 24px 0;
        }
        .spoc-section {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }
        .spoc-kicker {
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.09em;
          text-transform: uppercase;
          color: #8b7ca6;
        }
        .spoc-title {
          margin: 3px 0 5px;
          font-size: 2.15rem;
          font-weight: 800;
          color: #160c28;
          letter-spacing: -0.025em;
          line-height: 1.12;
        }
        .spoc-sub {
          margin: 0;
          font-size: 0.88rem;
          color: #6b5e82;
        }

        .spoc-grid-4 {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 16px;
        }
        .spoc-kpi {
          border-radius: 20px;
          padding: 20px;
          border: 1px solid rgba(255, 255, 255, 0.8);
          box-shadow: 0 8px 24px rgba(45, 16, 84, 0.04);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 6px;
        }
        .spoc-kpi.k1 { background: linear-gradient(155deg, #ebe2f8 0%, #e1d4f4 100%); }
        .spoc-kpi.k2 { background: linear-gradient(155deg, #e5d6fa 0%, #d8c2f6 100%); }
        .spoc-kpi.k3 { background: linear-gradient(155deg, #eae0f7 0%, #dfd1f2 100%); }
        .spoc-kpi.k4 { background: linear-gradient(155deg, #efe9f7 0%, #e6def2 100%); }

        .spoc-kpi span {
          font-size: 0.67rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          color: #6b5e82;
        }
        .spoc-kpi h3 {
          margin: 2px 0;
          font-size: 1.48rem;
          font-weight: 800;
          color: #160c28;
          letter-spacing: -0.02em;
        }
        .spoc-kpi small {
          font-size: 0.73rem;
          color: #6b5e82;
        }

        .spoc-grid-2 {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
          align-items: stretch;
        }
        .spoc-card {
          background: rgba(255, 255, 255, 0.97);
          border-radius: 22px;
          padding: 22px 24px;
          border: 1px solid #ebe2fa;
          box-shadow: 0 10px 28px rgba(45, 16, 84, 0.04);
        }
        .spoc-qr-box {
          padding: 14px;
          background: #ffffff;
          border-radius: 18px;
          border: 1.5px solid #dfd3f5;
          display: inline-flex;
          flex-direction: column;
          align-items: center;
          box-shadow: 0 8px 20px rgba(45, 16, 84, 0.05);
        }
        .spoc-btn-primary {
          width: auto !important;
          margin: 0 !important;
          padding: 10px 18px;
          border-radius: 999px;
          border: none;
          background: linear-gradient(135deg, #3b126e 0%, #24074d 100%);
          color: #ffffff;
          font-size: 0.82rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 8px 18px rgba(36, 7, 77, 0.2);
          transition: transform 0.16s ease, box-shadow 0.16s ease;
        }
        .spoc-btn-primary:hover {
          transform: translateY(-1px);
          box-shadow: 0 12px 24px rgba(36, 7, 77, 0.28);
        }
        .spoc-btn-soft {
          width: auto !important;
          margin: 0 !important;
          padding: 10px 18px;
          border-radius: 999px;
          border: 1px solid #dfd3f5;
          background: #f5effd;
          color: #24074d;
          font-size: 0.82rem;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.15s ease;
        }
        .spoc-btn-soft:hover {
          background: #e9defa;
        }
        .spoc-list-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 12px 14px;
          border-radius: 15px;
          background: #faf7ff;
          border: 1px solid #f0e8fc;
          margin-bottom: 9px;
          transition: background 0.15s ease, border-color 0.15s ease;
        }
        .spoc-list-row:hover {
          background: #f4ecfd;
          border-color: #dfd2f7;
        }
        .spoc-list-row:last-child {
          margin-bottom: 0;
        }
        .spoc-init {
          width: 34px;
          height: 34px;
          border-radius: 10px;
          background: #ede9fe;
          color: #4c1d95;
          font-size: 0.74rem;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .spoc-xp-chip {
          padding: 4px 11px;
          border-radius: 999px;
          background: #ede9fe;
          color: #5b21b6;
          font-size: 0.74rem;
          font-weight: 700;
          white-space: nowrap;
        }
        .spoc-badge {
          padding: 4px 11px;
          border-radius: 999px;
          font-size: 0.7rem;
          font-weight: 700;
          white-space: nowrap;
        }
        .spoc-badge.active {
          background: #d1fae5;
          color: #047857;
        }
        .spoc-badge.alert {
          background: #fee2e2;
          color: #b91c1c;
        }
        .spoc-input {
          width: 100%;
          padding: 10px 16px;
          border-radius: 999px;
          border: 1px solid #e7ddf7;
          background: #ebe4f5;
          color: #160c28;
          font-size: 0.84rem;
          outline: none;
          box-sizing: border-box;
        }
        .spoc-input:focus {
          border-color: #6d28d9;
          background: #ffffff;
          box-shadow: 0 0 0 3px rgba(109, 40, 217, 0.09);
        }

        @media (max-width: 960px) {
          .spoc-grid-4 {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .spoc-grid-2 {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 560px) {
          .spoc-grid-4 {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="spoc-topbar-wrap">
        <header className="spoc-topbar">
          <div className="spoc-brand" onClick={() => setActiveTab("overview")}>
            <img src={eterniaLogo} alt="Eternia" />
          </div>

          <nav className="spoc-nav">
            {TABS.map((t) => {
              const isActive = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`spoc-nav-btn ${isActive ? "active" : "inactive"}`}
                >
                  {t.label}
                </button>
              );
            })}
          </nav>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button
              type="button"
              onClick={handleCopyCode}
              title="Click to copy SPOC Institute Code"
              className="spoc-code-pill"
            >
              {spocCode}
            </button>

            <ProfileMenu />
          </div>
        </header>
      </div>

      {toast && <div className="usr-toast">{toast}</div>}

      <main className="spoc-container">
        {loading ? (
          <div className="spoc-card" style={{ textAlign: "center", padding: "3rem" }}>
            <p className="spoc-sub">Loading institute SPOC portal...</p>
          </div>
        ) : (
          <>
            {activeTab === "overview" && (
              <div className="spoc-section">
                <div>
                  <div className="spoc-kicker">
                    INSTITUTE WELLBEING COORDINATOR {instituteCity ? `· ${instituteCity.toUpperCase()}` : ""}
                  </div>
                  <h1 className="spoc-title">{instituteName}</h1>
                  <p className="spoc-sub">
                    Coordinator: <b>{dash.spoc?.name || user?.username}</b> · Share your SPOC Institute Code or QR code below to onboard students.
                  </p>
                </div>

                <div className="spoc-grid-4">
                  <div className="spoc-kpi k1">
                    <span>SPOC INSTITUTE CODE</span>
                    <h3>{spocCode}</h3>
                    <small>Active student invite key</small>
                  </div>
                  <div className="spoc-kpi k2">
                    <span>ENROLLED STUDENTS</span>
                    <h3>{dash.students.length}</h3>
                    <small>Onboarded via this SPOC</small>
                  </div>
                  <div className="spoc-kpi k3">
                    <span>ACTIVE SESSIONS</span>
                    <h3>{dash.stats?.activeSessions ?? 0}</h3>
                    <small>Peer, Expert &amp; BlackBox</small>
                  </div>
                  <div className="spoc-kpi k4">
                    <span>SUPPORT ALERTS</span>
                    <h3>{dash.escalations.length}</h3>
                    <small>Emergency / safety items</small>
                  </div>
                </div>

                <div className="spoc-grid-2">
                  <div
                    className="spoc-card"
                    style={{
                      display: "flex",
                      flexDirection: "row",
                      alignItems: "center",
                      gap: "1.5rem",
                      flexWrap: "wrap",
                    }}
                  >
                    <div ref={qrWrapperRef} className="spoc-qr-box">
                      <QRCodeCanvas
                        value={inviteUrl}
                        size={168}
                        fgColor="#24074d"
                        bgColor="#ffffff"
                        level="H"
                      />
                      <small style={{ marginTop: "8px", fontWeight: 800, color: "#24074d" }}>
                        {spocCode}
                      </small>
                    </div>

                    <div style={{ flex: 1, minWidth: "220px" }}>
                      <span className="spoc-kicker">STUDENT SCAN &amp; JOIN</span>
                      <h3 style={{ margin: "4px 0 8px", fontSize: "1.12rem", fontWeight: 800 }}>
                        Institute Onboarding QR
                      </h3>
                      <p className="spoc-sub" style={{ fontSize: "0.86rem", lineHeight: 1.6, marginBottom: "1rem" }}>
                        1. Student scans this QR code (or opens <b>/register</b> and enters{" "}
                        <b>{spocCode}</b>).
                        <br />
                        2. Student creates their <b>Username</b> &amp; <b>Password</b>.
                        <br />
                        3. Student signs in directly to their Eternia sanctuary.
                      </p>

                      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="spoc-btn-primary"
                          onClick={handleCopyLink}
                        >
                          Copy Invite Link
                        </button>
                        <button
                          type="button"
                          className="spoc-btn-soft"
                          onClick={handleDownloadQr}
                        >
                          Download QR PNG
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="spoc-card">
                    <h3 style={{ margin: "0 0 14px", fontSize: "1.05rem", fontWeight: 800 }}>
                      Recently Joined Students
                    </h3>
                    {dash.students.length === 0 ? (
                      <p className="spoc-sub">
                        No students have registered with <b>{spocCode}</b> yet. Share your QR code or invite link to begin onboarding.
                      </p>
                    ) : (
                      dash.students.slice(0, 5).map((st) => (
                        <div key={st.id} className="spoc-list-row">
                          <div style={{ display: "flex", alignItems: "center", gap: "11px" }}>
                            <span className="spoc-init">
                              {(st.username || "ST").slice(0, 2).toUpperCase()}
                            </span>
                            <div>
                              <strong style={{ display: "block", fontSize: "0.88rem" }}>
                                {st.username}
                              </strong>
                              <small style={{ display: "block", color: "#6b5e82", fontSize: "0.74rem" }}>
                                ID: {st.public_id || "Student"} · Joined{" "}
                                {new Date(st.created_at).toLocaleDateString()}
                              </small>
                            </div>
                          </div>
                          <span className="spoc-xp-chip">{st.xp_points ?? 0} XP</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "students" && (
              <div className="spoc-section">
                <div>
                  <div className="spoc-kicker">{instituteName}</div>
                  <h1 className="spoc-title">Enrolled Students ({filteredStudents.length})</h1>
                </div>

                <div className="spoc-card">
                  <input
                    type="text"
                    className="spoc-input"
                    style={{ maxWidth: "320px", marginBottom: "1.1rem" }}
                    placeholder="Search student username or ID..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />

                  {filteredStudents.length === 0 ? (
                    <p className="spoc-sub">No students found for this institute.</p>
                  ) : (
                    filteredStudents.map((st) => (
                      <div key={st.id} className="spoc-list-row">
                        <div style={{ display: "flex", alignItems: "center", gap: "11px" }}>
                          <span className="spoc-init">
                            {(st.username || "ST").slice(0, 2).toUpperCase()}
                          </span>
                          <div>
                            <strong style={{ display: "block", fontSize: "0.88rem" }}>
                              {st.username}
                            </strong>
                            <small style={{ display: "block", color: "#6b5e82", fontSize: "0.74rem" }}>
                              {st.public_id} · Joined{" "}
                              {new Date(st.created_at).toLocaleDateString()}
                            </small>
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                          <span className="spoc-xp-chip">{st.xp_points ?? 0} XP</span>
                          <span className="spoc-badge active">ACTIVE</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeTab === "escalations" && (
              <div className="spoc-section">
                <div>
                  <div className="spoc-kicker">WELLBEING ESCALATIONS</div>
                  <h1 className="spoc-title">Support &amp; Emergency Alerts</h1>
                </div>

                <div className="spoc-card">
                  {dash.escalations.length === 0 ? (
                    <p className="spoc-sub">
                      No open escalations or emergency alerts from your institute.
                    </p>
                  ) : (
                    dash.escalations.map((item) => (
                      <div key={item.id} className="spoc-list-row">
                        <div>
                          <strong style={{ display: "block", fontSize: "0.88rem" }}>
                            {item.summary || item.category}
                          </strong>
                          <small style={{ display: "block", color: "#6b5e82", fontSize: "0.74rem" }}>
                            {item.context_details} ·{" "}
                            {new Date(item.created_at).toLocaleString()}
                          </small>
                          {item.evidence_text && <p style={{ margin: "7px 0 0", color: "#514363", fontSize: ".78rem", whiteSpace: "pre-wrap" }}>{item.evidence_text}</p>}
                          {item.evidence_data && <img src={item.evidence_data} alt="Complaint evidence" style={{ display: "block", maxWidth: "100%", maxHeight: 220, objectFit: "contain", marginTop: 8, borderRadius: 10 }} />}
                        </div>
                        <span className="spoc-badge alert">{item.status}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeTab === "recovery" && (
              <div className="spoc-section">
                <div>
                  <div className="spoc-kicker">
                    {instituteName} · {spocCode}
                  </div>
                  <h1 className="spoc-title">Account Recovery Codes</h1>
                  <p className="spoc-sub">
                    Generate a single-use 10-digit code bound to your university and SPOC ID when a student forgets their recovery answers.
                  </p>
                </div>

                <form
                  className="spoc-card"
                  onSubmit={handleGenerateRecoveryCode}
                  style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}
                >
                  <select
                    className="spoc-input"
                    style={{ maxWidth: "360px", borderRadius: "14px" }}
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                  >
                    <option value="">Select allocated student...</option>
                    {recoveryEligibleStudents.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.username} ({st.public_id || st.id.slice(0, 8)})
                      </option>
                    ))}
                  </select>
                  <button type="submit" className="spoc-btn-primary" disabled={generatingCode}>
                    {generatingCode ? "Generating..." : "Generate 10-Digit Code"}
                  </button>
                </form>

                {issuedCodeBanner && (
                  <div className="spoc-card" style={{ borderColor: "#6d28d9", background: "#faf5ff" }}>
                    <div className="spoc-kicker">ONE-TIME RECOVERY CODE (SHOWN ONCE)</div>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap", marginTop: "6px" }}>
                      <strong style={{ fontSize: "1.6rem", letterSpacing: "0.14em", fontFamily: "monospace", color: "#24074d" }}>
                        {issuedCodeBanner.code}
                      </strong>
                      <button
                        type="button"
                        className="spoc-btn-soft"
                        onClick={() => {
                          navigator.clipboard.writeText(issuedCodeBanner.code);
                          notify("10-digit code copied!");
                        }}
                      >
                        Copy Code
                      </button>
                    </div>
                    <small style={{ display: "block", marginTop: "8px", color: "#5b4d73" }}>
                      Student: <b>{issuedCodeBanner.student_username}</b> · University Code: <b>{issuedCodeBanner.institute_code}</b> · SPOC: <b>{issuedCodeBanner.spoc_code}</b> · Expires: {new Date(issuedCodeBanner.expires_at).toLocaleString()}
                    </small>
                  </div>
                )}

                <div className="spoc-card">
                  <h3 style={{ margin: "0 0 12px", fontSize: "1.05rem", fontWeight: 800 }}>Issued Recovery Codes</h3>
                  {recoveryCodes.length === 0 ? (
                    <p className="spoc-sub">No 10-digit recovery codes generated yet.</p>
                  ) : (
                    recoveryCodes.map((rc) => (
                      <div key={rc.id} className="spoc-list-row">
                        <div>
                          <strong style={{ fontSize: "0.9rem" }}>
                            {rc.student?.username || "Student"}{" "}
                            <span style={{ fontFamily: "monospace", color: "#4c1d95" }}>{rc.masked_code}</span>
                          </strong>
                          <small style={{ display: "block", color: "#6b5e82", fontSize: "0.74rem" }}>
                            {rc.institute?.code || spocCode} · Created {new Date(rc.created_at).toLocaleString()} · Expires {new Date(rc.expires_at).toLocaleString()}
                          </small>
                        </div>
                        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                          <span className={`spoc-badge ${rc.status === "ACTIVE" ? "active" : "alert"}`}>
                            {rc.status}
                          </span>
                          {rc.status === "ACTIVE" && (
                            <button
                              type="button"
                              className="spoc-btn-soft"
                              style={{ padding: "6px 12px", fontSize: "0.76rem" }}
                              onClick={() => handleRevokeRecoveryCode(rc.id)}
                            >
                              Revoke
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}