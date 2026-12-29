import React, { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "../context/AuthContext";
import { api, SOCKET_BASE_URL } from "../api";
import { raiseComplaint } from "../utils/raiseComplaint";
import "../style/UserDashboard.css";

export default function PeerDashboard() {
  const { user, logout } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState("");
  const [flagAlert, setFlagAlert] = useState(null);
  const [toast, setToast] = useState("");
  const [clockNow, setClockNow] = useState(Date.now());
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  async function loadSessions() {
    try {
      const res = await api("/peer/dashboard");
      setSessions(res.sessions || []);
    } catch (err) {
      notify(err.message);
    }
  }

  async function cancelPeerSession(sessionId) {
    if (!window.confirm("Cancel this peer session? A refund request will go to admin for review.")) return;
    try {
      const result = await api(`/peer/sessions/${sessionId}/cancel`, {
        method: "POST",
        body: JSON.stringify({ reason: "Cancelled by peer supporter" }),
      });
      setSelectedSession(null);
      setFlagAlert(null);
      await loadSessions();
      notify(result.message || "Session cancelled. Refund pending admin review.");
    } catch (err) {
      notify(err.message);
    }
  }

  useEffect(() => {
    loadSessions();
    const refreshTimer = setInterval(loadSessions, 30000);
    const s = io(SOCKET_BASE_URL);
    socketRef.current = s;

    s.on("receive-chat", (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    s.on("content-flagged", (flag) => {
      setFlagAlert(flag);
      notify(`🚩 Flagged language detected (${(flag.matchedWords || []).join(", ")})`);
    });

    return () => { clearInterval(refreshTimer); s.disconnect(); };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const timer = setInterval(() => setClockNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const upcomingRequests = sessions.filter((item) => item.status === "PENDING" && !item.provider_id);
  const activeSessions = sessions.filter((item) => item.provider_id === user?.id && ["ACTIVE", "IN_PROGRESS"].includes(String(item.status || "").toUpperCase()));
  const selectedSecondsLeft = selectedSession?.paid_until
    ? Math.max(0, Math.ceil((new Date(selectedSession.paid_until).getTime() - clockNow) / 1000))
    : null;
  const timerLabel = selectedSecondsLeft === null
    ? `${selectedSession?.max_duration_minutes || 30}:00`
    : `${Math.floor(selectedSecondsLeft / 60)}:${String(selectedSecondsLeft % 60).padStart(2, "0")}`;

  async function openChat(session) {
    try {
      setSelectedSession(session);
      setFlagAlert(null);
      const res = await api(`/peer/messages/${session.id}`);
      setMessages(
        (res.messages || []).map((m) => ({
          ...m,
          sender_name: m.sender?.username || session.student?.username || session.student?.public_id || "Student",
        }))
      );
      socketRef.current?.emit("join-room", {
        roomId: session.id,
        userId: user.id,
        username: user.username,
        anonymous: false,
        role: "PEER",
      });
    } catch (err) {
      notify(err.message);
    }
  }

  async function acceptRequest(session) {
    try {
      const result = await api(`/peer/sessions/${session.id}/accept`, { method: "PATCH" });
      await loadSessions();
      await openChat(result.session);
      notify("Request accepted. Your timed chat is ready.");
    } catch (err) { notify(err.message); }
  }

  async function reportChat() {
    await raiseComplaint(selectedSession?.id, notify);
  }

  function sendReply(e) {
    e.preventDefault();
    if (!reply.trim() || !selectedSession) return;
    if (selectedSecondsLeft !== null && selectedSecondsLeft <= 0) {
      notify("This chat window has ended.");
      return;
    }
    socketRef.current?.emit("send-chat", {
      sessionId: selectedSession.id,
      senderId: user.id,
      senderName: user.username,
      content: reply,
      channel: "peer",
    });
    setReply("");
  }

  return (
    <div className="peer-dashboard-shell">
      <style>{`
        .peer-dashboard-shell {
          height: 100vh;
          height: 100dvh;
          min-height: 0;
          background: #f5f2fa;
          color: #160c28;
          padding-bottom: 2rem;
          overflow-x: hidden;
          overflow-y: auto;
          overscroll-behavior-y: contain;
          box-sizing: border-box;
        }
        .peer-topbar-wrap {
          max-width: 1220px;
          margin: 0 auto;
          padding: 16px 24px 6px;
        }
        .peer-topbar {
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
        .peer-brand {
          font-weight: 800;
          font-size: 1.18rem;
          color: #24074d;
          letter-spacing: -0.02em;
        }
        .peer-id-chip {
          padding: 6px 13px;
          border-radius: 999px;
          background: #efe7fb;
          border: 1px solid #e2d6f5;
          color: #3b126e;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 0.78rem;
          font-weight: 800;
        }
        .peer-avatar-btn {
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
          box-shadow: 0 4px 12px rgba(36, 7, 77, 0.18);
        }

        .peer-container {
          max-width: 1220px;
          margin: 0 auto;
          padding: 16px 24px 32px;
          display: flex;
          flex-direction: column;
          gap: 18px;
        }
        .peer-kicker {
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.09em;
          text-transform: uppercase;
          color: #8b7ca6;
        }
        .peer-title {
          margin: 3px 0 4px;
          font-size: 2.15rem;
          font-weight: 800;
          color: #160c28;
          letter-spacing: -0.025em;
          line-height: 1.12;
        }
        .peer-sub {
          margin: 0;
          font-size: 0.88rem;
          color: #6b5e82;
        }

        .peer-grid {
          display: grid;
          grid-template-columns: minmax(0, 0.88fr) minmax(0, 1.32fr);
          gap: 18px;
          align-items: start;
        }
        .peer-overview-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
        }
        .peer-stat-card {
          min-width: 0;
          padding: 16px 18px;
          border: 1px solid #e8def6;
          border-radius: 18px;
          background: #fff;
          box-shadow: 0 8px 22px rgba(45, 16, 84, .035);
        }
        .peer-stat-label { color: #746486; font-size: .75rem; font-weight: 750; letter-spacing: .04em; }
        .peer-stat-value { color: #24074d; font-size: 1.5rem; font-weight: 850; margin-top: 5px; line-height: 1.1; }
        .peer-stat-note { color: #8b7ca6; font-size: .73rem; margin-top: 5px; }
        .peer-queue-section { margin-top: 18px; }
        .peer-queue-section:first-of-type { margin-top: 0; }
        .peer-card {
          background: rgba(255, 255, 255, 0.97);
          border-radius: 24px;
          padding: 22px;
          border: 1px solid #ebe2fa;
          box-shadow: 0 10px 28px rgba(45, 16, 84, 0.04);
        }
        .peer-session-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 13px 15px;
          border-radius: 16px;
          border: 1px solid #f0e8fc;
          background: #faf7ff;
          margin-bottom: 9px;
          transition: all 0.16s ease;
        }
        .peer-session-row:hover {
          background: #f3ecfc;
          border-color: #d8c6f7;
        }
        .peer-session-row.selected {
          background: #efe7fb;
          border-color: #7c3aed;
          box-shadow: 0 6px 16px rgba(109, 40, 217, 0.08);
        }
        .peer-init-badge {
          width: 36px;
          height: 36px;
          border-radius: 11px;
          background: #ede9fe;
          color: #4c1d95;
          font-size: 0.76rem;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        /* Flag Banner & Bubble Badge */
        .peer-flag-banner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 11px 14px;
          margin-top: 12px;
          border-radius: 14px;
          flex-wrap: wrap;
        }
        .peer-flag-banner.high {
          background: #fef2f2;
          border: 1.5px solid #f87171;
          color: #991b1b;
        }
        .peer-flag-banner.warning {
          background: #fffbeb;
          border: 1.5px solid #fbbf24;
          color: #92400e;
        }
        .peer-msg-flag-pill {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          margin-top: 4px;
          padding: 2px 9px;
          border-radius: 999px;
          background: #fee2e2;
          border: 1px solid #fca5a5;
          color: #b91c1c;
          font-size: 0.68rem;
          font-weight: 800;
        }

        /* Chat Pane */
        .peer-chat-pane {
          display: flex;
          flex-direction: column;
          min-height: 510px;
          max-height: 640px;
        }
        .peer-chat-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding-bottom: 14px;
          border-bottom: 1px solid #f0e8fc;
          flex-wrap: wrap;
        }
        .peer-chat-messages {
          flex: 1;
          overflow-y: auto;
          padding: 16px 4px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .peer-bubble-wrap {
          display: flex;
          flex-direction: column;
          max-width: 76%;
        }
        .peer-bubble-wrap.mine {
          align-self: flex-end;
          align-items: flex-end;
        }
        .peer-bubble-wrap.theirs {
          align-self: flex-start;
          align-items: flex-start;
        }
        .peer-bubble-sender {
          font-size: 0.68rem;
          font-weight: 700;
          color: #8b7ca6;
          margin-bottom: 3px;
          padding: 0 6px;
        }
        .peer-bubble {
          padding: 10px 15px;
          border-radius: 18px;
          font-size: 0.86rem;
          line-height: 1.45;
          word-break: break-word;
        }
        .peer-bubble.mine {
          background: linear-gradient(135deg, #3b126e 0%, #24074d 100%);
          color: #ffffff;
          border-bottom-right-radius: 5px;
          box-shadow: 0 6px 16px rgba(36, 7, 77, 0.16);
        }
        .peer-bubble.theirs {
          background: #f3edfc;
          color: #160c28;
          border: 1px solid #e6dcf6;
          border-bottom-left-radius: 5px;
        }
        .peer-bubble.flagged {
          border: 1.5px solid #ef4444;
          box-shadow: 0 0 0 2px rgba(239, 68, 68, 0.14);
        }
        .peer-chat-form {
          display: flex;
          align-items: center;
          gap: 10px;
          padding-top: 12px;
          border-top: 1px solid #f0e8fc;
        }
        .peer-input {
          flex: 1;
          padding: 11px 16px;
          border-radius: 999px;
          border: 1px solid #e7ddf7;
          background: #ebe4f5;
          color: #160c28;
          font-size: 0.85rem;
          outline: none;
        }
        .peer-input:focus {
          border-color: #6d28d9;
          background: #ffffff;
          box-shadow: 0 0 0 3px rgba(109, 40, 217, 0.09);
        }
        .peer-btn-primary {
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
          box-shadow: 0 6px 16px rgba(36, 7, 77, 0.2);
          transition: transform 0.15s ease;
        }
        .peer-btn-primary:hover {
          transform: translateY(-1px);
        }
        .peer-btn-soft {
          width: auto !important;
          margin: 0 !important;
          padding: 7px 14px;
          border-radius: 999px;
          border: 1px solid #dfd3f5;
          background: #f5effd;
          color: #24074d;
          font-size: 0.78rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
        }
        .peer-btn-soft:hover {
          background: #e9defa;
        }
        .peer-btn-danger {
          width: auto !important;
          margin: 0 !important;
          padding: 7px 14px;
          border-radius: 999px;
          border: 1px solid #fecaca;
          background: #fee2e2;
          color: #b91c1c;
          font-size: 0.78rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
        }
        .peer-btn-danger:hover {
          background: #fecaca;
        }

        @media (max-width: 900px) {
          .peer-grid {
            grid-template-columns: 1fr;
          }
          .peer-overview-grid { grid-template-columns: 1fr 1fr; }
        }
        @media (max-width: 560px) {
          .peer-overview-grid { grid-template-columns: 1fr; }
        }
      `}</style>

      {/* Top Pill Navbar */}
      <div className="peer-topbar-wrap">
        <header className="peer-topbar">
          <div className="peer-brand">Eternia · Peer Supporter</div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {user?.publicId && <span className="peer-id-chip">{user.publicId}</span>}
            <button className="peer-avatar-btn" onClick={logout} title="Sign out">
              {user?.username?.slice(0, 2).toUpperCase() || "PR"}
            </button>
          </div>
        </header>
      </div>

      {toast && <div className="usr-toast">{toast}</div>}

      <main className="peer-container">
        <div>
          <div className="peer-kicker">PEER LISTENING DESK</div>
          <h1 className="peer-title">Welcome, {user?.username}</h1>
          <p className="peer-sub">
            Support students in live peer chat rooms and escalate safety concerns.
          </p>
        </div>

        <section className="peer-overview-grid" aria-label="Peer session overview">
          <article className="peer-stat-card">
            <div className="peer-stat-label">UPCOMING REQUESTS</div>
            <div className="peer-stat-value">{upcomingRequests.length}</div>
            <div className="peer-stat-note">Waiting for a peer supporter</div>
          </article>
          <article className="peer-stat-card">
            <div className="peer-stat-label">ACTIVE SESSIONS</div>
            <div className="peer-stat-value">{activeSessions.length}</div>
            <div className="peer-stat-note">Accepted chats in progress</div>
          </article>
          <article className="peer-stat-card">
            <div className="peer-stat-label">CHAT WINDOW</div>
            <div className="peer-stat-value">{selectedSession && activeSessions.some((item) => item.id === selectedSession.id) ? timerLabel : "—"}</div>
            <div className="peer-stat-note">{selectedSession && activeSessions.some((item) => item.id === selectedSession.id) ? "Time left in selected session" : "Select a live session to see its timer"}</div>
          </article>
        </section>

        <div className="peer-grid">
          {/* Left Column: Upcoming requests and active sessions */}
          <div className="peer-card">
            <section className="peer-queue-section">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 800, color: "#160c28" }}>
                Upcoming requests
              </h3>
              <span
                style={{
                  padding: "3px 10px",
                  borderRadius: "999px",
                  background: "#efe7fb",
                  color: "#4c1d95",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                }}
              >
                {upcomingRequests.length} waiting
              </span>
            </div>

            {upcomingRequests.length === 0 && (
              <div style={{ textAlign: "center", padding: "2.5rem 1rem", color: "#7c6d96", fontSize: "0.85rem" }}>
                No incoming requests right now.
              </div>
            )}

            {upcomingRequests.map((s) => {
              const studentName = s.student?.username || s.student?.public_id || "Student";
              return (
                <div
                  key={s.id}
                    className="peer-session-row"
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "11px" }}>
                    <span className="peer-init-badge">
                      {studentName.slice(0, 2).toUpperCase()}
                    </span>
                    <div>
                      <strong style={{ display: "block", fontSize: "0.88rem", color: "#160c28" }}>
                        {studentName}
                      </strong>
                      <small style={{ display: "block", color: "#7c6d96", fontSize: "0.74rem" }}>
                        Request · {new Date(s.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </small>
                    </div>
                  </div>
                  <button className="peer-btn-primary" onClick={() => acceptRequest(s)}>
                    Accept request
                  </button>
                </div>
              );
            })}
            </section>

            <section className="peer-queue-section">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 800, color: "#160c28" }}>Active sessions</h3>
                <span style={{ padding: "3px 10px", borderRadius: "999px", background: "#dcfce7", color: "#047857", fontSize: ".72rem", fontWeight: 700 }}>{activeSessions.length} live</span>
              </div>
              {activeSessions.length === 0 && <div style={{ textAlign: "center", padding: "1.5rem 1rem", color: "#7c6d96", fontSize: ".85rem" }}>Accepted chats will appear here.</div>}
              {activeSessions.map((s) => {
                const studentName = s.student?.username || s.student?.public_id || "Student";
                const minsLeft = s.paid_until ? Math.max(0, Math.ceil((new Date(s.paid_until).getTime() - clockNow) / 60000)) : Number(s.max_duration_minutes) || 30;
                return <div key={s.id} className={`peer-session-row ${selectedSession?.id === s.id ? "selected" : ""}`}>
                  <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
                    <span className="peer-init-badge">{studentName.slice(0, 2).toUpperCase()}</span>
                    <div><strong style={{ display: "block", fontSize: ".88rem", color: "#160c28" }}>{studentName}</strong><small style={{ display: "block", color: "#7c6d96", fontSize: ".74rem" }}>{minsLeft} min remaining</small></div>
                  </div>
                  <button className="peer-btn-primary" onClick={() => openChat(s)}>Open chat</button>
                </div>;
              })}
            </section>
          </div>

          {/* Right Column: Live Chat Room */}
          <div className="peer-card peer-chat-pane">
            {!selectedSession ? (
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  padding: "2rem",
                  color: "#7c6d96",
                }}
              >
                <div
                  style={{
                    width: "48px",
                    height: "48px",
                    borderRadius: "16px",
                    background: "#efe7fb",
                    color: "#4c1d95",
                    fontSize: "1.3rem",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "12px",
                  }}
                >
                  💬
                </div>
                <strong style={{ color: "#160c28", fontSize: "0.96rem", marginBottom: "4px" }}>
                  No conversation open
                </strong>
                <span style={{ fontSize: "0.84rem" }}>
                  Select a student conversation on the left to reply.
                </span>
              </div>
            ) : (
              <>
                <div className="peer-chat-header">
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span className="peer-init-badge">
                      {(selectedSession.student?.username || "ST").slice(0, 2).toUpperCase()}
                    </span>
                    <div>
                      <strong style={{ display: "block", fontSize: "0.94rem", color: "#160c28" }}>
                        Chatting with {selectedSession.student?.username}
                      </strong>
                      <small style={{ color: selectedSecondsLeft === 0 ? "#b42318" : "#047857", fontSize: "0.72rem", fontWeight: 700 }}>
                        {selectedSecondsLeft === 0 ? "Chat window ended" : `Live room · ${timerLabel} remaining`}
                      </small>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    <button className="peer-btn-danger" onClick={reportChat}>Report</button>
                    <button
                      className="peer-btn-danger"
                      onClick={async () => {
                        await api("/peer/flag", {
                          method: "POST",
                          body: JSON.stringify({
                            sessionId: selectedSession.id,
                            studentId: selectedSession.student_id,
                            reason: "Flagged by Peer Supporter during live chat",
                          }),
                        });
                        notify("Escalated to Safety Admin");
                      }}
                    >
                      Flag Risk
                    </button>
                    <button
                      className="peer-btn-soft"
                      onClick={async () => {
                        await api(`/peer/sessions/${selectedSession.id}/complete`, { method: "PATCH" });
                        setSelectedSession(null);
                        setFlagAlert(null);
                        loadSessions();
                        notify("Chat closed");
                      }}
                    >
                      Close Chat
                    </button>
                    <button
                      className="peer-btn-danger"
                      onClick={() => cancelPeerSession(selectedSession.id)}
                    >
                      Cancel &amp; refund
                    </button>
                  </div>
                </div>

                {/* Real-Time Unwanted Word Flag Banner */}
                {flagAlert && (
                  <div
                    className={`peer-flag-banner ${
                      flagAlert.severity === "HIGH" ? "high" : "warning"
                    }`}
                  >
                    <div style={{ fontSize: "0.8rem" }}>
                      <strong>
                        {flagAlert.severity === "HIGH" ? "🚨 Crisis Safety Flag:" : "🚩 Unwanted Language Flag:"}
                      </strong>{" "}
                      Detected{" "}
                      <b>
                        {flagAlert.matchedWords?.length
                          ? `"${flagAlert.matchedWords.join('", "')}"`
                          : "flagged content"}
                      </b>{" "}
                      from <b>{flagAlert.senderName || "Participant"}</b>. Logged for safety review.
                    </div>
                    <button
                      type="button"
                      className="peer-btn-soft"
                      onClick={() => setFlagAlert(null)}
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                <div className="peer-chat-messages">
                  {messages.map((m) => {
                    const isMine = m.sender_id === user.id;
                    return (
                      <div key={m.id} className={`peer-bubble-wrap ${isMine ? "mine" : "theirs"}`}>
                        <span className="peer-bubble-sender">
                          {isMine ? "You" : (m.sender_name || selectedSession.student?.username || selectedSession.student?.public_id || "Student")}
                        </span>
                        <div
                          className={`peer-bubble ${isMine ? "mine" : "theirs"} ${
                            m.is_flagged ? "flagged" : ""
                          }`}
                        >
                          {m.content}
                        </div>
                        {m.is_flagged && (
                          <span className="peer-msg-flag-pill">
                            🚩 Flagged
                            {m.matched_words?.length ? `: ${m.matched_words.join(", ")}` : ""}
                          </span>
                        )}
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                <form className="peer-chat-form" onSubmit={sendReply}>
                  <input
                    className="peer-input"
                    placeholder="Write a supportive response..."
                    value={reply}
                    disabled={selectedSecondsLeft === 0}
                    onChange={(e) => setReply(e.target.value)}
                  />
                  <button className="peer-btn-primary" type="submit" disabled={selectedSecondsLeft === 0}>
                    Send
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
