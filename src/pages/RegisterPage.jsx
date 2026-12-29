import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";

export default function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [step, setStep] = useState(1); // Step 1: SPOC Code, Step 2: Username & Password
  const [spocCode, setSpocCode] = useState(searchParams.get("spoc") || "");
  const [verifiedSpoc, setVerifiedSpoc] = useState(null);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [emergencyContactNumber, setEmergencyContactNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Auto-verify if student arrived by scanning the SPOC QR code (?spoc=ETN-...)
  useEffect(() => {
    const qrCodeParam = searchParams.get("spoc");
    if (qrCodeParam) {
      verifyCode(qrCodeParam);
    }
  }, []);

  async function verifyCode(codeToCheck) {
    setError("");
    setLoading(true);
    try {
      const res = await api(`/auth/spoc/${encodeURIComponent(codeToCheck.trim())}`);
      setVerifiedSpoc(res.spoc);
      setStep(2);
    } catch (err) {
      setError(err.message || "Invalid SPOC Institute Code.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await api("/auth/register-spoc", {
        method: "POST",
        body: JSON.stringify({
          spocCode: verifiedSpoc.spoc_code,
          fullName: fullName.trim(),
          username,
          password,
          emergencyContactNumber: emergencyContactNumber.trim(),
        }),
      });
      // Redirect to login page with username prefilled so they enter password / sign in
      navigate(`/login?username=${encodeURIComponent(username)}&registered=1`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell" style={{ maxWidth: "440px", margin: "4rem auto" }}>
      <div className="usr-card">
        <div className="usr-kicker">INSTITUTE STUDENT ONBOARDING</div>
        <h2>{step === 1 ? "Enter SPOC Institute Code" : "Create Your Account"}</h2>

        {error && (
          <div style={{ color: "#b91c1c", background: "#fee2e2", padding: "10px 14px", borderRadius: "10px", marginBottom: "1rem" }}>
            {error}
          </div>
        )}

        {step === 1 ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              verifyCode(spocCode);
            }}
          >
            <p className="usr-sub">
              Scan the QR code provided by your Institute SPOC or enter your SPOC code below.
            </p>
            <input
              type="text"
              className="usr-input"
              placeholder="e.g. ETN-IITD-4821"
              value={spocCode}
              onChange={(e) => setSpocCode(e.target.value.toUpperCase())}
              required
            />
            <button type="submit" className="usr-btn-primary" style={{ width: "100%" }} disabled={loading}>
              {loading ? "Verifying Code..." : "Verify SPOC Code →"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister}>
            <div
              style={{
                background: "#efe7fb",
                color: "#24074d",
                padding: "10px 14px",
                borderRadius: "12px",
                marginBottom: "1rem",
                fontSize: "0.88rem",
              }}
            >
              ✓ Verified Institute: <strong>{verifiedSpoc?.institute_name}</strong> ({verifiedSpoc?.spoc_code})
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setVerifiedSpoc(null);
                }}
                style={{ marginLeft: "8px", background: "none", border: "none", textDecoration: "underline", cursor: "pointer" }}
              >
                Change
              </button>
            </div>

            <label htmlFor="register-full-name">Full name</label>
            <input
              id="register-full-name"
              type="text"
              className="usr-input"
              placeholder="Enter your name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              maxLength={100}
              autoComplete="name"
              required
            />

            <label>Choose Username</label>
            <input
              type="text"
              className="usr-input"
              placeholder="Enter username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />

            <label htmlFor="register-emergency-number">Emergency contact number (optional)</label>
            <input
              id="register-emergency-number"
              className="usr-input"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              placeholder="Include country code if needed"
              value={emergencyContactNumber}
              onChange={(event) => setEmergencyContactNumber(event.target.value)}
              maxLength={20}
              pattern="[+]?[0-9 ().-]{7,20}"
              title="Enter a valid phone number with 7 to 15 digits. Only you and admins can see it."
            />
            <small style={{ display: "block", color: "#786b89", margin: "-8px 0 14px" }}>Visible only to you and admins.</small>

            <label>Create Password</label>
            <input
              type="password"
              className="usr-input"
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <label>Confirm Password</label>
            <input
              type="password"
              className="usr-input"
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />

            <button type="submit" className="usr-btn-primary" style={{ width: "100%" }} disabled={loading}>
              {loading ? "Creating Account..." : "Continue to Login →"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
