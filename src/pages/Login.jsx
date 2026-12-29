
import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { roleRoutes } from "../routeConfig";
import "../style/Login.css";
import eterniaLogo from "../assets/logo.png";

const REMEMBERED_USER_KEY = "eternia_remembered_user";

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

export default function Login() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberUser, setRememberUser] = useState(true);
  const [error, setError] = useState("");
  const [errorTick, setErrorTick] = useState(0);
  const [busy, setBusy] = useState(false);

  const isNewlyRegistered = searchParams.get("registered") === "1";

  useEffect(() => {
    const prefilledUser = searchParams.get("username");
    const savedUser = readRememberedUser();

    if (prefilledUser) {
      setUsername(prefilledUser.trim());
    } else if (savedUser) {
      setUsername(savedUser);
    }
  }, [searchParams]);

  function triggerError(message) {
    setError(message);
    setErrorTick((n) => n + 1);
  }

  async function submit(e) {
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

  return (
    <div className="login-shell">

      {/* Animated Background */}
      <div className="login-background" aria-hidden="true">
        <div className="login-orb login-orb-one" />
        <div className="login-orb login-orb-two" />
        <div className="login-orb login-orb-three" />
        <div className="login-grid" />
      </div>

      {/* Navigation */}
      <header className="login-navbar">
        <Link to="/" className="login-brand">
          <img
            src={eterniaLogo}
            alt="Eternia Logo"
            className="login-brand-logo"
          />
        </Link>

        <Link to="/signup" className="login-navbar-link">
          New here? Join
          <span>→</span>
        </Link>
      </header>

      {/* Main Content */}
      <main className="login-main">

        <section className="login-card">

          {/* Card Header */}
          <div className="login-card-header">

            <div className="login-top-label">
              <span className="login-sparkle">✦</span>
              Wellbeing Sanctuary
            </div>

            <div className="login-security">
              <span>♧</span>
              Private Login
            </div>

          </div>

          {/* Heading */}
          <div className="login-heading">
            <h1>
              Welcome <span>Back.</span>
            </h1>

            <p>
              Your space, your connections, your journey.
              Sign in to continue to Eternia.
            </p>
          </div>

          {/* Registration Success */}
          {isNewlyRegistered && (
            <div className="login-success" role="status">
              <span className="login-message-icon">✓</span>
              <span>
                Account created! Enter your password below to sign in.
              </span>
            </div>
          )}

          {/* Login Form */}
          <form className="login-form" onSubmit={submit} noValidate>

            {/* Username */}
            <div className="login-field">

              <label htmlFor="login-username">
                Username
              </label>

              <div className="login-input-wrapper">
                {/* <span className="login-input-icon">@</span> */}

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

            {/* Password */}
            <div className="login-field">

              <label htmlFor="login-password">
                Password
              </label>

              <div className="login-input-wrapper">
                {/* <span className="login-input-icon login-password-icon">
                  •••
                </span> */}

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
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={busy}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

            </div>

            {/* Form Options */}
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

              <Link
                to="/forgot-password"
                className="login-forgot-link"
              >
                Forgot password?
              </Link>

            </div>

            {/* Error Message */}
            {error && (
              <div
                key={errorTick}
                className="login-error"
                role="alert"
                aria-live="assertive"
              >
                <span className="login-message-icon">!</span>
                <span>{error}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              className="login-submit"
              disabled={busy}
            >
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

          {/* Divider */}
          <div className="login-divider">
            <span>New to Eternia?</span>
          </div>

          {/* Signup Card */}
          <Link to="/signup" className="login-signup-card">

            <div className="login-signup-content">
              <span className="login-signup-title">
                Create your account
              </span>

              <span className="login-signup-description">
                Start your journey with your own sanctuary.
              </span>
            </div>

            <span className="login-signup-action">
              Sign Up →
            </span>

          </Link>

          {/* Footer */}
          <div className="login-footer">
            <span className="login-footer-dot" />
            Your space. Your privacy. Your Eternia.
          </div>

        </section>

      </main>

    </div>
  );
}
