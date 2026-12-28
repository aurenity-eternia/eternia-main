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
  const [spocStage, setSpocStage] = useState("CODE"); // SPOC flow: code, QR scan, account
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

  // Auto-switch to By SPOC & verify if student arrived via scanned QR URL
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
        setError(primaryErr.message || "Invalid or inactive Institute ID.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function verifyInstituteQr(rawValue) {
    const token = String(rawValue || "").trim();
    if (!token) {
      setError("Please scan a valid institute QR code.");
      return;
    }

    const scannedCode = extractInstituteCodeFromQR(token);
    const isInviteUrl = /^https?:\/\//i.test(token) || token.startsWith("?");
    if (isInviteUrl) {
      if (scannedCode === verifiedInstitute?.spoc_code?.trim().toUpperCase()) {
        setError("");
        setSpocStage("ACCOUNT");
      } else {
        setError("This QR code does not match the Institute ID you entered.");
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
      const sameSpoc = verifiedInstitute?.spoc_id && scannedSpoc?.id
        ? verifiedInstitute.spoc_id === scannedSpoc.id
        : verifiedInstitute?.institute_id && scannedSpoc?.institute_id
          ? verifiedInstitute.institute_id === scannedSpoc.institute_id
          : false;

      if (!sameSpoc) {
        setError("This QR code does not match the Institute ID you entered.");
        return;
      }

      setSpocStage("ACCOUNT");
    } catch (e) {
      setError(e.message || "Invalid or inactive institute QR code.");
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
    if (step === "SPOC" && (!verifiedInstitute || spocStage !== "ACCOUNT")) {
      return setError("Please verify the Institute ID and scan its QR code first.");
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

  // Password strength indicator
  const getPasswordStrength = (pw) => {
    if (!pw) return { label: "", color: "#e2d6f8", width: "0%" };
    if (pw.length < 6) return { label: "Too short", color: "#ef4444", width: "30%" };
    const hasNumOrSym = /[\d!@#$%^&*]/.test(pw);
    if (pw.length >= 8 && hasNumOrSym) {
      return { label: "Strong", color: "#10b981", width: "100%" };
    }
    return { label: "Good", color: "#f59e0b", width: "66%" };
  };
  const pwStrength = getPasswordStrength(password);

  const sharedStyles = (
    <style>{`
      .etn-page-shell {
        position: relative;
        min-height: 100vh;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        overflow-x: hidden;
        padding: 5.5rem 16px 3rem;
        background:
          radial-gradient(circle at 12% 18%, rgba(168, 85, 247, 0.16), transparent 36%),
          radial-gradient(circle at 88% 82%, rgba(109, 40, 217, 0.14), transparent 40%),
          linear-gradient(160deg, #faf7ff 0%, #f2eaff 50%, #ebe0ff 100%);
      }

      .etn-orb {
        position: fixed;
        border-radius: 50%;
        filter: blur(65px);
        pointer-events: none;
        z-index: 0;
      }
      .etn-orb-1 {
        width: 300px;
        height: 300px;
        top: -70px;
        right: -50px;
        background: rgba(168, 85, 247, 0.22);
      }
      .etn-orb-2 {
        width: 280px;
        height: 280px;
        bottom: -80px;
        left: -60px;
        background: rgba(91, 33, 182, 0.16);
      }

      /* Top Bar */
      .etn-auth-topbar {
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
      .etn-auth-topbar > * {
        pointer-events: auto;
      }
      .etn-brand-pill {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        padding: 9px 18px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.88);
        backdrop-filter: blur(14px);
        border: 1px solid rgba(109, 40, 217, 0.16);
        color: #24074d;
        font-weight: 800;
        font-size: 1.05rem;
        text-decoration: none;
        box-shadow: 0 8px 24px rgba(36, 7, 77, 0.08);
      }
      .etn-brand-dot {
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: linear-gradient(135deg, #6d28d9, #c084fc);
        box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.2);
      }
      .etn-signin-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 9px 18px;
        border-radius: 999px;
        background: #24074d;
        color: #ffffff;
        font-size: 0.82rem;
        font-weight: 800;
        text-decoration: none;
        box-shadow: 0 10px 24px rgba(36, 7, 77, 0.22);
        transition: transform 0.18s ease, box-shadow 0.18s ease;
      }
      .etn-signin-chip:hover {
        transform: translateY(-1px);
        box-shadow: 0 14px 28px rgba(36, 7, 77, 0.3);
      }

      /* Main Single Card */
      .etn-card-container {
        position: relative;
        z-index: 5;
        width: 100%;
        max-width: 468px;
        margin: 0 auto;
      }
      .etn-glass-panel {
        background: rgba(255, 255, 255, 0.94);
        backdrop-filter: blur(20px);
        border: 1px solid #ffffff;
        border-radius: 28px;
        padding: 32px 30px 28px;
        box-shadow:
          0 28px 60px rgba(36, 7, 77, 0.12),
          0 2px 10px rgba(109, 40, 217, 0.06);
        animation: etnFadeUp 0.35s cubic-bezier(0.22, 1, 0.36, 1);
      }
      @keyframes etnFadeUp {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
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

      /* Mode Choice Screen */
      .etn-choice-header {
        position: relative;
        z-index: 5;
        text-align: center;
        max-width: 540px;
        margin: 0 auto 2rem;
      }
      .etn-choice-grid {
        position: relative;
        z-index: 5;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
        gap: 18px;
        width: 100%;
        max-width: 620px;
      }
      .etn-choice-card {
        width: 100% !important;
        margin: 0 !important;
        text-align: left !important;
        padding: 26px 24px !important;
        border-radius: 24px !important;
        background: rgba(255, 255, 255, 0.92) !important;
        backdrop-filter: blur(18px);
        border: 1.5px solid rgba(109, 40, 217, 0.16) !important;
        box-shadow: 0 20px 44px rgba(36, 7, 77, 0.1) !important;
        cursor: pointer;
        transition: transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease !important;
      }
      .etn-choice-card:hover {
        transform: translateY(-4px) !important;
        border-color: #6d28d9 !important;
        box-shadow: 0 26px 52px rgba(36, 7, 77, 0.16) !important;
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
      .etn-choice-card strong {
        display: block;
        font-size: 1.12rem;
        color: #160c28;
        margin-bottom: 6px;
      }
      .etn-choice-card span {
        display: block;
        font-size: 0.85rem;
        color: #5b4d75;
        line-height: 1.45;
        font-weight: 400;
      }

      /* Card Top Bar */
      .etn-card-top-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 14px;
      }
      .etn-back-btn {
        width: auto !important;
        min-width: unset !important;
        margin: 0 !important;
        padding: 6px 12px !important;
        border-radius: 999px !important;
        background: #f5effd !important;
        border: 1px solid #e3d6f7 !important;
        color: #4c1d95 !important;
        font-size: 0.76rem !important;
        font-weight: 700 !important;
        cursor: pointer;
        box-shadow: none !important;
        line-height: 1.2 !important;
      }
      .etn-back-btn:hover {
        background: #ebe0ff !important;
      }

      .etn-card-title {
        margin: 0 0 6px;
        font-size: 1.72rem;
        font-weight: 800;
        color: #180733;
        letter-spacing: -0.02em;
      }
      .etn-card-subtitle {
        margin: 0 0 1.25rem;
        font-size: 0.88rem;
        color: #5b4d75;
        line-height: 1.5;
      }

      /* Clean Custom Segmented Toggle (Replaces broken Auth.css toggle) */
      .etn-segmented-track {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
        padding: 5px;
        background: #f2ebfc;
        border: 1px solid #e4d6f8;
        border-radius: 16px;
        margin-bottom: 1.2rem;
      }
      .etn-segmented-btn {
        width: 100% !important;
        margin: 0 !important;
        padding: 10px 14px !important;
        border-radius: 12px !important;
        border: none !important;
        background: transparent !important;
        color: #5b4d75 !important;
        font-size: 0.86rem !important;
        font-weight: 700 !important;
        cursor: pointer;
        box-shadow: none !important;
        transition: all 0.2s ease !important;
      }
      .etn-segmented-btn.active {
        background: linear-gradient(135deg, #4c1d95 0%, #24074d 100%) !important;
        color: #ffffff !important;
        box-shadow: 0 6px 16px rgba(36, 7, 77, 0.24) !important;
      }

      /* Form Fields */
      .etn-form-group {
        margin-bottom: 15px;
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
      .etn-field-hint {
        font-size: 0.73rem;
        color: #6b5e82;
        font-weight: 500;
      }

      /* Input Shell with Embedded Right Action Button */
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
        font-size: 0.92rem;
        pointer-events: none;
        z-index: 2;
      }
      .etn-input-clean {
        width: 100% !important;
        margin: 0 !important;
        padding: 13px 16px 13px 40px !important;
        border-radius: 15px !important;
        border: 1.5px solid #e2d6f8 !important;
        background: #fcfaff !important;
        color: #180733 !important;
        font-size: 0.92rem !important;
        box-sizing: border-box !important;
        transition: border-color 0.18s ease, box-shadow 0.18s ease, background 0.18s ease !important;
      }
      .etn-input-clean:focus {
        outline: none !important;
        background: #ffffff !important;
        border-color: #7c3aed !important;
        box-shadow: 0 0 0 4px rgba(124, 58, 237, 0.12) !important;
      }
      .etn-input-clean.has-action {
        padding-right: 84px !important;
      }

      /* Embedded Pill Action Button (Check / Show / Verify) */
      .etn-inline-pill-btn {
        position: absolute !important;
        right: 9px !important;
        top: 50% !important;
        transform: translateY(-50%) !important;
        width: auto !important;
        min-width: unset !important;
        margin: 0 !important;
        z-index: 2;
        background: #f3ecff !important;
        border: 1px solid #dfd0f7 !important;
        border-radius: 10px !important;
        color: #4c1d95 !important;
        font-size: 0.74rem !important;
        font-weight: 700 !important;
        cursor: pointer;
        padding: 6px 11px !important;
        line-height: 1.15 !important;
        box-shadow: none !important;
        transition: background 0.15s ease, color 0.15s ease !important;
      }
      .etn-inline-pill-btn:hover:not(:disabled) {
        background: #4c1d95 !important;
        color: #ffffff !important;
        border-color: #4c1d95 !important;
        transform: translateY(-50%) !important;
      }

      /* Password Strength Meter */
      .etn-strength-bar {
        height: 4px;
        width: 100%;
        background: #ede6f8;
        border-radius: 999px;
        margin-top: 7px;
        overflow: hidden;
      }
      .etn-strength-fill {
        height: 100%;
        border-radius: 999px;
        transition: width 0.25s ease, background-color 0.25s ease;
      }

      /* Clean Left-Aligned Checkbox Row */
      .etn-terms-row {
        display: flex !important;
        align-items: center !important;
        justify-content: flex-start !important;
        gap: 10px !important;
        margin: 14px 0 18px !important;
        cursor: pointer;
        user-select: none;
        text-align: left !important;
      }
      .etn-terms-row input[type="checkbox"] {
        width: 17px !important;
        height: 17px !important;
        min-width: 17px !important;
        margin: 0 !important;
        padding: 0 !important;
        accent-color: #6d28d9;
        cursor: pointer;
        flex-shrink: 0;
      }
      .etn-terms-row span {
        font-size: 0.83rem;
        color: #4c3d66;
        font-weight: 600;
        line-height: 1.35;
      }

      /* Status Pills */
      .etn-status-pill {
        font-size: 0.71rem;
        font-weight: 700;
        padding: 2px 9px;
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

      /* Verified Institute Badge */
      .etn-verified-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 11px 14px;
        border-radius: 14px;
        background: #ecfdf5;
        border: 1px solid #a7f3d0;
        color: #065f46;
        font-size: 0.83rem;
        margin-bottom: 14px;
      }
      .etn-verified-change {
        width: auto !important;
        min-width: unset !important;
        margin: 0 !important;
        padding: 4px 9px !important;
        border-radius: 8px !important;
        background: #d1fae5 !important;
        border: none !important;
        box-shadow: none !important;
        color: #065f46 !important;
        font-size: 0.74rem !important;
        font-weight: 700 !important;
        cursor: pointer;
      }

      /* QR Section */
      .etn-qr-card {
        background: #faf7ff;
        border: 1.5px dashed #cbb5f2;
        border-radius: 18px;
        padding: 18px;
        text-align: center;
      }
      .etn-qr-action-btn {
        width: 100% !important;
        margin-top: 12px !important;
        padding: 12px 16px !important;
        border-radius: 14px !important;
        border: 1.5px solid #d5c3f5 !important;
        background: #f5effd !important;
        color: #24074d !important;
        font-size: 0.85rem !important;
        font-weight: 700 !important;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        cursor: pointer;
        box-shadow: none !important;
        transition: all 0.18s ease !important;
      }
      .etn-qr-action-btn:hover {
        background: #24074d !important;
        color: #ffffff !important;
        border-color: #24074d !important;
      }
      .etn-link-reset-btn {
        width: auto !important;
        min-width: unset !important;
        margin: 10px auto 0 !important;
        padding: 4px 8px !important;
        background: none !important;
        border: none !important;
        box-shadow: none !important;
        color: #6d28d9 !important;
        font-size: 0.8rem !important;
        font-weight: 700 !important;
        text-decoration: underline;
        cursor: pointer;
      }

      /* Submit & Error */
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
        margin-top: 12px;
      }
      .etn-submit-btn {
        width: 100% !important;
        margin: 0 !important;
        padding: 14px 20px !important;
        border-radius: 16px !important;
        font-size: 0.91rem !important;
        font-weight: 800 !important;
        letter-spacing: 0.03em;
        box-shadow: 0 12px 26px rgba(109, 40, 217, 0.26) !important;
        transition: transform 0.18s ease, box-shadow 0.18s ease !important;
      }
      .etn-submit-btn:hover:not(:disabled) {
        transform: translateY(-1.5px);
        box-shadow: 0 16px 32px rgba(109, 40, 217, 0.34) !important;
      }

      /* Bottom Sign In Card */
      .etn-divider {
        display: flex;
        align-items: center;
        gap: 12px;
        margin: 22px 0 14px;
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
      .etn-signin-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 14px 16px;
        border-radius: 18px;
        background: linear-gradient(135deg, #f8f4ff 0%, #efe6ff 100%);
        border: 1.5px solid #d5c2f7;
        text-decoration: none;
        transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
      }
      .etn-signin-card:hover {
        transform: translateY(-2px);
        border-color: #6d28d9;
        box-shadow: 0 12px 24px rgba(36, 7, 77, 0.11);
      }
      .etn-signin-title {
        display: block;
        font-size: 0.94rem;
        font-weight: 800;
        color: #24074d;
      }
      .etn-signin-sub {
        display: block;
        font-size: 0.76rem;
        color: #5b4d75;
        margin-top: 2px;
      }
      .etn-signin-cta {
        display: inline-flex;
        align-items: center;
        padding: 8px 14px;
        border-radius: 999px;
        background: #24074d;
        color: #ffffff;
        font-size: 0.77rem;
        font-weight: 800;
        white-space: nowrap;
      }

      /* Questions Card */
      .etn-q-card-box {
        background: #faf7ff;
        border: 1.5px solid #e3d6f7;
        border-radius: 18px;
        padding: 14px;
        margin-bottom: 12px;
      }
      .etn-q-num {
        display: inline-block;
        font-size: 0.69rem;
        font-weight: 800;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        background: #24074d;
        color: #ffffff;
        padding: 3px 10px;
        border-radius: 999px;
        margin-bottom: 8px;
      }

      @media (max-width: 640px) {
        .etn-auth-topbar { padding: 14px 16px; }
        .etn-glass-panel { padding: 26px 20px 22px; border-radius: 24px; }
      }
    `}</style>
  );

  // SCREEN 1: Choose Signup Mode (Individual vs By SPOC)
  if (!step) {
    return (
      <div className="etn-page-shell">
        {sharedStyles}
        <div className="etn-orb etn-orb-1" />
        <div className="etn-orb etn-orb-2" />

        <header className="etn-auth-topbar">
          <Link to="/" className="etn-brand-pill">
            <span className="etn-brand-dot" />
            Eternia
          </Link>
          <Link to="/login" className="etn-signin-chip">
            Sign In →
          </Link>
        </header>

        <div className="etn-choice-header">
          <span className="etn-kicker-badge">✦ WELLBEING SANCTUARY</span>
          <h1 style={{ margin: "12px 0 10px", color: "#180733", fontSize: "2rem", fontWeight: 800 }}>
            How would you like to register?
          </h1>
          <p style={{ margin: 0, color: "#5b4d75", fontSize: "0.95rem", lineHeight: 1.55 }}>
            Join individually for personal mental wellness support, or register through your college using your Institute ID or QR code.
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
              <div className="etn-icon-circle">👥</div>
              <span className="etn-card-arrow">→</span>
            </div>
            <strong>Individual Signup</strong>
            <span>
              Direct personal registration with instant access to Mizu AI, Peer Listeners, and Expert Connect.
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
              <div className="etn-icon-circle">🏛️</div>
              <span className="etn-card-arrow">→</span>
            </div>
            <strong>By SPOC (Institute)</strong>
            <span>
              Enter your Institute ID or scan your campus QR code to link with your college wellness program.
            </span>
          </button>
        </div>

        <div
          style={{
            position: "relative",
            zIndex: 5,
            marginTop: "2rem",
            textAlign: "center",
            fontSize: "0.9rem",
            color: "#5b4d75",
          }}
        >
          Already have an Eternia account?{" "}
          <Link
            to="/login"
            style={{ color: "#24074d", fontWeight: 800, textDecoration: "underline" }}
          >
            Sign in to Dashboard
          </Link>
        </div>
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
      <div className="etn-page-shell">
        {sharedStyles}
        <div className="etn-orb etn-orb-1" />
        <div className="etn-orb etn-orb-2" />

        <header className="etn-auth-topbar">
          <Link to="/" className="etn-brand-pill">
            <span className="etn-brand-dot" />
            Eternia
          </Link>
          <span className="etn-kicker-badge" style={{ margin: 0 }}>
            {answeredCount} / 3 Completed
          </span>
        </header>

        <div className="etn-card-container" style={{ maxWidth: "510px" }}>
          <form className="etn-glass-panel" onSubmit={submitRecoveryQuestions}>
            <div className="etn-card-top-bar">
              <span className="etn-kicker-badge">✦ FINAL STEP · ACCOUNT RECOVERY</span>
            </div>

            <h2 className="etn-card-title" style={{ fontSize: "1.55rem" }}>
              Set 3 Security Questions
            </h2>
            <p className="etn-card-subtitle">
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
                    className="etn-input-clean"
                    style={{ marginTop: "0.6rem", paddingLeft: "15px", background: "#ffffff" }}
                    placeholder={`Type your answer for Question ${index + 1}`}
                    value={sel.answer}
                    onChange={(e) => updateSelection(index, "answer", e.target.value)}
                    required
                  />
                )}
              </div>
            ))}

            {error && (
              <div className="etn-error-banner" style={{ marginBottom: "14px" }}>
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            <button className="eternia-gradient-btn etn-submit-btn" disabled={busy}>
              {busy ? "SAVING..." : "FINISH & GO TO SIGN IN →"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // SCREEN 2: Single-Card Create Account (Individual OR By SPOC)
  return (
    <div className="etn-page-shell">
      {sharedStyles}
      <div className="etn-orb etn-orb-1" />
      <div className="etn-orb etn-orb-2" />

      <header className="etn-auth-topbar">
        <Link to="/" className="etn-brand-pill">
          <span className="etn-brand-dot" />
          Eternia
        </Link>
        <Link to="/login" className="etn-signin-chip">
          Sign In →
        </Link>
      </header>

      <div className="etn-card-container">
        <div className="etn-glass-panel">
          <div className="etn-card-top-bar">
            <span className="etn-kicker-badge">
              {step === "SPOC" ? "🏛️ CAMPUS ONBOARDING" : "✦ PERSONAL ACCOUNT"}
            </span>
            <button
              type="button"
              className="etn-back-btn"
              onClick={() => {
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

          {/* Clean Segmented Mode Toggle */}
          <div className="etn-segmented-track">
            <button
              type="button"
              className={`etn-segmented-btn ${step === "INDIVIDUAL" ? "active" : ""}`}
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
              className={`etn-segmented-btn ${step === "SPOC" ? "active" : ""}`}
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

          {/* SPOC onboarding requires code verification, QR validation, then account setup. */}
          {step === "SPOC" && spocStage !== "ACCOUNT" && (
            <div>
              {spocStage === "CODE" ? (
                <>
                  <div className="etn-form-group">
                    <div className="etn-field-label">
                      <span>Institute ID</span>
                      <span className="etn-field-hint">Required for SPOC signup</span>
                    </div>

                    <div className="etn-input-shell">
                      <span className="etn-input-icon">🏛️</span>
                      <input
                        className="etn-input-clean has-action"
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
                        className="etn-inline-pill-btn"
                        disabled={busy}
                        onClick={() => verifyInstituteId(instituteCode)}
                      >
                        {busy ? "..." : "Verify →"}
                      </button>
                    </div>
                  </div>

                  <p style={{ fontSize: "0.78rem", color: "#6b5e82", margin: "0 0 8px" }}>
                    Verify your Institute ID to continue to the required QR scan.
                  </p>
                </>
              ) : (
                <div className="etn-qr-card">
                  {verifiedInstitute && (
                    <div className="etn-verified-card" style={{ marginBottom: "14px" }}>
                      <span>✓ <strong>{verifiedInstitute.institute_name}</strong> ({verifiedInstitute.spoc_code})</span>
                    </div>
                  )}
                  {!showScanner ? (
                    <button
                      type="button"
                      className="eternia-gradient-btn etn-submit-btn"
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

                  <p style={{ fontSize: "0.78rem", color: "#6b5e82", marginTop: "10px" }}>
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

          {/* STEP 2B: Username & Password Form */}
          {(step === "INDIVIDUAL" || (step === "SPOC" && spocStage === "ACCOUNT" && verifiedInstitute)) && (
            <form onSubmit={submitAccount}>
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

              {/* Username Field */}
              <div className="etn-form-group">
                <div className="etn-field-label">
                  <span>Username</span>
                  {usernameStatus === "available" && (
                    <span className="etn-status-pill ok">✓ Available</span>
                  )}
                  {usernameStatus === "taken" && (
                    <span className="etn-status-pill bad">✕ Taken</span>
                  )}
                </div>
                <div className="etn-input-shell">
                  {/* <span className="etn-input-icon">@</span> */}
                  <input
                    className="etn-input-clean has-action"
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
                    className="etn-inline-pill-btn"
                    onClick={checkUsername}
                  >
                    {usernameStatus === "checking" ? "..." : "Check"}
                  </button>
                </div>
              </div>

              {/* Password Field */}
              <div className="etn-form-group">
                <div className="etn-field-label">
                  <span>Password</span>
                  <span className="etn-field-hint">
                    {password ? pwStrength.label : "Min 6 characters"}
                  </span>
                </div>
                <div className="etn-input-shell">
                  {/* <span className="etn-input-icon">•••</span> */}
                  <input
                    className="etn-input-clean has-action"
                    type={showPassword ? "text" : "password"}
                    placeholder="Create Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength="6"
                    required
                  />
                  <button
                    type="button"
                    className="etn-inline-pill-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                {password && (
                  <div className="etn-strength-bar">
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

              {/* Confirm Password Field */}
              <div className="etn-form-group">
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
                <div className="etn-input-shell">
                  <span className="etn-input-icon">🔒</span>
                  <input
                    className="etn-input-clean"
                    type={showPassword ? "text" : "password"}
                    placeholder="Re-enter Password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    minLength="6"
                    required
                  />
                </div>
              </div>

              {/* Left-Aligned Terms Checkbox */}
              <label className="etn-terms-row">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                />
                <span>I accept the terms and conditions</span>
              </label>

              <button className="eternia-gradient-btn etn-submit-btn" disabled={busy}>
                {busy ? "CREATING ACCOUNT..." : "CONTINUE TO SECURITY QUESTIONS →"}
              </button>
            </form>
          )}

          {error && (
            <div className="etn-error-banner">
              <span>⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {/* Divider & Sign In Card Below Form */}
          <div className="etn-divider">Already registered?</div>

          <Link to="/login" className="etn-signin-card">
            <div>
              <span className="etn-signin-title">Have an account?</span>
              <span className="etn-signin-sub">
                Sign in to enter your wellbeing dashboard
              </span>
            </div>
            <span className="etn-signin-cta">Sign In →</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
