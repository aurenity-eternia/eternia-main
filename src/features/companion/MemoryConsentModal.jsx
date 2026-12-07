import React, { useState } from "react";
import { useSaaraAuth } from "../auth/AuthContext";
import { updateMemoryConsent } from "./companionApi";

export default function MemoryConsentModal({ open, onDecided }) {
  const { user } = useSaaraAuth();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  async function saveChoice(granted) {
    setSaving(true);
    setError("");
    try {
      await updateMemoryConsent(user, granted);
      onDecided?.(granted);
    } catch (err) {
      setError(err.message || "Your choice could not be saved. Please check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="saara-onboarding-backdrop" role="dialog" aria-modal="true">
      <div className="saara-onboarding-modal">
        <p className="onboarding-eyebrow">PRIVACY &amp; MEMORY</p>
        <div className="onboarding-icon">🧠</div>
        <h2>Should Saara remember past chats?</h2>
        <p className="onboarding-description">
          With memory enabled, Saara remembers helpful context across sessions so you don&apos;t have to repeat yourself.
        </p>

        <div className="onboarding-info">
          <span>🔒</span>
          <div>
            <strong>Linked to your Eternia account</strong>
            <p>You can change or revoke memory permissions at any time.</p>
          </div>
        </div>

        {error && <div className="saara-error" style={{ marginBottom: "14px" }}>{error}</div>}

        <div className="onboarding-actions">
          <button
            type="button"
            className="onboarding-back"
            disabled={saving}
            onClick={() => saveChoice(false)}
          >
            Not now
          </button>
          <button
            type="button"
            className="onboarding-next"
            disabled={saving}
            onClick={() => saveChoice(true)}
          >
            {saving ? "Saving..." : "Enable memory"}
          </button>
        </div>
      </div>
    </div>
  );
}