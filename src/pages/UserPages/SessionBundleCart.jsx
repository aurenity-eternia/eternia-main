import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Tag,
  Wallet,
} from "lucide-react";
import { api } from "../../api";
import loadRazorpayScript from "../../utils/loadRazorpayScript";
import "../../style/SessionBundleCart.css";

const EMPTY_ITEMS = {
  EXPERT_VIDEO: 0,
  PEER_CHAT: 0,
  BLACKBOX_VOICE: 0,
  MIZU_SESSION: 0,
};

const SERVICE_LABELS = {
  EXPERT_VIDEO: "Expert",
  PEER_CHAT: "Peer",
  BLACKBOX_VOICE: "BlackBox",
  MIZU_SESSION: "Mizu",
};

const SERVICE_META = {
  EXPERT_VIDEO: {
    badge: "Fulfilled by Eternia",
    note: "1-on-1 video · Admin assigned",
    delivery: "Scheduled after allocation",
  },
  PEER_CHAT: {
    badge: "Guided Support",
    note: "Peer chat · Admin assigned",
    delivery: "Request sent to providers",
  },
  BLACKBOX_VOICE: {
    badge: "Anonymous Voice",
    note: "Voice room · Admin assigned",
    delivery: "Request sent to providers",
  },
  MIZU_SESSION: {
    badge: "Instant Redeem",
    note: "AI companion · Ready in passbook",
    delivery: "Instant start after checkout",
  },
};

const BUNDLE_PRESETS = [
  {
    id: "starter-2",
    label: "Starter Pack (2 sessions)",
    detail: "1 Expert + 1 Mizu",
    items: { EXPERT_VIDEO: 1, PEER_CHAT: 0, BLACKBOX_VOICE: 0, MIZU_SESSION: 1 },
  },
  {
    id: "balance-3",
    label: "Balanced Care (3 sessions)",
    detail: "1 Expert + 1 Peer + 1 Mizu",
    items: { EXPERT_VIDEO: 1, PEER_CHAT: 1, BLACKBOX_VOICE: 0, MIZU_SESSION: 1 },
  },
  {
    id: "voice-calm-3",
    label: "Voice & Calm (3 sessions)",
    detail: "1 BlackBox + 1 Peer + 1 Mizu",
    items: { EXPERT_VIDEO: 0, PEER_CHAT: 1, BLACKBOX_VOICE: 1, MIZU_SESSION: 1 },
  },
  {
    id: "full-5",
    label: "Max Sanctuary (5 sessions)",
    detail: "2 Expert + 1 Peer + 1 BlackBox + 1 Mizu",
    items: { EXPERT_VIDEO: 2, PEER_CHAT: 1, BLACKBOX_VOICE: 1, MIZU_SESSION: 1 },
  },
];

function getEntitlementStatus(entitlement) {
  if (entitlement.status === "ALLOCATED") {
    const provider = entitlement.assigned_provider?.username || "a provider";
    const scheduledAt = entitlement.session?.scheduled_at;
    return `Accepted by ${provider}${scheduledAt ? ` · ${new Date(scheduledAt).toLocaleString()}` : ""}`;
  }
  if (entitlement.status === "CONSUMED") return "Used";
  if (entitlement.status === "CANCELLED") return "Cancelled";
  return entitlement.service_key === "MIZU_SESSION"
    ? "Ready to redeem"
    : "Request sent to providers";
}

function formatMoney(currency, value) {
  const num = Number(value || 0).toFixed(2);
  return currency === "ETN" ? `ETN ${num}` : `₹${num}`;
}

