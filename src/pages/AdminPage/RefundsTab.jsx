import React, { useEffect, useState } from "react";
import { api } from "../../api";

const DEFAULT_POLICY = {
  user_early_cutoff_hours: 1,
  user_early_refund_percent: 100,
  user_late_refund_percent: 50,
  provider_refund_percent: 100,
  provider_review_sla_hours: 24,
};

export default function RefundsTab({ notify }) {
  const [policy, setPolicy] = useState(DEFAULT_POLICY);
  const [refunds, setRefunds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [workingId, setWorkingId] = useState("");
  const [note, setNote] = useState("");

  async function loadData() {
    try {
      const [policyRes, refundRes] = await Promise.all([
        api("/admin/refund-policy"),
        api("/admin/refund-requests"),
      ]);
      setPolicy({ ...DEFAULT_POLICY, ...(policyRes.policy || {}) });
      setRefunds(refundRes.refunds || []);
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadData(); }, []);

  function updateField(key, value) {
    setPolicy((current) => ({ ...current, [key]: value }));
  }

  async function savePolicy(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const values = Object.fromEntries(
        Object.entries(DEFAULT_POLICY).map(([key]) => [key, Number(policy[key])])
      );
      const result = await api("/admin/refund-policy", {
        method: "PATCH",
        body: JSON.stringify(values),
      });
      setPolicy({ ...DEFAULT_POLICY, ...result.policy });
      if (notify) notify("Refund policy saved.");
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function review(refundId, action) {
    const prompt = action === "APPROVE"
      ? "Approve and issue this refund now?"
      : "Reject this refund request?";
    if (!window.confirm(prompt)) return;
    setWorkingId(refundId);
    try {
      const result = await api(`/admin/refund-requests/${refundId}`, {
        method: "PATCH",
        body: JSON.stringify({ action, note }),
      });
      if (notify) notify(result.message || "Refund request reviewed.");
      setNote("");
      await loadData();
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setWorkingId("");
    }
  }

  const fields = [
    ["user_early_cutoff_hours", "User cancellation cutoff (hours before session)", 0, 168, "0.25"],
    ["user_early_refund_percent", "User refund before cutoff (%)", 0, 100, "1"],
    ["user_late_refund_percent", "User refund inside cutoff (%)", 0, 100, "1"],
    ["provider_refund_percent", "Provider cancellation refund (%)", 0, 100, "1"],
    ["provider_review_sla_hours", "Provider refund review deadline (hours)", 1, 168, "1"],
  ];

  return (
    <div style={{ display: "grid", gap: 18, paddingBottom: 32 }}>
      <section style={{ background: "white", border: "1px solid #ebe2fa", borderRadius: 20, padding: 22 }}>
        <div style={{ color: "#8b7ca6", fontSize: 11, fontWeight: 800, letterSpacing: ".1em" }}>REFUND RULES</div>
        <h2 style={{ margin: "5px 0 6px", color: "#160c28" }}>Cancellation refund policy</h2>
        <p style={{ margin: "0 0 16px", color: "#6b5e82", fontSize: 13 }}>
          Provider cancellations create a full or configured refund for admin review. User refunds use the cutoff relative to the scheduled session time.
        </p>
        <form onSubmit={savePolicy} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
          {fields.map(([key, label, min, max, step]) => (
            <label key={key} style={{ display: "grid", gap: 6, color: "#4b3b66", fontSize: 12, fontWeight: 700 }}>
              {label}
              <input
                type="number"
                min={min}
                max={max}
                step={step}
                value={policy[key]}
                onChange={(e) => updateField(key, e.target.value)}
                required
                style={{ padding: "10px 12px", border: "1px solid #dfd3f5", borderRadius: 10, font: "inherit", color: "#160c28" }}
              />
            </label>
          ))}
          <div style={{ display: "flex", alignItems: "end" }}>
            <button type="submit" disabled={saving} style={{ padding: "11px 18px", border: 0, borderRadius: 999, background: "#24074d", color: "white", fontWeight: 800, cursor: "pointer" }}>
              {saving ? "Saving..." : "Save refund policy"}
            </button>
          </div>
        </form>
        <p style={{ margin: "12px 0 0", color: "#8b7ca6", fontSize: 12 }}>
          Provider refunds are queued for admin verification. Approving a refund issues the wallet credit or Razorpay refund immediately.
        </p>
      </section>

      <section style={{ background: "white", border: "1px solid #ebe2fa", borderRadius: 20, padding: 22 }}>
        <h2 style={{ margin: "0 0 12px", color: "#160c28" }}>Refund requests</h2>
        {loading ? <p>Loading refund requests...</p> : refunds.length === 0 ? (
          <p style={{ color: "#6b5e82" }}>No refund requests yet.</p>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {refunds.map((refund) => (
              <article key={refund.id} style={{ border: "1px solid #eee6f8", background: "#fcfaff", borderRadius: 14, padding: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <strong style={{ color: "#24074d" }}>{refund.session?.session_type || "Session"} · {refund.user?.username || "User"}</strong>
                  <strong>{refund.status}</strong>
                </div>
                <div style={{ color: "#6b5e82", fontSize: 13, marginTop: 7, lineHeight: 1.6 }}>
                  Cancelled by {refund.cancellation_actor?.toLowerCase()} · {refund.refund_percent}% · {refund.refund_amount} {refund.payment_method === "RAZORPAY" ? "INR" : "ETN"} · {refund.payment_method}
                  {refund.due_at && ` · Review by ${new Date(refund.due_at).toLocaleString()}`}
                  {refund.cancellation_reason && <div>Reason: {refund.cancellation_reason}</div>}
                  {refund.admin_note && <div>Admin note: {refund.admin_note}</div>}
                </div>
                {(refund.status === "PENDING" || (refund.status === "FAILED" && refund.payment_method === "RAZORPAY")) && (
                  <div style={{ display: "flex", gap: 8, marginTop: 11, flexWrap: "wrap" }}>
                    <input
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Admin note (optional)"
                      style={{ flex: "1 1 220px", padding: "9px 11px", border: "1px solid #dfd3f5", borderRadius: 9 }}
                    />
                    <button disabled={Boolean(workingId)} onClick={() => review(refund.id, "APPROVE")} style={{ border: 0, borderRadius: 999, padding: "9px 15px", background: "#15803d", color: "white", fontWeight: 700 }}>
                      {refund.status === "FAILED" ? "Retry Razorpay refund" : "Approve & refund"}
                    </button>
                    {refund.status === "PENDING" && <button disabled={Boolean(workingId)} onClick={() => review(refund.id, "REJECT")} style={{ border: 0, borderRadius: 999, padding: "9px 15px", background: "#fee2e2", color: "#991b1b", fontWeight: 700 }}>Reject</button>}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
