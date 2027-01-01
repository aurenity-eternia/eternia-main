import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import QRScanner from "../components/QRScanner";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import { roleRoutes } from "../routeConfig";
// import "../style/Auth.css";
import "../style/Signup.css";
import eterniaLogo from "../assets/logo.png";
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

const SIGNUP_DRAFT_KEY = "eternia_signup_draft_v1";

function readSignupDraft() {
  try {
    const raw = sessionStorage.getItem(SIGNUP_DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeSignupDraft(draft) {
  try {
    if (!draft || !draft.step) {
      sessionStorage.removeItem(SIGNUP_DRAFT_KEY);
    } else {
      sessionStorage.setItem(SIGNUP_DRAFT_KEY, JSON.stringify(draft));
    }
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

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

function getPasswordStrength(pw) {
  if (!pw) return { label: "", color: "#e2d6f8", width: "0%" };
  if (pw.length < 8) return { label: "Too short", color: "#ef4444", width: "30%" };
  const hasNumOrSym = /[\d!@#$%^&*]/.test(pw);
  if (pw.length >= 8 && hasNumOrSym) {
    return { label: "Strong", color: "#10b981", width: "100%" };
  }
  return { label: "Good", color: "#f59e0b", width: "66%" };
}

export default function Signup() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();

  // "" (Mode Choice) | "INDIVIDUAL" | "SPOC" | "QUESTIONS"
  const [step, setStep] = useState("");
  const [spocStage, setSpocStage] = useState("CODE"); // CODE | SCAN | ACCOUNT
  const [instituteCode, setInstituteCode] = useState("");
  const [verifiedInstitute, setVerifiedInstitute] = useState(null);
  const [showScanner, setShowScanner] = useState(false);
  const [draftHydrated, setDraftHydrated] = useState(false);

  // Account fields
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [usernameStatus, setUsernameStatus] = useState(null); // null | "available" | "taken" | "checking"
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword1, setShowConfirmPassword1] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [createdProfileId, setCreatedProfileId] = useState(null);

  // 3 Recovery Questions & Answers
  const [selections, setSelections] = useState([
    { questionId: "", answer: "" },
    { questionId: "", answer: "" },
    { questionId: "", answer: "" },
  ]);

  const [error, setError] = useState("");
  const [errorTick, setErrorTick] = useState(0);
  const [busy, setBusy] = useState(false);

  function showError(msg) {
    setError(msg);
    setErrorTick((n) => n + 1);
  }

  // Restore draft on refresh (unless arriving via a QR invite URL)
  useEffect(() => {
    const paramCode =
      searchParams.get("spoc") ||
      searchParams.get("institute") ||
      searchParams.get("code");

    if (paramCode) {
      const clean = extractInstituteCodeFromQR(paramCode);
      setStep("SPOC");
      setInstituteCode(clean);
      setDraftHydrated(true);
      verifyInstituteId(clean);
      return;
    }

    const saved = readSignupDraft();
    if (saved && saved.step !== "QUESTIONS") {
      if (saved.step) setStep(saved.step);
      if (saved.spocStage) setSpocStage(saved.spocStage);
      if (typeof saved.instituteCode === "string") {
        setInstituteCode(saved.instituteCode);
      }
      if (saved.verifiedInstitute) {
        setVerifiedInstitute(saved.verifiedInstitute);
      }
      if (typeof saved.username === "string") {
        setUsername(saved.username);
      }
      if (typeof saved.acceptedTerms === "boolean") {
        setAcceptedTerms(saved.acceptedTerms);
      }
    }
    setDraftHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Persist non-sensitive signup progress in sessionStorage across reloads
  useEffect(() => {
    if (!draftHydrated) return;
    if (step === "QUESTIONS") {
      writeSignupDraft(null);
      return;
    }
    writeSignupDraft({
      step,
      spocStage,
      instituteCode,
      verifiedInstitute,
      username,
      acceptedTerms,
    });
  }, [
    draftHydrated,
    step,
    spocStage,
    instituteCode,
    verifiedInstitute,
    username,
    acceptedTerms,
  ]);

  async function verifyInstituteId(rawInput) {
    const cleanCode = extractInstituteCodeFromQR(rawInput);
    if (!cleanCode) {
      showError("Please enter or scan a valid Institute ID.");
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
        spoc_id: res.spoc.id || null,
        institute_name: res.spoc.institute_name || res.spoc.name,
        institute_id: res.spoc.institute_id || null,
      });
      setSpocStage("SCAN");
    } catch (primaryErr) {
      try {
        const fallback = await api("/auth/validate-spoc", {
          method: "POST",
          body: JSON.stringify({ code: cleanCode }),
        });
        setVerifiedInstitute({
          spoc_code: cleanCode,
          spoc_id: fallback.spoc?.id || null,
          institute_name:
            fallback.spoc?.institution || fallback.spoc?.name || cleanCode,
          institute_id: fallback.spoc?.id || null,
        });
        setSpocStage("SCAN");
      } catch {
        showError(primaryErr.message || "Invalid or inactive Institute ID.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function verifyInstituteQr(rawValue) {
    const token = String(rawValue || "").trim();
    if (!token) {
      showError("Please scan a valid institute QR code.");
      return;
    }

    const scannedCode = extractInstituteCodeFromQR(token);
    const isInviteUrl = /^https?:\/\//i.test(token) || token.startsWith("?");
    if (isInviteUrl) {
      if (scannedCode === verifiedInstitute?.spoc_code?.trim().toUpperCase()) {
        setError("");
        setSpocStage("ACCOUNT");
      } else {
        showError("This QR code does not match the Institute ID you entered.");
      }
      return;
    }

    setError("");
    setBusy(true);
    try {
      const result = await api("/auth/validate-qr", {
        method: "POST",
        body: JSON.stringify({ token }),
      });
      const scannedSpoc = result.spoc;
      const sameSpoc =
        verifiedInstitute?.spoc_id && scannedSpoc?.id
          ? verifiedInstitute.spoc_id === scannedSpoc.id
          : verifiedInstitute?.institute_id && scannedSpoc?.institute_id
            ? verifiedInstitute.institute_id === scannedSpoc.institute_id
            : false;

      if (!sameSpoc) {
        showError("This QR code does not match the Institute ID you entered.");
        return;
      }

      setSpocStage("ACCOUNT");
    } catch (e) {
      showError(e.message || "Invalid or inactive institute QR code.");
    } finally {
      setBusy(false);
    }
  }

  async function checkUsername() {
    const clean = username.trim();
    if (clean.length < 3) {
      setUsernameStatus(null);
      return showError("Username must be at least 3 characters.");
    }
    setError("");
    setUsernameStatus("checking");
    try {
      const r = await api(`/auth/check-username/${encodeURIComponent(clean)}`);
      setUsernameStatus(r.available ? "available" : "taken");
      if (!r.available) {
        showError("Username is already taken. Try another.");
      }
    } catch (e) {
      setUsernameStatus(null);
      showError(e.message);
    }
  }

  async function submitAccount(e) {
    e.preventDefault();
    setError("");

    const cleanUsername = username.trim().toLowerCase();
    if (cleanUsername.length < 3) {
      return showError("Username must be at least 3 characters.");
    }
    if (password.length < 8) {
      return showError("Password must be at least 8 characters.");
    }
    if (password !== confirm) {
      return showError("Passwords do not match.");
    }
    if (!acceptedTerms) {
      return showError("Please accept the terms and conditions.");
    }
    if (step === "SPOC" && (!verifiedInstitute || spocStage !== "ACCOUNT")) {
      return showError("Please verify the Institute ID and scan its QR code first.");
    }

    setBusy(true);
    try {
      const result =
        step === "SPOC"
          ? await api("/auth/register-spoc", {
              method: "POST",
              body: JSON.stringify({
                spocCode: verifiedInstitute.spoc_code,
                fullName: fullName.trim(),
                username: cleanUsername,
                password,
                email: email.trim(),
                emergencyContact: emergencyContact.trim(),
              }),
            })
          : await api("/auth/register", {
              method: "POST",
              body: JSON.stringify({
                username: cleanUsername,
                password,
                method: "INDIVIDUAL",
                fullName: fullName.trim(),
                email: email.trim(),
                emergencyContact: emergencyContact.trim(),
              }),
            });

      setUsername(cleanUsername);
      setCreatedProfileId(result.user.id);
      setStep("QUESTIONS");
    } catch (e) {
      showError(e.message);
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
      return showError("Please select all 3 questions and provide an answer for each.");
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
      writeSignupDraft(null);
      try {
        const user = await login(username, password);
        navigate(
          user.mustChangePassword
            ? "/change-password"
            : roleRoutes[user.role] || "/unauthorized",
          { replace: true }
        );
      } catch {
        navigate(`/login?username=${encodeURIComponent(username)}&registered=1`, {
          replace: true,
        });
      }
    } catch (e) {
      showError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const pwStrength = getPasswordStrength(password);

  const renderChrome = (rightSlot) => (
    <>
      <div className="etn-orb etn-orb-1" aria-hidden="true" />
      <div className="etn-orb etn-orb-2" aria-hidden="true" />
      <header className="etn-auth-topbar">
        <Link to="/" className="login-brand">
                  <img
                    src={eterniaLogo}
                    alt="Eternia Logo"
                    className="login-brand-logo"
                  />
        </Link>
        {rightSlot}
      </header>
    </>
  );

  const renderAuthModeToggle = () => (
    <div className="login-mode-switch" role="tablist" aria-label="Account access">
      <button
        type="button"
        role="tab"
        aria-selected="false"
        onClick={() => navigate("/login")}
      >
        Sign In
      </button>
      <button
        type="button"
        role="tab"
        aria-selected="true"
        className="is-active"
      >
        Sign Up
      </button>
    </div>
  );

  // SCREEN 1: Choose Signup Mode
  if (!step) {
    return (
      <div className="etn-signup-shell">
        {renderChrome(renderAuthModeToggle())}

        <div className="etn-choice-header">
          <span className="etn-kicker-badge">✦ Wellbeing Sanctuary</span>
          <h1 className="etn-choice-title">How would you like to register?</h1>
          <p className="etn-choice-subtitle">
            Join individually for personal mental wellness support, or register
            through your college using your Institute ID or QR code.
          </p>
        </div>

        <div className="etn-choice-grid">
          <button
            type="button"
            className="etn-choice-card"
            onClick={() => {
              setError("");
              setStep("INDIVIDUAL");
            }}
          >
            <div className="etn-card-top">
              <div className="etn-icon-circle" aria-hidden="true">👥</div>
              {/* <span className="etn-card-arrow" aria-hidden="true">→</span> */}
            </div>
            <strong>Individual Signup</strong>
            <span>
              Direct personal registration with instant access to Mizu AI, Peer
              Listeners, and Expert Connect.
            </span>
          </button>

          <button
            type="button"
            className="etn-choice-card"
            onClick={() => {
              setError("");
              setStep("SPOC");
            }}
          >
            <div className="etn-card-top">
              <div className="etn-icon-circle" aria-hidden="true">🏛️</div>
              {/* <span className="etn-card-arrow" aria-hidden="true">→</span> */}
            </div>
            <strong>By SPOC (Institute)</strong>
            <span>
              Enter your Institute ID or scan your campus QR code to link with
              your college wellness program.
            </span>
          </button>
        </div>

        <p className="etn-choice-footer">
          Already have an Eternia account?{" "}
          <Link to="/login">Sign in to Dashboard</Link>
        </p>
      </div>
    );
  }

  // SCREEN 3: 3 Recovery Questions
  if (step === "QUESTIONS") {
    const chosenIds = selections.map((s) => String(s.questionId));
    const answeredCount = selections.filter(
      (s) => s.questionId && s.answer.trim()
    ).length;

    return (
      <div className="etn-signup-shell">
        {renderChrome(renderAuthModeToggle())}

        <div className="etn-card-container etn-card-container--wide">
          <form className="etn-glass-panel" onSubmit={submitRecoveryQuestions}>
            <div className="etn-card-top-bar">
              <span className="etn-kicker-badge">✦ Final Step · Recovery</span>
              <span className="etn-kicker-badge etn-progress-pill">
                {answeredCount} / 3 Completed
              </span>
            </div>

            <h2 className="etn-card-title">Set 3 Security Questions</h2>
            <p className="etn-card-subtitle">
              Pick 3 questions and save your answers. You&apos;ll use these if you
              ever need to reset your password.
            </p>

            {selections.map((sel, index) => (
              <div key={index} className="etn-q-card-box">
                <span className="etn-q-num">Question {index + 1}</span>
                <select
                  className="etn-select-clean"
                  aria-label={`Security question ${index + 1}`}
                  value={sel.questionId}
                  onChange={(e) =>
                    updateSelection(index, "questionId", e.target.value)
                  }
                  required
                >
                  <option value="">
                    Choose security question {index + 1}…
                  </option>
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
                    className="etn-input-clean etn-q-answer"
                    placeholder={`Type your answer for Question ${index + 1}`}
                    value={sel.answer}
                    onChange={(e) =>
                      updateSelection(index, "answer", e.target.value)
                    }
                    required
                  />
                )}
              </div>
            ))}

            {error && (
              <div key={errorTick} className="etn-error-banner" role="alert">
                <span aria-hidden="true">⚠️</span>
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="etn-submit-btn"
              disabled={busy}
            >
              {busy ? (
                <span className="etn-btn-loading">
                  <span className="etn-spinner" aria-hidden="true" />
                  Saving…
                </span>
              ) : (
                <>
                  Finish &amp; Go to Dashboard{" "}
                  <span className="etn-arrow" aria-hidden="true">→</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // SCREEN 2: Create Account (Individual OR By SPOC)
  const spocStepIndex =
    spocStage === "CODE" ? 1 : spocStage === "SCAN" ? 2 : 3;

  return (
    <div className="etn-signup-shell">
      {renderChrome(renderAuthModeToggle())}

      <div className="etn-card-container">
        <div className="etn-glass-panel">
          <div className="etn-card-top-bar">
            <span className="etn-kicker-badge">
              {step === "SPOC" ? "🏛️ Campus Onboarding" : "✦ Personal Account"}
            </span>
            <button
              type="button"
              className="etn-back-btn"
              onClick={() => {
                writeSignupDraft(null);
                setStep("");
                setSpocStage("CODE");
                setVerifiedInstitute(null);
                setShowScanner(false);
                setError("");
              }}
            >
              ← Change Mode
            </button>
          </div>

          <h1 className="etn-card-title">Create Account</h1>
          <p className="etn-card-subtitle">
            {step === "SPOC"
              ? "Enter your Institute ID, scan its QR code, then create your account."
              : "Set up your private username and password in seconds."}
          </p>

          {/* Segmented Mode Toggle */}
          <div className="etn-segmented-track" role="tablist" aria-label="Signup mode">
            <button
              type="button"
              role="tab"
              aria-selected={step === "INDIVIDUAL"}
              className={`etn-segmented-btn ${step === "INDIVIDUAL" ? "is-active" : ""}`}
              onClick={() => {
                setStep("INDIVIDUAL");
                setSpocStage("CODE");
                setVerifiedInstitute(null);
                setShowScanner(false);
                setError("");
              }}
            >
              Individual
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={step === "SPOC"}
              className={`etn-segmented-btn ${step === "SPOC" ? "is-active" : ""}`}
              onClick={() => {
                setStep("SPOC");
                setSpocStage("CODE");
                setVerifiedInstitute(null);
                setError("");
              }}
            >
              By SPOC
            </button>
          </div>

          {/* SPOC Stepper */}
          {step === "SPOC" && (
            <div className="etn-stepper" aria-label="SPOC verification progress">
              <span className={spocStepIndex >= 1 ? "is-done" : ""}>1. ID</span>
              <span className="etn-stepper-line" aria-hidden="true" />
              <span className={spocStepIndex >= 2 ? "is-done" : ""}>2. QR</span>
              <span className="etn-stepper-line" aria-hidden="true" />
              <span className={spocStepIndex >= 3 ? "is-done" : ""}>3. Account</span>
            </div>
          )}

          {/* SPOC Code / QR Flow */}
          {step === "SPOC" && spocStage !== "ACCOUNT" && (
            <div className="etn-stage-anim">
              {spocStage === "CODE" ? (
                <>
                  <div className="etn-form-group">
                    <label className="etn-field-label" htmlFor="etn-spoc-code">
                      <span>Institute ID</span>
                      <span className="etn-field-hint">Required for SPOC signup</span>
                    </label>

                    <div className="etn-input-shell">
                      <span className="etn-input-icon" aria-hidden="true">🏛️</span>
                      <input
                        id="etn-spoc-code"
                        className="etn-input-clean has-action"
                        placeholder="e.g. ETN-IITD-4821"
                        value={instituteCode}
                        onChange={(e) =>
                          setInstituteCode(e.target.value.toUpperCase())
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            verifyInstituteId(instituteCode);
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="etn-inline-pill-btn"
                        disabled={busy}
                        onClick={() => verifyInstituteId(instituteCode)}
                      >
                        {busy ? "…" : "Verify →"}
                      </button>
                    </div>
                  </div>

                  <p className="etn-helper-copy">
                    Verify your Institute ID to continue to the required QR scan.
                  </p>
                </>
              ) : (
                <div className="etn-qr-card">
                  {verifiedInstitute && (
                    <div className="etn-verified-card">
                      <span>
                        ✓ <strong>{verifiedInstitute.institute_name}</strong> (
                        {verifiedInstitute.spoc_code})
                      </span>
                    </div>
                  )}

                  {!showScanner ? (
                    <button
                      type="button"
                      className="etn-submit-btn"
                      onClick={() => setShowScanner(true)}
                    >
                      Open Camera to Scan QR
                    </button>
                  ) : (
                    <QRScanner
                      onClose={() => setShowScanner(false)}
                      onScan={(scannedValue) => {
                        setShowScanner(false);
                        verifyInstituteQr(scannedValue);
                      }}
                    />
                  )}

                  <p className="etn-helper-copy">
                    Scan the QR code issued by this institute to confirm your access.
                  </p>

                  <button
                    type="button"
                    className="etn-link-reset-btn"
                    onClick={() => {
                      setSpocStage("CODE");
                      setVerifiedInstitute(null);
                      setShowScanner(false);
                    }}
                  >
                    Change Institute ID
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Account Credentials Form */}
          {(step === "INDIVIDUAL" ||
            (step === "SPOC" && spocStage === "ACCOUNT" && verifiedInstitute)) && (
            <form className="etn-stage-anim" onSubmit={submitAccount}>
              {verifiedInstitute && (
                <div className="etn-verified-card">
                  <span>
                    ✓ <strong>{verifiedInstitute.institute_name}</strong> (
                    {verifiedInstitute.spoc_code})
                  </span>
                  <button
                    type="button"
                    className="etn-verified-change"
                    onClick={() => {
                      setVerifiedInstitute(null);
                      setSpocStage("CODE");
                      setError("");
                    }}
                  >
                    Change
                  </button>
                </div>
              )}

              <div className="etn-form-group">
                <label className="etn-field-label" htmlFor="etn-signup-name">Full name</label>
                <input
                  id="etn-signup-name"
                  className="etn-input-clean"
                  type="text"
                  autoComplete="name"
                  placeholder="Enter your name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  maxLength={100}
                  required
                />
              </div>

              <div className="etn-form-group">
                <label className="etn-field-label" htmlFor="etn-signup-user">
                  <span>Username</span>
                  {usernameStatus === "available" && (
                    <span className="etn-status-pill is-ok">✓ Available</span>
                  )}
                  {usernameStatus === "taken" && (
                    <span className="etn-status-pill is-bad">✕ Taken</span>
                  )}
                </label>
                <div className="etn-input-shell">
                  {/* <span className="etn-input-icon" aria-hidden="true">@</span> */}
                  <input
                    id="etn-signup-user"
                    className="etn-input-clean has-action"
                    placeholder="Choose a unique username"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      setUsernameStatus(null);
                    }}
                    minLength={3}
                    required
                  />
                  <button
                    type="button"
                    className="etn-inline-pill-btn"
                    onClick={checkUsername}
                  >
                    {usernameStatus === "checking" ? "…" : "Check"}
                  </button>
                </div>
              </div>

              <div className="etn-form-group">
                <label className="etn-field-label" htmlFor="etn-signup-email">
                  <span>Email address</span>
                  <span className="etn-field-hint">Optional · for account contact</span>
                </label>
                <input
                  id="etn-signup-email"
                  className="etn-input-clean"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={254}
                />
              </div>

              <div className="etn-form-group">
                <label className="etn-field-label" htmlFor="etn-signup-emergency-contact">
                  <span>Emergency contact</span>
                  <span className="etn-field-hint">Optional · mobile number or email</span>
                </label>
                <input
                  id="etn-signup-emergency-contact"
                  className="etn-input-clean"
                  type="text"
                  autoComplete="off"
                  placeholder="Mobile number or email address"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  maxLength={254}
                />
              </div>

              <div className="etn-form-group">
                <label className="etn-field-label" htmlFor="etn-signup-pass">
                  <span>Password</span>
                  <span className="etn-field-hint">
                  {password ? pwStrength.label : "Min 8 characters"}
                  </span>
                </label>
                <div className="etn-input-shell">
                  {/* <span className="etn-input-icon" aria-hidden="true">•••</span> */}
                  <input
                    id="etn-signup-pass"
                    className="etn-input-clean has-action"
                    type={showPassword ? "text" : "password"}
                    placeholder="Create password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    className="etn-inline-pill-btn"
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                {password && (
                  <div className="etn-strength-bar" aria-hidden="true">
                    <div
                      className="etn-strength-fill"
                      style={{
                        width: pwStrength.width,
                        backgroundColor: pwStrength.color,
                      }}
                    />
                  </div>
                )}
              </div>

              <div className="etn-form-group">
                <label className="etn-field-label" htmlFor="etn-signup-confirm">
                  <span>Confirm Password</span>
                  {confirm && (
                    <span
                      className={`etn-status-pill ${
                        password === confirm ? "is-ok" : "is-bad"
                      }`}
                    >
                      {password === confirm ? "✓ Match" : "✕ Mismatch"}
                    </span>
                  )}
                </label>
                <div className="etn-input-shell">
                  {/* <span className="etn-input-icon" aria-hidden="true">🔒</span> */}
                  <input
                    id="etn-signup-confirm"
                    className="etn-input-clean"
                    type={showConfirmPassword1 ? "text" : "password"}
                    placeholder="Re-enter password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    className="etn-inline-pill-btn"
                    aria-pressed={setShowConfirmPassword1}
                    onClick={() => setShowConfirmPassword1((prev) => !prev)}
                  >
                    {showConfirmPassword1 ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <label className="etn-terms-row">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                />
                <span>I accept the terms and conditions</span>
              </label>

              <button type="submit" className="etn-submit-btn" disabled={busy}>
                {busy ? (
                  <span className="etn-btn-loading">
                    <span className="etn-spinner" aria-hidden="true" />
                    Creating Account…
                  </span>
                ) : (
                  <>
                    Continue to Security Questions{" "}
                    <span className="etn-arrow" aria-hidden="true">→</span>
                  </>
                )}
              </button>
            </form>
          )}

          {error && (
            <div key={errorTick} className="etn-error-banner" role="alert">
              <span aria-hidden="true">⚠️</span>
              <span>{error}</span>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
