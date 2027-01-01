import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Lock,
  ShieldCheck,
  User,
} from "lucide-react";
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

const SPOC_RECOVERY_SESSION_KEY = "eternia_spoc_recovery_session";

function clearSpocRecoverySession() {
  try {
    sessionStorage.removeItem(SPOC_RECOVERY_SESSION_KEY);
  } catch {
    return;
  }
}

function readSpocRecoverySession() {
  try {
    const saved = JSON.parse(
      sessionStorage.getItem(SPOC_RECOVERY_SESSION_KEY) || "null"
    );
    if (
      saved?.recoveryTicket &&
      saved?.expiresAt &&
      new Date(saved.expiresAt).getTime() > Date.now()
    ) {
      return saved;
    }
    clearSpocRecoverySession();
  } catch {
    return null;
  }
  return null;
}

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [recoverySession] = useState(readSpocRecoverySession);

  const [step, setStep] = useState(recoverySession ? 3 : 1);
  const [recoveryMethod, setRecoveryMethod] = useState("QUESTIONS");
  const [username, setUsername] = useState(recoverySession?.username || "");
  const [selectedQuestions, setSelectedQuestions] = useState([]);
  const [recoveryCode, setRecoveryCode] = useState("");
  const [recoveryTicket, setRecoveryTicket] = useState(
    recoverySession?.recoveryTicket || ""
  );
  const [recoveryAllocation, setRecoveryAllocation] = useState(
    recoverySession?.allocation || null
  );
  const [recoveryTicketExpiresAt, setRecoveryTicketExpiresAt] = useState(
    recoverySession?.expiresAt || ""
  );

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState(
    recoverySession
      ? "Recovery code verified. Confirm your SPOC details before setting a new password."
      : ""
  );

  function updateAnswer(index, value) {
    setSelectedQuestions((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, answer: value } : item))
    );
  }

  async function handleFetchUserQuestions(e) {
    e.preventDefault();
    setError("");
    setInfo("");

    const cleanUsername = username.trim().toLowerCase();
    if (cleanUsername.length < 3) {
      return setError("Please enter a valid username (at least 3 characters).");
    }

    setBusy(true);
    try {
      const res = await api("/auth/forgot-password/questions", {
        method: "POST",
        body: JSON.stringify({ username: cleanUsername }),
      });

      const fetched = res?.questions || [];
      if (fetched.length < 3) {
        return setError(
          "This account does not have 3 security questions configured."
        );
      }

      const mapped = fetched.slice(0, 3).map((q) => {
        const qId = Number(q.id || q.question_id);
        const presetMatch = RECOVERY_QUESTIONS.find((item) => item.id === qId);
        return {
          questionId: qId,
          questionText:
            q.question_text ||
            q.text ||
            presetMatch?.text ||
            `Security Question #${qId}`,
          answer: "",
        };
      });

      setUsername(cleanUsername);
      setSelectedQuestions(mapped);
      setStep(2);
    } catch (err) {
      setError(err.message || "Username not found.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyAnswers(e) {
    e.preventDefault();
    setError("");
    setInfo("");

    if (selectedQuestions.some((q) => !q.answer.trim())) {
      return setError("Please answer all 3 security questions.");
    }

    const formattedAnswers = selectedQuestions.map((q) => ({
      questionId: q.questionId,
      answer: q.answer.trim().toLowerCase(),
    }));

    setBusy(true);
    try {
      await api("/auth/forgot-password/verify-questions", {
        method: "POST",
        body: JSON.stringify({
          username,
          answers: formattedAnswers,
        }),
      });

      setStep(3);
      setInfo("All 3 answers verified. Create your new password below.");
    } catch (err) {
      setError(
        err.message || "One or more answers are incorrect. All 3 must match."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifySpocCode(e) {
    e.preventDefault();
    setError("");
    setInfo("");

    const identifier = username.trim().toLowerCase();
    const code = recoveryCode.trim();
    if (identifier.length < 3) {
      return setError("Enter your username or Eternia ID.");
    }
    if (!/^\d{10}$/.test(code)) {
      return setError("Enter the 10-digit recovery code given by your SPOC.");
    }

    setBusy(true);
    try {
      const result = await api("/auth/forgot-password/spoc-code/verify", {
        method: "POST",
        body: JSON.stringify({ identifier, code }),
      });
      if (!result.recoveryTicket || !result.allocation) {
        throw new Error(
          "The SPOC recovery response is incomplete. Ask your SPOC to issue a new code."
        );
      }

      const session = {
        recoveryTicket: result.recoveryTicket,
        allocation: result.allocation,
        expiresAt: result.expiresAt,
        username: identifier,
      };
      setRecoveryTicket(session.recoveryTicket);
      setRecoveryAllocation(session.allocation);
      setRecoveryTicketExpiresAt(session.expiresAt);
      setUsername(identifier);
      setRecoveryCode("");
      setStep(3);
      setInfo(
        "Recovery code verified. Confirm the issuing SPOC and university before setting a new password."
      );

      try {
        sessionStorage.setItem(
          SPOC_RECOVERY_SESSION_KEY,
          JSON.stringify(session)
        );
      } catch {
        setInfo(
          "Recovery code verified. Keep this tab open while you set your new password."
        );
      }
    } catch (err) {
      setError(err.message || "Could not verify the SPOC recovery code.");
    } finally {
      setBusy(false);
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    setError("");
    setInfo("");

    if (newPassword.length < 8) {
      return setError("New password must be at least 8 characters long.");
    }
    if (newPassword !== confirmPassword) {
      return setError("Passwords do not match.");
    }

    const formattedAnswers = selectedQuestions.map((q) => ({
      questionId: q.questionId,
      answer: q.answer.trim().toLowerCase(),
    }));

    setBusy(true);
    try {
      if (recoveryTicket) {
        await api("/auth/forgot-password/spoc-code/reset", {
          method: "POST",
          body: JSON.stringify({ recoveryTicket, newPassword }),
        });
        clearSpocRecoverySession();
        setRecoveryTicket("");
        setRecoveryTicketExpiresAt("");
      } else {
        await api("/auth/forgot-password/reset", {
          method: "POST",
          body: JSON.stringify({
            username,
            answers: formattedAnswers,
            newPassword,
          }),
        });
      }

      setStep(4);
    } catch (err) {
      setError(err.message || "Failed to reset password. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const passwordsMatch =
    confirmPassword.length > 0 && newPassword === confirmPassword;

  return (
    <div className="sanc-auth-shell">
      <div className="sanc-auth-card">
        {/* Top segmented pill (matches Sign In / Sign Up) */}
        <div className="sanc-mode-pill" role="tablist" aria-label="Recovery mode">
          <button
            type="button"
            role="tab"
            aria-selected={recoveryMethod === "QUESTIONS" && step < 4}
            className={recoveryMethod === "QUESTIONS" && step < 4 ? "is-active" : ""}
            onClick={() => {
              setError("");
              setInfo("");
              setRecoveryMethod("QUESTIONS");
              if (step === 2) setStep(1);
            }}
          >
            Security Questions
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={recoveryMethod === "SPOC_CODE" && step < 4}
            className={recoveryMethod === "SPOC_CODE" && step < 4 ? "is-active" : ""}
            onClick={() => {
              setError("");
              setInfo("");
              setRecoveryMethod("SPOC_CODE");
              if (step === 1 || step === 2) setStep(2);
            }}
          >
            SPOC Code
          </button>
        </div>

        <div className="sanc-meta-row">
          <span className="sanc-kicker">Private Sanctuary Recovery</span>
          {step < 4 && <span className="sanc-step-pill">Step {step} of 3</span>}
        </div>

        {/* STEP 1: Username */}
        {step === 1 && (
          <>
          <form onSubmit={handleFetchUserQuestions} className="sanc-form">
            <h1 className="sanc-title">
              Reset <span>password.</span>
            </h1>
            <p className="sanc-subtitle">
              Enter your anonymous handle to load the 3 security questions you
              selected on Eternia.
            </p>

            <div className="sanc-field">
              <label htmlFor="sanc-fp-username">
                <User size={14} />
                <span>Username</span>
              </label>
              <div className="sanc-input-shell">
                <input
                  id="sanc-fp-username"
                  type="text"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  minLength={3}
                  autoComplete="username"
                  autoFocus
                  required
                />
              </div>
            </div>

            {error && (
              <div className="sanc-alert is-error" role="alert">
                {error}
              </div>
            )}

            <button type="submit" className="sanc-submit-btn" disabled={busy}>
              <span>{busy ? "Loading questions…" : "Show my questions"}</span>
              <span aria-hidden="true">→</span>
            </button>
          </form>
          <p style={{ margin: "12px 0 0", textAlign: "center", fontSize: "0.86rem" }}>
            Can&apos;t answer your recovery questions?{" "}
            <Link to="/inquiry?source=password-recovery">Submit an inquiry</Link>
          </p>
          </>
        )}

        {/* STEP 2A: SPOC Recovery Code */}
        {step === 2 && recoveryMethod === "SPOC_CODE" && (
          <form onSubmit={handleVerifySpocCode} className="sanc-form">
            <h1 className="sanc-title">
              SPOC <span>recovery.</span>
            </h1>
            <p className="sanc-subtitle">
              Enter your username or Eternia ID along with the 10-digit code
              issued by your SPOC.
            </p>

            <div className="sanc-field">
              <label htmlFor="sanc-spoc-id">
                <User size={14} />
                <span>Username or Eternia ID</span>
              </label>
              <div className="sanc-input-shell">
                <input
                  id="sanc-spoc-id"
                  type="text"
                  placeholder="Enter username or Eternia ID"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  minLength={3}
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div className="sanc-field">
              <label htmlFor="sanc-spoc-code">
                <ShieldCheck size={14} />
                <span>10-digit recovery code</span>
              </label>
              <div className="sanc-input-shell">
                <input
                  id="sanc-spoc-code"
                  type="text"
                  className="sanc-code-input"
                  placeholder="0000000000"
                  value={recoveryCode}
                  onChange={(e) =>
                    setRecoveryCode(
                      e.target.value.replace(/\D/g, "").slice(0, 10)
                    )
                  }
                  inputMode="numeric"
                  pattern="[0-9]{10}"
                  maxLength={10}
                  autoComplete="one-time-code"
                  required
                />
              </div>
            </div>

            {error && (
              <div className="sanc-alert is-error" role="alert">
                {error}
              </div>
            )}

            <button type="submit" className="sanc-submit-btn" disabled={busy}>
              <span>{busy ? "Verifying code…" : "Verify recovery code"}</span>
              <span aria-hidden="true">→</span>
            </button>

            <button
              type="button"
              className="sanc-ghost-btn"
              onClick={() => {
                setError("");
                setRecoveryCode("");
                setRecoveryMethod("QUESTIONS");
                setStep(1);
              }}
            >
              <ArrowLeft size={15} />
              <span>Back to security questions</span>
            </button>
          </form>
        )}

        {/* STEP 2B: Security Questions */}
        {step === 2 && recoveryMethod === "QUESTIONS" && (
          <form onSubmit={handleVerifyAnswers} className="sanc-form">
            <h1 className="sanc-title">
              Security <span>check.</span>
            </h1>
            <p className="sanc-subtitle">
              Answer all 3 questions for <strong>@{username}</strong> to unlock
              password reset.
            </p>

            <div className="sanc-q-stack">
              {selectedQuestions.map((item, index) => (
                <div key={item.questionId || index} className="sanc-q-card">
                  <span className="sanc-q-tag">Question {index + 1}</span>
                  <p className="sanc-q-prompt">{item.questionText}</p>
                  <div className="sanc-input-shell">
                    <input
                      type="text"
                      placeholder={`Enter answer ${index + 1}`}
                      value={item.answer}
                      onChange={(e) => updateAnswer(index, e.target.value)}
                      autoFocus={index === 0}
                      required
                    />
                  </div>
                </div>
              ))}
            </div>

            {error && (
              <div className="sanc-alert is-error" role="alert">
                {error}
              </div>
            )}

            <button type="submit" className="sanc-submit-btn" disabled={busy}>
              <span>{busy ? "Verifying…" : "Verify all 3 answers"}</span>
              <span aria-hidden="true">→</span>
            </button>
            <p style={{ margin: "12px 0 0", textAlign: "center", fontSize: "0.86rem" }}>
              Can&apos;t answer these questions?{" "}
              <Link to="/inquiry?source=password-recovery">Submit an inquiry</Link>
            </p>

            <button
              type="button"
              className="sanc-ghost-btn"
              onClick={() => {
                setError("");
                setStep(1);
              }}
            >
              <ArrowLeft size={15} />
              <span>Change username</span>
            </button>
          </form>
        )}

        {/* STEP 3: New Password */}
        {step === 3 && (
          <form onSubmit={handleResetPassword} className="sanc-form">
            <h1 className="sanc-title">
              New <span>password.</span>
            </h1>
            <p className="sanc-subtitle">
              {recoveryTicket ? (
                <>
                  Set a new password for <strong>{username}</strong>.
                </>
              ) : (
                <>
                  Answers verified for <strong>@{username}</strong>. Choose a
                  strong replacement.
                </>
              )}
            </p>

            {recoveryTicket && recoveryAllocation ? (
              <div className="sanc-verify-box">
                <div className="sanc-verify-head">
                  <CheckCircle2 size={15} />
                  <span>SPOC recovery verified</span>
                </div>
                <div className="sanc-verify-row">
                  <span>University</span>
                  <strong>
                    {recoveryAllocation.universityName || "Verified"} (
                    {recoveryAllocation.universityCode || "—"})
                  </strong>
                </div>
                <div className="sanc-verify-row">
                  <span>Issuing SPOC</span>
                  <strong>
                    {recoveryAllocation.spocName || "Verified"} (
                    {recoveryAllocation.spocCode || "—"})
                  </strong>
                </div>
                {recoveryTicketExpiresAt && (
                  <small>
                    Expires {new Date(recoveryTicketExpiresAt).toLocaleString()}
                  </small>
                )}
              </div>
            ) : (
              info && <div className="sanc-alert is-ok">{info}</div>
            )}

            <div className="sanc-field">
              <label htmlFor="sanc-new-password">
                <Lock size={14} />
                <span>New Password</span>
              </label>
              <div className="sanc-input-shell">
                <input
                  id="sanc-new-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="At least 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={8}
                  autoComplete="new-password"
                  autoFocus
                  required
                />
                <button
                  type="button"
                  className="sanc-show-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div className="sanc-field">
              <label htmlFor="sanc-confirm-password">
                <KeyRound size={14} />
                <span>Confirm Password</span>
              </label>
              <div className="sanc-input-shell">
                <input
                  id="sanc-confirm-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Re-enter your new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={8}
                  autoComplete="new-password"
                  required
                />
              </div>
              {confirmPassword.length > 0 && (
                <span
                  className={`sanc-match-note ${
                    passwordsMatch ? "is-ok" : "is-warn"
                  }`}
                >
                  {passwordsMatch ? "Passwords match" : "Passwords do not match"}
                </span>
              )}
            </div>

            {error && (
              <div className="sanc-alert is-error" role="alert">
                {error}
              </div>
            )}

            <button type="submit" className="sanc-submit-btn" disabled={busy}>
              <span>{busy ? "Updating…" : "Change password"}</span>
              <span aria-hidden="true">→</span>
            </button>
          </form>
        )}

        {/* STEP 4: Done */}
        {step === 4 && (
          <div className="sanc-done">
            <div className="sanc-done-icon">
              <CheckCircle2 size={28} />
            </div>
            <h1 className="sanc-title">
              Password <span>updated.</span>
            </h1>
            <p className="sanc-subtitle">
              Your password has been changed. Sign in with your new handle
              credentials.
            </p>
            <button
              type="button"
              className="sanc-submit-btn"
              onClick={() => navigate("/login", { replace: true })}
            >
              <span>Sign in to dashboard</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        )}

        <div className="sanc-footer">
          <Link to="/login">← Back to Sign In</Link>
          <span className="sanc-shield-note">
            Zero-identity recovery · Eternia
          </span>
        </div>
      </div>
    </div>
  );
}