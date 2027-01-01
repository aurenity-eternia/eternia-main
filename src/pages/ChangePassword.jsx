import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { KeyRound, Lock, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { roleRoutes } from "../routeConfig";
import { api } from "../api";
import "../style/Auth.css";

export default function ChangePassword() {
  const { user, markPasswordChanged } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const passwordsMatch =
    confirmPassword.length > 0 && newPassword === confirmPassword;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await api("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      // Update context state BEFORE navigating so ProtectedRoute won't bounce
      markPasswordChanged();
      navigate(roleRoutes[user?.role] || "/", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="sanc-auth-shell">
      <div className="sanc-auth-card">
        <div className="sanc-meta-row">
          <span className="sanc-kicker">Private Sanctuary Security</span>
          <span className="sanc-step-pill">
            {user?.mustChangePassword ? "Required" : "Account"}
          </span>
        </div>

        <h1 className="sanc-title">
          Set a new <span>password.</span>
        </h1>
        <p className="sanc-subtitle">
          {user?.mustChangePassword
            ? "Update your temporary password before continuing to your sanctuary."
            : "Choose a strong replacement password for your Eternia account."}
        </p>

        <form onSubmit={handleSubmit} className="sanc-form">
          {!user?.mustChangePassword && (
            <div className="sanc-field">
              <label htmlFor="cp-current-password">
                <ShieldCheck size={14} />
                <span>Current Password</span>
              </label>
              <div className="sanc-input-shell">
                <input
                  id="cp-current-password"
                  type={showPasswords ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter current password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div className="sanc-field">
            <label htmlFor="cp-new-password">
              <Lock size={14} />
              <span>New Password</span>
            </label>
            <div className="sanc-input-shell">
              <input
                id="cp-new-password"
                type={showPasswords ? "text" : "password"}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={8}
                required
              />
              <button
                type="button"
                className="sanc-show-btn"
                onClick={() => setShowPasswords((prev) => !prev)}
              >
                {showPasswords ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div className="sanc-field">
            <label htmlFor="cp-confirm-password">
              <KeyRound size={14} />
              <span>Confirm New Password</span>
            </label>
            <div className="sanc-input-shell">
              <input
                id="cp-confirm-password"
                type={showPasswords ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={8}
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

          <button type="submit" className="sanc-submit-btn" disabled={submitting}>
            <span>{submitting ? "Updating…" : "Update password"}</span>
            <span aria-hidden="true">→</span>
          </button>
        </form>

        <div className="sanc-footer">
          <Link to={roleRoutes[user?.role] || "/"}>← Back to workspace</Link>
          <span className="sanc-shield-note">Zero-identity recovery · Eternia</span>
        </div>
      </div>
    </div>
  );
}