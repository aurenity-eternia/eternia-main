import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Lock, RefreshCw } from "lucide-react";
import { api } from "../../api";
import loadRazorpayScript from "../../utils/loadRazorpayScript";
import "../../style/WalletTab.css";

const PRESET_AMOUNTS = [50, 100, 250, 500];

function formatTxDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function WalletTab({
  balance = 0,
  xp = 0,
  profile = null,
  transactions = [],
  onRefresh,
  notify,
}) {
  const resolvedXp = Number(
    xp || profile?.xp_points || profile?.xp || profile?.total_xp || 0
  );

  const [amountInr, setAmountInr] = useState(100);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [txFilter, setTxFilter] = useState("ALL");

  const [liveBalance, setLiveBalance] = useState(Number(balance) || 0);
  const [liveXp, setLiveXp] = useState(resolvedXp);

  const [referralCode, setReferralCode] = useState("");
  const [redeemingReferral, setRedeemingReferral] = useState(false);

  const amountInputRef = useRef(null);

  useEffect(() => {
    setLiveBalance(Number(balance) || 0);
  }, [balance]);

  useEffect(() => {
    setLiveXp(resolvedXp);
  }, [resolvedXp]);

  const numericAmount = Math.max(0, Number(amountInr) || 0);

  async function handleRefresh() {
    if (!onRefresh || refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }

  async function handleTopUp(e) {
    e.preventDefault();
    if (!numericAmount || numericAmount < 1) {
      notify?.("Enter at least ₹1.");
      return;
    }

    setLoading(true);
    try {
      const res = await api("/user/wallet/order", {
        method: "POST",
        body: JSON.stringify({ amountInr: numericAmount }),
      });

      if (res.demoMode) {
        notify?.(res.message || `Added ${numericAmount} ETN.`);
        await onRefresh?.();
        return;
      }

      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded || !window.Razorpay) {
        notify?.("Could not load Razorpay. Check your connection or ad-blocker.");
        return;
      }

      const rzp = new window.Razorpay({
        key: res.keyId,
        amount: res.order.amount,
        currency: res.order.currency || "INR",
        name: "Eternia Wellbeing",
        description: `Add ${res.eternianCoins} ETN`,
        order_id: res.order.id,
        handler: async (response) => {
          try {
            const verifyRes = await api("/user/wallet/verify", {
              method: "POST",
              body: JSON.stringify(response),
            });
            notify?.(verifyRes.message || "Wallet updated.");
            await onRefresh?.();
          } catch (err) {
            notify?.(err.message);
          }
        },
        theme: { color: "#2b0d52" },
      });

      rzp.on("payment.failed", (response) => {
        notify?.(response.error?.description || "Payment failed.");
      });
      rzp.open();
    } catch (err) {
      notify?.(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRedeemReferral(e) {
    e.preventDefault();
    const cleanCode = referralCode.trim().toUpperCase();
    if (!cleanCode) return;

    setRedeemingReferral(true);
    try {
      const res = await api("/auth/redeem-referral", {
        method: "POST",
        body: JSON.stringify({ code: cleanCode }),
      });
      if (typeof res.credits_balance === "number") {
        setLiveBalance(res.credits_balance);
      }
      setReferralCode("");
      notify?.(res.message || `Added +${res.bonusCredits ?? 0} ETN.`);
      await onRefresh?.();
    } catch (err) {
      notify?.(err.message || "Code could not be applied.");
    } finally {
      setRedeemingReferral(false);
    }
  }

  const { totalAdded, totalSpent } = useMemo(() => {
    return (transactions || []).reduce(
      (acc, tx) => {
        const amt = Math.abs(Number(tx.amount) || 0);
        const isCredit = tx.type === "CREDIT" || Number(tx.amount) > 0;
        if (isCredit) acc.totalAdded += amt;
        else acc.totalSpent += amt;
        return acc;
      },
      { totalAdded: 0, totalSpent: 0 }
    );
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    return (transactions || []).filter((tx) => {
      const isCredit = tx.type === "CREDIT" || Number(tx.amount) > 0;
      if (txFilter === "CREDIT") return isCredit;
      if (txFilter === "DEBIT") return !isCredit;
      return true;
    });
  }, [transactions, txFilter]);

  return (
    <div className="usr-section">
      <div className="wlt-page">
        {/* Balance strip */}
        <section className="wlt-balance-card" aria-label="Wallet balance">
          <div className="wlt-balance-main">
            <span className="wlt-kicker">Eternian Money</span>
            <div className="wlt-balance-value">
              {liveBalance} <span>ETN</span>
            </div>
            <p className="wlt-meta">
              ₹1 = 1 ETN · {liveXp} XP available (5 XP = 1 ETN)
            </p>
          </div>

          <div className="wlt-balance-actions">
            <button
              type="button"
              className="wlt-btn-light"
              onClick={() => amountInputRef.current?.focus()}
            >
              Add money
            </button>
            {onRefresh && (
              <button
                type="button"
                className="wlt-btn-ghost"
                onClick={handleRefresh}
                disabled={refreshing}
                aria-label="Refresh wallet"
              >
                <RefreshCw size={15} className={refreshing ? "wlt-spin" : ""} />
              </button>
            )}
          </div>
        </section>

        <div className="wlt-grid">
          {/* Left column: Top-up + Referral */}
          <div className="wlt-col">
            <form className="wlt-card" onSubmit={handleTopUp}>
              <div className="wlt-card-head">
                <h2>Add money</h2>
                <span>UPI, cards &amp; netbanking</span>
              </div>

              <div className="wlt-presets">
                {PRESET_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    className={numericAmount === amt ? "is-active" : ""}
                    onClick={() => setAmountInr(amt)}
                  >
                    ₹{amt}
                  </button>
                ))}
              </div>

              <label className="wlt-field">
                <span className="wlt-prefix">₹</span>
                <input
                  ref={amountInputRef}
                  type="number"
                  min="1"
                  value={amountInr}
                  onChange={(e) => setAmountInr(e.target.value)}
                  placeholder="Amount"
                />
                <span className="wlt-equiv">{numericAmount} ETN</span>
              </label>

              <button type="submit" className="wlt-btn-primary" disabled={loading}>
                {loading ? "Opening Razorpay…" : `Pay ₹${numericAmount}`}
              </button>

              <p className="wlt-foot-note">
                <Lock size={12} />
                Credited immediately after verification
              </p>
            </form>

            <form className="wlt-card" onSubmit={handleRedeemReferral}>
              <div className="wlt-card-head">
                <h2>Referral code</h2>
                <span>Optional bonus</span>
              </div>

              <div className="wlt-inline-form">
                <input
                  type="text"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  placeholder="REF-A1B2"
                  aria-label="Referral code"
                />
                <button
                  type="submit"
                  className="wlt-btn-secondary"
                  disabled={redeemingReferral || !referralCode.trim()}
                >
                  {redeemingReferral ? "Applying…" : "Apply"}
                </button>
              </div>
            </form>
          </div>

          {/* Right column: Passbook */}
          <section className="wlt-card wlt-passbook" aria-label="Transaction history">
            <div className="wlt-passbook-head">
              <h2>Passbook</h2>
              <div className="wlt-tabs" role="tablist">
                {[
                  ["ALL", "All"],
                  ["CREDIT", "Added"],
                  ["DEBIT", "Spent"],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={txFilter === key}
                    className={txFilter === key ? "is-active" : ""}
                    onClick={() => setTxFilter(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="wlt-totals">
              <div>
                <span>Added</span>
                <strong className="is-credit">+{totalAdded} ETN</strong>
              </div>
              <div className="wlt-totals-divider" />
              <div>
                <span>Spent</span>
                <strong className="is-debit">-{totalSpent} ETN</strong>
              </div>
            </div>

            {filteredTransactions.length === 0 ? (
              <p className="wlt-empty">No transactions in this view.</p>
            ) : (
              <ul className="wlt-tx-list">
                {filteredTransactions.map((tx) => {
                  const isCredit = tx.type === "CREDIT" || Number(tx.amount) > 0;
                  return (
                    <li key={tx.id} className="wlt-tx">
                      <span
                        className={`wlt-tx-dir ${isCredit ? "is-credit" : "is-debit"}`}
                        aria-hidden="true"
                      >
                        {isCredit ? (
                          <ArrowDownLeft size={16} />
                        ) : (
                          <ArrowUpRight size={16} />
                        )}
                      </span>
                      <div className="wlt-tx-body">
                        <strong>
                          {tx.description ||
                            (isCredit ? "Wallet top-up" : "Session spend")}
                        </strong>
                        <time dateTime={tx.created_at}>
                          {formatTxDate(tx.created_at)}
                        </time>
                      </div>
                      <span
                        className={`wlt-tx-amt ${isCredit ? "is-credit" : "is-debit"}`}
                      >
                        {isCredit ? "+" : "-"}
                        {Math.abs(Number(tx.amount) || 0)} ETN
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}