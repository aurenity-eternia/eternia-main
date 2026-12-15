import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { roleRoutes } from "../routeConfig";
import "../style/Auth.css";

export default function Login() {
  const [searchParams] = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberUser, setRememberUser] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const isNewlyRegistered = searchParams.get("registered") === "1";

  useEffect(() => {
    const prefilledUser = searchParams.get("username");
    const savedUser = localStorage.getItem("eternia_remembered_user");
    if (prefilledUser) {
      setUsername(prefilledUser);
    } else if (savedUser) {
      setUsername(savedUser);
    }
  }, [searchParams]);

  async function submit(e) {
    e.preventDefault();
    setError("");
    const cleanUser = username.trim().toLowerCase();
    if (!cleanUser || !password) return;

    setBusy(true);
    try {
      const user = await login(cleanUser, password);
      if (rememberUser) {
        localStorage.setItem("eternia_remembered_user", cleanUser);
      } else {
        localStorage.removeItem("eternia_remembered_user");
      }

      navigate(
        user.mustChangePassword
          ? "/change-password"
          : roleRoutes[user.role] || "/unauthorized",
        { replace: true }
      );
    } catch (err) {
      setError(err.message || "Invalid username or password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="eternia-landing-shell etn-enhanced-bg">
      <style>{`
        .etn-enhanced-bg {
          position: relative;
          min-height: 100vh;
          overflow-x: hidden;
          background:
            radial-gradient(circle at 12% 18%, rgba(168, 85, 247, 0.16), transparent 36%),
            radial-gradient(circle at 88% 82%, rgba(109, 40, 217, 0.14), transparent 40%),
            linear-gradient(160deg, #faf7ff 0%, #f2eaff 50%, #ebe0ff 100%);
        }

        /* Ambient floating glow orbs */
        .etn-orb {
          position: fixed;
          border-radius: 50%;
          filter: blur(60px);
          pointer-events: none;
          z-index: 0;
        }
        .etn-orb-1 {
          width: 280px;
          height: 280px;
          top: -60px;
          right: -40px;
          background: rgba(168, 85, 247, 0.22);
        }
        .etn-orb-2 {
          width: 260px;
          height: 260px;
          bottom: -70px;
          left: -50px;
          background: rgba(91, 33, 182, 0.16);
        }

        /* Top Bar */
        .etn-login-topbar {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          z-index: 30;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 18px 36px;
          pointer-events: none;
        }
        .etn-login-topbar > * {
          pointer-events: auto;
        }
        .etn-brand-pill {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 9px 18px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.85);
          backdrop-filter: blur(14px);
          border: 1px solid rgba(109, 40, 217, 0.15);
          color: #24074d;
          font-weight: 800;
          font-size: 1.05rem;
          letter-spacing: -0.01em;
          text-decoration: none;
          box-shadow: 0 8px 24px rgba(36, 7, 77, 0.07);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .etn-brand-pill:hover {
          transform: translateY(-1px);
          box-shadow: 0 12px 28px rgba(36, 7, 77, 0.12);
        }
        .etn-brand-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: linear-gradient(135deg, #6d28d9, #c084fc);
          box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.2);
        }
        .etn-help-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 8px 15px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.72);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(109, 40, 217, 0.14);
          color: #4c1d95;
          font-size: 0.8rem;
          font-weight: 700;
          text-decoration: none;
          transition: background 0.18s ease;
        }
        .etn-help-pill:hover {
          background: #ffffff;
        }

        /* Main Card Container */
        .etn-single-login-wrap {
          position: relative;
          z-index: 5;
          width: 100%;
          max-width: 456px;
          margin: 0 auto;
          padding: 5.4rem 16px 2.8rem;
        }
        .etn-login-card {
          background: rgba(255, 255, 255, 0.92);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.95);
          border-radius: 30px;
          padding: 36px 32px 30px;
          box-shadow:
            0 28px 60px rgba(36, 7, 77, 0.12),
            0 2px 10px rgba(109, 40, 217, 0.06);
          animation: etnCardFadeIn 0.35s cubic-bezier(0.22, 1, 0.36, 1);
        }
        @keyframes etnCardFadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .etn-header-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
        }
        .etn-kicker-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 12px;
          border-radius: 999px;
          background: linear-gradient(135deg, #f5effd, #ede2ff);
          border: 1px solid #dfd2f7;
          color: #5b21b6;
          font-size: 0.69rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        .etn-secure-tag {
          font-size: 0.74rem;
          font-weight: 700;
          color: #6b5e82;
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }

        .etn-card-title {
          margin: 0 0 6px;
          font-size: 1.75rem;
          font-weight: 800;
          color: #180733;
          letter-spacing: -0.02em;
        }
        .etn-card-subtitle {
          margin: 0 0 1.5rem;
          font-size: 0.89rem;
          color: #5b4d75;
          line-height: 1.5;
        }

        /* Input Groups with Icons */
        .etn-input-group {
          margin-bottom: 14px;
        }
        .etn-field-label {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 0.79rem;
          font-weight: 700;
          color: #2e0d59;
          margin-bottom: 6px;
        }
        .etn-input-shell {
          position: relative;
          display: flex;
          align-items: center;
          width: 100%;
        }
        .etn-input-icon {
          position: absolute;
          left: 14px;
          top: 50%;
          transform: translateY(-50%);
          color: #7c699c;
          font-size: 0.95rem;
          pointer-events: none;
          display: flex;
          align-items: center;
          z-index: 2;
        }
        .etn-input-enhanced {
          width: 100% !important;
          margin: 0 !important;
          padding: 13px 16px 13px 40px !important;
          border-radius: 15px !important;
          border: 1.5px solid #e2d6f8 !important;
          background: #fcfaff !important;
          color: #180733 !important;
          font-size: 0.93rem !important;
          transition: border-color 0.18s ease, box-shadow 0.18s ease, background 0.18s ease !important;
        }
        .etn-input-enhanced:focus {
          outline: none !important;
          background: #ffffff !important;
          border-color: #7c3aed !important;
          box-shadow: 0 0 0 4px rgba(124, 58, 237, 0.12) !important;
        }
        .etn-input-enhanced.has-right-btn {
          padding-right: 68px !important;
        }
        .etn-eye-btn {
          position: absolute !important;
          right: 10px !important;
          top: 50% !important;
          transform: translateY(-50%) !important;
          width: auto !important;
          min-width: unset !important;
          margin: 0 !important;
          z-index: 2;
          background: #f3ecff !important;
          border: 1px solid #e3d6f7 !important;
          border-radius: 9px !important;
          color: #4c1d95 !important;
          font-size: 0.73rem !important;
          font-weight: 700 !important;
          cursor: pointer;
          padding: 5px 10px !important;
          line-height: 1.2 !important;
          box-shadow: none !important;
          transition: background 0.15s ease;
        }
        .etn-eye-btn:hover {
          background: #e7dafd !important;
          transform: translateY(-50%) !important;
        }

        /* Meta row: Remember + Forgot */
        .etn-meta-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin: 6px 0 18px;
          font-size: 0.8rem;
        }
        .etn-remember-label {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          color: #5b4d75;
          font-weight: 600;
          cursor: pointer;
          user-select: none;
        }
        .etn-remember-label input {
          accent-color: #6d28d9;
          width: 15px;
          height: 15px;
          cursor: pointer;
        }
        .etn-forgot-link {
          color: #6d28d9;
          font-weight: 700;
          text-decoration: none;
        }
        .etn-forgot-link:hover {
          text-decoration: underline;
        }

        /* Banners */
        .etn-success-banner {
          display: flex;
          align-items: center;
          gap: 8px;
          background: #ecfdf5;
          color: #047857;
          border: 1px solid #a7f3d0;
          border-radius: 14px;
          padding: 11px 14px;
          font-size: 0.82rem;
          font-weight: 600;
          margin-bottom: 16px;
        }
        .etn-error-banner {
          display: flex;
          align-items: center;
          gap: 8px;
          background: #fef2f2;
          color: #b91c1c;
          border: 1px solid #fecaca;
          border-radius: 14px;
          padding: 10px 14px;
          font-size: 0.82rem;
          font-weight: 600;
          margin-bottom: 14px;
        }

        /* Primary Button */
        .etn-submit-btn {
          width: 100%;
          padding: 14px 20px !important;
          border-radius: 16px !important;
          font-size: 0.94rem !important;
          font-weight: 800 !important;
          letter-spacing: 0.03em;
          box-shadow: 0 12px 26px rgba(109, 40, 217, 0.26);
          transition: transform 0.18s ease, box-shadow 0.18s ease, opacity 0.18s ease !important;
        }
        .etn-submit-btn:hover:not(:disabled) {
          transform: translateY(-1.5px);
          box-shadow: 0 16px 32px rgba(109, 40, 217, 0.34);
        }

        /* Divider */
        .etn-divider {
          display: flex;
          align-items: center;
          gap: 12px;
          margin: 24px 0 16px;
          color: #7b6d94;
          font-size: 0.72rem;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.08em;
        }
        .etn-divider::before,
        .etn-divider::after {
          content: "";
          flex: 1;
          height: 1px;
          background: linear-gradient(90deg, transparent, #dfd2f7, transparent);
        }

        /* Join New Card Below Form */
        .etn-join-card {
          display: block;
          padding: 16px 18px;
          border-radius: 20px;
          background: linear-gradient(135deg, #f8f4ff 0%, #efe6ff 100%);
          border: 1.5px solid #d5c2f7;
          text-decoration: none;
          transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s ease, border-color 0.2s ease;
        }
        .etn-join-card:hover {
          transform: translateY(-2px);
          border-color: #6d28d9;
          box-shadow: 0 14px 28px rgba(36, 7, 77, 0.12);
        }
        .etn-join-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        .etn-join-title {
          display: block;
          font-size: 0.98rem;
          font-weight: 800;
          color: #24074d;
        }
        .etn-join-sub {
          display: block;
          font-size: 0.78rem;
          color: #5b4d75;
          margin-top: 2px;
        }
        .etn-join-cta {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 8px 14px;
          border-radius: 999px;
          background: #24074d;
          color: #ffffff;
          font-size: 0.78rem;
          font-weight: 800;
          white-space: nowrap;
          box-shadow: 0 6px 16px rgba(36, 7, 77, 0.22);
        }
        .etn-join-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-top: 11px;
          padding-top: 10px;
          border-top: 1px dashed #d5c2f7;
        }
        .etn-join-tag {
          font-size: 0.71rem;
          font-weight: 700;
          color: #4c1d95;
          background: rgba(255, 255, 255, 0.8);
          border: 1px solid #dfd2f7;
          padding: 3px 9px;
          border-radius: 999px;
        }

        @media (max-width: 640px) {
          .etn-login-topbar {
            padding: 14px 16px;
          }
          .etn-single-login-wrap {
            padding-top: 4.8rem;
          }
          .etn-login-card {
            padding: 28px 20px 24px;
            border-radius: 24px;
          }
          .etn-join-top {
            flex-direction: column;
            align-items: flex-start;
          }
          .etn-join-cta {
            width: 100%;
            justify-content: center;
          }
        }
      `}</style>

      {/* Ambient decorative orbs */}
      <div className="etn-orb etn-orb-1" />
      <div className="etn-orb etn-orb-2" />

      {/* Top Navigation Pill */}
      <header className="etn-login-topbar">
        <Link to="/" className="etn-brand-pill">
          <span className="etn-brand-dot" />
          Eternia
        </Link>
        <Link to="/signup" className="etn-help-pill">
          New here? Join →
        </Link>
      </header>

      <main className="eternia-landing-center">
        <div className="etn-single-login-wrap">
          <div className="etn-login-card">
            <div className="etn-header-row">
              <span className="etn-kicker-badge">✦ WELLBEING SANCTUARY</span>
              <span className="etn-secure-tag">🔒 Private Login</span>
            </div>

            <h1 className="etn-card-title">Welcome Back</h1>
            <p className="etn-card-subtitle">
              Sign in with your private username to continue to your Eternia dashboard.
            </p>

            {isNewlyRegistered && (
              <div className="etn-success-banner">
                <span>✓</span>
                <span>Account created! Enter your password below to sign in.</span>
              </div>
            )}

            <form onSubmit={submit}>
              <div className="etn-input-group">
                <div className="etn-field-label">
                  <span>Username</span>
                </div>
                <div className="etn-input-shell">
                  {/* <span className="etn-input-icon">@</span> */}
                  <input
                    className="eternia-input etn-input-enhanced"
                    placeholder="Enter your username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                    required
                  />
                </div>
              </div>

              <div className="etn-input-group">
                <div className="etn-field-label">
                  <span>Password</span>
                </div>
                <div className="etn-input-shell">
                  {/* <span className="etn-input-icon">•••</span> */}
                  <input
                    className="eternia-input etn-input-enhanced has-right-btn"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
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

              <div className="etn-meta-row">
                <label className="etn-remember-label">
                  <input
                    type="checkbox"
                    checked={rememberUser}
                    onChange={(e) => setRememberUser(e.target.checked)}
                  />
                  <span>Remember username</span>
                </label>

                <Link to="/forgot-password" className="etn-forgot-link">
                  Forgot password?
                </Link>
              </div>

              {error && (
                <div className="etn-error-banner">
                  <span>⚠️</span>
                  <span>{error}</span>
                </div>
              )}

              <button
                className="eternia-gradient-btn etn-submit-btn"
                disabled={busy}
              >
                {busy ? "SIGNING IN..." : "SIGN IN TO DASHBOARD →"}
              </button>
            </form>

            {/* Divider & Join New Section */}
            <div className="etn-divider">New to Eternia?</div>

            <Link to="/signup" className="etn-join-card">
              <div className="etn-join-top">
                <div>
                  <span className="etn-join-title">Join New</span>
                  <span className="etn-join-sub">
                    Create your free sanctuary account in under a minute
                  </span>
                </div>
                <span className="etn-join-cta">Sign Up →</span>
              </div>

              {/* <div className="etn-join-tags">
                <span className="etn-join-tag">👥 Individual</span>
                <span className="etn-join-tag">🏛️ Institute SPOC</span>
                <span className="etn-join-tag">📷 Campus QR</span>
              </div> */}
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}