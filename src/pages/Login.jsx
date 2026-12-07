import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { roleRoutes } from "../routeConfig";
import "../style/Auth.css";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const user = await login(username, password);
      navigate(
        user.mustChangePassword
          ? "/change-password"
          : roleRoutes[user.role] || "/unauthorized",
        { replace: true }
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="eternia-split-shell">
      <div className="eternia-form-side">
        <form className="eternia-auth-box" onSubmit={submit}>
          <h1 className="eternia-heading">Sign In</h1>

          <input
            className="eternia-input"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            required
          />

          <input
            className="eternia-input"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />

          <div className="eternia-forgot-row">
            <Link to="/forgot-password" className="eternia-purple-link">
              Forgot your password ?
            </Link>
          </div>

          {error && <p className="eternia-error">{error}</p>}

          <button className="eternia-gradient-btn" disabled={busy}>
            {busy ? "SIGNING IN..." : "SIGN IN"}
          </button>
        </form>
      </div>

      <div className="eternia-hero-side">
        <div className="eternia-hero-overlay">
          <h2>Hey There !</h2>
          <p>
            Begin Your amazing Journey by creating an account with us Today
          </p>
          <Link to="/signup" className="eternia-glass-btn">
            SIGN UP
          </Link>
        </div>
      </div>
    </div>
  );
}