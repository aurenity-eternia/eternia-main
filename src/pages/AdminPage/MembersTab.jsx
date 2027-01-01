import { useEffect, useMemo, useState } from "react";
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

  const [selectedMemberId, setSelectedMemberId] = useState(null);
  const [memberDetail, setMemberDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailTab, setDetailTab] = useState("PROFILE");
  const [detailRole, setDetailRole] = useState("USER");
  const [resetPasswordValue, setResetPasswordValue] = useState("");
  const [savingDetail, setSavingDetail] = useState(false);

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
        const fullName = (m.full_name || "").toLowerCase();
        const pubId = (m.public_id || "").toLowerCase();
        const org = (m.spocs?.name || m.registration_type || "").toLowerCase();
        return uname.includes(q) || fullName.includes(q) || pubId.includes(q) || org.includes(q);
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
      if (selectedMemberId === member.id) {
        await openMemberDrawer(member.id);
      }
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setTogglingId(null);
    }
  }

  async function openMemberDrawer(memberId) {
    setSelectedMemberId(memberId);
    setDetailTab("PROFILE");
    setLoadingDetail(true);
    setResetPasswordValue("");
    try {
      const res = await api(`/admin/members/${memberId}`);
      setMemberDetail(res);
      setDetailRole(res.member?.role || "USER");
    } catch (err) {
      if (notify) notify(err.message || "Failed to load member details.");
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleSaveMemberRole() {
    if (!selectedMemberId) return;
    setSavingDetail(true);
    try {
      await api(`/admin/members/${selectedMemberId}`, {
        method: "PATCH",
        body: JSON.stringify({ role: detailRole }),
      });
      if (notify) notify("Member role updated.");
      await Promise.all([fetchMembers(), openMemberDrawer(selectedMemberId)]);
    } catch (err) {
      if (notify) notify(err.message || "Failed to update role.");
    } finally {
      setSavingDetail(false);
    }
  }

  async function handleResetMemberPassword(e) {
    e.preventDefault();
    if (!selectedMemberId) return;
    setSavingDetail(true);
    try {
      const res = await api(`/admin/members/${selectedMemberId}/reset-password`, {
        method: "POST",
        body: JSON.stringify({ newPassword: resetPasswordValue }),
      });
      setResetPasswordValue("");
      if (notify) notify(res.message || "Password reset.");
    } catch (err) {
      if (notify) notify(err.message || "Failed to reset password.");
    } finally {
      setSavingDetail(false);
    }
  }

  const detailMember = memberDetail?.member || null;

  return (
    <div className="mem-wrap">
      <style>{`
        .mem-wrap { display: flex; flex-direction: column; gap: 18px; padding-bottom: 2rem; }
        .mem-header { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; }
        .mem-kicker { font-size: 0.68rem; font-weight: 700; letter-spacing: 0.09em; text-transform: uppercase; color: #8b7ca6; }
        .mem-title { margin: 2px 0 4px; font-size: 2.15rem; font-weight: 800; color: #160c28; letter-spacing: -0.025em; line-height: 1.12; }
        .mem-sub { margin: 0; font-size: 0.88rem; color: #6b5e82; }
        .mem-add-btn { width: auto !important; margin: 0 !important; display: inline-flex; align-items: center; gap: 7px; padding: 11px 20px; border-radius: 999px; border: none; background: linear-gradient(135deg, #3b126e 0%, #24074d 100%); color: #ffffff; font-size: 0.84rem; font-weight: 700; cursor: pointer; white-space: nowrap; }
        .mem-stats-strip { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); border-radius: 20px; background: linear-gradient(90deg, #eae1f7 0%, #e4d8f5 50%, #ebe3f7 100%); border: 1px solid rgba(255, 255, 255, 0.78); overflow: hidden; }
        .mem-stat-cell { padding: 18px 24px; border-right: 1px solid rgba(139, 124, 166, 0.18); }
        .mem-stat-cell:last-child { border-right: none; }
        .mem-stat-num { font-size: 1.45rem; font-weight: 800; color: #160c28; line-height: 1.15; }
        .mem-stat-lbl { font-size: 0.72rem; font-weight: 600; color: #6b5e82; margin-top: 3px; }
        .mem-directory-card { background: rgba(255, 255, 255, 0.96); border-radius: 24px; padding: 20px 24px 18px; border: 1px solid #ebe2fa; }
        .mem-toolbar { display: flex; justify-content: space-between; align-items: center; gap: 14px; flex-wrap: wrap; margin-bottom: 18px; }
        .mem-pills { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }
        .mem-pill { width: auto !important; margin: 0 !important; padding: 7px 16px; border-radius: 999px; border: none; font-size: 0.8rem; font-weight: 600; cursor: pointer; }
        .mem-pill.active { background: #24074d; color: #ffffff; }
        .mem-pill.inactive { background: #f5f1fc; color: #5b4d73; }
        .mem-search-box { position: relative; width: 280px; max-width: 100%; }
        .mem-search-input { width: 100%; padding: 9px 14px; border-radius: 999px; border: 1px solid #e7ddf7; background: #f7f4fc; color: #160c28; font-size: 0.82rem; outline: none; box-sizing: border-box; }
        .mem-grid-cols { display: grid; grid-template-columns: 2.2fr 1fr 1fr 1fr auto; align-items: center; gap: 12px; }
        .mem-table-head { padding: 0 12px 10px; border-bottom: 1px solid #f1eafc; font-size: 0.65rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #9687b0; }
        .mem-row { padding: 13px 12px; border-bottom: 1px solid #f4effd; border-radius: 14px; cursor: pointer; }
        .mem-row:hover { background: #faf7ff; }
        .mem-member-cell { display: flex; align-items: center; gap: 12px; min-width: 0; }
        .mem-avatar { width: 34px; height: 34px; border-radius: 10px; background: #eee6fb; color: #4c1d95; font-size: 0.72rem; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .mem-role-tag { display: inline-flex; padding: 4px 11px; border-radius: 999px; font-size: 0.72rem; font-weight: 700; }
        .mem-status-pill { display: inline-flex; align-items: center; gap: 6px; font-size: 0.76rem; font-weight: 600; }
        .mem-action-group { display: inline-flex; align-items: center; justify-content: flex-end; gap: 8px; }
        .mem-toggle-btn { width: auto !important; margin: 0 !important; padding: 5px 12px; border-radius: 999px; border: 1px solid #e3d7f7; background: #ffffff; color: #3f2d5c; font-size: 0.74rem; font-weight: 700; cursor: pointer; }
        .mem-arrow-btn { width: 28px !important; min-width: 28px; height: 28px; padding: 0 !important; margin: 0 !important; border-radius: 50%; border: none; background: #efe7fb; color: #24074d; font-weight: 800; cursor: pointer; }
        .mem-footer { display: flex; justify-content: space-between; align-items: center; margin-top: 14px; padding-top: 12px; border-top: 1px solid #f1eafc; font-size: 0.75rem; color: #8b7ca6; }
        .mem-load-btn { width: auto !important; margin: 0 !important; background: transparent; border: none; color: #4c1d95; font-weight: 700; cursor: pointer; }
        .mem-drawer-backdrop { position: fixed; inset: 0; background: rgba(22, 12, 40, 0.42); backdrop-filter: blur(3px); display: flex; justify-content: flex-end; z-index: 300; }
        .mem-drawer-panel { width: 100%; max-width: 560px; height: 100vh; overflow-y: auto; background: #ffffff; padding: 24px; box-shadow: -20px 0 50px rgba(22, 12, 40, 0.22); }
        .mem-kv-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 14px 0; }
        .mem-kv-box { padding: 12px; border-radius: 12px; background: #faf7ff; border: 1px solid #ece3fa; }
        .mem-kv-box span { display: block; font-size: 0.68rem; text-transform: uppercase; color: #8b7ca6; font-weight: 700; }
        .mem-kv-box strong { font-size: 0.86rem; color: #160c28; }
        @media (max-width: 860px) {
          .mem-stats-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .mem-table-head { display: none; }
          .mem-grid-cols { grid-template-columns: 1fr auto; }
        }
      `}</style>

      <div className="mem-header">
        <div>
          <div className="mem-kicker">PEOPLE DIRECTORY</div>
          <h1 className="mem-title">Members</h1>
          <p className="mem-sub">Click any student or staff member to inspect full details and history.</p>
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

      <div className="mem-directory-card">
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
            <input
              type="text"
              className="mem-search-input"
              placeholder="Search username, name, ID, campus..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="mem-grid-cols mem-table-head">
          <div>MEMBER</div>
          <div>ROLE</div>
          <div>CREDITS</div>
          <div>STATUS</div>
          <div style={{ textAlign: "right" }}>ACTION</div>
        </div>

        {loading ? (
          <div style={{ padding: "2rem", textAlign: "center", color: "#8b7ca6" }}>
            Loading community members...
          </div>
        ) : visibleMembers.length === 0 ? (
          <div style={{ padding: "2.25rem 1rem", textAlign: "center", color: "#6b5e82" }}>
            No matching members found.
          </div>
        ) : (
          <div>
            {visibleMembers.map((m) => {
              const roleStyle = ROLE_BADGE_STYLES[m.role] || { bg: "#f3ecfc", color: "#4c1d95" };
              const subLabel =
                m.spocs?.name ||
                (m.registration_type === "INSTITUTION" ? "Institution linked" : m.registration_type || "Member");

              return (
                <div key={m.id} className="mem-grid-cols mem-row" onClick={() => openMemberDrawer(m.id)}>
                  <div className="mem-member-cell">
                    <div className="mem-avatar">{(m.username || "US").slice(0, 2).toUpperCase()}</div>
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ display: "block", fontSize: "0.86rem", color: "#160c28" }}>
                        {m.username} {m.public_id ? `· ${m.public_id}` : ""}
                      </strong>
                      <small style={{ display: "block", fontSize: "0.72rem", color: "#8b7ca6" }}>
                        {subLabel}
                        {m.full_name && m.full_name !== m.username ? ` · ${m.full_name}` : ""}
                      </small>
                    </div>
                  </div>

                  <div>
                    <span className="mem-role-tag" style={{ background: roleStyle.bg, color: roleStyle.color }}>
                      {ROLE_LABELS[m.role] || m.role}
                    </span>
                  </div>

                  <div style={{ fontSize: "0.78rem", color: "#4b3b66", fontWeight: 700 }}>
                    {Number(m.credits_balance || 0)} ETN
                  </div>

                  <div>
                    <span className="mem-status-pill" style={{ color: m.is_active ? "#059669" : "#9ca3af" }}>
                      <span
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: "50%",
                          background: m.is_active ? "#10b981" : "#9ca3af",
                        }}
                      />
                      {m.is_active ? "Active" : "Disabled"}
                    </span>
                  </div>

                  <div className="mem-action-group" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="mem-toggle-btn"
                      disabled={togglingId === m.id}
                      onClick={() => handleToggleStatus(m)}
                    >
                      {togglingId === m.id ? "..." : m.is_active ? "Disable" : "Enable"}
                    </button>
                    <button
                      type="button"
                      className="mem-arrow-btn"
                      title="Inspect full details"
                      onClick={() => openMemberDrawer(m.id)}
                    >
                      →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="mem-footer">
          <span>
            Showing {visibleMembers.length} of {filtered.length} members
          </span>
          {visibleCount < filtered.length ? (
            <button type="button" className="mem-load-btn" onClick={() => setVisibleCount((p) => p + 8)}>
              Load more
            </button>
          ) : (
            filtered.length > 8 && (
              <button type="button" className="mem-load-btn" onClick={() => setVisibleCount(8)}>
                Show less
              </button>
            )
          )}
        </div>
      </div>

      {selectedMemberId && (
        <div className="mem-drawer-backdrop" onClick={() => setSelectedMemberId(null)}>
          <div className="mem-drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div className="mem-kicker">MEMBER DOSSIER</div>
                <h2 style={{ margin: "2px 0 0", color: "#160c28" }}>
                  {detailMember?.username || "Loading..."}
                </h2>
              </div>
              <button
                type="button"
                className="mem-toggle-btn"
                onClick={() => setSelectedMemberId(null)}
              >
                Close ✕
              </button>
            </div>

            {loadingDetail ? (
              <p style={{ color: "#7c6d96", marginTop: 20 }}>Loading member dossier...</p>
            ) : !detailMember ? (
              <p style={{ color: "#b91c1c", marginTop: 20 }}>Member details unavailable.</p>
            ) : (
              <>
                <div className="mem-kv-grid">
                  <div className="mem-kv-box"><span>Public ID</span><strong>{detailMember.public_id || "—"}</strong></div>
                  <div className="mem-kv-box"><span>Full Name</span><strong>{detailMember.full_name || "—"}</strong></div>
                  <div className="mem-kv-box"><span>Registration</span><strong>{detailMember.registration_type || "—"}</strong></div>
                  <div className="mem-kv-box"><span>Balance</span><strong>{Number(detailMember.credits_balance || 0)} ETN</strong></div>
                  <div className="mem-kv-box">
                    <span>Institute</span>
                    <strong>{detailMember.institutes?.name || detailMember.spocs?.name || "Independent"}</strong>
                  </div>
                  <div className="mem-kv-box">
                    <span>Emergency Contact</span>
                    <strong>{detailMember.emergency_contact_number || detailMember.emergency_contact_email || "Not set"}</strong>
                  </div>
                </div>

                <div className="mem-pills" style={{ marginBottom: 14 }}>
                  {[
                    ["PROFILE", "Actions"],
                    ["SESSIONS", `Sessions (${memberDetail.sessions?.length || 0})`],
                    ["CREDITS", `Credits (${memberDetail.creditTransactions?.length || 0})`],
                    ["SAFETY", `Safety & Refunds (${(memberDetail.escalations?.length || 0) + (memberDetail.refundRequests?.length || 0)})`],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      className={`mem-pill ${detailTab === id ? "active" : "inactive"}`}
                      onClick={() => setDetailTab(id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {detailTab === "PROFILE" && (
                  <div style={{ display: "grid", gap: 14 }}>
                    <div className="mem-kv-box">
                      <span>Change Role</span>
                      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                        <select
                          value={detailRole}
                          onChange={(e) => setDetailRole(e.target.value)}
                          style={{ flex: 1, padding: "8px 10px", borderRadius: 10, border: "1px solid #dfd3f5" }}
                        >
                          <option value="USER">Student (USER)</option>
                          <option value="PEER_TO_PEER">Intern (PEER_TO_PEER)</option>
                          <option value="MENTOR">Therapist (MENTOR)</option>
                          <option value="BLACKBOX_MENTOR">Expert (BLACKBOX_MENTOR)</option>
                          <option value="SPOC">SPOC</option>
                          <option value="ADMIN">Admin</option>
                        </select>
                        <button
                          type="button"
                          className="mem-add-btn"
                          style={{ padding: "8px 16px" }}
                          disabled={savingDetail}
                          onClick={handleSaveMemberRole}
                        >
                          Save role
                        </button>
                      </div>
                    </div>

                    <form className="mem-kv-box" onSubmit={handleResetMemberPassword}>
                      <span>Admin Password Reset</span>
                      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                        <input
                          type="password"
                          minLength={6}
                          placeholder="New temporary password (min 6 chars)"
                          value={resetPasswordValue}
                          onChange={(e) => setResetPasswordValue(e.target.value)}
                          required
                          style={{ flex: 1, padding: "8px 10px", borderRadius: 10, border: "1px solid #dfd3f5" }}
                        />
                        <button
                          type="submit"
                          className="mem-toggle-btn"
                          disabled={savingDetail}
                        >
                          Reset password
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {detailTab === "SESSIONS" && (
                  <div style={{ display: "grid", gap: 8 }}>
                    {(memberDetail.sessions || []).length === 0 ? (
                      <p style={{ color: "#7c6d96" }}>No sessions recorded.</p>
                    ) : (
                      memberDetail.sessions.map((s) => (
                        <div key={s.id} className="mem-kv-box">
                          <strong>{s.session_type} · {s.status}</strong>
                          <small style={{ display: "block", color: "#6b5e82" }}>
                            {s.student?.username || "Anon"} ↔ {s.provider?.username || "Unassigned"} · {new Date(s.scheduled_at).toLocaleString()}
                          </small>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {detailTab === "CREDITS" && (
                  <div style={{ display: "grid", gap: 8 }}>
                    {(memberDetail.creditTransactions || []).length === 0 ? (
                      <p style={{ color: "#7c6d96" }}>No credit transactions.</p>
                    ) : (
                      memberDetail.creditTransactions.map((tx) => (
                        <div key={tx.id} className="mem-kv-box">
                          <strong>{tx.tx_type}: {tx.amount > 0 ? `+${tx.amount}` : tx.amount} ETN</strong>
                          <small style={{ display: "block", color: "#6b5e82" }}>
                            {tx.reason || "Ledger entry"} · {new Date(tx.created_at).toLocaleString()}
                          </small>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {detailTab === "SAFETY" && (
                  <div style={{ display: "grid", gap: 8 }}>
                    {(memberDetail.escalations || []).map((e) => (
                      <div key={e.id} className="mem-kv-box">
                        <strong>Escalation ({e.status}): {e.category}</strong>
                        <small style={{ display: "block", color: "#6b5e82" }}>{e.summary}</small>
                      </div>
                    ))}
                    {(memberDetail.refundRequests || []).map((r) => (
                      <div key={r.id} className="mem-kv-box">
                        <strong>Refund ({r.status}): {r.refund_amount} {r.payment_method}</strong>
                        <small style={{ display: "block", color: "#6b5e82" }}>{r.cancellation_reason || "Refund request"}</small>
                      </div>
                    ))}
                    {(memberDetail.escalations?.length || 0) === 0 && (memberDetail.refundRequests?.length || 0) === 0 && (
                      <p style={{ color: "#7c6d96" }}>No escalations or refund requests.</p>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
