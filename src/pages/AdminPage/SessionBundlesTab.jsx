import { useEffect, useRef, useState } from "react";
import { api } from "../../api";

const SESSION_LABELS = {
  EXPERT_VIDEO: "Expert",
  PEER_CHAT: "Peer",
  BLACKBOX_VOICE: "BlackBox",
  MIZU_SESSION: "Mizu",
};

export default function SessionBundlesTab({ notify }) {
  const notifyRef = useRef(notify);
  const [tiers, setTiers] = useState([]);
  const [entitlements, setEntitlements] = useState([]);
  const [mizuPrice, setMizuPrice] = useState("0");
  const [maxSessions, setMaxSessions] = useState(5);
  const [loading, setLoading] = useState(true);
  const [savingDiscounts, setSavingDiscounts] = useState(false);
  const [savingPrice, setSavingPrice] = useState(false);

  useEffect(() => {
    notifyRef.current = notify;
  }, [notify]);

  async function loadData() {
    const [settingsResponse, entitlementResponse] = await Promise.all([
      api("/admin/session-bundles"),
      api("/admin/session-bundles/entitlements"),
    ]);
    setTiers(settingsResponse.discountTiers || []);
    setMizuPrice(String(settingsResponse.mizuPrice ?? 0));
    setMaxSessions(Number(settingsResponse.maxSessions) || 5);
    setEntitlements(entitlementResponse.entitlements || []);
  }

  async function refreshData() {
    try {
      await loadData();
    } catch (error) {
      notify?.(error.message);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      api("/admin/session-bundles"),
      api("/admin/session-bundles/entitlements"),
    ])
      .then(([settingsResponse, entitlementResponse]) => {
        if (!active) return;
        setTiers(settingsResponse.discountTiers || []);
        setMizuPrice(String(settingsResponse.mizuPrice ?? 0));
        setMaxSessions(Number(settingsResponse.maxSessions) || 5);
        setEntitlements(entitlementResponse.entitlements || []);
      })
      .catch((error) => notifyRef.current?.(error.message))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function saveLimit(event) {
    event.preventDefault();
    try {
      const response = await api("/admin/session-bundles/limit", {
        method: "PATCH",
        body: JSON.stringify({ maxSessions: Number(maxSessions) }),
      });
      setMaxSessions(response.maxSessions);
      notify?.("Maximum bundle size saved.");
    } catch (error) {
      notify?.(error.message);
    }
  }

  function updateTier(sessionCount, discountPercent) {
    setTiers((current) =>
      current.map((tier) =>
        tier.session_count === sessionCount
          ? { ...tier, discount_percent: discountPercent }
          : tier
      )
    );
  }

  async function saveDiscounts(event) {
    event.preventDefault();
    setSavingDiscounts(true);
    try {
      const response = await api("/admin/session-bundles/discounts", {
        method: "PATCH",
        body: JSON.stringify({ tiers }),
      });
      setTiers(response.discountTiers || []);
      notify?.("Bundle discounts saved.");
    } catch (error) {
      notify?.(error.message);
    } finally {
      setSavingDiscounts(false);
    }
  }

  async function saveMizuPrice(event) {
    event.preventDefault();
    setSavingPrice(true);
    try {
      const response = await api("/admin/pricing/MIZU_SESSION", {
        method: "PATCH",
        body: JSON.stringify({ price_eternian: Number(mizuPrice) }),
      });
      setMizuPrice(String(response.service.price_eternian));
      notify?.("Mizu session price saved.");
    } catch (error) {
      notify?.(error.message);
    } finally {
      setSavingPrice(false);
    }
  }

  if (loading) return <p>Loading bundle settings…</p>;

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <section style={{ background: "#fff", border: "1px solid #e7ddf7", borderRadius: 18, padding: 20 }}>
        <h2 style={{ margin: "0 0 6px" }}>Maximum bundle size</h2>
        <p style={{ margin: "0 0 14px", color: "#756887", fontSize: ".88rem" }}>
          Set the maximum number of sessions customers can combine, across all session types (up to 5).
        </p>
        <form onSubmit={saveLimit} style={{ display: "flex", gap: 12, alignItems: "end", flexWrap: "wrap" }}>
          <label style={{ display: "grid", gap: 6, color: "#54446b", fontSize: ".84rem", fontWeight: 700 }}>
            Sessions per bundle
            <input type="number" min="1" max="5" step="1" value={maxSessions} onChange={(event) => setMaxSessions(Number(event.target.value))} required />
          </label>
          <button type="submit" className="ses-filter-btn active">Save limit</button>
        </form>
      </section>

      <section style={{ background: "#fff", border: "1px solid #e7ddf7", borderRadius: 18, padding: 20 }}>
        <h2 style={{ margin: "0 0 6px" }}>Subscription bundle discounts</h2>
        <p style={{ margin: "0 0 16px", color: "#756887", fontSize: ".88rem" }}>
          Set the discount for each bundle size. Discounts must stay the same or increase as the bundle grows.
        </p>
        <form onSubmit={saveDiscounts}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 12 }}>
            {tiers.map((tier) => (
              <label key={tier.session_count} style={{ display: "grid", gap: 6, color: "#54446b", fontSize: ".84rem", fontWeight: 700 }}>
                {tier.session_count} {tier.session_count === 1 ? "session" : "sessions"} discount (%)
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={tier.discount_percent}
                  onChange={(event) => updateTier(tier.session_count, Number(event.target.value))}
                  required
                />
              </label>
            ))}
          </div>
          <button type="submit" className="ses-filter-btn active" disabled={savingDiscounts} style={{ marginTop: 16 }}>
            {savingDiscounts ? "Saving…" : "Save discounts"}
          </button>
        </form>
      </section>

      <section style={{ background: "#fff", border: "1px solid #e7ddf7", borderRadius: 18, padding: 20 }}>
        <h2 style={{ margin: "0 0 6px" }}>Mizu session price</h2>
        <p style={{ margin: "0 0 14px", color: "#756887", fontSize: ".88rem" }}>
          Set the ETN base price for one Mizu session. Individual accounts are charged the equivalent INR amount.
        </p>
        <form onSubmit={saveMizuPrice} style={{ display: "flex", gap: 12, alignItems: "end", flexWrap: "wrap" }}>
          <label style={{ display: "grid", gap: 6, color: "#54446b", fontSize: ".84rem", fontWeight: 700 }}>
            Price (ETN)
            <input type="number" min="0" max="100000" step="0.01" value={mizuPrice} onChange={(event) => setMizuPrice(event.target.value)} required />
          </label>
          <button type="submit" className="ses-filter-btn active" disabled={savingPrice}>
            {savingPrice ? "Saving…" : "Save Mizu price"}
          </button>
        </form>
      </section>

      <section style={{ background: "#fff", border: "1px solid #e7ddf7", borderRadius: 18, padding: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <h2 style={{ margin: "0 0 6px" }}>Bundle purchases and provider allocation</h2>
          <button type="button" className="ses-filter-btn active" onClick={refreshData}>Refresh queue</button>
        </div>
        <p style={{ margin: "0 0 16px", color: "#756887", fontSize: ".88rem" }}>
          Each purchased session is offered to eligible providers. The first provider to accept claims it and sets its time.
        </p>
        {entitlements.length === 0 ? (
          <p style={{ color: "#756887" }}>No bundle purchases yet.</p>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {entitlements.map((entitlement) => {
              return (
                <div key={entitlement.id} style={{ display: "grid", gap: 5, padding: 12, border: "1px solid #eee8f5", borderRadius: 12 }}>
                  <div>
                    <strong style={{ color: "#392052" }}>
                      {SESSION_LABELS[entitlement.service_key] || entitlement.service_key} · {entitlement.status}
                    </strong>
                    <div style={{ color: "#756887", fontSize: ".82rem", marginTop: 3 }}>
                      For {entitlement.user?.username || "user"} · Item {entitlement.item_index} · Purchased {new Date(entitlement.bundle_order?.created_at || entitlement.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <div style={{ color: "#756887", fontSize: ".82rem" }}>
                    Bundle {entitlement.bundle_order?.merchant_order_id || entitlement.bundle_order_id} · {entitlement.bundle_order?.total_sessions || "—"} sessions · {entitlement.bundle_order?.status || "—"} · {entitlement.bundle_order?.payment_method || "—"} · {entitlement.bundle_order?.discount_percent ?? 0}% discount
                    {entitlement.bundle_order?.payment_method === "WALLET"
                      ? ` · ${Number(entitlement.bundle_order.wallet_amount || 0).toFixed(2)} ETN`
                      : ` · ₹${(Number(entitlement.bundle_order?.amount_paise || 0) / 100).toFixed(2)}`}
                  </div>
                  <div style={{ color: "#756887", fontSize: ".82rem" }}>
                    Provider: {entitlement.service_key === "MIZU_SESSION"
                      ? "Not required"
                      : entitlement.provider?.username || "Waiting for a provider"}
                    {entitlement.provider?.role ? ` (${entitlement.provider.role})` : ""}
                    {entitlement.session?.scheduled_at
                      ? ` · Scheduled ${new Date(entitlement.session.scheduled_at).toLocaleString()}`
                      : ""}
                    {entitlement.session?.status ? ` · Session ${entitlement.session.status}` : ""}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
