import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Building2,
  HelpCircle,
  Lock,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";
import QRScanner from "../components/QRScanner";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import { roleRoutes } from "../routeConfig";
import "../style/Login.css";

const REMEMBERED_USER_KEY = "eternia_remembered_user";
const SIGNUP_DRAFT_KEY = "eternia_signup_draft_v1";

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

const LABEL_ICONS = {
  user: User,
  lock: Lock,
  shield: ShieldCheck,
  building: Building2,
  phone: Phone,
  question: HelpCircle,
};

function readRememberedUser() {
  try {
    return localStorage.getItem(REMEMBERED_USER_KEY) || "";
  } catch {
    return "";
  }
}

function writeRememberedUser(value) {
  try {
    if (value) {
      localStorage.setItem(REMEMBERED_USER_KEY, value);
    } else {
      localStorage.removeItem(REMEMBERED_USER_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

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
    // Ignore storage errors
  }
}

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

function FieldLabel({ htmlFor, icon, children }) {
  const Icon = LABEL_ICONS[icon] || HelpCircle;
  return (
    <label htmlFor={htmlFor} className="auth-label-with-icon">
      <Icon className="auth-label-icon" size={14} strokeWidth={2} aria-hidden="true" />
      <span>{children}</span>
    </label>
  );
}

export default function Login() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();

  // "LOGIN" | "SIGNUP"
  const [mode, setMode] = useState("LOGIN");

  // Login state
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberUser, setRememberUser] = useState(true);
  const [isNewlyRegistered, setIsNewlyRegistered] = useState(false);

  // Signup flow state inside the same card: "" (choose mode) | "INDIVIDUAL" | "SPOC" | "QUESTIONS"
  const [signupStep, setSignupStep] = useState("");
  const [spocStage, setSpocStage] = useState("CODE"); // CODE | SCAN | ACCOUNT
  const [instituteCode, setInstituteCode] = useState("");
  const [verifiedInstitute, setVerifiedInstitute] = useState(null);
  const [showScanner, setShowScanner] = useState(false);
  const [draftHydrated, setDraftHydrated] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [usernameStatus, setUsernameStatus] = useState(null); // null | "available" | "taken" | "checking"
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [createdProfileId, setCreatedProfileId] = useState(null);
  const [selections, setSelections] = useState([
    { questionId: "", answer: "" },
    { questionId: "", answer: "" },
    { questionId: "", answer: "" },
  ]);

  // Shared feedback state
  const [error, setError] = useState("");
  const [errorTick, setErrorTick] = useState(0);
  const [busy, setBusy] = useState(false);

  function triggerError(message) {
    setError(message);
    setErrorTick((n) => n + 1);
  }

  function switchMode(nextMode) {
    setError("");
    setShowScanner(false);
    setMode(nextMode);
    if (nextMode === "LOGIN") {
      setSignupStep("");
      setSpocStage("CODE");
    }
  }

  useEffect(() => {
    const paramMode = searchParams.get("mode");
    const paramCode =
      searchParams.get("spoc") ||
      searchParams.get("institute") ||
      searchParams.get("code");
    const prefilledUser = searchParams.get("username");
    const registeredFlag = searchParams.get("registered") === "1";
    const savedUser = readRememberedUser();

    if (registeredFlag) {
      setIsNewlyRegistered(true);
    }
    if (prefilledUser) {
      setUsername(prefilledUser.trim());
    } else if (savedUser) {
      setUsername(savedUser);
    }

    if (paramCode) {
      const clean = extractInstituteCodeFromQR(paramCode);
      setMode("SIGNUP");
      setSignupStep("SPOC");
      setInstituteCode(clean);
      setDraftHydrated(true);
      verifyInstituteId(clean);
      return;
    }

    if (paramMode === "signup") {
      setMode("SIGNUP");
    }

    const savedDraft = readSignupDraft();
    if (savedDraft && savedDraft.step && savedDraft.step !== "QUESTIONS") {
      setSignupStep(savedDraft.step);
      if (savedDraft.spocStage) setSpocStage(savedDraft.spocStage);
      if (typeof savedDraft.instituteCode === "string") setInstituteCode(savedDraft.instituteCode);
      if (savedDraft.verifiedInstitute) setVerifiedInstitute(savedDraft.verifiedInstitute);
      if (typeof savedDraft.username === "string") setUsername(savedDraft.username);
      if (typeof savedDraft.acceptedTerms === "boolean") setAcceptedTerms(savedDraft.acceptedTerms);
    }
    setDraftHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    if (!draftHydrated) return;
    if (mode !== "SIGNUP" || signupStep === "QUESTIONS") {
      writeSignupDraft(null);
      return;
    }
    writeSignupDraft({
      step: signupStep,
      spocStage,
      instituteCode,
      verifiedInstitute,
      username,
      acceptedTerms,
    });
  }, [
    draftHydrated,
    mode,
    signupStep,
    spocStage,
    instituteCode,
    verifiedInstitute,
    username,
    acceptedTerms,
  ]);

  async function submitLogin(e) {
    e.preventDefault();
    setError("");

    const cleanUser = username.trim().toLowerCase();
    if (!cleanUser || !password) {
      triggerError("Please enter both your username and password.");
      return;
    }

    setBusy(true);
    try {
      const user = await login(cleanUser, password);
      writeRememberedUser(rememberUser ? cleanUser : "");
      navigate(
        user.mustChangePassword
          ? "/change-password"
          : roleRoutes[user.role] || "/unauthorized",
        { replace: true }
      );
    } catch (err) {
      triggerError(err?.message || "Invalid username or password.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyInstituteId(rawInput) {
    const cleanCode = extractInstituteCodeFromQR(rawInput);
    if (!cleanCode) {
      triggerError("Please enter or scan a valid Institute ID.");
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
          institute_name: fallback.spoc?.institution || fallback.spoc?.name || cleanCode,
          institute_id: fallback.spoc?.id || null,
        });
        setSpocStage("SCAN");
      } catch {
        triggerError(primaryErr.message || "Invalid or inactive Institute ID.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function verifyInstituteQr(rawValue) {
    const token = String(rawValue || "").trim();
    if (!token) {
      triggerError("Please scan a valid institute QR code.");
      return;
    }

    const scannedCode = extractInstituteCodeFromQR(token);
    const isInviteUrl = /^https?:\/\//i.test(token) || token.startsWith("?");
    if (isInviteUrl) {
      if (scannedCode === verifiedInstitute?.spoc_code?.trim().toUpperCase()) {
        setError("");
        setSpocStage("ACCOUNT");
      } else {
        triggerError("This QR code does not match the Institute ID you entered.");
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
        triggerError("This QR code does not match the Institute ID you entered.");
        return;
      }

      setSpocStage("ACCOUNT");
    } catch (e) {
      triggerError(e.message || "Invalid or inactive institute QR code.");
    } finally {
      setBusy(false);
    }
  }

  async function checkUsername() {
    const clean = username.trim();
    if (clean.length < 3) {
      setUsernameStatus(null);
      return triggerError("Username must be at least 3 characters.");
    }
    setError("");
    setUsernameStatus("checking");
    try {
      const r = await api(`/auth/check-username/${encodeURIComponent(clean)}`);
      setUsernameStatus(r.available ? "available" : "taken");
      if (!r.available) {
        triggerError("Username is already taken. Try another.");
      }
    } catch (e) {
      setUsernameStatus(null);
      triggerError(e.message);
    }
  }

  async function submitAccount(e) {
    e.preventDefault();
    setError("");

    const cleanUsername = username.trim().toLowerCase();
    if (cleanUsername.length < 3) {
      return triggerError("Username must be at least 3 characters.");
    }
    if (password.length < 8) {
      return triggerError("Password must be at least 8 characters.");
    }
    if (password !== confirmPassword) {
      return triggerError("Passwords do not match.");
    }
    if (!acceptedTerms) {
      return triggerError("Please accept the terms and conditions.");
    }
    if (signupStep === "SPOC" && (!verifiedInstitute || spocStage !== "ACCOUNT")) {
      return triggerError("Please verify the Institute ID and scan its QR code first.");
    }

    setBusy(true);
    try {
      const result =
        signupStep === "SPOC"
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
      setSignupStep("QUESTIONS");
    } catch (e) {
      triggerError(e.message);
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

    const incomplete = selections.some((s) => !s.questionId || !s.answer.trim());
    if (incomplete) {
      return triggerError("Please select all 3 questions and provide an answer for each.");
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
        setIsNewlyRegistered(true);
        setSignupStep("");
        setSpocStage("CODE");
        setMode("LOGIN");
      }
    } catch (e) {
      triggerError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const pwStrength = getPasswordStrength(password);
  const chosenQuestionIds = selections.map((s) => String(s.questionId));
  const answeredQuestionsCount = selections.filter(
    (s) => s.questionId && s.answer.trim()
  ).length;
  const spocStepIndex = spocStage === "CODE" ? 1 : spocStage === "SCAN" ? 2 : 3;

  return (
    <div className="login-shell">
      <div className="login-background" aria-hidden="true">
        <div className="login-orb login-orb-one" />
        <div className="login-orb login-orb-two" />
        <div className="login-orb login-orb-three" />
        <div className="login-grid" />
      </div>

      <main className="login-main">
        <section className="login-card">
          <div className="login-mode-switch" role="tablist" aria-label="Account access">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "LOGIN"}
              className={mode === "LOGIN" ? "is-active" : ""}
              onClick={() => switchMode("LOGIN")}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "SIGNUP"}
              className={mode === "SIGNUP" ? "is-active" : ""}
              onClick={() => switchMode("SIGNUP")}
            >
              Sign Up
            </button>
          </div>

          {mode === "LOGIN" ? (
            <>
              <div className="login-heading">
                <span className="login-eyebrow">Private Sanctuary Access</span>
                <h1>
                  Welcome <span>back.</span>
                </h1>
                <p>Sign in with your anonymous handle to continue on Eternia.</p>
              </div>

              {isNewlyRegistered && (
                <div className="login-success" role="status">
                  <span className="login-message-icon">✓</span>
                  <span>Your account is ready. Sign in to continue to Eternia.</span>
                </div>
              )}

              <form className="login-form" onSubmit={submitLogin} noValidate>
                <div className="login-field">
                  <FieldLabel htmlFor="login-username" icon="user">
                    Username
                  </FieldLabel>
                  <div className="login-input-wrapper">
                    <input
                      id="login-username"
                      type="text"
                      placeholder="Enter your username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      autoComplete="username"
                      disabled={busy}
                      required
                    />
                  </div>
                </div>

                <div className="login-field">
                  <div className="login-label-row">
                    <FieldLabel htmlFor="login-password" icon="lock">
                      Password
                    </FieldLabel>
                    <Link to="/forgot-password" className="login-forgot-link">
                      Forgot password?
                    </Link>
                  </div>
                  <div className="login-input-wrapper">
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="current-password"
                      disabled={busy}
                      required
                    />
                    <button
                      type="button"
                      className="login-password-toggle"
                      aria-pressed={showPassword}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowPassword((prev) => !prev)}
                      disabled={busy}
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                <div className="login-options">
                  <label className="login-remember">
                    <input
                      type="checkbox"
                      checked={rememberUser}
                      onChange={(e) => setRememberUser(e.target.checked)}
                      disabled={busy}
                    />
                    <span>Remember username</span>
                  </label>
                </div>

                {error && (
                  <div key={errorTick} className="login-error" role="alert" aria-live="assertive">
                    <span className="login-message-icon">!</span>
                    <span>{error}</span>
                  </div>
                )}

                <button type="submit" className="login-submit" disabled={busy}>
                  {busy ? (
                    <span className="login-loading">
                      <span className="login-spinner" />
                      Signing in...
                    </span>
                  ) : (
                    <span>
                      Sign In to Dashboard
                      <span className="login-submit-arrow">→</span>
                    </span>
                  )}
                </button>
              </form>
            </>
          ) : !signupStep ? (
            <>
              <div className="login-heading">
                <span className="login-eyebrow">Wellbeing Sanctuary</span>
                <h1>
                  Join <span>Eternia.</span>
                </h1>
                <p>Choose personal registration or link through your college SPOC.</p>
              </div>

              <div className="auth-inline-choices">
                <button
                  type="button"
                  className="auth-inline-choice"
                  onClick={() => {
                    setError("");
                    setSignupStep("INDIVIDUAL");
                  }}
                >
                  <strong>Individual Signup</strong>
                  <span>Instant access to Mizu AI, Peer Listeners, and Expert Connect.</span>
                </button>

                <button
                  type="button"
                  className="auth-inline-choice"
                  onClick={() => {
                    setError("");
                    setSignupStep("SPOC");
                  }}
                >
                  <strong>By SPOC (Institute)</strong>
                  <span>Verify your Institute ID and scan your campus QR code.</span>
                </button>
              </div>
            </>
          ) : signupStep === "QUESTIONS" ? (
            <form className="login-form" onSubmit={submitRecoveryQuestions}>
              <div className="login-heading">
                <span className="login-eyebrow">
                  Recovery Setup · {answeredQuestionsCount} / 3
                </span>
                <h1>
                  Security <span>questions.</span>
                </h1>
                <p>Save 3 answers so you can recover your account later.</p>
              </div>

              {selections.map((sel, index) => (
                <div key={index} className="login-field auth-q-box">
                  <FieldLabel htmlFor={`recovery-q-${index}`} icon="question">
                    Question {index + 1}
                  </FieldLabel>
                  <select
                    id={`recovery-q-${index}`}
                    className="auth-inline-select"
                    value={sel.questionId}
                    onChange={(e) => updateSelection(index, "questionId", e.target.value)}
                    required
                  >
                    <option value="">Choose security question {index + 1}…</option>
                    {RECOVERY_QUESTIONS.filter(
                      (q) =>
                        String(q.id) === String(sel.questionId) ||
                        !chosenQuestionIds.includes(String(q.id))
                    ).map((q) => (
                      <option key={q.id} value={q.id}>
                        {q.text}
                      </option>
                    ))}
                  </select>

                  {sel.questionId && (
                    <div className="login-input-wrapper auth-q-answer">
                      <input
                        type="text"
                        placeholder={`Answer for Question ${index + 1}`}
                        value={sel.answer}
                        onChange={(e) => updateSelection(index, "answer", e.target.value)}
                        required
                      />
                    </div>
                  )}
                </div>
              ))}

              {error && (
                <div key={errorTick} className="login-error" role="alert" aria-live="assertive">
                  <span className="login-message-icon">!</span>
                  <span>{error}</span>
                </div>
              )}

              <button type="submit" className="login-submit" disabled={busy}>
                {busy ? (
                  <span className="login-loading">
                    <span className="login-spinner" />
                    Saving...
                  </span>
                ) : (
                  <span>
                    Finish &amp; Go to Dashboard
                    <span className="login-submit-arrow">→</span>
                  </span>
                )}
              </button>
            </form>
          ) : (
            <>
              <div className="login-heading auth-step-header">
                <div>
                  <span className="login-eyebrow">
                    {signupStep === "SPOC" ? "Campus Onboarding" : "Personal Account"}
                  </span>
                  <h1>
                    Create <span>account.</span>
                  </h1>
                </div>
                <button
                  type="button"
                  className="auth-inline-link-btn"
                  onClick={() => {
                    writeSignupDraft(null);
                    setSignupStep("");
                    setSpocStage("CODE");
                    setVerifiedInstitute(null);
                    setShowScanner(false);
                    setError("");
                  }}
                >
                  ← Modes
                </button>
              </div>

              {signupStep === "SPOC" && (
                <div className="auth-inline-stepper" aria-label="SPOC verification progress">
                  <span className={spocStepIndex >= 1 ? "is-done" : ""}>1. ID</span>
                  <span className="auth-inline-stepper-line" />
                  <span className={spocStepIndex >= 2 ? "is-done" : ""}>2. QR</span>
                  <span className="auth-inline-stepper-line" />
                  <span className={spocStepIndex >= 3 ? "is-done" : ""}>3. Account</span>
                </div>
              )}

              {signupStep === "SPOC" && spocStage !== "ACCOUNT" && (
                <div className="login-form">
                  {spocStage === "CODE" ? (
                    <div className="login-field">
                      <FieldLabel htmlFor="signup-spoc-code" icon="building">
                        Institute ID
                      </FieldLabel>
                      <div className="login-input-wrapper">
                        <input
                          id="signup-spoc-code"
                          type="text"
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
                          className="login-password-toggle"
                          disabled={busy}
                          onClick={() => verifyInstituteId(instituteCode)}
                        >
                          {busy ? "…" : "Verify"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="auth-qr-panel">
                      {verifiedInstitute && (
                        <div className="auth-verified-pill">
                          <span>
                            ✓ <strong>{verifiedInstitute.institute_name}</strong> (
                            {verifiedInstitute.spoc_code})
                          </span>
                        </div>
                      )}

                      {!showScanner ? (
                        <button
                          type="button"
                          className="login-submit"
                          onClick={() => setShowScanner(true)}
                        >
                          <span>Open Camera to Scan QR</span>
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

                      <button
                        type="button"
                        className="auth-inline-link-btn"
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

              {(signupStep === "INDIVIDUAL" ||
                (signupStep === "SPOC" && spocStage === "ACCOUNT" && verifiedInstitute)) && (
                <form className="login-form" onSubmit={submitAccount}>
                  {verifiedInstitute && (
                    <div className="auth-verified-pill">
                      <span>
                        ✓ <strong>{verifiedInstitute.institute_name}</strong> (
                        {verifiedInstitute.spoc_code})
                      </span>
                      <button
                        type="button"
                        className="auth-inline-link-btn"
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

                  <div className="login-field">
                    <FieldLabel htmlFor="signup-name" icon="user">
                      Full name
                    </FieldLabel>
                    <div className="login-input-wrapper">
                      <input
                        id="signup-name"
                        type="text"
                        autoComplete="name"
                        placeholder="Enter your name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        maxLength={100}
                        required
                      />
                    </div>
                  </div>

                  <div className="login-field">
                    <div className="login-label-row">
                      <FieldLabel htmlFor="signup-username" icon="user">
                        Username
                      </FieldLabel>
                      {usernameStatus === "available" && (
                        <span className="auth-mini-status is-ok">✓ Available</span>
                      )}
                      {usernameStatus === "taken" && (
                        <span className="auth-mini-status is-bad">✕ Taken</span>
                      )}
                    </div>
                    <div className="login-input-wrapper">
                      <input
                        id="signup-username"
                        type="text"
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
                        className="login-password-toggle"
                        onClick={checkUsername}
                      >
                        {usernameStatus === "checking" ? "…" : "Check"}
                      </button>
                    </div>
                  </div>

                  <div className="login-field">
                    <FieldLabel htmlFor="signup-emergency" icon="phone">
                      Emergency contact (optional)
                    </FieldLabel>
                    <div className="login-input-wrapper">
                      <input
                        id="signup-emergency"
                        type="text"
                        autoComplete="off"
                        placeholder="Mobile number or email address"
                        value={emergencyContact}
                        onChange={(e) => setEmergencyContact(e.target.value)}
                        maxLength={254}
                      />
                    </div>
                  </div>

                  <div className="login-field">
                    <div className="login-label-row">
                      <FieldLabel htmlFor="signup-password" icon="lock">
                        Password
                      </FieldLabel>
                      <span className="auth-mini-status">
                        {password ? pwStrength.label : "Min 8 chars"}
                      </span>
                    </div>
                    <div className="login-input-wrapper">
                      <input
                        id="signup-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Create password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        minLength={8}
                        required
                      />
                      <button
                        type="button"
                        className="login-password-toggle"
                        aria-pressed={showPassword}
                        onClick={() => setShowPassword((prev) => !prev)}
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                    {password && (
                      <div className="auth-strength-track" aria-hidden="true">
                        <div
                          className="auth-strength-fill"
                          style={{
                            width: pwStrength.width,
                            backgroundColor: pwStrength.color,
                          }}
                        />
                      </div>
                    )}
                  </div>

                  <div className="login-field">
                    <div className="login-label-row">
                      <FieldLabel htmlFor="signup-confirm" icon="shield">
                        Confirm Password
                      </FieldLabel>
                      {confirmPassword && (
                        <span
                          className={`auth-mini-status ${
                            password === confirmPassword ? "is-ok" : "is-bad"
                          }`}
                        >
                          {password === confirmPassword ? "✓ Match" : "✕ Mismatch"}
                        </span>
                      )}
                    </div>
                    <div className="login-input-wrapper">
                      <input
                        id="signup-confirm"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Re-enter password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        minLength={8}
                        required
                      />
                      <button
                        type="button"
                        className="login-password-toggle"
                        aria-pressed={showConfirmPassword}
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                      >
                        {showConfirmPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                  </div>

                  <div className="login-options">
                    <label className="login-remember">
                      <input
                        type="checkbox"
                        checked={acceptedTerms}
                        onChange={(e) => setAcceptedTerms(e.target.checked)}
                      />
                      <span>I accept the terms and conditions</span>
                    </label>
                  </div>

                  <button type="submit" className="login-submit" disabled={busy}>
                    {busy ? (
                      <span className="login-loading">
                        <span className="login-spinner" />
                        Creating Account...
                      </span>
                    ) : (
                      <span>
                        Continue to Security Questions
                        <span className="login-submit-arrow">→</span>
                      </span>
                    )}
                  </button>
                </form>
              )}

              {error && (
                <div key={errorTick} className="login-error" role="alert" aria-live="assertive">
                  <span className="login-message-icon">!</span>
                  <span>{error}</span>
                </div>
              )}
            </>
          )}

          <footer className="login-footer">
            <span className="login-footer-dot" />
            <span>AES-256 protected · Zero-identity campus access</span>
          </footer>
        </section>
      </main>
    </div>
  );
}