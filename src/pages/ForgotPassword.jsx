import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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

export default function ForgotPassword() {
  const navigate = useNavigate();

  // Step 1: Enter Username | Step 2: Answer the 3 Selected Questions | Step 3: Set New Password | Step 4: Done
  const [step, setStep] = useState(1);
  const [username, setUsername] = useState("");
  const [selectedQuestions, setSelectedQuestions] = useState([]);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  function updateAnswer(index, value) {
    setSelectedQuestions((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, answer: value } : item))
    );
  }

  // Step 1: Fetch the exact 3 questions the user selected during signup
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
        return setError("This account does not have 3 security questions configured.");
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

  // Step 2: Verify all 3 answers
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
      setInfo("All 3 answers verified! Create your new password below.");
    } catch (err) {
      setError(
        err.message || "One or more answers are incorrect. All 3 must match."
      );
    } finally {
      setBusy(false);
    }
  }

  // Step 3: Change Password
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
      await api("/auth/forgot-password/reset", {
        method: "POST",
        body: JSON.stringify({
          username,
          answers: formattedAnswers,
          newPassword,
        }),
      });

      setStep(4);
    } catch (err) {
      setError(err.message || "Failed to reset password. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="eternia-questions-shell">
      <style>{`
        .fp-box {
          width: 100%;
          max-width: 480px;
          background: rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(14px);
          border-radius: 24px;
          border: 1px solid rgba(109, 40, 217, 0.16);
          padding: 2rem 1.85rem;
          box-shadow: 0 22px 48px rgba(36, 7, 77, 0.14);
        }
        .fp-top-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 0.75rem;
        }
        .fp-step-tag {
          font-size: 0.72rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #6d28d9;
          background: #efe7fb;
          padding: 4px 10px;
          border-radius: 999px;
        }
        .fp-sub {
          margin: 0.35rem 0 1.25rem;
          font-size: 0.88rem;
          color: #5b4d75;
          line-height: 1.5;
        }
        .fp-q-card {
          background: #faf7ff;
          border: 1px solid #e6daf8;
          border-radius: 14px;
          padding: 0.9rem 1rem;
          margin-bottom: 0.9rem;
        }
        .fp-q-pill {
          display: inline-block;
          font-size: 0.68rem;
          font-weight: 800;
          color: #ffffff;
          background: #24074d;
          padding: 2px 9px;
          border-radius: 999px;
          margin-bottom: 0.45rem;
        }
        .fp-q-title {
          font-size: 0.9rem;
          font-weight: 700;
          color: #1e0b3b;
          margin: 0 0 0.6rem;
          line-height: 1.4;
        }
        .fp-info {
          background: #ecfdf5;
          border: 1px solid #a7f3d0;
          color: #065f46;
          padding: 0.65rem 0.9rem;
          border-radius: 12px;
          font-size: 0.83rem;
          font-weight: 600;
          margin-bottom: 0.9rem;
        }
        .fp-secondary-btn {
          width: 100%;
          margin-top: 0.65rem;
          padding: 0.7rem 1rem;
          border-radius: 999px;
          border: 1px solid #d8c7f5;
          background: #ffffff;
          color: #3b126e;
          font-weight: 700;
          font-size: 0.84rem;
          cursor: pointer;
        }
        .fp-footer-link {
          display: block;
          text-align: center;
          margin-top: 1.15rem;
          font-size: 0.85rem;
          color: #5b4d75;
        }
        .fp-footer-link a {
          color: #4c1d95;
          font-weight: 700;
          text-decoration: none;
        }
      `}</style>

      <div className="fp-box">
        <div className="fp-top-row">
          <Link
            to="/"
            style={{
              fontWeight: 800,
              fontSize: "1.15rem",
              color: "#24074d",
              textDecoration: "none",
            }}
          >
            Eternia
          </Link>
          {step < 4 && <span className="fp-step-tag">Step {step} of 3</span>}
        </div>

        {/* STEP 1: Enter Username to Show Their Selected Questions */}
        {step === 1 && (
          <form onSubmit={handleFetchUserQuestions} className="eternia-form-stack">
            <h2 style={{ margin: 0, textAlign: "left" }}>Forgot Password</h2>
            <p className="fp-sub">
              Enter your username to view the <strong>3 security questions</strong> you selected during signup.
            </p>

            <input
              className="eternia-input"
              placeholder="Enter your Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              minLength="3"
              autoFocus
              required
            />

            {error && <p className="eternia-error">{error}</p>}

            <button className="eternia-gradient-btn" disabled={busy}>
              {busy ? "LOADING YOUR QUESTIONS..." : "SHOW MY QUESTIONS"}
            </button>
          </form>
        )}

        {/* STEP 2: Display the Exact 3 Questions Selected at Signup */}
        {step === 2 && (
          <form onSubmit={handleVerifyAnswers}>
            <h2 style={{ margin: 0, textAlign: "left" }}>Answer Your 3 Questions</h2>
            <p className="fp-sub">
              Answer all <strong>3 security questions</strong> you selected for{" "}
              <strong>@{username}</strong> to reset your password.
            </p>

            {selectedQuestions.map((item, index) => (
              <div key={item.questionId || index} className="fp-q-card">
                <span className="fp-q-pill">Question {index + 1}</span>
                <p className="fp-q-title">{item.questionText}</p>
                <input
                  className="eternia-input"
                  style={{ background: "#ffffff" }}
                  placeholder={`Your answer for Question ${index + 1}`}
                  value={item.answer}
                  onChange={(e) => updateAnswer(index, e.target.value)}
                  autoFocus={index === 0}
                  required
                />
              </div>
            ))}

            {error && <p className="eternia-error">{error}</p>}

            <button className="eternia-gradient-btn" disabled={busy}>
              {busy ? "VERIFYING..." : "VERIFY ALL 3 ANSWERS"}
            </button>

            <button
              type="button"
              className="fp-secondary-btn"
              onClick={() => {
                setError("");
                setStep(1);
              }}
            >
              ← Change Username
            </button>
          </form>
        )}

        {/* STEP 3: Create New Password */}
        {step === 3 && (
          <form onSubmit={handleResetPassword} className="eternia-form-stack">
            <h2 style={{ margin: 0, textAlign: "left" }}>Create New Password</h2>
            <p className="fp-sub">
              All 3 answers matched for <strong>@{username}</strong>. Enter your new password below.
            </p>

            {info && <div className="fp-info">{info}</div>}

            <input
              className="eternia-input"
              type={showPassword ? "text" : "password"}
              placeholder="New Password (min 8 characters)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength="8"
              autoFocus
              required
            />

            <input
              className="eternia-input"
              type={showPassword ? "text" : "password"}
              placeholder="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength="8"
              required
            />

            <label className="eternia-checkbox-row">
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
              />
              <span>Show passwords</span>
            </label>

            {error && <p className="eternia-error">{error}</p>}

            <button className="eternia-gradient-btn" disabled={busy}>
              {busy ? "UPDATING PASSWORD..." : "CHANGE PASSWORD"}
            </button>
          </form>
        )}

        {/* STEP 4: Password Reset Complete */}
        {step === 4 && (
          <div style={{ textAlign: "center", padding: "0.75rem 0" }}>
            <div style={{ fontSize: "2.4rem", marginBottom: "0.6rem" }}>✅</div>
            <h2 style={{ margin: "0 0 0.4rem" }}>Password Changed</h2>
            <p className="fp-sub">
              Your password has been updated successfully. You can now sign in with your new credentials.
            </p>
            <button
              type="button"
              className="eternia-gradient-btn"
              onClick={() => navigate("/login", { replace: true })}
            >
              SIGN IN NOW
            </button>
          </div>
        )}

        <div className="fp-footer-link">
          Remembered your password? <Link to="/login">Sign In</Link>
        </div>
      </div>
    </div>
  );
}