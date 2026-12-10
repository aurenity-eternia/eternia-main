import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../api";

const PRESET_AMOUNTS = [50, 100, 250, 500];
const XP_PER_ETN = 5; // 5 XP = 1 Eternian Money (ETN)

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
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
  const [txFilter, setTxFilter] = useState("ALL"); // "ALL" | "CREDIT" | "DEBIT"

  // Live synced XP & Balance state
  const [liveBalance, setLiveBalance] = useState(Number(balance) || 0);
  const [liveXp, setLiveXp] = useState(resolvedXp);

  // XP -> ETN Converter state
  const maxConvertibleXp = Math.floor(liveXp / XP_PER_ETN) * XP_PER_ETN;
  const [xpToConvert, setXpToConvert] = useState(maxConvertibleXp >= 5 ? 5 : 0);
  const [convertingXp, setConvertingXp] = useState(false);

  // Referral Code Redemption state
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
        theme: { color: "#24074d" },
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

  const filteredTransactions = (transactions || []).filter((tx) => {
    const isCredit = tx.type === "CREDIT" || Number(tx.amount) > 0;
    if (txFilter === "CREDIT") return isCredit;
    if (txFilter === "DEBIT") return !isCredit;
    return true;
  });

  return (
    <div className="usr-section">
      <style>{`
        .wlt-top-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          margin-bottom: 1.5rem;
          flex-wrap: wrap;
        }
        .wlt-top-bar h1 {
          margin: 2px 0 4px;
          font-size: clamp(1.55rem, 4.2vw, 2rem);
          font-weight: 800;
          color: #160c28;
          letter-spacing: -0.02em;
        }
        .wlt-pills-row {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .wlt-rate-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: #ffffff;
          border: 1px solid #e4d8f8;
          border-radius: 999px;
          padding: 9px 18px;
          font-size: 0.84rem;
          font-weight: 700;
          color: #24074d;
          box-shadow: 0 8px 20px rgba(45, 16, 84, 0.05);
        }
        .wlt-main-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.05fr) minmax(0, 1.15fr);
          gap: 22px;
          align-items: start;
        }
        .wlt-left-stack {
          display: flex;
          flex-direction: column;
          gap: 20px;
          min-width: 0;
        }
        .wlt-panel {
          background: rgba(255, 255, 255, 0.96);
          border-radius: 24px;
          padding: 24px;
          border: 1px solid #ebe2fa;
          box-shadow: 0 12px 32px rgba(45, 16, 84, 0.05);
          min-width: 0;
        }

        /* Hero Balance Card */
        .wlt-hero-card {
          position: relative;
          border-radius: 20px;
          padding: 24px;
          background:
            radial-gradient(circle at 82% 20%, rgba(192, 132, 252, 0.34), transparent 55%),
            linear-gradient(145deg, #1b0a33 0%, #341163 58%, #160829 100%);
          color: #ffffff;
          overflow: hidden;
          margin-bottom: 1.4rem;
          border: 1px solid rgba(255, 255, 255, 0.16);
          box-shadow:
            0 16px 34px rgba(36, 7, 77, 0.24),
            inset 0 1px 0 rgba(255, 255, 255, 0.24);
        }
        .wlt-hero-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          margin-bottom: 14px;
        }
        .wlt-hero-label {
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.09em;
          text-transform: uppercase;
          color: rgba(233, 213, 255, 0.84);
        }
        .wlt-hero-chip {
          padding: 4px 11px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.12);
          border: 1px solid rgba(255, 255, 255, 0.2);
          font-size: 0.72rem;
          font-weight: 700;
          color: #f3e8ff;
        }
        .wlt-hero-balance {
          margin: 0;
          font-size: clamp(1.85rem, 6vw, 2.25rem);
          font-weight: 800;
          letter-spacing: -0.02em;
          line-height: 1.1;
        }
        .wlt-hero-balance span {
          font-size: 1.05rem;
          font-weight: 600;
          color: #e9d5ff;
          margin-left: 6px;
        }
        .wlt-hero-perks {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 16px;
          padding-top: 14px;
          border-top: 1px solid rgba(255, 255, 255, 0.12);
          font-size: 0.75rem;
          color: rgba(255, 255, 255, 0.82);
        }
        .wlt-perk-tag {
          padding: 3px 10px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.08);
        }

        /* Preset Chips */
        .wlt-preset-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
          margin: 12px 0 14px;
        }
        .wlt-preset-btn {
          width: 100% !important;
          padding: 10px 8px;
          border-radius: 14px;
          font-size: 0.84rem;
          font-weight: 700;
          cursor: pointer;
          text-align: center;
          transition: all 0.18s ease;
        }
        .wlt-preset-btn.active {
          background: #24074d;
          color: #ffffff;
          border: 1.5px solid #24074d;
          box-shadow: 0 6px 14px rgba(36, 7, 77, 0.2);
        }
        .wlt-preset-btn.inactive {
          background: #f6f1fd;
          color: #2b0d52;
          border: 1.5px solid #e4d7f7;
        }
        .wlt-preset-btn.inactive:hover:not(:disabled) {
          background: #ece2fb;
          border-color: #cbb5f2;
        }
        .wlt-preset-btn:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }

        /* Currency Input Wrapper */
        .wlt-input-box {
          position: relative;
          display: flex;
          align-items: center;
          margin-bottom: 14px;
        }
        .wlt-currency-prefix {
          position: absolute;
          left: 16px;
          font-size: 0.95rem;
          font-weight: 800;
          color: #24074d;
          pointer-events: none;
        }
        .wlt-amount-input {
          width: 100%;
          padding: 13px 115px 13px 44px;
          border-radius: 16px;
          border: 1.5px solid #dfd2f5;
          background: #faf7ff;
          font-size: 16px;
          font-weight: 700;
          color: #160c28;
          outline: none;
          box-sizing: border-box;
          transition: border-color 0.18s ease, background 0.18s ease;
        }
        .wlt-amount-input:focus {
          border-color: #5b21b6;
          background: #ffffff;
          box-shadow: 0 0 0 3px rgba(91, 33, 182, 0.1);
        }
        .wlt-etn-preview {
          position: absolute;
          right: 12px;
          padding: 4px 10px;
          border-radius: 999px;
          background: #efe7fb;
          color: #3b126e;
          font-size: 0.76rem;
          font-weight: 700;
          pointer-events: none;
        }
        .wlt-pay-btn {
          width: 100% !important;
          padding: 13px 20px;
          border-radius: 999px;
          border: none;
          background: linear-gradient(90deg, #4c1d95 0%, #24074d 100%);
          color: #ffffff;
          font-size: 0.94rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 10px 22px rgba(36, 7, 77, 0.24);
          transition: transform 0.18s ease, box-shadow 0.18s ease;
        }
        .wlt-pay-btn:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 14px 26px rgba(36, 7, 77, 0.32);
        }
        .wlt-pay-btn:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        /* Referral Code Form Row */
        .wlt-ref-row {
          display: flex;
          gap: 10px;
          align-items: center;
          margin-top: 12px;
          flex-wrap: wrap;
        }
        .wlt-ref-input {
          flex: 1;
          min-width: 170px;
          padding: 12px 15px;
          border-radius: 14px;
          border: 1.5px solid #dfd2f5;
          background: #faf7ff;
          color: #160c28;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 16px;
          font-weight: 800;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          outline: none;
          box-sizing: border-box;
        }
        .wlt-ref-input:focus {
          border-color: #5b21b6;
          background: #ffffff;
          box-shadow: 0 0 0 3px rgba(91, 33, 182, 0.1);
        }
        .wlt-ref-btn {
          width: auto !important;
          margin: 0 !important;
          padding: 12px 22px;
          border-radius: 999px;
          border: none;
          background: linear-gradient(90deg, #4c1d95 0%, #24074d 100%);
          color: #ffffff;
          font-size: 0.86rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          box-shadow: 0 8px 18px rgba(36, 7, 77, 0.22);
        }
        .wlt-ref-btn:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        /* XP Converter Accent Banner */
        .wlt-xp-banner {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding: 14px 16px;
          border-radius: 16px;
          background: linear-gradient(135deg, #f5effe 0%, #ede3fc 100%);
          border: 1px solid #decdf7;
          margin-bottom: 14px;
          flex-wrap: wrap;
        }

        /* History Panel */
        .wlt-hist-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          margin-bottom: 14px;
          flex-wrap: wrap;
        }
        .wlt-filter-group {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .wlt-filter-pill {
          width: auto !important;
          padding: 6px 13px;
          border-radius: 999px;
          border: none;
          font-size: 0.76rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.16s ease;
        }
        .wlt-filter-pill.active {
          background: #24074d;
          color: #ffffff;
        }
        .wlt-filter-pill.inactive {
          background: #f2ebfc;
          color: #5b4d73;
        }
        .wlt-tx-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
          max-height: 760px;
          overflow-y: auto;
          padding-right: 2px;
        }
        .wlt-tx-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 13px 15px;
          border-radius: 15px;
          background: #faf7ff;
          border: 1px solid #ece3fa;
          transition: border-color 0.16s ease, transform 0.16s ease;
        }
        .wlt-tx-row:hover {
          border-color: #cbb5f2;
          transform: translateX(2px);
        }
        .wlt-tx-icon {
          width: 38px;
          height: 38px;
          border-radius: 11px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 800;
          font-size: 0.95rem;
          flex-shrink: 0;
        }

        @media (max-width: 900px) {
          .wlt-main-grid {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 520px) {
          .wlt-panel,
          .wlt-hero-card {
            padding: 16px;
            border-radius: 18px;
          }
          .wlt-preset-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .wlt-ref-btn {
            width: 100% !important;
          }
        }
      `}</style>

      {/* HEADER */}
      <div className="wlt-top-bar">
        <div>
          <div className="usr-kicker">ETERNIAN WALLET · INSTANT CREDITS</div>
          <h1>Wallet &amp; Top-Up</h1>
          <p className="usr-sub">
            Convert INR (₹1 = 1 ETN), redeem Wellbeing XP, or claim a referral code to unlock sessions.
          </p>
        </div>

        <div className="wlt-pills-row">
          <div className="wlt-rate-pill">
            <span>⚡ 5 XP = 1 ETN</span>
          </div>
          <div className="wlt-rate-pill">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#4c1d95"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v10M9 10h6M9 14h6" />
            </svg>
            <span>₹1 INR = 1 ETN</span>
          </div>
        </div>
      </div>

      {/* 2-COLUMN WALLET & LEDGER GRID */}
      <div className="wlt-main-grid">
        {/* LEFT COLUMN: RAZORPAY TOP-UP + XP CONVERTER + REFERRAL REDEEM */}
        <div className="wlt-left-stack">
          {/* 1. BALANCE CARD & RAZORPAY TOP-UP */}
          <form className="wlt-panel" onSubmit={handleTopUp}>
            <div className="wlt-hero-card">
              <div className="wlt-hero-top">
                <span className="wlt-hero-label">Available Balance</span>
                <span className="wlt-hero-chip">Eternian Pass · {liveXp} XP</span>
              </div>

              <h2 className="wlt-hero-balance">
                {liveBalance}
                <span>ETN</span>
              </h2>

              <div className="wlt-hero-perks">
                <span className="wlt-perk-tag">🩺 Expert Video: 10 ETN</span>
                <span className="wlt-perk-tag">💬 Peer Chat: 5 ETN</span>
                <span className="wlt-perk-tag">🎙️ BlackBox Voice</span>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: "1.05rem", color: "#160c28" }}>
                Add Money to Wallet
              </h3>
              <small style={{ color: "#6b5e82", fontWeight: 600 }}>Select or enter INR</small>
            </div>

            <div className="wlt-preset-grid">
              {PRESET_AMOUNTS.map((amt) => {
                const isSelected = numericAmount === amt;
                return (
                  <button
                    key={amt}
                    type="button"
                    className={`wlt-preset-btn ${isSelected ? "active" : "inactive"}`}
                    onClick={() => setAmountInr(amt)}
                  >
                    ₹{amt}
                  </button>
                );
              })}
            </div>

            <div className="wlt-input-box">
              <span className="wlt-currency-prefix">₹</span>
              <input
                type="number"
                min="1"
                className="wlt-amount-input"
                style={{ paddingLeft: "36px" }}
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

            <div
              style={{
                marginTop: "12px",
                textAlign: "center",
                fontSize: "0.76rem",
                color: "#6b5e82",
              }}
            >
              🔒 Secured by Razorpay · Instant wallet credit upon payment
            </div>
          </form>

          {/* 2. REDEEM REFERRAL CODE FOR ETERNIAN MONEY */}
          <form className="wlt-panel" onSubmit={handleRedeemReferral}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "1.05rem", color: "#160c28" }}>
                  Redeem Referral Code
                </h3>
                <small style={{ color: "#6b5e82", fontWeight: 600 }}>
                  Enter a referral code to add Eternian Money (ETN) directly to your wallet
                </small>
              </div>
              <span
                style={{
                  padding: "4px 11px",
                  borderRadius: "999px",
                  background: "#fef3c7",
                  color: "#92400e",
                  fontSize: "0.75rem",
                  fontWeight: 800,
                }}
              >
                🎁 Bonus ETN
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

          {/* 3. XP TO ETERNIAN MONEY CONVERTER (5 XP = 1 ETN) */}
          <form className="wlt-panel" onSubmit={handleXpConversion}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", gap: "8px", flexWrap: "wrap" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "1.05rem", color: "#160c28" }}>
                  Convert XP to Eternian Money
                </h3>
                <small style={{ color: "#6b5e82", fontWeight: 600 }}>
                  Redeem Wellbeing XP in multiples of 5
                </small>
              </div>
              <span
                style={{
                  padding: "4px 11px",
                  borderRadius: "999px",
                  background: "#f3ecfc",
                  color: "#4c1d95",
                  fontSize: "0.75rem",
                  fontWeight: 800,
                }}
              >
                5 XP = 1 ETN
              </span>
            </div>

            <div className="wlt-xp-banner">
              <div>
                <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "#5b4d73", textTransform: "uppercase" }}>
                  Your Wellbeing XP
                </div>
                <div style={{ fontSize: "1.3rem", fontWeight: 800, color: "#24074d" }}>
                  {liveXp} XP
                </div>
              </div>

              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "#5b4d73", textTransform: "uppercase" }}>
                  Max Convertible
                </div>
                <div style={{ fontSize: "1rem", fontWeight: 800, color: "#15803d" }}>
                  {maxConvertibleXp} XP → {Math.floor(maxConvertibleXp / XP_PER_ETN)} ETN
                </div>
              </div>
            </div>

            {/* Quick XP Preset Buttons */}
            <div className="wlt-preset-grid">
              {[5, 25, 50].map((xpPreset) => (
                <button
                  key={xpPreset}
                  type="button"
                  disabled={maxConvertibleXp < xpPreset}
                  className={`wlt-preset-btn ${
                    validXpStep === xpPreset && maxConvertibleXp >= xpPreset ? "active" : "inactive"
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
                  validXpStep === maxConvertibleXp && maxConvertibleXp >= 5 ? "active" : "inactive"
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
              <span
                className="wlt-etn-preview"
                style={{ background: "#dcfce7", color: "#15803d" }}
              >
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
          </form>
        </div>

        {/* RIGHT PANEL: WALLET TRANSACTION HISTORY */}
        <div className="wlt-panel">
          <div className="wlt-hist-head">
            <div>
              <h3 style={{ margin: 0, fontSize: "1.08rem", color: "#160c28" }}>
                Wallet History
              </h3>
              <small style={{ color: "#6b5e82", fontSize: "0.78rem" }}>
                {(transactions || []).length} total transaction
                {(transactions || []).length === 1 ? "" : "s"}
              </small>
            </div>

            <div className="wlt-filter-group">
              <button
                type="button"
                className={`wlt-filter-pill ${txFilter === "ALL" ? "active" : "inactive"}`}
                onClick={() => setTxFilter("ALL")}
              >
                All
              </button>
              <button
                type="button"
                className={`wlt-filter-pill ${txFilter === "CREDIT" ? "active" : "inactive"}`}
                onClick={() => setTxFilter("CREDIT")}
              >
                Added
              </button>
              <button
                type="button"
                className={`wlt-filter-pill ${txFilter === "DEBIT" ? "active" : "inactive"}`}
                onClick={() => setTxFilter("DEBIT")}
              >
                Spent
              </button>
            </div>
          </div>

          {filteredTransactions.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "3rem 1.25rem",
                borderRadius: "18px",
                background: "#faf7ff",
                border: "1px dashed #dfd1f7",
                color: "#6b5e82",
              }}
            >
              <div style={{ fontSize: "1.8rem", marginBottom: "6px" }}>💳</div>
              <strong style={{ display: "block", color: "#160c28", fontSize: "0.95rem" }}>
                No wallet transactions yet
              </strong>
              <span style={{ fontSize: "0.82rem" }}>
                Top up your Eternian Wallet, claim a referral code, or convert XP on the left to see your history here.
              </span>
            </div>
          ) : (
            <div className="wlt-tx-list">
              {filteredTransactions.map((tx) => {
                const isCredit = tx.type === "CREDIT" || Number(tx.amount) > 0;
                return (
                  <div key={tx.id} className="wlt-tx-row">
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
                      <div
                        className="wlt-tx-icon"
                        style={{
                          background: isCredit ? "#dcfce7" : "#efe7fb",
                          color: isCredit ? "#15803d" : "#4c1d95",
                        }}
                      >
                        {isCredit ? "↙" : "↗"}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <strong
                          style={{
                            display: "block",
                            color: "#160c28",
                            fontSize: "0.9rem",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {tx.description || (isCredit ? "Wallet Top-Up" : "Session Spend")}
                        </strong>
                        <small style={{ display: "block", color: "#6b5e82", fontSize: "0.78rem" }}>
                          {new Date(tx.created_at).toLocaleString()}
                        </small>
                      </div>
                    </div>

                    <span
                      style={{
                        padding: "5px 12px",
                        borderRadius: "999px",
                        fontSize: "0.8rem",
                        fontWeight: 800,
                        whiteSpace: "nowrap",
                        background: isCredit ? "#dcfce7" : "#fee2e2",
                        color: isCredit ? "#15803d" : "#b91c1c",
                        flexShrink: 0,
                      }}
                    >
                      {isCredit ? `+${Math.abs(tx.amount)} ETN` : `-${Math.abs(tx.amount)} ETN`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}