export default function SessionBundleCart({
  user,
  items,
  onItemsChange,
  onCartCountChange,
  onOpenMizu,
  onRefreshDashboard,
  notify,
}) {
  const [catalog, setCatalog] = useState(null);
  const setItems = onItemsChange;
  const [quote, setQuote] = useState(null);
  const [entitlements, setEntitlements] = useState([]);
  const [maxSessions, setMaxSessions] = useState(5);
  const [loading, setLoading] = useState(true);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [bundleMenuOpen, setBundleMenuOpen] = useState(false);
  const [selectedPresetId, setSelectedPresetId] = useState("");
  const bundleDropdownRef = useRef(null);
  const quoteRequestId = useRef(0);

  const totalCount = useMemo(
    () => Object.values(items).reduce((sum, value) => sum + value, 0),
    [items]
  );
  const isSpoc = String(user?.registration_type || "").toUpperCase() === "SPOC";
  const currency = isSpoc ? "ETN" : "INR";
  const displayedTotal = isSpoc ? quote?.walletAmount : quote?.totalInr;
  const displayedSubtotal = isSpoc ? quote?.walletSubtotal : quote?.subtotal;
  const displayedDiscount = isSpoc ? quote?.walletDiscountAmount : quote?.discountAmount;

  async function loadEntitlements() {
    const response = await api("/user/session-bundles/entitlements");
    setEntitlements(response.entitlements || []);
    await onRefreshDashboard?.();
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      api("/user/session-bundles/catalog"),
      api("/user/session-bundles/entitlements"),
    ])
      .then(([catalogResponse, entitlementResponse]) => {
        if (!active) return;
        setCatalog(catalogResponse);
        setMaxSessions(Number(catalogResponse.maxSessions) || 5);
        setEntitlements(entitlementResponse.entitlements || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || "Could not load bundle options.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    onCartCountChange?.(totalCount);
  }, [totalCount, onCartCountChange]);

  useEffect(() => {
    if (!bundleMenuOpen) return undefined;
    function handleOutside(event) {
      if (!bundleDropdownRef.current?.contains(event.target)) {
        setBundleMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [bundleMenuOpen]);

  function requestQuote(nextItems) {
    const nextCount = Object.values(nextItems).reduce((sum, value) => sum + value, 0);
    const requestId = quoteRequestId.current + 1;
    quoteRequestId.current = requestId;
    if (!nextCount) {
      setQuote(null);
      setQuoteLoading(false);
      setError("");
      return;
    }

    setQuoteLoading(true);
    setError("");
    api("/user/session-bundles/quote", {
      method: "POST",
      body: JSON.stringify({ items: nextItems }),
    })
      .then((response) => {
        if (quoteRequestId.current === requestId) setQuote(response.quote);
      })
      .catch((requestError) => {
        if (quoteRequestId.current === requestId) {
          setQuote(null);
          setError(requestError.message || "Could not calculate the bundle price.");
        }
      })
      .finally(() => {
        if (quoteRequestId.current === requestId) setQuoteLoading(false);
      });
  }

  function applyPreset(preset) {
    const clamped = { ...EMPTY_ITEMS };
    let remaining = maxSessions;
    for (const key of Object.keys(EMPTY_ITEMS)) {
      const want = Math.max(0, Number(preset.items[key] || 0));
      const take = Math.min(want, remaining);
      clamped[key] = take;
      remaining -= take;
    }
    setSelectedPresetId(preset.id);
    setBundleMenuOpen(false);
    setError("");
    setItems(clamped);
    requestQuote(clamped);
  }

  function changeQuantity(serviceKey, change) {
    setError("");
    setSelectedPresetId("");
    const currentTotal = Object.values(items).reduce((sum, value) => sum + value, 0);
    const next = Math.max(0, Math.min(maxSessions, items[serviceKey] + change));
    if (change > 0 && currentTotal >= maxSessions) return;
    const nextItems = { ...items, [serviceKey]: next };
    setItems(nextItems);
    requestQuote(nextItems);
  }

  function clearCart() {
    setSelectedPresetId("");
    setError("");
    quoteRequestId.current += 1;
    setItems(EMPTY_ITEMS);
    setQuote(null);
    setQuoteLoading(false);
  }

  async function verifyPayment(checkout, response) {
    return api("/user/session-bundles/verify", {
      method: "POST",
      body: JSON.stringify({
        merchantOrderId: checkout.merchantOrderId,
        ...response,
      }),
    });
  }

  async function openRazorpayCheckout(checkout) {
    const scriptLoaded = await loadRazorpayScript();
    if (!scriptLoaded || !window.Razorpay) {
      throw new Error("Could not load Razorpay Checkout.");
    }

    return new Promise((resolve, reject) => {
      let settled = false;
      const fail = (message) => {
        if (settled) return;
        settled = true;
        reject(new Error(message || "Payment was cancelled."));
      };
      const razorpay = new window.Razorpay({
        key: checkout.keyId,
        amount: checkout.order.amount,
        currency: checkout.order.currency || "INR",
        name: "Eternia Wellbeing",
        description: `${checkout.quote.totalCount} session bundle`,
        order_id: checkout.order.id,
        handler: async (response) => {
          try {
            const result = await verifyPayment(checkout, response);
            settled = true;
            resolve(result);
          } catch (verificationError) {
            fail(verificationError.message || "Payment verification failed.");
          }
        },
        modal: { ondismiss: () => fail("Checkout closed. You can try again.") },
        theme: { color: "#24074d" },
      });
      razorpay.on("payment.failed", (response) =>
        fail(response.error?.description || "Payment failed.")
      );
      razorpay.open();
    });
  }

  async function handleCheckout() {
    if (totalCount < 1 || totalCount > maxSessions || busy || quoteLoading) return;
    setBusy(true);
    setError("");
    try {
      const checkout = await api("/user/session-bundles/order", {
        method: "POST",
        body: JSON.stringify({ items }),
      });
      if (!checkout.paid) await openRazorpayCheckout(checkout);
      await loadEntitlements();
      quoteRequestId.current += 1;
      setSelectedPresetId("");
      setItems(EMPTY_ITEMS);
      setQuote(null);
      setQuoteLoading(false);
      notify?.("Your bundle is ready. Admin will allocate your sessions.");
    } catch (checkoutError) {
      setError(checkoutError.message || "Could not complete the bundle checkout.");
    } finally {
      setBusy(false);
    }
  }

  async function redeemMizu(entitlementId) {
    try {
      await api(`/user/session-bundles/entitlements/${entitlementId}/redeem`, {
        method: "POST",
      });
      await loadEntitlements();
      notify?.("Mizu session redeemed.");
      onOpenMizu?.();
    } catch (redeemError) {
      notify?.(redeemError.message || "Could not redeem the Mizu session.");
    }
  }

  async function refreshEntitlements() {
    setRefreshing(true);
    try {
      await loadEntitlements();
      setError("");
    } catch (refreshError) {
      setError(refreshError.message || "Could not refresh your purchased sessions.");
    } finally {
      setRefreshing(false);
    }
  }

  if (loading) {
    return (
      <section className="fk-cart-page">
        <div className="fk-card fk-muted">Loading your session cart…</div>
      </section>
    );
  }

  const activePreset = BUNDLE_PRESETS.find((p) => p.id === selectedPresetId);
  const canPay = !(totalCount < 1 || busy || quoteLoading || !quote);

  return (
    <section className={`fk-cart-page ${totalCount > 0 ? "has-mobile-bar" : ""}`}>
      {/* TOP BAR WITH SINGLE BUNDLE DROPDOWN */}
      <header className="fk-topbar">
        <div className="fk-title-group">
          <span className="fk-cart-badge">
            <ShoppingCart size={18} />
          </span>
          <div>
            <div className="fk-title-row">
              <h1>Session Cart</h1>
              <span className="fk-count-pill">
                {totalCount} / {maxSessions} items
              </span>
            </div>
            <p>
              {isSpoc
                ? "Paid via Eternian Money (ETN)"
                : "Instant checkout via Razorpay (INR)"}
            </p>
          </div>
        </div>

        <div className="fk-topbar-actions" ref={bundleDropdownRef}>
          <button
            type="button"
            className="fk-bundle-dd-btn"
            aria-expanded={bundleMenuOpen}
            onClick={() => setBundleMenuOpen((open) => !open)}
          >
            <Tag size={15} />
            <span>{activePreset ? activePreset.label : "Choose a bundle"}</span>
            <ChevronDown size={16} className={bundleMenuOpen ? "is-open" : ""} />
          </button>

          {bundleMenuOpen && (
            <div className="fk-bundle-menu" role="menu">
              <div className="fk-bundle-menu-head">
                <Sparkles size={13} />
                <span>Quick Bundle Presets</span>
              </div>
              {BUNDLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  role="menuitem"
                  className={`fk-bundle-option ${
                    selectedPresetId === preset.id ? "is-active" : ""
                  }`}
                  onClick={() => applyPreset(preset)}
                >
                  <strong>{preset.label}</strong>
                  <span>{preset.detail}</span>
                </button>
              ))}
            </div>
          )}

          {totalCount > 0 && (
            <button type="button" className="fk-clear-btn" onClick={clearCart}>
              Clear
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="fk-error" role="alert">
          {error}
        </div>
      )}

      {/* AMAZON / FLIPKART 2-COLUMN CART LAYOUT */}
      <div className="fk-layout">
        <div className="fk-items-col">
          <div className="fk-section-strip">
            <span>Sessions ({totalCount} selected)</span>
            <span className="fk-assurance">
              <ShieldCheck size={14} />
              Admin-verified allocation
            </span>
          </div>

          <div className="fk-item-list">
            {(catalog?.services || []).map((service) => {
              const meta = SERVICE_META[service.key] || {
                badge: "Eternia Care",
                note: "Provider assigned by an Eternia admin",
                delivery: "Allocated after checkout",
              };
              const qty = Number(items[service.key] || 0);

              return (
                <article
                  key={service.key}
                  className={`fk-item-card ${qty > 0 ? "is-in-cart" : ""}`}
                >
                  <div className="fk-thumb">
                    <span>{service.label.slice(0, 2).toUpperCase()}</span>
                  </div>

                  <div className="fk-item-details">
                    <div className="fk-item-head">
                      <h2>{service.label}</h2>
                      <span className="fk-fulfillment-tag">{meta.badge}</span>
                    </div>
                    <p className="fk-item-note">{meta.note}</p>
                    <div className="fk-item-price-row">
                      <strong>{formatMoney(currency, service.unitPrice)}</strong>
                      <span>per session</span>
                    </div>
                    <span className="fk-delivery-line">{meta.delivery}</span>
                  </div>

                  <div className="fk-qty-box" aria-label={`${service.label} quantity`}>
                    <button
                      type="button"
                      aria-label={`Decrease ${service.label}`}
                      disabled={!qty}
                      onClick={() => changeQuantity(service.key, -1)}
                    >
                      <Minus size={14} />
                    </button>
                    <output>{qty}</output>
                    <button
                      type="button"
                      aria-label={`Increase ${service.label}`}
                      disabled={totalCount >= maxSessions}
                      onClick={() => changeQuantity(service.key, 1)}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* RIGHT PRICE DETAILS BOX */}
        <aside className="fk-price-box" aria-label="Price details">
          <div className="fk-price-heading">PRICE DETAILS</div>

          {quoteLoading ? (
            <p className="fk-muted">Updating total…</p>
          ) : quote ? (
            <div className="fk-price-rows">
              {quote.lineItems.map((item) => (
                <div key={item.serviceKey}>
                  <span>
                    {item.label} × {item.quantity}
                  </span>
                  <strong>
                    {formatMoney(
                      currency,
                      isSpoc ? item.walletLineTotal : item.lineTotal
                    )}
                  </strong>
                </div>
              ))}
              <div>
                <span>Subtotal</span>
                <span>{formatMoney(currency, displayedSubtotal)}</span>
              </div>
              <div className="fk-savings-row">
                <span>Bundle Discount ({quote.discountPercent}%)</span>
                <span>−{formatMoney(currency, displayedDiscount)}</span>
              </div>
              <div className="fk-total-row">
                <span>Total Amount</span>
                <strong>{formatMoney(currency, displayedTotal)}</strong>
              </div>
              {Number(displayedDiscount) > 0 && (
                <div className="fk-savings-banner">
                  You will save {formatMoney(currency, displayedDiscount)} on this bundle
                </div>
              )}
            </div>
          ) : (
            <p className="fk-muted">
              Pick a bundle from the dropdown above or add sessions to calculate your price.
            </p>
          )}

          <button
            type="button"
            className="fk-place-order-btn"
            disabled={!canPay}
            onClick={handleCheckout}
          >
            {busy
              ? "Processing…"
              : isSpoc
                ? "Pay with Eternian Money"
                : "Place Order"}
            {!busy && <ArrowRight size={17} />}
          </button>

          <p className="fk-wallet-note">
            <Wallet size={13} />
            <span>
              {isSpoc
                ? "Deducted from your ETN wallet."
                : "Safe & secure Razorpay payments."}
            </span>
          </p>
        </aside>
      </div>

      {/* PURCHASED ENTITLEMENTS */}
      <section className="fk-orders-card">
        <div className="fk-orders-head">
          <h2>Purchased sessions</h2>
          <div className="fk-orders-actions">
            <button
              type="button"
              onClick={refreshEntitlements}
              disabled={refreshing}
            >
              <RefreshCw size={13} className={refreshing ? "is-spin" : ""} />
              <span>{refreshing ? "Syncing" : "Refresh"}</span>
            </button>
            <span className="fk-count-pill">{entitlements.length}</span>
          </div>
        </div>

        {entitlements.length === 0 ? (
          <p className="fk-muted">Purchased session credits will appear here.</p>
        ) : (
          <ul className="fk-orders-list">
            {entitlements.map((entitlement) => {
              const statusKey = String(entitlement.status || "AVAILABLE").toLowerCase();
              const isMizuReady =
                entitlement.service_key === "MIZU_SESSION" &&
                entitlement.status === "AVAILABLE";

              return (
                <li key={entitlement.id} className={`fk-order-row is-${statusKey}`}>
                  <div>
                    <strong>
                      {SERVICE_LABELS[entitlement.service_key] || entitlement.service_key}
                    </strong>
                    <span>{getEntitlementStatus(entitlement)}</span>
                  </div>
                  {isMizuReady ? (
                    <button
                      type="button"
                      className="fk-redeem-btn"
                      onClick={() => redeemMizu(entitlement.id)}
                    >
                      Start Mizu
                    </button>
                  ) : (
                    <span className={`fk-status-badge is-${statusKey}`}>
                      {entitlement.status || "AVAILABLE"}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* MOBILE STICKY ORDER BAR */}
      {totalCount > 0 && (
        <div className="fk-mobile-bar" role="region" aria-label="Checkout bar">
          <div>
            <strong>{quoteLoading ? "Updating…" : formatMoney(currency, displayedTotal)}</strong>
            <span>{totalCount} session{totalCount > 1 ? "s" : ""}</span>
          </div>
          <button
            type="button"
            className="fk-place-order-btn"
            disabled={!canPay}
            onClick={handleCheckout}
          >
            {busy ? "Processing…" : "Place Order"}
          </button>
        </div>
      )}
    </section>
  );
}