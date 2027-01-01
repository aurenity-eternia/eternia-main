
import React, { useEffect, useState } from "react";
import { api } from "../../api";

export default function InstitutionsTab({ notify }) {
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showAddModal, setShowAddModal] = useState(false);
  const [instituteMode, setInstituteMode] = useState("NEW");
  const [institutionId, setInstitutionId] = useState("");
  const [institutionName, setInstitutionName] = useState("");
  const [institutionCity, setInstitutionCity] = useState("");
  const [spocName, setSpocName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [customSpocCode, setCustomSpocCode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [assignForm, setAssignForm] = useState({ username: "", role: "SPOC", spocId: "" });
  const [assigningRole, setAssigningRole] = useState(false);

  const [expandedId, setExpandedId] = useState(null);
  const [creditAmount, setCreditAmount] = useState("50");
  const [creditReason, setCreditReason] = useState("");
  const [grantingCredits, setGrantingCredits] = useState(false);

  const [activeOverrides, setActiveOverrides] = useState({});

  async function loadInstitutions() {
    try {
      const res = await api("/admin/institutions");
      const list = Array.isArray(res.institutions)
        ? res.institutions
        : Array.isArray(res)
        ? res
        : [];
      setInstitutions(list);
    } catch (err) {
      if (notify) notify(err.message || "Failed to load institutions.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInstitutions();
  }, []);

  async function handleCreateInstitutionWithSpoc(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api("/admin/spocs", {
        method: "POST",
        body: JSON.stringify({
          instituteMode,
          institutionId: instituteMode === "EXISTING" ? institutionId : null,
          institutionName: instituteMode === "NEW" ? institutionName : "",
          institutionCity: instituteMode === "NEW" ? institutionCity : "",
          spocName,
          username,
          password,
          customSpocCode,
        }),
      });
      if (notify) notify(res.message || "SPOC login created and linked to institution!");
      setInstitutionName("");
      setInstitutionCity("");
      setInstitutionId("");
      setSpocName("");
      setUsername("");
      setPassword("");
      setCustomSpocCode("");
      setShowAddModal(false);
      await loadInstitutions();
    } catch (err) {
      if (notify) notify(err.message || "Failed to create SPOC.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAssignInstitutionRole(e) {
    e.preventDefault();
    setAssigningRole(true);
    try {
      await api("/admin/assign-role", {
        method: "POST",
        body: JSON.stringify(assignForm),
      });
      if (notify) notify("Institution role assigned successfully.");
      setAssignForm({ username: "", role: "SPOC", spocId: "" });
      await loadInstitutions();
    } catch (err) {
      if (notify) notify(err.message || "Failed to assign role.");
    } finally {
      setAssigningRole(false);
    }
  }

  async function handleGrantInstituteCredits(e, inst) {
    e.preventDefault();
    setGrantingCredits(true);
    try {
      const res = await api("/admin/grant-institute-credits", {
        method: "POST",
        body: JSON.stringify({
          instituteId: inst.id,
          amount: Number(creditAmount),
          reason: creditReason,
        }),
      });
      if (notify) notify(res.message || `Credits granted to ${inst.name} students!`);
      setCreditAmount("50");
      setCreditReason("");
      await loadInstitutions();
    } catch (err) {
      if (notify) notify(err.message || "Failed to grant credits.");
    } finally {
      setGrantingCredits(false);
    }
  }

  function getInitials(name) {
    const words = (name || "IN").trim().split(/\s+/);
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    return (name || "IN").slice(0, 2).toUpperCase();
  }

  return (
    <div className="inst-wrap">
      <style>{`
        .inst-wrap { display: flex; flex-direction: column; gap: 18px; padding-bottom: 2.25rem; }
        .inst-header { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; }
        .inst-kicker { font-size: 0.68rem; font-weight: 700; letter-spacing: 0.09em; text-transform: uppercase; color: #8b7ca6; }
        .inst-title { margin: 2px 0 4px; font-size: 2.15rem; font-weight: 800; color: #160c28; letter-spacing: -0.025em; line-height: 1.12; }
        .inst-sub { margin: 0; font-size: 0.88rem; color: #6b5e82; }
        .inst-add-btn { width: auto !important; margin: 0 !important; display: inline-flex; align-items: center; gap: 7px; padding: 11px 20px; border-radius: 999px; border: none; background: linear-gradient(135deg, #3b126e 0%, #24074d 100%); color: #ffffff; font-size: 0.84rem; font-weight: 700; cursor: pointer; }
        .inst-grid { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(0, 0.85fr); gap: 18px; align-items: start; }
        .inst-cards-list { display: flex; flex-direction: column; gap: 14px; }
        .inst-campus-card { background: rgba(255, 255, 255, 0.97); border-radius: 20px; padding: 18px 20px 14px; border: 1.5px solid #e3d5f8; }
        .inst-card-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
        .inst-emblem { width: 38px; height: 38px; border-radius: 50%; background: #24074d; color: #ffffff; font-size: 0.78rem; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .inst-tier-pill { padding: 2px 8px; border-radius: 999px; background: #efe7fb; color: #5b21b6; font-size: 0.62rem; font-weight: 800; text-transform: uppercase; }
        .inst-metrics-right { display: inline-flex; align-items: center; gap: 14px; font-size: 0.76rem; font-weight: 600; color: #5b4d73; }
        .inst-card-bottom { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 14px; padding-top: 12px; border-top: 1px solid #f2ebfc; flex-wrap: wrap; }
        .inst-chip-group { display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .inst-code-chip { width: auto !important; margin: 0 !important; padding: 5px 11px; border-radius: 8px; border: 1px solid #e7ddf7; background: #f5f1fc; color: #3f2d5c; font-family: ui-monospace, monospace; font-size: 0.72rem; font-weight: 700; cursor: pointer; }
        .inst-bulk-chip { width: auto !important; margin: 0 !important; display: inline-flex; align-items: center; gap: 5px; padding: 5px 12px; border-radius: 999px; border: none; background: #24074d; color: #ffffff; font-size: 0.72rem; font-weight: 700; cursor: pointer; }
        .inst-details-chip { width: auto !important; margin: 0 !important; padding: 5px 12px; border-radius: 999px; border: 1px solid #e7ddf7; background: #ffffff; color: #4b3b66; font-size: 0.72rem; font-weight: 600; cursor: pointer; }
        .inst-switch-wrap { display: inline-flex; align-items: center; gap: 8px; font-size: 0.72rem; font-weight: 600; color: #6b5e82; }
        .inst-switch { width: 34px !important; min-width: 34px; height: 19px; padding: 2px !important; margin: 0 !important; border-radius: 999px; border: none; display: inline-flex; align-items: center; cursor: pointer; }
        .inst-switch-knob { width: 15px; height: 15px; border-radius: 50%; background: #ffffff; }
        .inst-drawer { margin-top: 12px; padding: 14px; border-radius: 14px; background: #f8f4fe; border: 1px solid #e8dcf9; display: flex; flex-direction: column; gap: 12px; }
        .inst-drawer-credit-form { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .inst-side-stack { display: flex; flex-direction: column; gap: 16px; }
        .inst-side-card { background: rgba(255, 255, 255, 0.97); border-radius: 22px; padding: 22px; border: 1px solid #ebe2fa; }
        .inst-field { display: flex; flex-direction: column; gap: 5px; margin-bottom: 12px; }
        .inst-label { font-size: 0.7rem; font-weight: 700; color: #6b5e82; }
        .inst-input, .inst-select { width: 100%; padding: 10px 13px; border-radius: 12px; border: 1px solid #e7ddf7; background: #ebe4f5; color: #160c28; font-size: 0.83rem; box-sizing: border-box; }
        .inst-submit-btn { width: 100% !important; margin: 4px 0 0 !important; padding: 11px 18px; border-radius: 999px; border: none; background: linear-gradient(90deg, #3b126e 0%, #24074d 100%); color: #ffffff; font-size: 0.84rem; font-weight: 700; cursor: pointer; }
        .inst-modal-backdrop { position: fixed; inset: 0; background: rgba(22, 12, 40, 0.45); display: flex; align-items: center; justify-content: center; padding: 20px; z-index: 200; }
        .inst-modal-box { width: 100%; max-width: 500px; max-height: 90vh; overflow-y: auto; background: #ffffff; border-radius: 24px; padding: 24px; border: 1px solid #e7ddf7; }
        @media (max-width: 920px) { .inst-grid { grid-template-columns: 1fr; } }
      `}</style>

      <div className="inst-header">
        <div>
          <div className="inst-kicker">INSTITUTION NETWORK</div>
          <h1 className="inst-title">SPOC / Institutions</h1>
          <p className="inst-sub">Manage partner campuses, onboarding access, and community credits.</p>
        </div>
        <button type="button" className="inst-add-btn" onClick={() => setShowAddModal(true)}>
          <span>+</span>
          <span>Add institution</span>
        </button>
      </div>

      <div className="inst-grid">
        <div className="inst-cards-list">
          {loading ? (
            <div className="inst-side-card" style={{ textAlign: "center", color: "#8b7ca6" }}>
              Loading partner institutions...
            </div>
          ) : institutions.length === 0 ? (
            <div className="inst-side-card" style={{ textAlign: "center", color: "#6b5e82" }}>
              No institutions registered yet.
            </div>
          ) : (
            institutions.map((inst) => {
              const linkedSpoc = Array.isArray(inst.spocs) ? inst.spocs[0] : inst.spoc || null;
              const codeToShow =
                linkedSpoc?.spoc_code ||
                inst.spoc_code ||
                inst.code ||
                `${(inst.name || "INST").replace(/[^A-Za-z0-9]/g, "").slice(0, 4).toUpperCase()}2026`;
              const isActive =
                activeOverrides[inst.id] !== undefined
                  ? activeOverrides[inst.id]
                  : inst.is_active !== false;
              const isExpanded = expandedId === inst.id;
              const creditsDisplay = Number(inst.credits ?? inst.total_credits ?? 5000).toLocaleString();

              return (
                <div key={inst.id} className="inst-campus-card">
                  <div className="inst-card-top">
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div className="inst-emblem">{getInitials(inst.name)}</div>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <strong style={{ fontSize: "0.96rem", color: "#160c28" }}>{inst.name}</strong>
                          <span className="inst-tier-pill">{inst.tier || "BASIC"}</span>
                        </div>
                        <small style={{ display: "block", fontSize: "0.73rem", color: "#8b7ca6", marginTop: 2 }}>
                          {inst.city ? `${inst.city} · University` : "University"}
                        </small>
                      </div>
                    </div>

                    <div className="inst-metrics-right">
                      <span>{inst.studentCount ?? 0} students</span>
                      <span>{creditsDisplay} credits</span>
                    </div>
                  </div>

                  <div className="inst-card-bottom">
                    <div className="inst-chip-group">
                      <button
                        type="button"
                        className="inst-code-chip"
                        onClick={() => {
                          navigator.clipboard.writeText(codeToShow);
                          if (notify) notify(`Copied SPOC code: ${codeToShow}`);
                        }}
                      >
                        {codeToShow}
                      </button>
                      <button
                        type="button"
                        className="inst-bulk-chip"
                        onClick={() => setExpandedId(isExpanded ? null : inst.id)}
                      >
                        Bulk IDs
                      </button>
                      <button
                        type="button"
                        className="inst-details-chip"
                        onClick={() => setExpandedId(isExpanded ? null : inst.id)}
                      >
                        {isExpanded ? "Hide" : "Details"}
                      </button>
                    </div>

                    <div className="inst-switch-wrap">
                      <span>{isActive ? "Active" : "Paused"}</span>
                      <button
                        type="button"
                        className="inst-switch"
                        style={{
                          background: isActive ? "#24074d" : "#d8ceea",
                          justifyContent: isActive ? "flex-end" : "flex-start",
                        }}
                        onClick={async () => {
                          const nextActive = !isActive;
                          setActiveOverrides((prev) => ({ ...prev, [inst.id]: nextActive }));
                          try {
                            await api(`/admin/institutions/${inst.id}/status`, {
                              method: "PATCH",
                              body: JSON.stringify({ is_active: nextActive }),
                            });
                            if (notify) notify(`${inst.name} marked ${nextActive ? "Active" : "Paused"}.`);
                          } catch (err) {
                            setActiveOverrides((prev) => ({ ...prev, [inst.id]: isActive }));
                            if (notify) notify(err.message || "Failed to update institution status.");
                          }
                        }}
                      >
                        <span className="inst-switch-knob" />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="inst-drawer">
                      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, fontSize: "0.78rem" }}>
                        <span><strong>Institution UUID:</strong> <code>{String(inst.id)}</code></span>
                        {linkedSpoc ? (
                          <span style={{ color: "#047857", fontWeight: 700 }}>
                            SPOC: {linkedSpoc.name} {linkedSpoc.username ? `(${linkedSpoc.username})` : ""}
                          </span>
                        ) : (
                          <button
                            type="button"
                            style={{ background: "none", border: "none", color: "#4c1d95", fontWeight: 700, textDecoration: "underline", cursor: "pointer", padding: 0, width: "auto" }}
                            onClick={() => {
                              setInstituteMode("EXISTING");
                              setInstitutionId(String(inst.id));
                              setShowAddModal(true);
                            }}
                          >
                            + Assign SPOC Login
                          </button>
                        )}
                      </div>

                      <form className="inst-drawer-credit-form" onSubmit={(e) => handleGrantInstituteCredits(e, inst)}>
                        <input
                          type="number"
                          min="1"
                          className="inst-input"
                          style={{ width: 110, padding: "7px 11px" }}
                          value={creditAmount}
                          onChange={(e) => setCreditAmount(e.target.value)}
                          required
                        />
                        <input
                          type="text"
                          className="inst-input"
                          style={{ flex: 1, minWidth: 160, padding: "7px 11px" }}
                          placeholder="Grant note"
                          value={creditReason}
                          onChange={(e) => setCreditReason(e.target.value)}
                        />
                        <button type="submit" className="inst-bulk-chip" style={{ padding: "8px 14px" }} disabled={grantingCredits}>
                          {grantingCredits ? "Granting..." : `Grant ${Number(creditAmount) || 0} ECC to all (${inst.studentCount ?? 0})`}
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="inst-side-stack">
          <form className="inst-side-card" onSubmit={handleAssignInstitutionRole}>
            <h3 style={{ margin: "0 0 4px", fontSize: "1.02rem", fontWeight: 800, color: "#160c28" }}>
              Assign institution role
            </h3>
            <p style={{ margin: "0 0 16px", fontSize: "0.78rem", color: "#7c6d96" }}>
              Connect an existing SPOC, expert, intern, or therapist to an institution.
            </p>
            <div className="inst-field">
              <label className="inst-label">Member</label>
              <input
                className="inst-input"
                placeholder="Search username..."
                value={assignForm.username}
                onChange={(e) => setAssignForm({ ...assignForm, username: e.target.value })}
                required
              />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
              <div className="inst-field" style={{ marginBottom: 0 }}>
                <label className="inst-label">Role</label>
                <select
                  className="inst-select"
                  value={assignForm.role}
                  onChange={(e) => setAssignForm({ ...assignForm, role: e.target.value })}
                >
                  <option value="SPOC">SPOC</option>
                  <option value="MENTOR">Therapist</option>
                  <option value="PEER_TO_PEER">Intern</option>
                  <option value="BLACKBOX_MENTOR">Expert</option>
                  <option value="USER">Student</option>
                </select>
              </div>
              <div className="inst-field" style={{ marginBottom: 0 }}>
                <label className="inst-label">Institution</label>
                <select
                  className="inst-select"
                  value={assignForm.spocId}
                  onChange={(e) => setAssignForm({ ...assignForm, spocId: e.target.value })}
                  required
                >
                  <option value="">UUID</option>
                  {institutions.map((inst) => (
                    <option key={inst.id} value={inst.id}>{inst.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <button type="submit" className="inst-submit-btn" disabled={assigningRole}>
              {assigningRole ? "Assigning..." : "Assign role"}
            </button>
          </form>

          <div className="inst-side-card">
            <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#160c28" }}>
              {institutions.length} {institutions.length === 1 ? "institution" : "institutions"}
            </div>
            <div style={{ fontSize: "0.75rem", color: "#7c6d96", marginTop: 3 }}>
              Partner campuses in your network
            </div>
          </div>
        </div>
      </div>

      {showAddModal && (
        <div className="inst-modal-backdrop" onClick={() => setShowAddModal(false)}>
          <div className="inst-modal-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 800 }}>Add Institution &amp; SPOC Login</h3>
              <button type="button" onClick={() => setShowAddModal(false)}>✕</button>
            </div>

            <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
              <button type="button" onClick={() => setInstituteMode("NEW")}>+ New Institution</button>
              <button type="button" onClick={() => setInstituteMode("EXISTING")}>Existing ({institutions.length})</button>
            </div>

            <form onSubmit={handleCreateInstitutionWithSpoc}>
              {instituteMode === "EXISTING" ? (
                <div className="inst-field">
                  <label className="inst-label">Select Institution *</label>
                  <select className="inst-select" value={institutionId} onChange={(e) => setInstitutionId(e.target.value)} required>
                    <option value="">-- Choose an Institution --</option>
                    {institutions.map((inst) => (
                      <option key={inst.id} value={inst.id}>{inst.name}</option>
                    ))}
                  </select>
                </div>
              ) : (
                <>
                  <div className="inst-field">
                    <label className="inst-label">Institution Name *</label>
                    <input type="text" className="inst-input" value={institutionName} onChange={(e) => setInstitutionName(e.target.value)} required />
                  </div>
                  <div className="inst-field">
                    <label className="inst-label">City</label>
                    <input type="text" className="inst-input" value={institutionCity} onChange={(e) => setInstitutionCity(e.target.value)} />
                  </div>
                </>
              )}

              <div className="inst-field">
                <label className="inst-label">SPOC Name *</label>
                <input type="text" className="inst-input" value={spocName} onChange={(e) => setSpocName(e.target.value)} required />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div className="inst-field">
                  <label className="inst-label">SPOC Username *</label>
                  <input type="text" className="inst-input" value={username} onChange={(e) => setUsername(e.target.value)} required />
                </div>
                <div className="inst-field">
                  <label className="inst-label">SPOC Password *</label>
                  <input type="password" className="inst-input" value={password} onChange={(e) => setPassword(e.target.value)} required />
                </div>
              </div>
              <div className="inst-field">
                <label className="inst-label">Custom SPOC Code (Optional)</label>
                <input type="text" className="inst-input" value={customSpocCode} onChange={(e) => setCustomSpocCode(e.target.value.toUpperCase())} />
              </div>
              <button type="submit" className="inst-submit-btn" disabled={submitting}>
                {submitting ? "Saving Institution..." : "Save Institution & SPOC Login"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
