import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import QRScanner from "../components/QRScanner";
import { api } from "../api";
import "../style/Auth.css";

const RECOVERY_QUESTIONS = [
  { id: 1, text: "What was the name of your first pet?" },
  { id: 2, text: "In what city or town were you born?" },
  { id: 3, text: "What was the name of your first school?" },
  { id: 4, text: "What is your favorite childhood book?" },
  { id: 5, text: "What is the name of the street you grew up on?" },
  { id: 6, text: "What was your childhood nickname?" },
  { id: 7, text: "What is your favorite comfort food?" },
  { id: 8, text: "Who was your favorite teacher in school?" },
  { id: 9, text: "What was the model of your first mobile phone?" },
  { id: 10, text: "What is your dream travel destination?" },
];

// Extracts Institute / SPOC code whether the QR encodes a plain code, JSON, or a full URL (?spoc=... / ?institute=...)
function extractInstituteCodeFromQR(rawValue) {
  const trimmed = String(rawValue || "").trim();
  if (!trimmed) return "";

  if (trimmed.includes("?") || trimmed.startsWith("http")) {
    try {
      const urlObj = new URL(
        trimmed.startsWith("http")
          ? trimmed
          : `https://eternia.app/${trimmed.replace(/^\?/, "?")}`
      );
      const paramCode =
        urlObj.searchParams.get("spoc") ||
        urlObj.searchParams.get("institute") ||
        urlObj.searchParams.get("code");
      if (paramCode) return paramCode.trim().toUpperCase();
    } catch {
      const match = trimmed.match(/[?&](?:spoc|institute|code)=([^&]+)/i);
      if (match?.[1]) return decodeURIComponent(match[1]).trim().toUpperCase();
    }
  }

  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed);
      const jsonCode =
        parsed.spoc_code ||
        parsed.spocCode ||
        parsed.institute_id ||
        parsed.instituteId ||
        parsed.code;
      if (jsonCode) return String(jsonCode).trim().toUpperCase();
    } catch {
      // Ignore invalid JSON
    }
  }

  return trimmed.toUpperCase();
}

