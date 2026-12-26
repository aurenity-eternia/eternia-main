import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../api";
import { createWebRTCSession } from "../utils/webrtcRoom";
import "../style/UserDashboard.css";

export default function BlackboxDashboard() {
  const { user, logout } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [acceptingSessionId, setAcceptingSessionId] = useState(null);

  const [activeRoom, setActiveRoom] = useState(null);
  const [activePeerLabel, setActivePeerLabel] = useState("");
  const [muted, setMuted] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [toast, setToast] = useState("");

  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);

  const remoteAudioRef = useRef(null);
  const sessionRef = useRef(null);
  const seenIncomingRequestIdsRef = useRef(new Set());

  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  }, []);

  const loadDashboard = useCallback(async (silent = false) => {
    try {
      const res = await api("/blackbox/dashboard");
      const nextSessions = res.sessions || [];
      const incomingRequests = nextSessions.filter(
        (session) =>
          session.status === "PENDING" && !session.provider_id && !session.slot_id
      );
      if (silent) {
        const newRequests = incomingRequests.filter(
          (session) => !seenIncomingRequestIdsRef.current.has(session.id)
        );
        if (newRequests.length > 0) {
          notify(
            newRequests.length === 1
              ? "New instant BlackBox call request."
              : `${newRequests.length} new instant BlackBox call requests.`
          );
        }
      }
      incomingRequests.forEach((session) =>
        seenIncomingRequestIdsRef.current.add(session.id)
      );
      setSessions(nextSessions);
    } catch (err) {
      if (!silent) notify(err.message);
    }
  }, [notify]);

  function hangUp() {
    sessionRef.current?.cleanup();
    sessionRef.current = null;
    setLocalStream(null);
    setRemoteStream(null);
    setActiveRoom(null);
    setActivePeerLabel("");
  }

  useEffect(() => {
    loadDashboard();
    const refreshTimer = setInterval(() => loadDashboard(true), 10000);
    return () => {
      clearInterval(refreshTimer);
      hangUp();
    };
  }, [loadDashboard]);

  useEffect(() => {
    if (!activeRoom) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [activeRoom]);

  useEffect(() => {
    if (remoteAudioRef.current && remoteStream) {
      remoteAudioRef.current.srcObject = remoteStream;
      remoteAudioRef.current.play().catch((err) => {
        console.warn("Audio autoplay blocked:", err);
      });
    }
  }, [remoteStream]);

  async function acceptIncomingRequest(sessionId) {
    setAcceptingSessionId(sessionId);
    try {
      const res = await api(`/blackbox/sessions/${sessionId}/accept`, {
        method: "PATCH",
      });
      notify(res.message || "Request accepted.");
      await loadDashboard();
      await joinVoiceRoom(res.session);
    } catch (err) {
      notify(err.message);
      await loadDashboard(true);
    } finally {
      setAcceptingSessionId(null);
    }
  }

  async function markSessionComplete(sessionId) {
    try {
      await api(`/blackbox/sessions/${sessionId}/complete`, { method: "PATCH" });
      if (activeRoom === sessionId) hangUp();
      await loadDashboard();
      notify("Audio call marked complete.");
    } catch (err) {
      notify(err.message);
    }
  }

  async function cancelBlackboxSession(sessionId) {
    if (!window.confirm("Cancel this BlackBox session? A refund request will go to admin for review.")) return;
    try {
      const result = await api(`/blackbox/sessions/${sessionId}/cancel`, {
        method: "POST",
        body: JSON.stringify({ reason: "Cancelled by BlackBox mentor" }),
      });
      if (activeRoom === sessionId) hangUp();
      await loadDashboard();
      notify(result.message || "Session cancelled. Refund pending admin review.");
    } catch (err) {
      notify(err.message);
    }
  }

  async function joinVoiceRoom(session) {
    const roomId = session.id;
    try {
      sessionRef.current?.cleanup();
      sessionRef.current = await createWebRTCSession({
        roomId,
        user,
        role: "BLACKBOX_MENTOR",
        wantVideo: false,
        onLocalStream: setLocalStream,
        onRemoteStream: setRemoteStream,
        onError: notify,
      });

      setSeconds(0);
      setMuted(false);
      setActivePeerLabel(
        session.student?.username ? `@${session.student.username}` : session.caller_label || "Student"
      );
      setActiveRoom(roomId);
    } catch (err) {
      notify(err.message || "Microphone permission required for audio call.");
    }
  }

  const incomingRequests = sessions.filter(
    (s) => s.status === "PENDING" && !s.provider_id && !s.slot_id
  );
  const assignedCalls = sessions.filter(
    (s) =>
      s.status === "ACTIVE" &&
      s.provider_id === user?.id &&
      !s.slot_id
  );

  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");

  return (
    <div className="bbx-shell">
      <style>{`
        .bbx-shell {
          min-height: 100vh;
          background: #f5f2fa;
          color: #160c28;
          padding-bottom: 2.75rem;
        }
        .bbx-topbar-wrap {
          max-width: 1140px;
          margin: 0 auto;
          padding: 16px 24px 6px;
        }
        .bbx-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          padding: 10px 22px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(12px);
          border: 1px solid #e7ddf7;
          box-shadow: 0 8px 26px rgba(45, 16, 84, 0.05);
          flex-wrap: wrap;
        }
        .bbx-brand {
          font-weight: 800;
          font-size: 1.18rem;
          color: #24074d;
          letter-spacing: -0.02em;
        }
        .bbx-id-chip {
          padding: 6px 13px;
          border-radius: 999px;
          background: #efe7fb;
          border: 1px solid #e2d6f5;
          color: #3b126e;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 0.78rem;
          font-weight: 800;
        }
        .bbx-avatar-btn {
          width: 38px !important;
          min-width: 38px;
          height: 38px;
          padding: 0 !important;
          margin: 0 !important;
          border-radius: 50%;
          border: 2px solid #e6dcf6;
          background: #24074d;
          color: #ffffff;
          font-size: 0.8rem;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .bbx-container {
          max-width: 1140px;
          margin: 0 auto;
          padding: 16px 24px 0;
          display: flex;
          flex-direction: column;
          gap: 18px;
        }
        .bbx-kicker {
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.09em;
          text-transform: uppercase;
          color: #8b7ca6;
        }
        .bbx-title {
          margin: 3px 0 4px;
          font-size: 2.15rem;
          font-weight: 800;
          color: #160c28;
          letter-spacing: -0.025em;
          line-height: 1.12;
        }
        .bbx-sub {
          margin: 0;
          font-size: 0.88rem;
          color: #6b5e82;
        }
        .bbx-grid-2 {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
        }
        .bbx-card {
          background: rgba(255, 255, 255, 0.97);
          border-radius: 24px;
          padding: 22px 24px;
          border: 1px solid #ebe2fa;
          box-shadow: 0 10px 28px rgba(45, 16, 84, 0.04);
        }
        .bbx-input {
          width: 100%;
          padding: 10px 14px;
          border-radius: 12px;
          border: 1px solid #e7ddf7;
          background: #f5f0fc;
          color: #160c28;
          font-size: 0.85rem;
          outline: none;
          box-sizing: border-box;
          margin-bottom: 10px;
        }
        .bbx-active-call {
          background: linear-gradient(155deg, #24074d 0%, #3d1273 100%);
          color: #ffffff;
          border: 1px solid #5b21b6;
          border-radius: 24px;
          padding: 26px 24px;
          text-align: center;
          box-shadow: 0 18px 42px rgba(36, 7, 77, 0.24);
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        .bbx-voice-orb {
          width: 68px;
          height: 68px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.14);
          border: 2px solid rgba(196, 181, 253, 0.45);
          box-shadow: 0 0 0 10px rgba(167, 139, 250, 0.12);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 1.65rem;
          margin-bottom: 12px;
        }
        .bbx-call-controls {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          margin-top: 16px;
          flex-wrap: wrap;
        }
        .bbx-list-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          padding: 13px 16px;
          border-radius: 16px;
          background: #faf7ff;
          border: 1px solid #f0e8fc;
          margin-bottom: 10px;
          flex-wrap: wrap;
        }
        .bbx-list-row:last-child {
          margin-bottom: 0;
        }
        .bbx-queue-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 18px;
        }
        .bbx-section-title {
          margin: 4px 0 0;
          color: #160c28;
          font-size: 1.25rem;
          font-weight: 800;
        }
        .bbx-queue-count {
          min-width: 40px;
          height: 40px;
          display: inline-grid;
          place-items: center;
          border-radius: 50%;
          background: #efe7fb;
          color: #4c1d95;
          font-size: 0.9rem;
          font-weight: 800;
        }
        .bbx-empty-queue {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 28px 16px 18px;
          text-align: center;
        }
        .bbx-empty-orb,
        .bbx-request-icon {
          display: grid;
          place-items: center;
          flex: 0 0 auto;
          border-radius: 50%;
          background: #f0e9fa;
          color: #4c1d95;
        }
        .bbx-empty-orb {
          width: 68px;
          height: 68px;
          margin-bottom: 16px;
          font-size: 1.7rem;
        }
        .bbx-empty-queue strong,
        .bbx-request-details strong {
          color: #24113c;
          font-size: 0.95rem;
        }
        .bbx-empty-queue p,
        .bbx-muted-copy {
          margin: 7px 0 0;
          color: #7c6d96;
          font-size: 0.82rem;
          line-height: 1.5;
        }
        .bbx-request-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .bbx-request-row {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 14px;
          border: 1px solid #eee6f8;
          border-radius: 18px;
          background: #fcfaff;
        }
        .bbx-request-icon {
          width: 44px;
          height: 44px;
          font-size: 1.15rem;
        }
        .bbx-request-details {
          display: flex;
          flex: 1;
          flex-direction: column;
          gap: 5px;
          min-width: 0;
        }
        .bbx-request-details span {
          color: #7c6d96;
          font-size: 0.77rem;
        }
        .bbx-row-actions {
          display: flex;
          gap: 8px;
          align-items: center;
        }
        .bbx-badge {
          width: 38px;
          height: 38px;
          border-radius: 12px;
          background: #24074d;
          color: #e9d5ff;
          font-size: 0.9rem;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .bbx-status-pill {
          display: inline-block;
          padding: 2px 9px;
          border-radius: 999px;
          background: #ede9fe;
          color: #5b21b6;
          font-size: 0.68rem;
          font-weight: 700;
          margin-left: 8px;
        }
        .bbx-btn-primary {
          width: auto !important;
          margin: 0 !important;
          padding: 9px 18px;
          border-radius: 999px;
          border: none;
          background: linear-gradient(135deg, #3b126e 0%, #24074d 100%);
          color: #ffffff;
          font-size: 0.82rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
        }
        .bbx-btn-soft {
          width: auto !important;
          margin: 0 !important;
          padding: 9px 16px;
          border-radius: 999px;
          border: 1px solid #dfd3f5;
          background: #f5effd;
          color: #24074d;
          font-size: 0.82rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
        }
        .bbx-btn-danger {
          width: auto !important;
          margin: 0 !important;
          padding: 9px 16px;
          border-radius: 999px;
          border: 1px solid #fecaca;
          background: #fee2e2;
          color: #b91c1c;
          font-size: 0.82rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
        }
        @media (max-width: 840px) {
          .bbx-grid-2 {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 600px) {
          .bbx-request-row {
            align-items: flex-start;
            flex-wrap: wrap;
          }
          .bbx-request-details {
            padding-top: 3px;
          }
          .bbx-row-actions {
            width: 100%;
            padding-left: 58px;
          }
          .bbx-row-actions button {
            flex: 1;
          }
        }
      `}</style>

      {/* TOP NAVBAR */}
      <div className="bbx-topbar-wrap">
        <header className="bbx-topbar">
          <div className="bbx-brand">Eternia · BlackBox Audio Counseling</div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {user?.publicId && <span className="bbx-id-chip">{user.publicId}</span>}
            <button className="bbx-avatar-btn" onClick={logout} title="Sign out">
              {user?.username?.slice(0, 2).toUpperCase() || "BB"}
            </button>
          </div>
        </header>
      </div>

      {toast && <div className="usr-toast">{toast}</div>}

      <main className="bbx-container">
        <div>
          <div className="bbx-kicker">BLACKBOX MENTOR CALL DESK</div>
          <h1 className="bbx-title">Welcome, {user?.username}</h1>
          <p className="bbx-sub">
            Accept an incoming request to connect with a user. The first mentor to accept gets the call.
          </p>
        </div>

        <audio ref={remoteAudioRef} autoPlay playsInline />

        {/* LIVE AUDIO ROOM BANNER */}
        {activeRoom && (
          <div className="bbx-active-call">
            <div className="bbx-voice-orb">🎙️</div>
            <span
              style={{
                padding: "3px 11px",
                borderRadius: "999px",
                background: "rgba(16, 185, 129, 0.22)",
                color: "#6ee7b7",
                fontSize: "0.7rem",
                fontWeight: 700,
                letterSpacing: "0.06em",
                marginBottom: "6px",
              }}
            >
              ● AUDIO-ONLY CALL LIVE · {mins}:{secs}
            </span>
            <h3 style={{ margin: 0, fontSize: "1.18rem", fontWeight: 800 }}>
              Connected with {activePeerLabel} (Camera Disabled)
            </h3>
            <div className="bbx-call-controls">
              <button
                type="button"
                className="bbx-btn-soft"
                onClick={() => {
                  const t = localStream?.getAudioTracks()[0];
                  if (t) {
                    t.enabled = !t.enabled;
                    setMuted(!t.enabled);
                  }
                }}
              >
                {muted ? "🔇 Unmute Mic" : "🎙️ Mute Mic"}
              </button>
              <button type="button" className="bbx-btn-danger" onClick={hangUp}>
                End Audio Call
              </button>
            </div>
          </div>
        )}

        <section className="bbx-card bbx-request-queue">
          <div className="bbx-queue-heading">
            <div>
              <div className="bbx-kicker">LIVE REQUEST QUEUE</div>
              <h2 className="bbx-section-title">Incoming call requests</h2>
            </div>
            <span className="bbx-queue-count">{incomingRequests.length}</span>
          </div>

          {incomingRequests.length === 0 ? (
            <div className="bbx-empty-queue">
              <div className="bbx-empty-orb" aria-hidden="true">🎙️</div>
              <strong>You’re ready when a request comes in</strong>
              <p>New user requests will appear here. The first mentor to accept connects to the user.</p>
            </div>
          ) : (
            <div className="bbx-request-list">
              {incomingRequests.map((session) => (
                <article key={session.id} className="bbx-request-row">
                  <div className="bbx-request-icon" aria-hidden="true">🎙️</div>
                  <div className="bbx-request-details">
                    <strong>
                      {session.student?.username
                        ? `@${session.student.username}`
                        : session.caller_label}
                    </strong>
                    <span>Requested {new Date(session.created_at).toLocaleString()}</span>
                  </div>
                  <button
                    type="button"
                    className="bbx-btn-primary"
                    disabled={acceptingSessionId !== null || Boolean(activeRoom)}
                    onClick={() => acceptIncomingRequest(session.id)}
                  >
                    {acceptingSessionId === session.id ? "Accepting..." : "Accept & join"}
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="bbx-card">
          <div className="bbx-queue-heading">
            <div>
              <div className="bbx-kicker">CALLS YOU ACCEPTED</div>
              <h2 className="bbx-section-title">Your active calls</h2>
            </div>
            <span className="bbx-queue-count">{assignedCalls.length}</span>
          </div>

          {assignedCalls.length === 0 ? (
            <p className="bbx-muted-copy">Calls you accept will appear here while they’re active.</p>
          ) : (
            <div className="bbx-request-list">
              {assignedCalls.map((session) => (
                <article key={session.id} className="bbx-request-row">
                  <div className="bbx-request-icon" aria-hidden="true">🎙️</div>
                  <div className="bbx-request-details">
                    <strong>
                      {session.student?.username
                        ? `@${session.student.username}`
                        : session.caller_label}
                    </strong>
                    <span>
                      {activeRoom === session.id ? "Connected · audio only" : "Accepted · ready to join"}
                    </span>
                  </div>
                  <div className="bbx-row-actions">
                    <button
                      type="button"
                      className="bbx-btn-primary"
                      disabled={Boolean(activeRoom) || acceptingSessionId !== null}
                      onClick={() => joinVoiceRoom(session)}
                    >
                      {activeRoom === session.id ? "In call" : "Join call"}
                    </button>
                    <button
                      type="button"
                      className="bbx-btn-soft"
                      onClick={() => markSessionComplete(session.id)}
                    >
                      Mark done
                    </button>
                    <button
                      type="button"
                      className="bbx-btn-soft"
                      onClick={() => cancelBlackboxSession(session.id)}
                    >
                      Cancel &amp; refund
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
