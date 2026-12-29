import React, { useEffect, useMemo, useState } from "react";
import {
  Wallet,
  Zap,
  Gift,
  Lock,
  ArrowDownLeft,
  ArrowUpRight,
  CreditCard,
  Sparkles,
} from "lucide-react";
import { api } from "../../api";
import loadRazorpayScript from "../../utils/loadRazorpayScript";
import "../../style/WalletTab.css";

const PRESET_AMOUNTS = [50, 100, 250, 500];
const XP_PER_ETN = 5; // 5 XP = 1 Eternian Money (ETN)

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
  const [txFilter, setTxFilter] = useState("ALL"); // "ALL" | "CREDIT" | "DEBIT"

  const [liveBalance, setLiveBalance] = useState(Number(balance) || 0);
  const [liveXp, setLiveXp] = useState(resolvedXp);

  const maxConvertibleXp = Math.floor(liveXp / XP_PER_ETN) * XP_PER_ETN;
  const [xpToConvert, setXpToConvert] = useState(maxConvertibleXp >= 5 ? 5 : 0);
  const [convertingXp, setConvertingXp] = useState(false);

  const [referralCode, setReferralCode] = useState("");
  const [redeemingReferral, setRedeemingReferral] = useState(false);

  useEffect(() => {
    setLiveBalance(Number(balance) || 0);
  }, [balance]);

  useEffect(() => {
    setLiveXp(resolvedXp);
  }, [resolvedXp]);

  useEffect(() => {
    if (maxConvertibleXp >= 5 && (xpToConvert === 0 || xpToConvert > maxConvertibleXp)) {
      setXpToConvert(Math.min(25, maxConvertibleXp));
    } else if (maxConvertibleXp < 5) {
      setXpToConvert(0);
    }
  }, [maxConvertibleXp]);

  const validXpStep = useMemo(() => {
    const parsed = Math.floor(Number(xpToConvert) || 0);
    return Math.floor(parsed / XP_PER_ETN) * XP_PER_ETN;
  }, [xpToConvert]);

  const convertedEtnPreview = Math.floor(validXpStep / XP_PER_ETN);
  const canConvertXp =
    !convertingXp && validXpStep >= XP_PER_ETN && validXpStep <= liveXp;

  async function handleTopUp(e) {
    e.preventDefault();
    const numericAmount = Number(amountInr);
    if (!numericAmount || numericAmount < 1) {
      if (notify) notify("Enter a valid INR amount (minimum ₹1).");
      return;
    }

    setLoading(true);
    try {
      const res = await api("/user/wallet/order", {
        method: "POST",
        body: JSON.stringify({ amountInr: numericAmount }),
      });

      if (res.demoMode) {
        if (notify) notify(res.message || `Added ${numericAmount} Eternian Money!`);
        if (onRefresh) onRefresh();
        return;
      }

      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded || !window.Razorpay) {
        if (notify) {
          notify(
            "Failed to load Razorpay Checkout SDK. Check your internet connection or ad-blocker."
          );
        }
        return;
      }

      const options = {
        key: res.keyId,
        amount: res.order.amount,
        currency: res.order.currency || "INR",
        name: "Eternia Wellbeing",
        description: `Add ${res.eternianCoins} Eternian Money`,
        order_id: res.order.id,
        handler: async function (response) {
          try {
            const verifyRes = await api("/user/wallet/verify", {
              method: "POST",
              body: JSON.stringify(response),
            });
            if (notify) notify(verifyRes.message || "Wallet topped up successfully!");
            if (onRefresh) onRefresh();
          } catch (err) {
            if (notify) notify(err.message);
          }
        },
        theme: { color: "#2b0f54" },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (response) {
        if (notify) notify(response.error?.description || "Payment failed.");
      });
      rzp.open();
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleXpConversion(e) {
    e.preventDefault();
    if (!canConvertXp) return;

    setConvertingXp(true);
    try {
      const res = await api("/user/wallet/convert-xp", {
        method: "POST",
        body: JSON.stringify({ xpAmount: validXpStep }),
      });

      if (typeof res.newXp === "number") setLiveXp(res.newXp);
      if (typeof res.newBalance === "number") setLiveBalance(res.newBalance);

      if (notify) {
        notify(
          res.message ||
            `Converted ${validXpStep} XP into +${convertedEtnPreview} ETN!`
        );
      }

      if (onRefresh) onRefresh();
    } catch (err) {
      if (notify) notify(err.message || "Failed to convert XP.");
    } finally {
      setConvertingXp(false);
    }
  }

  async function handleRedeemReferral(e) {
    e.preventDefault();
    const cleanCode = referralCode.trim().toUpperCase();
    if (!cleanCode) {
      if (notify) notify("Please enter a referral code.");
      return;
    }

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

      if (notify) {
        notify(
          res.message ||
            `Referral code applied! +${res.bonusCredits ?? 0} ETN added.`
        );
      }
      if (onRefresh) onRefresh();
    } catch (err) {
      if (notify) notify(err.message || "Invalid or already used referral code.");
    } finally {
      setRedeemingReferral(false);
    }
  }

  const numericAmount = Math.max(0, Number(amountInr) || 0);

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

  const filteredTransactions = (transactions || []).filter((tx) => {
    const isCredit = tx.type === "CREDIT" || Number(tx.amount) > 0;
    if (txFilter === "CREDIT") return isCredit;
    if (txFilter === "DEBIT") return !isCredit;
    return true;
  });

  return (
    <div className="usr-section">
      <div className="wlt-wrapper">
        {/* HERO HEADER */}
        <div className="wlt-hero">
          <div>
            <div className="wlt-badge">
              <Wallet size={13} strokeWidth={2.2} />
              <span>ETERNIAN WALLET · INSTANT CREDITS</span>
            </div>
            <h1>Wallet &amp; Top-Up</h1>
            <p className="wlt-hero-sub">
              Convert INR (₹1 = 1 ETN), redeem Wellbeing XP, or claim a referral code.
            </p>
          </div>

          <div className="wlt-pills-row">
            <div className="wlt-rate-pill">
              <Zap size={15} color="#5c347d" />
              <span>5 XP = 1 ETN</span>
            </div>
            <div className="wlt-rate-pill">
              <Sparkles size={15} color="#5c347d" />
              <span>₹1 INR = 1 ETN</span>
            </div>
          </div>
        </div>

        {/* 2-COLUMN GRID */}
        <div className="wlt-main-grid">
          <div className="wlt-left-stack">
            {/* 1. BALANCE CARD & RAZORPAY TOP-UP */}
            <form className="wlt-panel" onSubmit={handleTopUp}>
              <div className="wlt-hero-card">
                <div className="wlt-hero-top">
                  <span className="wlt-hero-label">Available Balance</span>
                  {/* <span className="wlt-hero-chip">
                    <Sparkles size={12} />
                    <span>Eternian Pass · {liveXp} XP</span>
                  </span> */}
                </div>

                <h2 className="wlt-hero-balance">
                  {liveBalance}
                  <span>ETN</span>
                </h2>

                <div className="wlt-hero-perks">
                  <span className="wlt-perk-tag">Expert Video: 10 ETN</span>
                  <span className="wlt-perk-tag">Peer Chat: 5 ETN</span>
                  <span className="wlt-perk-tag">BlackBox Voice</span>
                </div>
              </div>

              <div className="wlt-panel-head">
                <h3 className="wlt-panel-title">Add Money to Wallet</h3>
                <span className="wlt-panel-sub">Select or enter INR</span>
              </div>

              <div className="wlt-preset-grid">
                {PRESET_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    className={`wlt-preset-btn ${
                      numericAmount === amt ? "active" : "inactive"
                    }`}
                    onClick={() => setAmountInr(amt)}
                  >
                    ₹{amt}
                  </button>
                ))}
              </div>

              <div className="wlt-input-box">
                <span className="wlt-currency-prefix">₹</span>
                <input
                  type="number"
                  min="1"
                  className="wlt-amount-input"
                  value={amountInr}
                  onChange={(e) => setAmountInr(e.target.value)}
                  placeholder="Enter amount in INR"
                />
                <span className="wlt-etn-preview">= {numericAmount} ETN</span>
              </div>

              <button type="submit" className="wlt-pay-btn" disabled={loading}>
                {loading
                  ? "Opening Razorpay..."
                  : `Pay ₹${numericAmount} & Add ${numericAmount} ETN`}
              </button>

              <div className="wlt-security-note">
                <Lock size={13} />
                <span>Secured by Razorpay · Instant wallet credit upon payment</span>
              </div>
            </form>

            {/* 2. REFERRAL CODE REDEMPTION */}
            <form className="wlt-panel" onSubmit={handleRedeemReferral}>
              <div className="wlt-panel-head">
                <div>
                  <h3 className="wlt-panel-title">Redeem Referral Code</h3>
                  <span className="wlt-panel-sub">
                    Apply a referral code to add bonus ETN directly
                  </span>
                </div>
                <span className="wlt-badge-amber">
                  <Gift size={13} />
                  <span>Bonus ETN</span>
                </span>
              </div>

              <div className="wlt-ref-row">
                <input
                  type="text"
                  className="wlt-ref-input"
                  placeholder="Enter code (e.g. REF-A1B2)"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                />
                <button
                  type="submit"
                  className="wlt-ref-btn"
                  disabled={redeemingReferral || !referralCode.trim()}
                >
                  {redeemingReferral ? "Applying..." : "Claim ETN"}
                </button>
              </div>
            </form>

            {/* 3. XP TO ETN CONVERTER
            <form className="wlt-panel" onSubmit={handleXpConversion}>
              <div className="wlt-panel-head">
                <div>
                  <h3 className="wlt-panel-title">Convert XP to Eternian Money</h3>
                  <span className="wlt-panel-sub">
                    Redeem Wellbeing XP in multiples of 5
                  </span>
                </div>
                <span className="wlt-badge-purple">
                  <Zap size={13} />
                  <span>5 XP = 1 ETN</span>
                </span>
              </div>

              <div className="wlt-xp-banner">
                <div>
                  <div className="wlt-xp-caption">Your Wellbeing XP</div>
                  <div className="wlt-xp-value">{liveXp} XP</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div className="wlt-xp-caption">Max Convertible</div>
                  <div className="wlt-xp-max">
                    {maxConvertibleXp} XP → {Math.floor(maxConvertibleXp / XP_PER_ETN)} ETN
                  </div>
                </div>
              </div>

              <div className="wlt-preset-grid">
                {[5, 25, 50].map((xpPreset) => (
                  <button
                    key={xpPreset}
                    type="button"
                    disabled={maxConvertibleXp < xpPreset}
                    className={`wlt-preset-btn ${
                      validXpStep === xpPreset && maxConvertibleXp >= xpPreset
                        ? "active"
                        : "inactive"
                    }`}
                    onClick={() => setXpToConvert(xpPreset)}
                  >
                    {xpPreset} XP
                  </button>
                ))}
                <button
                  type="button"
                  disabled={maxConvertibleXp < 5}
                  className={`wlt-preset-btn ${
                    validXpStep === maxConvertibleXp && maxConvertibleXp >= 5
                      ? "active"
                      : "inactive"
                  }`}
                  onClick={() => setXpToConvert(maxConvertibleXp)}
                >
                  Max
                </button>
              </div>

              <div className="wlt-input-box">
                <span className="wlt-currency-prefix">XP</span>
                <input
                  type="number"
                  min="0"
                  max={maxConvertibleXp}
                  step="5"
                  className="wlt-amount-input"
                  value={xpToConvert}
                  onChange={(e) => setXpToConvert(e.target.value)}
                  placeholder="Enter XP (multiples of 5)"
                />
                <span className="wlt-etn-preview wlt-etn-preview--gain">
                  = +{convertedEtnPreview} ETN
                </span>
              </div>

              <button type="submit" className="wlt-pay-btn" disabled={!canConvertXp}>
                {convertingXp
                  ? "Converting XP..."
                  : maxConvertibleXp < 5
                    ? "Earn at least 5 XP to convert"
                    : `Convert ${validXpStep} XP → +${convertedEtnPreview} ETN`}
              </button>
            </form> */}
          </div>

          {/* RIGHT PANEL: TRANSACTION LEDGER */}
          <div className="wlt-panel">
            <div className="wlt-hist-head">
              <div>
                <h3 className="wlt-panel-title">Wallet History</h3>
                <span className="wlt-panel-sub">
                  {(transactions || []).length} total transaction
                  {(transactions || []).length === 1 ? "" : "s"}
                </span>
              </div>

              <div className="wlt-filter-group">
                {["ALL", "CREDIT", "DEBIT"].map((filterKey) => (
                  <button
                    key={filterKey}
                    type="button"
                    className={`wlt-filter-pill ${
                      txFilter === filterKey ? "active" : "inactive"
                    }`}
                    onClick={() => setTxFilter(filterKey)}
                  >
                    {filterKey === "ALL"
                      ? "All"
                      : filterKey === "CREDIT"
                        ? "Added"
                        : "Spent"}
                  </button>
                ))}
              </div>
            </div>

            <div className="wlt-summary-strip">
              <div className="wlt-summary-card">
                <div className="wlt-summary-label">Total Added</div>
                <div className="wlt-summary-num wlt-summary-num--credit">
                  +{totalAdded} ETN
                </div>
              </div>
              <div className="wlt-summary-card">
                <div className="wlt-summary-label">Total Spent</div>
                <div className="wlt-summary-num wlt-summary-num--debit">
                  -{totalSpent} ETN
                </div>
              </div>
            </div>

            {filteredTransactions.length === 0 ? (
              <div className="wlt-empty-state">
                <div className="wlt-empty-icon">
                  <CreditCard size={20} />
                </div>
                <strong style={{ display: "block", color: "#160c28", fontSize: "0.95rem" }}>
                  No wallet transactions yet
                </strong>
                <span style={{ fontSize: "0.82rem" }}>
                  Top up your Eternian Wallet, claim a referral code, or convert XP to see activity here.
                </span>
              </div>
            ) : (
              <div className="wlt-tx-list">
                {filteredTransactions.map((tx) => {
                  const isCredit = tx.type === "CREDIT" || Number(tx.amount) > 0;
                  return (
                    <div key={tx.id} className="wlt-tx-row">
                      <div className="wlt-tx-left">
                        <div
                          className={`wlt-tx-icon ${
                            isCredit ? "wlt-tx-icon--credit" : "wlt-tx-icon--debit"
                          }`}
                        >
                          {isCredit ? (
                            <ArrowDownLeft size={18} />
                          ) : (
                            <ArrowUpRight size={18} />
                          )}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <strong className="wlt-tx-title">
                            {tx.description || (isCredit ? "Wallet Top-Up" : "Session Spend")}
                          </strong>
                          <small className="wlt-tx-date">
                            {new Date(tx.created_at).toLocaleString()}
                          </small>
                        </div>
                      </div>

                      <span
                        className={`wlt-tx-amount ${
                          isCredit ? "wlt-tx-amount--credit" : "wlt-tx-amount--debit"
                        }`}
                      >
                        {isCredit
                          ? `+${Math.abs(tx.amount)} ETN`
                          : `-${Math.abs(tx.amount)} ETN`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}