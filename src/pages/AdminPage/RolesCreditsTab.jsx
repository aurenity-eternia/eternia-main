import React, { useEffect, useState } from "react";
import { api } from "../../api";

const ROLE_PERMISSIONS = {
  PEER_TO_PEER: {
    label: "Intern",
    summary: "Universal access · Peer sessions · Escalation flagging",
  },
  MENTOR: {
    label: "Therapist",
    summary: "1-on-1 video counseling · Clinical notes · Escalation handling",
  },
  BLACKBOX_MENTOR: {
    label: "BlackBox Expert",
    summary: "Anonymous voice calls · Crisis triage · Priority support",
  },
  SPOC: {
    label: "SPOC",
    summary: "Institution student onboarding · Cohort insights · QR ID issuance",
  },
  ADMIN: {
    label: "Admin",
    summary: "Full workspace administration · Credits, safety & content control",
  },
};

export default function RolesCreditsTab({ notify }) {
  const [referrals, setReferrals] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [staffForm, setStaffForm] = useState({ username: "", password: "", role: "PEER_TO_PEER" });
  const [assignForm, setAssignForm] = useState({ username: "", role: "SPOC", spocId: "" });
  const [creditForm, setCreditForm] = useState({ username: "", amount: 50, reason: "" });
  const [referralAmount, setReferralAmount] = useState(50);
  const [blackboxSettings, setBlackboxSettings] = useState({ price_inr: 10, session_duration_minutes: 20 });
  const [blackboxPrice, setBlackboxPrice] = useState("10");
  const [blackboxDuration, setBlackboxDuration] = useState("20");
  const [blackboxRefundWindow, setBlackboxRefundWindow] = useState("5");
  const [blackboxAvailabilityStart, setBlackboxAvailabilityStart] = useState("09:00");
  const [blackboxAvailabilityEnd, setBlackboxAvailabilityEnd] = useState("21:00");
  const [clinicEnabled, setClinicEnabled] = useState(true);
  const [clinicStart, setClinicStart] = useState("11:00");
  const [clinicEnd, setClinicEnd] = useState("14:00");
  const [clinicSlotDuration, setClinicSlotDuration] = useState("30");
  const [clinicSessionDuration, setClinicSessionDuration] = useState("30");
  const [servicePricing, setServicePricing] = useState({ EXPERT_VIDEO: 10, PEER_CHAT: 5 });
  const [blackboxReferralCodes, setBlackboxReferralCodes] = useState([]);
  const [blackboxReferralPercent, setBlackboxReferralPercent] = useState("10");

  const [creatingStaff, setCreatingStaff] = useState(false);
  const [assigningRole, setAssigningRole] = useState(false);
  const [grantingCredits, setGrantingCredits] = useState(false);
  const [generatingCode, setGeneratingCode] = useState(false);
  const [savingBlackboxPrice, setSavingBlackboxPrice] = useState(false);
  const [savingServiceKey, setSavingServiceKey] = useState("");
  const [generatingBlackboxCode, setGeneratingBlackboxCode] = useState(false);

  async function loadData() {
    try {
      const [refRes, instRes, blackboxSettingsRes, blackboxCodesRes, pricingRes, clinicRes] = await Promise.all([
        api("/admin/referral-codes"),
        api("/admin/institutions"),
        api("/admin/blackbox/settings"),
        api("/admin/blackbox/referral-codes"),
        api("/admin/pricing"),
        api("/admin/thursday-clinic/settings"),
      ]);
      setReferrals(refRes.codes || []);
      setInstitutions(instRes.institutions || []);
      setBlackboxSettings(blackboxSettingsRes.settings || { price_inr: 10 });
      setBlackboxDuration(String(blackboxSettingsRes.settings?.session_duration_minutes ?? 20));
      setBlackboxRefundWindow(String(blackboxSettingsRes.settings?.mentor_early_end_refund_minutes ?? 5));
      setBlackboxPrice(String(blackboxSettingsRes.settings?.price_inr ?? 10));
      setBlackboxAvailabilityStart(String(blackboxSettingsRes.settings?.availability_start || "09:00").slice(0, 5));
      setBlackboxAvailabilityEnd(String(blackboxSettingsRes.settings?.availability_end || "21:00").slice(0, 5));
      setClinicEnabled(clinicRes.settings?.is_enabled !== false);
      setClinicStart(String(clinicRes.settings?.start_time || "11:00").slice(0, 5));
      setClinicEnd(String(clinicRes.settings?.end_time || "14:00").slice(0, 5));
      setClinicSlotDuration(String(clinicRes.settings?.slot_duration_minutes ?? 30));
      setClinicSessionDuration(String(clinicRes.settings?.session_duration_minutes ?? 30));
      setBlackboxReferralCodes(blackboxCodesRes.codes || []);
      setServicePricing((previous) => {
        const next = { ...previous };
        (pricingRes.pricing || []).forEach((item) => {
          if (item.service_key === "EXPERT_VIDEO" || item.service_key === "PEER_CHAT") {
            next[item.service_key] = Number(item.price_eternian ?? next[item.service_key]);
          }
        });
        return next;
      });
    } catch (err) {
      if (notify) notify(err.message);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleCreateStaff(e) {
    e.preventDefault();
    setCreatingStaff(true);
    try {
      await api("/admin/staff", { method: "POST", body: JSON.stringify(staffForm) });
      if (notify) notify("Staff member created");
      setStaffForm({ username: "", password: "", role: "PEER_TO_PEER" });
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setCreatingStaff(false);
    }
  }

  async function handleAssignRole(e) {
    e.preventDefault();
    setAssigningRole(true);
    try {
      await api("/admin/assign-role", { method: "POST", body: JSON.stringify(assignForm) });
      if (notify) notify("Role updated");
      setAssignForm({ username: "", role: "SPOC", spocId: "" });
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setAssigningRole(false);
    }
  }

  async function handleGrantCredits(e) {
    e.preventDefault();
    setGrantingCredits(true);
    try {
      const res = await api("/admin/grant-credits", {
        method: "POST",
        body: JSON.stringify(creditForm),
      });
      if (notify) notify(res.message || "Credits granted successfully");
      setCreditForm({ username: "", amount: 50, reason: "" });
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setGrantingCredits(false);
    }
  }

  async function handleGenerateReferral(e) {
    if (e) e.preventDefault();
    const numericAmount = Number(referralAmount);
    if (Number.isNaN(numericAmount) || numericAmount < 0) {
      if (notify) notify("Please enter a valid referral amount.");
      return;
    }

    setGeneratingCode(true);
    try {
      const res = await api("/admin/referral-codes", {
        method: "POST",
        body: JSON.stringify({ amount: numericAmount }),
      });
      await loadData();
      if (notify) notify(res.message || `New referral code generated (${numericAmount} ETN)`);
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setGeneratingCode(false);
    }
  }

  async function handleSaveBlackboxPrice(e) {
    e.preventDefault();
    const price = Number(blackboxPrice);
    if (!Number.isFinite(price) || price < 0) {
      if (notify) notify("Please enter a valid BlackBox price in INR.");
      return;
    }

    setSavingBlackboxPrice(true);
    try {
      const res = await api("/admin/blackbox/settings", {
        method: "PATCH",
        body: JSON.stringify({ price_inr: price }),
      });
      setBlackboxSettings(res.settings || { price_inr: price });
      if (notify) notify(res.message || "BlackBox price updated.");
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setSavingBlackboxPrice(false);
    }
  }

  async function handleSaveBlackboxAvailability(e) {
    e.preventDefault();
    if (!blackboxAvailabilityStart || !blackboxAvailabilityEnd || blackboxAvailabilityStart === blackboxAvailabilityEnd) {
      if (notify) notify("Choose different start and end times.");
      return;
    }
    setSavingBlackboxPrice(true);
    try {
      const res = await api("/admin/blackbox/settings", {
        method: "PATCH",
        body: JSON.stringify({
          availability_start: blackboxAvailabilityStart,
          availability_end: blackboxAvailabilityEnd,
        }),
      });
      setBlackboxSettings((current) => ({ ...current, ...(res.settings || {}) }));
      if (notify) notify("BlackBox mentor availability updated.");
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setSavingBlackboxPrice(false);
    }
  }

  async function handleSaveBlackboxDuration(e) {
    e.preventDefault();
    const duration = Number(blackboxDuration);
    if (!Number.isInteger(duration) || duration < 5 || duration > 180) {
      if (notify) notify("BlackBox session length must be between 5 and 180 minutes.");
      return;
    }
    setSavingBlackboxPrice(true);
    try {
      const res = await api("/admin/blackbox/settings", { method: "PATCH", body: JSON.stringify({ session_duration_minutes: duration }) });
      setBlackboxSettings((current) => ({ ...current, ...(res.settings || {}) }));
      if (notify) notify("BlackBox session length updated.");
    } catch (err) { if (notify) notify(err.message); }
    finally { setSavingBlackboxPrice(false); }
  }

  async function handleSaveBlackboxRefundWindow(e) {
    e.preventDefault();
    const minutes = Number(blackboxRefundWindow);
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 30) {
      if (notify) notify("Early-end refund window must be between 1 and 30 minutes.");
      return;
    }
    setSavingBlackboxPrice(true);
    try {
      const res = await api("/admin/blackbox/settings", { method: "PATCH", body: JSON.stringify({ mentor_early_end_refund_minutes: minutes }) });
      setBlackboxSettings((current) => ({ ...current, ...(res.settings || {}) }));
      if (notify) notify("BlackBox early-end refund window updated.");
    } catch (err) { if (notify) notify(err.message); }
    finally { setSavingBlackboxPrice(false); }
  }

  async function handleSaveThursdayClinic(e) {
    e.preventDefault();
    setSavingBlackboxPrice(true);
    try {
      const res = await api("/admin/thursday-clinic/settings", {
        method: "PATCH",
        body: JSON.stringify({
          is_enabled: clinicEnabled,
          start_time: clinicStart,
          end_time: clinicEnd,
          slot_duration_minutes: Number(clinicSlotDuration),
          session_duration_minutes: Number(clinicSessionDuration),
        }),
      });
      if (notify) notify(res.message || "Thursday Clinic settings updated.");
    } catch (err) { if (notify) notify(err.message); }
    finally { setSavingBlackboxPrice(false); }
  }

  async function handleSaveServicePrice(e, serviceKey) {
    e.preventDefault();
    const price = Number(servicePricing[serviceKey]);
    if (!Number.isFinite(price) || price < 0 || price > 100000) {
      if (notify) notify("Enter a price between 0 and 100000 ETN.");
      return;
    }

    setSavingServiceKey(serviceKey);
    try {
      const res = await api(`/admin/pricing/${serviceKey}`, {
        method: "PATCH",
        body: JSON.stringify({ price_eternian: price }),
      });
      setServicePricing((current) => ({ ...current, [serviceKey]: Number(res.service.price_eternian) }));
      if (notify) notify(`${serviceKey === "EXPERT_VIDEO" ? "Expert" : "Peer"} price updated.`);
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setSavingServiceKey("");
    }
  }

  async function handleGenerateBlackboxCode(e) {
    e.preventDefault();
    const discountPercent = Number(blackboxReferralPercent);
    if (!Number.isFinite(discountPercent) || discountPercent <= 0 || discountPercent > 100) {
      if (notify) notify("Enter a discount greater than 0% and no more than 100%.");
      return;
    }

    setGeneratingBlackboxCode(true);
    try {
      const res = await api("/admin/blackbox/referral-codes", {
        method: "POST",
        body: JSON.stringify({ discount_percent: discountPercent }),
      });
      await loadData();
      if (notify) notify(res.message || "BlackBox referral code created.");
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setGeneratingBlackboxCode(false);
    }
  }

  function handleCopyCode(code) {
    navigator.clipboard.writeText(code);
    if (notify) notify(`Copied ${code}`);
  }

  const activePerm = ROLE_PERMISSIONS[staffForm.role] || ROLE_PERMISSIONS.PEER_TO_PEER;

  return (
    <div className="rc-wrap">
      <style>{`
        .rc-wrap {
          display: flex;
          flex-direction: column;
          gap: 18px;
          padding-bottom: 2.25rem;
        }
        .rc-header {
          margin-bottom: 2px;
        }
        .rc-kicker {
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.09em;
          text-transform: uppercase;
          color: #8b7ca6;
        }
        .rc-title {
          margin: 2px 0 4px;
          font-size: 2.15rem;
          font-weight: 800;
          color: #160c28;
          letter-spacing: -0.025em;
          line-height: 1.12;
        }
        .rc-sub {
          margin: 0;
          font-size: 0.88rem;
          color: #6b5e82;
        }

        /* 2-Column Asymmetric Layout */
        .rc-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.35fr) minmax(0, 0.95fr);
          gap: 18px;
          align-items: start;
        }
        .rc-col-stack {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }
        .rc-card {
          background: rgba(255, 255, 255, 0.96);
          border-radius: 22px;
          padding: 22px 24px;
          border: 1px solid #ebe2fa;
          box-shadow: 0 10px 28px rgba(45, 16, 84, 0.04);
        }
        .rc-card-title {
          margin: 0 0 3px;
          font-size: 1.02rem;
          font-weight: 800;
          color: #160c28;
        }
        .rc-card-desc {
          margin: 0 0 16px;
          font-size: 0.78rem;
          color: #7c6d96;
        }
        .rc-form-grid-2 {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
          margin-bottom: 12px;
        }
        .rc-field {
          display: flex;
          flex-direction: column;
          gap: 5px;
          margin-bottom: 12px;
        }
        .rc-form-grid-2 .rc-field {
          margin-bottom: 0;
        }
        .rc-label {
          font-size: 0.7rem;
          font-weight: 700;
          color: #6b5e82;
        }
        .rc-input,
        .rc-select {
          width: 100%;
          padding: 10px 14px;
          border-radius: 12px;
          border: 1px solid #e7ddf7;
          background: #ebe4f5;
          color: #160c28;
          font-size: 0.84rem;
          font-weight: 500;
          outline: none;
          box-sizing: border-box;
          transition: border-color 0.16s ease, background 0.16s ease, box-shadow 0.16s ease;
        }
        .rc-input::placeholder {
          color: #8b7ca6;
        }
        .rc-input:focus,
        .rc-select:focus {
          border-color: #6d28d9;
          background: #ffffff;
          box-shadow: 0 0 0 3px rgba(109, 40, 217, 0.1);
        }

        /* Role Permissions Strip */
        .rc-perm-strip {
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 10px 14px;
          border-radius: 12px;
          background: #e6ddf3;
          color: #3f2d5c;
          font-size: 0.75rem;
          margin-bottom: 14px;
        }
        .rc-perm-dot {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          border: 1.5px solid #5b21b6;
          flex-shrink: 0;
        }

        /* Primary Submit Pill */
        .rc-submit-btn {
          width: 100% !important;
          margin: 0 !important;
          padding: 11px 18px;
          border-radius: 999px;
          border: none;
          background: linear-gradient(90deg, #3b126e 0%, #24074d 100%);
          color: #ffffff;
          font-size: 0.84rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 8px 18px rgba(36, 7, 77, 0.2);
          transition: transform 0.16s ease, box-shadow 0.16s ease;
        }
        .rc-submit-btn:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 12px 24px rgba(36, 7, 77, 0.28);
        }
        .rc-submit-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        /* Bulk Temporary IDs Banner */
        .rc-bulk-banner {
          background: rgba(255, 255, 255, 0.96);
          border-radius: 20px;
          padding: 16px 22px;
          border: 1px solid #ebe2fa;
          box-shadow: 0 8px 24px rgba(45, 16, 84, 0.04);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          flex-wrap: wrap;
        }
        .rc-bulk-icon {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          background: #efe7fb;
          color: #4c1d95;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .rc-bulk-btn {
          width: auto !important;
          margin: 0 !important;
          padding: 8px 16px;
          border-radius: 999px;
          border: 1px solid #e4d8f8;
          background: #efe7fb;
          color: #24074d;
          font-size: 0.78rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          transition: background 0.16s ease, color 0.16s ease;
        }
        .rc-bulk-btn:hover {
          background: #24074d;
          color: #ffffff;
        }

        /* Institutions List */
        .rc-inst-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }
        .rc-inst-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 12px 14px;
          border-radius: 14px;
          border: 1px solid #f2ebfc;
          background: #fcfaff;
          margin-bottom: 8px;
          transition: border-color 0.15s ease, background 0.15s ease;
        }
        .rc-inst-row:hover {
          background: #f6f0fd;
          border-color: #dfd2f7;
        }
        .rc-inst-row:last-child {
          margin-bottom: 0;
        }
        .rc-inst-icon {
          width: 30px;
          height: 30px;
          border-radius: 9px;
          background: #eee6fb;
          color: #4c1d95;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 0.85rem;
          flex-shrink: 0;
        }

        /* Referral Codes */
        .rc-ref-form {
          display: flex;
          align-items: flex-end;
          gap: 10px;
          margin-bottom: 14px;
        }
        .rc-gen-pill-btn {
          width: auto !important;
          margin: 0 !important;
          padding: 10px 18px;
          border-radius: 999px;
          border: none;
          background: linear-gradient(90deg, #3b126e 0%, #24074d 100%);
          color: #ffffff;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          box-shadow: 0 6px 14px rgba(36, 7, 77, 0.18);
        }
        .rc-gen-pill-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }
        .rc-code-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 10px 14px;
          border-radius: 12px;
          background: #f7f4fc;
          border: 1px solid #ece3fa;
          margin-bottom: 8px;
        }
        .rc-code-row:last-child {
          margin-bottom: 0;
        }
        .rc-code-text {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 0.8rem;
          font-weight: 700;
          color: #2b0d52;
          letter-spacing: 0.03em;
          cursor: pointer;
        }
        .rc-code-text:hover {
          text-decoration: underline;
        }
        .rc-amt-pill {
          padding: 3px 9px;
          border-radius: 999px;
          background: #fef3c7;
          color: #92400e;
          font-size: 0.7rem;
          font-weight: 800;
        }
        .rc-code-pill {
          padding: 3px 10px;
          border-radius: 999px;
          font-size: 0.7rem;
          font-weight: 700;
        }

        @media (max-width: 920px) {
          .rc-grid {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 560px) {
          .rc-form-grid-2 {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {/* PAGE HEADER */}
      <div className="rc-header">
        <div className="rc-kicker">PEOPLE ADMINISTRATION</div>
        <h1 className="rc-title">Roles &amp; credits</h1>
        <p className="rc-sub">
          Create staff access, assign permissions, and manage community credits.
        </p>
      </div>

      {/* 2-COLUMN ASYMMETRIC GRID */}
      <div className="rc-grid">
        {/* LEFT COLUMN */}
        <div className="rc-col-stack">
          {/* Add Staff Member Card */}
          <form className="rc-card" onSubmit={handleCreateStaff}>
            <h3 className="rc-card-title">Add staff member</h3>
            <p className="rc-card-desc">
              Create a staff account for your community. Students are onboarded through institution codes.
            </p>

            <div className="rc-form-grid-2">
              <div className="rc-field">
                <label className="rc-label">Username</label>
                <input
                  className="rc-input"
                  placeholder="e.g. dr_sharma"
                  value={staffForm.username}
                  onChange={(e) => setStaffForm({ ...staffForm, username: e.target.value })}
                  required
                />
              </div>

              <div className="rc-field">
                <label className="rc-label">Password</label>
                <input
                  type="password"
                  className="rc-input"
                  placeholder="Minimum 6 characters"
                  value={staffForm.password}
                  onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="rc-field">
              <label className="rc-label">Role</label>
              <select
                className="rc-select"
                value={staffForm.role}
                onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
              >
                <option value="PEER_TO_PEER">Intern (Peer Support)</option>
                <option value="MENTOR">Therapist</option>
                <option value="BLACKBOX_MENTOR">BlackBox Expert</option>
                <option value="SPOC">SPOC</option>
                <option value="ADMIN">Admin</option>
              </select>
            </div>

            <div className="rc-perm-strip">
              <span className="rc-perm-dot" />
              <span>
                <strong style={{ color: "#160c28" }}>{activePerm.label}</strong>{" "}
                {activePerm.summary}
              </span>
            </div>

            <button type="submit" className="rc-submit-btn" disabled={creatingStaff}>
              {creatingStaff ? "Creating member..." : "+ Create member"}
            </button>
          </form>

          {/* Bulk Temporary IDs Callout */}
          <div className="rc-bulk-banner">
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <span className="rc-bulk-icon">🔑</span>
              <div>
                <strong style={{ display: "block", fontSize: "0.9rem", color: "#160c28" }}>
                  Bulk temporary IDs
                </strong>
                <small style={{ display: "block", fontSize: "0.75rem", color: "#7c6d96" }}>
                  Generate credential pools for student onboarding. SPOCs can turn these into individual QR codes.
                </small>
              </div>
            </div>
            <button
              type="button"
              className="rc-bulk-btn"
              onClick={() =>
                notify && notify("Open SPOC / Institutions to generate bulk student credential pools.")
              }
            >
              + Create IDs
            </button>
          </div>

          {/* Members by Institution */}
          <div className="rc-card">
            <div className="rc-inst-head">
              <h3 className="rc-card-title" style={{ margin: 0 }}>
                Members by institution
              </h3>
              <span style={{ fontSize: "0.74rem", fontWeight: 700, color: "#8b7ca6" }}>
                {institutions.length} {institutions.length === 1 ? "institution" : "institutions"}
              </span>
            </div>

            {institutions.length === 0 ? (
              <p className="rc-card-desc" style={{ margin: "12px 0 0" }}>
                No institutions registered yet.
              </p>
            ) : (
              <div>
                {institutions.map((inst) => (
                  <div key={inst.id} className="rc-inst-row">
                    <div style={{ display: "flex", alignItems: "center", gap: "11px" }}>
                      <span className="rc-inst-icon">🏛️</span>
                      <strong style={{ fontSize: "0.84rem", color: "#160c28" }}>
                        {inst.name}
                      </strong>
                    </div>
                    <div style={{ display: "inline-flex", alignItems: "center", gap: "12px" }}>
                      <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#5b4d73" }}>
                        {inst.studentCount ?? 0}
                      </span>
                      <span style={{ color: "#8b7ca6", fontSize: "0.85rem" }}>→</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="rc-col-stack">
          {/* Assign Role Card */}
          <form className="rc-card" onSubmit={handleAssignRole}>
            <h3 className="rc-card-title">Assign role</h3>
            <p className="rc-card-desc">
              Find an existing member and update their community role.
            </p>

            <div className="rc-field">
              <label className="rc-label">Member</label>
              <input
                className="rc-input"
                placeholder="Search username..."
                value={assignForm.username}
                onChange={(e) => setAssignForm({ ...assignForm, username: e.target.value })}
                required
              />
            </div>

            <div className="rc-form-grid-2" style={{ marginBottom: "14px" }}>
              <div className="rc-field">
                <label className="rc-label">Role</label>
                <select
                  className="rc-select"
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

              <div className="rc-field">
                <label className="rc-label">Institution</label>
                <select
                  className="rc-select"
                  value={assignForm.spocId}
                  onChange={(e) => setAssignForm({ ...assignForm, spocId: e.target.value })}
                >
                  <option value="">Optional</option>
                  {institutions.map((inst) => (
                    <option key={inst.id} value={inst.id}>
                      {inst.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button type="submit" className="rc-submit-btn" disabled={assigningRole}>
              {assigningRole ? "Updating..." : "Assign role"}
            </button>
          </form>

          {/* Grant Credits Card */}
          <form className="rc-card" onSubmit={handleGrantCredits}>
            <h3 className="rc-card-title">Grant credits</h3>
            <p className="rc-card-desc">
              Add Eternian Money (ETN) to a member account.
            </p>

            <div className="rc-field">
              <label className="rc-label">Username</label>
              <input
                className="rc-input"
                placeholder="Username"
                value={creditForm.username}
                onChange={(e) => setCreditForm({ ...creditForm, username: e.target.value })}
                required
              />
            </div>

            <div className="rc-form-grid-2" style={{ marginBottom: "14px" }}>
              <div className="rc-field">
                <label className="rc-label">Credits</label>
                <input
                  type="number"
                  className="rc-input"
                  value={creditForm.amount}
                  onChange={(e) => setCreditForm({ ...creditForm, amount: e.target.value })}
                  required
                />
              </div>

              <div className="rc-field">
                <label className="rc-label">Note</label>
                <input
                  className="rc-input"
                  placeholder="Reason"
                  value={creditForm.reason}
                  onChange={(e) => setCreditForm({ ...creditForm, reason: e.target.value })}
                />
              </div>
            </div>

            <button type="submit" className="rc-submit-btn" disabled={grantingCredits}>
              {grantingCredits ? "Granting..." : "Grant credits"}
            </button>
          </form>

          <div className="rc-card">
            <h3 className="rc-card-title">Service pricing</h3>
            <p className="rc-card-desc">
              Set Expert Connect and Peer Connect prices in ETN. Individual accounts pay the same amount in INR through Razorpay.
            </p>

            {[
              { key: "EXPERT_VIDEO", label: "Expert Connect" },
              { key: "PEER_CHAT", label: "Peer Connect" },
            ].map(({ key, label }) => (
              <form
                key={key}
                className="rc-ref-form"
                onSubmit={(e) => handleSaveServicePrice(e, key)}
                style={{ marginTop: "12px" }}
              >
                <div className="rc-field" style={{ flex: 1, marginBottom: 0 }}>
                  <label className="rc-label" htmlFor={`${key}-price`}>{label} price (ETN)</label>
                  <input
                    id={`${key}-price`}
                    type="number"
                    min="0"
                    max="100000"
                    step="0.01"
                    className="rc-input"
                    value={servicePricing[key]}
                    onChange={(e) => setServicePricing((current) => ({ ...current, [key]: e.target.value }))}
                    required
                  />
                </div>
                <button type="submit" className="rc-gen-pill-btn" disabled={savingServiceKey === key}>
                  {savingServiceKey === key ? "Saving..." : "Save price"}
                </button>
              </form>
            ))}

            <hr style={{ border: 0, borderTop: "1px solid #eee6f8", margin: "18px 0" }} />
            <h3 className="rc-card-title">BlackBox payments</h3>
            <p className="rc-card-desc">
              Set the per-session price in INR. Individual accounts pay through Razorpay; SPOC accounts pay the matching ETN amount from their wallet.
            </p>

            <form className="rc-ref-form" onSubmit={handleSaveBlackboxPrice}>
              <div className="rc-field" style={{ flex: 1, marginBottom: 0 }}>
                <label className="rc-label" htmlFor="blackbox-price">Session price (INR)</label>
                <input
                  id="blackbox-price"
                  type="number"
                  min="0"
                  step="0.01"
                  className="rc-input"
                  value={blackboxPrice}
                  onChange={(e) => setBlackboxPrice(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="rc-gen-pill-btn" disabled={savingBlackboxPrice}>
                {savingBlackboxPrice ? "Saving..." : "Save price"}
              </button>
            </form>
            <p style={{ fontSize: "0.78rem", color: "#6b5e82", margin: "10px 0 0" }}>
              Current price: ₹{Number(blackboxSettings.price_inr || 0).toFixed(2)}
            </p>

            <hr style={{ border: 0, borderTop: "1px solid #eee6f8", margin: "18px 0" }} />
            <hr style={{ border: 0, borderTop: "1px solid #eee6f8", margin: "18px 0" }} />
            <form className="rc-ref-form" onSubmit={handleSaveBlackboxDuration} style={{ marginTop: 14 }}>
              <div className="rc-field" style={{ flex: 1, marginBottom: 0 }}>
                <label className="rc-label" htmlFor="blackbox-session-duration">Session length (minutes)</label>
                <input id="blackbox-session-duration" type="number" min="5" max="180" step="1" className="rc-input" value={blackboxDuration} onChange={(e) => setBlackboxDuration(e.target.value)} required />
              </div>
              <button type="submit" className="rc-gen-pill-btn" disabled={savingBlackboxPrice}>{savingBlackboxPrice ? "Saving..." : "Save duration"}</button>
            </form>
            <form className="rc-ref-form" onSubmit={handleSaveBlackboxRefundWindow} style={{ marginTop: 12 }}>
              <div className="rc-field" style={{ flex: 1, marginBottom: 0 }}>
                <label className="rc-label" htmlFor="blackbox-refund-window">Full refund if mentor ends within (minutes)</label>
                <input id="blackbox-refund-window" type="number" min="1" max="30" step="1" className="rc-input" value={blackboxRefundWindow} onChange={(e) => setBlackboxRefundWindow(e.target.value)} required />
              </div>
              <button type="submit" className="rc-gen-pill-btn" disabled={savingBlackboxPrice}>{savingBlackboxPrice ? "Saving..." : "Save refund window"}</button>
            </form>
            <p className="rc-card-desc" style={{ marginTop: 8 }}>Ending a BlackBox call during this window refunds 100%. Ending it after the window does not qualify for an automatic refund. Admins can still issue a complaint refund after review.</p>
            <h4 className="rc-card-title">BlackBox mentor availability</h4>
            <p className="rc-card-desc">Users can request a mentor only inside this daily time window. Times use India Standard Time (IST).</p>
            <form className="rc-ref-form" onSubmit={handleSaveBlackboxAvailability}>
              <div className="rc-field" style={{ flex: 1, marginBottom: 0 }}>
                <label className="rc-label" htmlFor="blackbox-availability-start">Available from (IST)</label>
                <input
                  id="blackbox-availability-start"
                  type="time"
                  className="rc-input"
                  value={blackboxAvailabilityStart}
                  onChange={(e) => setBlackboxAvailabilityStart(e.target.value)}
                  required
                />
              </div>
              <div className="rc-field" style={{ flex: 1, marginBottom: 0 }}>
                <label className="rc-label" htmlFor="blackbox-availability-end">Available until (IST)</label>
                <input
                  id="blackbox-availability-end"
                  type="time"
                  className="rc-input"
                  value={blackboxAvailabilityEnd}
                  onChange={(e) => setBlackboxAvailabilityEnd(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="rc-gen-pill-btn" disabled={savingBlackboxPrice}>
                {savingBlackboxPrice ? "Saving..." : "Save hours"}
              </button>
            </form>

            <hr style={{ border: 0, borderTop: "1px solid #eee6f8", margin: "22px 0 16px" }} />
            <h3 className="rc-card-title">Thursday Clinic</h3>
            <p className="rc-card-desc">Free clinic bookings run every Thursday in IST. Experts publish participant slots inside this window; each slot is first come, first served and waits for expert confirmation.</p>
            <form onSubmit={handleSaveThursdayClinic} style={{ display: "grid", gap: 12, marginTop: 12 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 9, color: "#3f2d5c", fontWeight: 700 }}>
                <input type="checkbox" checked={clinicEnabled} onChange={(e) => setClinicEnabled(e.target.checked)} />
                Clinic bookings enabled
              </label>
              <div className="rc-ref-form">
                <div className="rc-field" style={{ flex: 1, marginBottom: 0 }}>
                  <label className="rc-label" htmlFor="clinic-start">Thursday opens (IST)</label>
                  <input id="clinic-start" type="time" className="rc-input" value={clinicStart} onChange={(e) => setClinicStart(e.target.value)} required />
                </div>
                <div className="rc-field" style={{ flex: 1, marginBottom: 0 }}>
                  <label className="rc-label" htmlFor="clinic-end">Thursday closes (IST)</label>
                  <input id="clinic-end" type="time" className="rc-input" value={clinicEnd} onChange={(e) => setClinicEnd(e.target.value)} required />
                </div>
              </div>
              <div className="rc-ref-form">
                <div className="rc-field" style={{ flex: 1, marginBottom: 0 }}>
                  <label className="rc-label" htmlFor="clinic-slot-duration">Participant slot length (minutes)</label>
                  <input id="clinic-slot-duration" type="number" min="10" max="180" className="rc-input" value={clinicSlotDuration} onChange={(e) => setClinicSlotDuration(e.target.value)} required />
                </div>
                <div className="rc-field" style={{ flex: 1, marginBottom: 0 }}>
                  <label className="rc-label" htmlFor="clinic-session-duration">Session length (minutes)</label>
                  <input id="clinic-session-duration" type="number" min="10" max="180" className="rc-input" value={clinicSessionDuration} onChange={(e) => setClinicSessionDuration(e.target.value)} required />
                </div>
              </div>
              <button type="submit" className="rc-gen-pill-btn" disabled={savingBlackboxPrice}>{savingBlackboxPrice ? "Saving..." : "Save Thursday Clinic settings"}</button>
            </form>

            <hr style={{ border: 0, borderTop: "1px solid #eee6f8", margin: "18px 0" }} />
            <h4 className="rc-card-title">BlackBox referral discounts</h4>
            <p className="rc-card-desc">
              Generate single-use codes and choose the percentage discount each code gives.
            </p>
            <form className="rc-ref-form" onSubmit={handleGenerateBlackboxCode}>
              <div className="rc-field" style={{ flex: 1, marginBottom: 0 }}>
                <label className="rc-label" htmlFor="blackbox-discount">Discount (%)</label>
                <input
                  id="blackbox-discount"
                  type="number"
                  min="0.01"
                  max="100"
                  step="0.01"
                  className="rc-input"
                  value={blackboxReferralPercent}
                  onChange={(e) => setBlackboxReferralPercent(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="rc-gen-pill-btn" disabled={generatingBlackboxCode}>
                {generatingBlackboxCode ? "Generating..." : "Generate code"}
              </button>
            </form>

            {blackboxReferralCodes.length === 0 ? (
              <p style={{ fontSize: "0.8rem", color: "#8b7ca6", margin: "12px 0 0" }}>
                No BlackBox referral codes generated yet.
              </p>
            ) : (
              <div style={{ marginTop: "12px" }}>
                {blackboxReferralCodes.map((r) => (
                  <div key={r.id} className="rc-code-row">
                    <code
                      className="rc-code-text"
                      title="Click to copy referral code"
                      onClick={() => handleCopyCode(r.code)}
                    >
                      {r.code}
                    </code>
                    <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                      <span className="rc-amt-pill">{r.discount_percent}% off</span>
                      <span
                        className="rc-code-pill"
                        style={r.is_used
                          ? { background: "#d1fae5", color: "#047857" }
                          : { background: "#ede9fe", color: "#5b21b6" }}
                      >
                        {r.is_used ? "Used" : r.reserved_order_id ? "Pending payment" : "Unused"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Referral Codes Card */}
          <div className="rc-card">
            <h3 className="rc-card-title">Referral codes</h3>
            <p className="rc-card-desc">
              Enter the Eternian Money (ETN) amount for the referral code and generate.
            </p>

            <form className="rc-ref-form" onSubmit={handleGenerateReferral}>
              <div className="rc-field" style={{ flex: 1, marginBottom: 0 }}>
                <label className="rc-label">Referral Amount (ETN)</label>
                <input
                  type="number"
                  min="0"
                  className="rc-input"
                  placeholder="e.g. 50"
                  value={referralAmount}
                  onChange={(e) => setReferralAmount(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                className="rc-gen-pill-btn"
                disabled={generatingCode}
              >
                {generatingCode ? "Generating..." : "Generate +"}
              </button>
            </form>

            {referrals.length === 0 ? (
              <p style={{ fontSize: "0.8rem", color: "#8b7ca6", margin: 0 }}>
                No referral codes generated yet.
              </p>
            ) : (
              <div>
                {referrals.map((r) => (
                  <div key={r.id} className="rc-code-row">
                    <code
                      className="rc-code-text"
                      title="Click to copy referral code"
                      onClick={() => handleCopyCode(r.code)}
                    >
                      {r.code}
                    </code>
                    <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                      <span className="rc-amt-pill">
                        {r.credit_amount ?? 0} ETN
                      </span>
                      <span
                        className="rc-code-pill"
                        style={
                          r.is_used
                            ? { background: "#d1fae5", color: "#047857" }
                            : { background: "#ede9fe", color: "#5b21b6" }
                        }
                      >
                        {r.is_used ? "Used" : "Unused"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