export default function Signup() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // "" (Mode Choice) | "INDIVIDUAL" | "SPOC" | "QUESTIONS"
  const [step, setStep] = useState("");
  const [spocSubMode, setSpocSubMode] = useState("CODE"); // "CODE" | "QR"
  const [instituteCode, setInstituteCode] = useState("");
  const [verifiedInstitute, setVerifiedInstitute] = useState(null);
  const [showScanner, setShowScanner] = useState(false);

  // Account fields
  const [username, setUsername] = useState("");
  const [usernameStatus, setUsernameStatus] = useState(null); // null | "available" | "taken" | "checking"
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [createdProfileId, setCreatedProfileId] = useState(null);

  // 3 Recovery Questions & Answers
  const [selections, setSelections] = useState([
    { questionId: "", answer: "" },
    { questionId: "", answer: "" },
    { questionId: "", answer: "" },
  ]);

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Auto-switch to By SPOC & verify if student arrived via scanned QR URL (?spoc=... or ?institute=...)
  useEffect(() => {
    const paramCode =
      searchParams.get("spoc") ||
      searchParams.get("institute") ||
      searchParams.get("code");

    if (paramCode) {
      const clean = extractInstituteCodeFromQR(paramCode);
      setStep("SPOC");
      setInstituteCode(clean);
      verifyInstituteId(clean);
    }
  }, []);

  async function verifyInstituteId(rawInput) {
    const cleanCode = extractInstituteCodeFromQR(rawInput);
    if (!cleanCode) {
      setError("Please enter or scan a valid Institute ID.");
      return;
    }

    setError("");
    setVerifiedInstitute(null);
    setInstituteCode(cleanCode);
    setBusy(true);

    try {
      const res = await api(`/auth/spoc/${encodeURIComponent(cleanCode)}`);
      setVerifiedInstitute({
        spoc_code: res.spoc.spoc_code || cleanCode,
        institute_name: res.spoc.institute_name || res.spoc.name,
        institute_id: res.spoc.institute_id || null,
      });
    } catch (primaryErr) {
      try {
        const fallback = await api("/auth/validate-spoc", {
          method: "POST",
          body: JSON.stringify({ code: cleanCode }),
        });
        setVerifiedInstitute({
          spoc_code: cleanCode,
          institute_name:
            fallback.spoc?.institution || fallback.spoc?.name || cleanCode,
          institute_id: fallback.spoc?.id || null,
        });
      } catch {
        setError(primaryErr.message || "Invalid or inactive Institute ID.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function checkUsername() {
    const clean = username.trim();
    if (clean.length < 3) {
      setUsernameStatus(null);
      return setError("Username must be at least 3 characters.");
    }
    setError("");
    setUsernameStatus("checking");
    try {
      const r = await api(`/auth/check-username/${encodeURIComponent(clean)}`);
      setUsernameStatus(r.available ? "available" : "taken");
      if (!r.available) {
        setError("Username is already taken. Try another.");
      }
    } catch (e) {
      setUsernameStatus(null);
      setError(e.message);
    }
  }

  async function submitAccount(e) {
    e.preventDefault();
    setError("");

    const cleanUsername = username.trim().toLowerCase();
    if (cleanUsername.length < 3) {
      return setError("Username must be at least 3 characters.");
    }
    if (password.length < 6) {
      return setError("Password must be at least 6 characters.");
    }
    if (password !== confirm) {
      return setError("Passwords do not match.");
    }
    if (!acceptedTerms) {
      return setError("Please accept the terms and conditions.");
    }
    if (step === "SPOC" && !verifiedInstitute) {
      return setError("Please verify your Institute ID or scan the QR code first.");
    }

    setBusy(true);
    try {
      let result;
      if (step === "SPOC") {
        result = await api("/auth/register-spoc", {
          method: "POST",
          body: JSON.stringify({
            spocCode: verifiedInstitute.spoc_code,
            username: cleanUsername,
            password,
          }),
        });
      } else {
        result = await api("/auth/register", {
          method: "POST",
          body: JSON.stringify({
            username: cleanUsername,
            password,
            method: "INDIVIDUAL",
          }),
        });
      }

      setUsername(cleanUsername);
      setCreatedProfileId(result.user.id);
      setStep("QUESTIONS");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function updateSelection(index, field, value) {
    setSelections((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  }

  async function submitRecoveryQuestions(e) {
    e.preventDefault();
    setError("");

    const incomplete = selections.some(
      (s) => !s.questionId || !s.answer.trim()
    );
    if (incomplete) {
      return setError("Please select all 3 questions and provide an answer for each.");
    }

    setBusy(true);
    try {
      await api("/auth/recovery-questions", {
        method: "POST",
        body: JSON.stringify({
          profileId: createdProfileId,
          username,
          answers: selections.map((s) => ({
            questionId: Number(s.questionId),
            answer: s.answer.trim().toLowerCase(),
          })),
        }),
      });
      navigate(`/login?username=${encodeURIComponent(username)}&registered=1`, {
        replace: true,
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const sharedStyles = (
    <style>{`
      .etn-auth-topbar {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        z-index: 30;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 16px 32px;
        pointer-events: none;
      }
      .etn-auth-topbar > * {
        pointer-events: auto;
      }
      .etn-brand-pill {
        display: inline-flex;
        align-items: center;
        gap: 9px;
        padding: 8px 16px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.88);
        backdrop-filter: blur(12px);
        border: 1px solid rgba(109, 40, 217, 0.16);
        color: #24074d;
        font-weight: 800;
        font-size: 1.05rem;
        text-decoration: none;
        box-shadow: 0 8px 24px rgba(36, 7, 77, 0.08);
      }
      .etn-brand-dot {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: linear-gradient(135deg, #6d28d9, #a855f7);
      }
      .etn-signin-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 9px 18px;
        border-radius: 999px;
        background: #24074d;
        color: #ffffff;
        font-size: 0.84rem;
        font-weight: 700;
        text-decoration: none;
        box-shadow: 0 10px 24px rgba(36, 7, 77, 0.22);
        transition: transform 0.18s ease, box-shadow 0.18s ease;
      }
      .etn-signin-chip:hover {
        transform: translateY(-1px);
        box-shadow: 0 14px 28px rgba(36, 7, 77, 0.3);
      }

      /* Landing Choice Cards */
      .etn-choice-header {
        text-align: center;
        max-width: 540px;
        margin: 0 auto 2rem;
      }
      .etn-kicker-badge {
        display: inline-block;
        padding: 5px 14px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.82);
        border: 1px solid #dfd2f7;
        color: #5b21b6;
        font-size: 0.72rem;
        font-weight: 800;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        margin-bottom: 12px;
      }
      .etn-choice-card-enhanced {
        position: relative;
        text-align: left;
        padding: 28px 26px !important;
        border-radius: 24px !important;
        background: rgba(255, 255, 255, 0.88) !important;
        backdrop-filter: blur(16px);
        border: 1px solid rgba(109, 40, 217, 0.16) !important;
        box-shadow: 0 18px 40px rgba(36, 7, 77, 0.09);
        transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.22s ease, border-color 0.22s ease;
      }
      .etn-choice-card-enhanced:hover {
        transform: translateY(-5px);
        border-color: #6d28d9 !important;
        box-shadow: 0 24px 48px rgba(36, 7, 77, 0.16);
      }
      .etn-card-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
        margin-bottom: 14px;
      }
      .etn-icon-circle {
        width: 48px;
        height: 48px;
        border-radius: 15px;
        background: linear-gradient(135deg, #efe7fb 0%, #e1d2fa 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.4rem;
      }
      .etn-card-arrow {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        background: #f5effd;
        color: #24074d;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 800;
        font-size: 0.9rem;
      }
      .etn-choice-card-enhanced strong {
        display: block;
        font-size: 1.15rem;
        color: #160c28;
        margin-bottom: 6px;
      }
      .etn-choice-card-enhanced span {
        display: block;
        font-size: 0.86rem;
        color: #5b4d75;
        line-height: 1.45;
      }

      /* Split-Screen Left Hero Enhancements */
      .etn-hero-steps {
        margin-top: 24px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        text-align: left;
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-radius: 18px;
        padding: 16px 18px;
      }
      .etn-hero-step-row {
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 0.84rem;
        color: rgba(255, 255, 255, 0.9);
      }
      .etn-hero-step-num {
        width: 22px;
        height: 22px;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.2);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 0.72rem;
        font-weight: 800;
        flex-shrink: 0;
      }

      /* Form Enhancements */
      .etn-field-label {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 0.78rem;
        font-weight: 700;
        color: #3b126e;
        margin-bottom: 5px;
      }
      .etn-qr-card {
        background: #faf7ff;
        border: 1.5px dashed #cbb5f2;
        border-radius: 18px;
        padding: 18px;
        text-align: center;
      }
      .etn-qr-action-btn {
        width: 100%;
        margin-top: 10px;
        padding: 11px 16px;
        border-radius: 14px;
        border: 1px solid #d5c3f5;
        background: #f5effd;
        color: #24074d;
        font-size: 0.85rem;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        cursor: pointer;
        transition: all 0.18s ease;
      }
      .etn-qr-action-btn:hover {
        background: #24074d;
        color: #ffffff;
        border-color: #24074d;
      }
      .etn-pass-wrap {
        position: relative;
        width: 100%;
      }
      .etn-eye-btn {
        position: absolute;
        right: 12px;
        top: 50%;
        transform: translateY(-50%);
        background: none;
        border: none;
        color: #6b5e82;
        font-size: 0.78rem;
        font-weight: 700;
        cursor: pointer;
        padding: 4px 6px;
      }
      .etn-status-pill {
        font-size: 0.72rem;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 999px;
      }
      .etn-status-pill.ok {
        background: #dcfce7;
        color: #15803d;
      }
      .etn-status-pill.bad {
        background: #fee2e2;
        color: #b91c1c;
      }

      /* Questions Card Enhancements */
      .etn-q-card-box {
        background: rgba(255, 255, 255, 0.72);
        border: 1px solid #e3d6f7;
        border-radius: 16px;
        padding: 14px;
        margin-bottom: 12px;
      }
      .etn-q-num {
        display: inline-block;
        font-size: 0.7rem;
        font-weight: 800;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        background: #24074d;
        color: #ffffff;
        padding: 2px 9px;
        border-radius: 999px;
        margin-bottom: 8px;
      }

      @media (max-width: 640px) {
        .etn-auth-topbar {
          padding: 12px 16px;
        }
      }
    `}</style>
  );

  // SCREEN 1: Choose Login or Signup Mode (Individual vs By SPOC)
  if (!step) {
    return (
      <div className="eternia-landing-shell">
        {sharedStyles}

        <header className="etn-auth-topbar">
          <Link to="/" className="etn-brand-pill">
            <span className="etn-brand-dot" />
            Eternia
          </Link>
          <Link to="/login" className="etn-signin-chip">
            Sign In →
          </Link>
        </header>

        <main className="eternia-landing-center" style={{ paddingTop: "4rem" }}>
          <div className="etn-choice-header">
            <span className="etn-kicker-badge">WELLBEING SANCTUARY</span>
            <h1 style={{ margin: "0 0 10px" }}>How would you like to register?</h1>
            <p style={{ margin: 0, color: "#5b4d75", fontSize: "0.95rem", lineHeight: 1.55 }}>
              Join individually for personal mental wellness support, or register through your college using your Institute ID or QR code.
            </p>
          </div>

          <div className="eternia-choice-cards">
            <button
              type="button"
              className="eternia-glass-card etn-choice-card-enhanced"
              onClick={() => {
                setError("");
                setStep("INDIVIDUAL");
              }}
            >
              <div className="etn-card-top">
                <div className="etn-icon-circle">👥</div>
                <span className="etn-card-arrow">→</span>
              </div>
              <strong>Individual Signup</strong>
              <span>
                Direct personal registration with instant access to SARA AI, Peer Listeners, and Expert Connect.
              </span>
            </button>

            <button
              type="button"
              className="eternia-glass-card etn-choice-card-enhanced"
              onClick={() => {
                setError("");
                setStep("SPOC");
              }}
            >
              <div className="etn-card-top">
                <div className="etn-icon-circle">🏛️</div>
                <span className="etn-card-arrow">→</span>
              </div>
              <strong>By SPOC (Institute)</strong>
              <span>
                Enter your Institute ID or scan your campus QR code to link with your college wellness program.
              </span>
            </button>
          </div>

          <div style={{ marginTop: "2rem", textAlign: "center", fontSize: "0.9rem", color: "#5b4d75" }}>
            Already have an Eternia account?{" "}
            <Link
              to="/login"
              style={{ color: "#24074d", fontWeight: 800, textDecoration: "underline" }}
            >
              Sign in to Dashboard
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // SCREEN 3: Select & Answer 3 Security Recovery Questions
  if (step === "QUESTIONS") {
    const chosenIds = selections.map((s) => String(s.questionId));
    const answeredCount = selections.filter(
      (s) => s.questionId && s.answer.trim()
    ).length;

    return (
      <div className="eternia-questions-shell">
        {sharedStyles}

        <header className="etn-auth-topbar">
          <Link to="/" className="etn-brand-pill">
            <span className="etn-brand-dot" />
            Eternia
          </Link>
          <span className="etn-kicker-badge" style={{ margin: 0 }}>
            {answeredCount} / 3 Completed
          </span>
        </header>

        <form
          className="eternia-questions-box"
          style={{ maxWidth: "490px", marginTop: "3.5rem" }}
          onSubmit={submitRecoveryQuestions}
        >
          <span className="etn-kicker-badge">FINAL STEP · ACCOUNT RECOVERY</span>
          <h2 style={{ margin: "0 0 6px" }}>Set 3 Security Questions</h2>
          <p style={{ fontSize: "0.86rem", color: "#5b4d75", margin: "0 0 1.2rem", lineHeight: 1.5 }}>
            Pick 3 questions and save your answers. You&apos;ll use these if you ever need to reset your password.
          </p>

          {selections.map((sel, index) => (
            <div key={index} className="etn-q-card-box">
              <span className="etn-q-num">Question {index + 1}</span>
              <select
                className="eternia-select"
                value={sel.questionId}
                onChange={(e) => updateSelection(index, "questionId", e.target.value)}
                required
              >
                <option value="">Choose security question {index + 1}...</option>
                {RECOVERY_QUESTIONS.filter(
                  (q) =>
                    String(q.id) === String(sel.questionId) ||
                    !chosenIds.includes(String(q.id))
                ).map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.text}
                  </option>
                ))}
              </select>

              {sel.questionId && (
                <input
                  className="eternia-input"
                  style={{ marginTop: "0.55rem", background: "#ffffff" }}
                  placeholder={`Type your answer for Question ${index + 1}`}
                  value={sel.answer}
                  onChange={(e) => updateSelection(index, "answer", e.target.value)}
                  required
                />
              )}
            </div>
          ))}

          {error && <p className="eternia-error">{error}</p>}

          <button className="eternia-gradient-btn" disabled={busy}>
            {busy ? "SAVING..." : "FINISH & GO TO SIGN IN →"}
          </button>
        </form>
      </div>
    );
  }

  // SCREEN 2: Split-Screen Create Account (Individual OR By SPOC with Institute ID + QR Scan)
  return (
    <div className="eternia-split-shell">
      {sharedStyles}

      <div className="eternia-hero-side">
        <div className="eternia-hero-overlay" style={{ maxWidth: "380px" }}>
          <Link
            to="/"
            style={{
              display: "inline-block",
              color: "#ffffff",
              fontWeight: 800,
              fontSize: "1.2rem",
              textDecoration: "none",
              marginBottom: "1rem",
              opacity: 0.92,
            }}
          >
            ✦ Eternia
          </Link>
          <h2>Welcome Back!</h2>
          <p>
            Already registered with your institute or personal account? Sign in to enter your wellbeing dashboard.
          </p>
          <Link to="/login" className="eternia-glass-btn">
            SIGN IN TO DASHBOARD
          </Link>

          <div className="etn-hero-steps">
            <div className="etn-hero-step-row">
              <span className="etn-hero-step-num">1</span>
              <span>
                {step === "SPOC"
                  ? "Verify Institute ID or scan campus QR"
                  : "Direct Individual registration"}
              </span>
            </div>
            <div className="etn-hero-step-row">
              <span className="etn-hero-step-num">2</span>
              <span>Choose a private username &amp; password</span>
            </div>
            <div className="etn-hero-step-row">
              <span className="etn-hero-step-num">3</span>
              <span>Set 3 recovery questions for account safety</span>
            </div>
          </div>
        </div>
      </div>

      <div className="eternia-form-side">
        <div className="eternia-auth-box" style={{ maxWidth: "430px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
            <span className="etn-kicker-badge" style={{ margin: 0 }}>
              {step === "SPOC" ? "CAMPUS ONBOARDING" : "PERSONAL ACCOUNT"}
            </span>
            <button
              type="button"
              onClick={() => {
                setStep("");
                setShowScanner(false);
                setError("");
              }}
              style={{
                background: "none",
                border: "none",
                color: "#5b4d75",
                fontSize: "0.8rem",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              ← Back
            </button>
          </div>

          <h1 className="eternia-heading" style={{ marginBottom: "14px" }}>
            Create Account
          </h1>

          {/* Mode Toggle: Direct Individual vs By SPOC (Institute ID) */}
          <div className="eternia-toggle-pill">
            <button
              type="button"
              className={step === "INDIVIDUAL" ? "active" : ""}
              onClick={() => {
                setStep("INDIVIDUAL");
                setShowScanner(false);
                setError("");
              }}
            >
              Individual
            </button>
            <button
              type="button"
              className={step === "SPOC" ? "active" : ""}
              onClick={() => {
                setStep("SPOC");
                setError("");
              }}
            >
              By SPOC
            </button>
          </div>

          {/* STEP 2A (By SPOC): Enter Institute ID OR Scan QR to fetch Institute ID */}
          {step === "SPOC" && !verifiedInstitute && (
            <div className="eternia-spoc-step" style={{ marginTop: "1rem" }}>
              {spocSubMode === "CODE" ? (
                <>
                  <div className="etn-field-label">
                    <span>Institute ID</span>
                    <span style={{ color: "#6b5e82", fontWeight: 500 }}>Required for SPOC signup</span>
                  </div>

                  <div className="eternia-input-with-arrow">
                    <input
                      className="eternia-input"
                      placeholder="e.g. ETN-IITD-4821"
                      value={instituteCode}
                      onChange={(e) => setInstituteCode(e.target.value.toUpperCase())}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          verifyInstituteId(instituteCode);
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="eternia-arrow-btn"
                      disabled={busy}
                      onClick={() => verifyInstituteId(instituteCode)}
                      title="Verify Institute ID"
                    >
                      {busy ? "..." : "→"}
                    </button>
                  </div>

                  <p className="eternia-helper-text" style={{ marginTop: "8px" }}>
                    Enter your Institute ID manually, or scan your campus QR code to auto-fill it.
                  </p>

                  <button
                    type="button"
                    className="etn-qr-action-btn"
                    onClick={() => {
                      setError("");
                      setSpocSubMode("QR");
                      setShowScanner(true);
                    }}
                  >
                    <span>📷</span>
                    <span>Scan Institute QR Code</span>
                  </button>
                </>
              ) : (
                <div className="etn-qr-card">
                  {!showScanner ? (
                    <button
                      type="button"
                      className="eternia-gradient-btn"
                      onClick={() => setShowScanner(true)}
                    >
                      Open Camera to Scan QR
                    </button>
                  ) : (
                    <QRScanner
                      onClose={() => setShowScanner(false)}
                      onScan={(scannedValue) => {
                        setShowScanner(false);
                        setSpocSubMode("CODE");
                        verifyInstituteId(scannedValue);
                      }}
                    />
                  )}

                  <p className="eternia-helper-text" style={{ marginTop: "10px" }}>
                    Align the Institute QR code inside the camera frame to fetch your Institute ID automatically.
                  </p>

                  <button
                    type="button"
                    className="eternia-purple-link"
                    onClick={() => {
                      setSpocSubMode("CODE");
                      setShowScanner(false);
                    }}
                  >
                    Enter Institute ID manually instead
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 2B: Username & Password Form */}
          {(step === "INDIVIDUAL" || verifiedInstitute) && (
            <form onSubmit={submitAccount} className="eternia-form-stack" style={{ marginTop: "1rem" }}>
              {verifiedInstitute && (
                <div
                  className="eternia-verified-badge"
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "8px",
                    padding: "10px 14px",
                    borderRadius: "14px",
                  }}
                >
                  <span>
                    ✓ <strong>{verifiedInstitute.institute_name}</strong> ({verifiedInstitute.spoc_code})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setVerifiedInstitute(null);
                      setError("");
                    }}
                    style={{
                      background: "none",
                      border: "none",
                      color: "inherit",
                      textDecoration: "underline",
                      cursor: "pointer",
                      fontSize: "0.78rem",
                      fontWeight: 700,
                    }}
                  >
                    Change
                  </button>
                </div>
              )}

              <div>
                <div className="etn-field-label">
                  <span>Username</span>
                  {usernameStatus === "available" && (
                    <span className="etn-status-pill ok">✓ Available</span>
                  )}
                  {usernameStatus === "taken" && (
                    <span className="etn-status-pill bad">✕ Taken</span>
                  )}
                </div>
                <div className="eternia-input-with-arrow">
                  <input
                    className="eternia-input"
                    placeholder="Choose a unique username"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      setUsernameStatus(null);
                    }}
                    minLength="3"
                    required
                  />
                  <button
                    type="button"
                    className="eternia-check-btn"
                    onClick={checkUsername}
                    title="Check username availability"
                  >
                    {usernameStatus === "checking" ? "..." : "✓"}
                  </button>
                </div>
              </div>

              <div>
                <div className="etn-field-label">
                  <span>Password</span>
                  <span style={{ color: "#6b5e82", fontWeight: 500 }}>Min 6 characters</span>
                </div>
                <div className="etn-pass-wrap">
                  <input
                    className="eternia-input"
                    type={showPassword ? "text" : "password"}
                    placeholder="Create Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength="6"
                    required
                  />
                  <button
                    type="button"
                    className="etn-eye-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <div>
                <div className="etn-field-label">
                  <span>Confirm Password</span>
                  {confirm && (
                    <span
                      className={`etn-status-pill ${
                        password === confirm ? "ok" : "bad"
                      }`}
                    >
                      {password === confirm ? "✓ Match" : "✕ Mismatch"}
                    </span>
                  )}
                </div>
                <input
                  className="eternia-input"
                  type={showPassword ? "text" : "password"}
                  placeholder="Re-enter Password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  minLength="6"
                  required
                />
              </div>

              <label className="eternia-checkbox-row">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                />
                <span>I accept the terms and conditions</span>
              </label>

              <button className="eternia-gradient-btn" disabled={busy}>
                {busy ? "CREATING ACCOUNT..." : "CONTINUE TO SECURITY QUESTIONS →"}
              </button>
            </form>
          )}

          {error && <p className="eternia-error">{error}</p>}
        </div>
      </div>
    </div>
  );
}