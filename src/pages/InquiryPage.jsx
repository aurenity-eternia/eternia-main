import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api";

export default function InquiryPage() {
  const [searchParams] = useSearchParams();
  const isPasswordRecovery = searchParams.get("source") === "password-recovery";
  const [form, setForm] = useState({ name: "", email: "", problem: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ticketCode, setTicketCode] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await api("/inquiries", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          source: isPasswordRecovery ? "PASSWORD_RECOVERY" : "LANDING",
        }),
      });
      setTicketCode(result.ticketCode);
    } catch (submitError) {
      setError(submitError.message || "Your inquiry could not be submitted.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="public-inquiry-page">
      <style>{`
        .public-inquiry-page {
          min-height: 100vh;
          display: grid;
          place-items: center;
          padding: 32px 18px;
          background: linear-gradient(145deg, #f8f5fc, #eee8f8);
          color: #201331;
          font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }
        .public-inquiry-card {
          width: min(100%, 560px);
          padding: clamp(24px, 5vw, 42px);
          border: 1px solid #e6dcf3;
          border-radius: 24px;
          background: #fff;
          box-shadow: 0 20px 60px rgba(48, 25, 77, 0.1);
        }
        .public-inquiry-card h1 {
          margin: 0 0 8px;
          font-size: clamp(1.8rem, 5vw, 2.4rem);
          letter-spacing: -0.035em;
        }
        .public-inquiry-card > p {
          margin: 0 0 24px;
          color: #6b5d7d;
          line-height: 1.55;
        }
        .public-inquiry-field {
          display: grid;
          gap: 7px;
          margin: 16px 0;
          font-size: 0.9rem;
          font-weight: 650;
        }
        .public-inquiry-field input,
        .public-inquiry-field textarea {
          width: 100%;
          padding: 12px 14px;
          border: 1px solid #ded4eb;
          border-radius: 11px;
          background: #fff;
          color: #201331;
          font: inherit;
        }
        .public-inquiry-field textarea {
          min-height: 140px;
          resize: vertical;
        }
        .public-inquiry-submit {
          width: 100%;
          margin-top: 8px;
          padding: 13px 18px;
          border: 0;
          border-radius: 999px;
          background: #321154;
          color: #fff;
          font: inherit;
          font-weight: 700;
          cursor: pointer;
        }
        .public-inquiry-submit:disabled {
          opacity: 0.65;
          cursor: wait;
        }
        .public-inquiry-error {
          color: #b42318;
        }
        .public-inquiry-success {
          padding: 16px;
          border-radius: 14px;
          background: #effaf3;
          color: #17653a;
          line-height: 1.6;
        }
        .public-inquiry-links {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          margin-top: 20px;
          flex-wrap: wrap;
          font-size: 0.88rem;
        }
        .public-inquiry-links a {
          color: #593481;
          font-weight: 650;
        }
      `}</style>

      <section className="public-inquiry-card">
        <h1>{isPasswordRecovery ? "Need help recovering your account?" : "Find your space"}</h1>
        <p>
          {isPasswordRecovery
            ? "If you cannot answer your recovery questions, send our team an inquiry. Do not include your password or recovery answers."
            : "Tell us a little about what support you are looking for, and our team will follow up."}
        </p>

        {ticketCode ? (
          <div className="public-inquiry-success" role="status">
            <strong>Your inquiry has been submitted.</strong>
            <br />
            Reference: <strong>{ticketCode}</strong>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <label className="public-inquiry-field">
              Name
              <input
                type="text"
                autoComplete="name"
                maxLength={100}
                minLength={2}
                required
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </label>
            <label className="public-inquiry-field">
              Email
              <input
                type="email"
                autoComplete="email"
                maxLength={254}
                required
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
              />
            </label>
            <label className="public-inquiry-field">
              How can we help?
              <textarea
                maxLength={3000}
                minLength={10}
                required
                value={form.problem}
                onChange={(event) => setForm({ ...form, problem: event.target.value })}
              />
            </label>
            {error && <p className="public-inquiry-error" role="alert">{error}</p>}
            <button className="public-inquiry-submit" type="submit" disabled={busy}>
              {busy ? "Submitting…" : "Submit inquiry"}
            </button>
          </form>
        )}

        <div className="public-inquiry-links">
          {isPasswordRecovery ? (
            <Link to="/forgot-password">Back to password recovery</Link>
          ) : (
            <Link to="/">Back to home</Link>
          )}
          <Link to="/login">Sign in</Link>
        </div>
      </section>
    </main>
  );
}
