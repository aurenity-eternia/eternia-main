import React, { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "../context/AuthContext";
import { api } from "../api";
import "../style/UserDashboard.css";

const SOCKET_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/api$/, "");

export default function MentorDashboard() {
  const { user, logout } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [slots, setSlots] = useState([]);
  const [newSlotTime, setNewSlotTime] = useState("");
  const [addingSlot, setAddingSlot] = useState(false);

  const [specialty, setSpecialty] = useState("");
  const [bio, setBio] = useState("");
  const [activeRoom, setActiveRoom] = useState(null);
  const [sessionNotes, setSessionNotes] = useState("");
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [flagAlert, setFlagAlert] = useState(null);
  const [toast, setToast] = useState("");

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const pcRef = useRef(null);
  const socketRef = useRef(null);
  const streamRef = useRef(null);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  async function loadData() {
    try {
      const res = await api("/mentor/dashboard");
      setSessions(res.sessions || []);
      setSlots(res.slots || []);
      setSpecialty(res.profile?.specialty || "");
      setBio(res.profile?.bio || "");
    } catch (err) {
      notify(err.message);
    }
  }

  useEffect(() => {
    loadData();
    return () => endCall();
  }, []);

  async function handleAddSlot(e) {
    e.preventDefault();
    if (!newSlotTime) {
      notify("Select a date and time for your availability slot.");
      return;
    }
    setAddingSlot(true);
    try {
      const res = await api("/mentor/availability", {
        method: "POST",
        body: JSON.stringify({
          slotStart: new Date(newSlotTime).toISOString(),
          durationMinutes: 30,
        }),
      });
      notify(res.message || "Availability slot published!");
      setNewSlotTime("");
      loadData();
    } catch (err) {
      notify(err.message);
    } finally {
      setAddingSlot(false);
    }
  }

  async function handleDeleteSlot(slotId) {
    try {
      await api(`/mentor/availability/${slotId}`, { method: "DELETE" });
      notify("Slot removed.");
      loadData();
    } catch (err) {
      notify(err.message);
    }
  }

  async function handleBookingResponse(sessionId, action) {
    try {
      const res = await api(`/mentor/sessions/${sessionId}/respond`, {
        method: "PATCH",
        body: JSON.stringify({ action }),
      });
      notify(res.message || (action === "ACCEPT" ? "Session accepted!" : "Booking declined."));
      loadData();
    } catch (err) {
      notify(err.message);
    }
  }

  async function joinVideoRoom(session) {
    try {
      setActiveRoom(session);
      setSessionNotes(session.notes || "");
      setFlagAlert(null);
      setMuted(false);
      setCameraOff(false);

      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;

      const pc = new RTCPeerConnection({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
      });
      pcRef.current = pc;

      stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      pc.ontrack = (event) => {
        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = event.streams[0];
      };

      const socket = io(SOCKET_URL);
      socketRef.current = socket;

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit("webrtc-ice-candidate", { roomId: session.id, candidate: event.candidate });
        }
      };

      socket.emit("join-room", {
        roomId: session.id,
        userId: user.id,
        username: user.username,
        anonymous: false,
        role: "MENTOR",
      });

      socket.on("content-flagged", (flag) => {
        setFlagAlert(flag);
        notify(`🚩 Flagged language detected (${(flag.matchedWords || []).join(", ")})`);
      });

      socket.on("peer-joined", async () => {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit("webrtc-offer", { roomId: session.id, offer });
      });

      socket.on("webrtc-offer", async ({ offer }) => {
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit("webrtc-answer", { roomId: session.id, answer });
      });

      socket.on("webrtc-answer", async ({ answer }) => {
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
      });

      socket.on("webrtc-ice-candidate", async ({ candidate }) => {
        if (candidate) await pc.addIceCandidate(new RTCIceCandidate(candidate));
      });
    } catch {
      notify("Camera and microphone permissions are required.");
      setActiveRoom(null);
    }
  }

  function endCall() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    pcRef.current?.close();
    socketRef.current?.disconnect();
    setActiveRoom(null);
    setFlagAlert(null);
  }

  async function handleCompleteSession(sessionId) {
    try {
      await api(`/mentor/sessions/${sessionId}/complete`, {
        method: "PATCH",
        body: JSON.stringify({ notes: sessionNotes }),
      });
      if (activeRoom?.id === sessionId) endCall();
      notify("Session completed and notes saved.");
      loadData();
    } catch (err) {
      notify(err.message);
    }
  }

  const upcomingSessions = sessions.filter(
    (s) => s.status !== "COMPLETED" && s.status !== "CANCELLED"
  );

  return (
    <div className="mnt-shell">
      <style>{`
        .mnt-shell {
          min-height: 100vh;
          background: #f5f2fa;
          color: #160c28;
          padding-bottom: 2.75rem;
        }
        .mnt-topbar-wrap {
          max-width: 1220px;
          margin: 0 auto;
          padding: 16px 24px 6px;
        }
        .mnt-topbar {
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
        .mnt-brand {
          font-weight: 800;
          font-size: 1.18rem;
          color: #24074d;
          letter-spacing: -0.02em;
        }
        .mnt-id-chip {
          padding: 6px 13px;
          border-radius: 999px;
          background: #efe7fb;
          border: 1px solid #e2d6f5;
          color: #3b126e;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 0.78rem;
          font-weight: 800;
        }
        .mnt-avatar-btn {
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

        .mnt-container {
          max-width: 1220px;
          margin: 0 auto;
          padding: 16px 24px 0;
          display: flex;
          flex-direction: column;
          gap: 18px;
        }
        .mnt-kicker {
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.09em;
          text-transform: uppercase;
          color: #8b7ca6;
        }
        .mnt-title {
          margin: 3px 0 4px;
          font-size: 2.15rem;
          font-weight: 800;
          color: #160c28;
          letter-spacing: -0.025em;
          line-height: 1.12;
        }
        .mnt-sub {
          margin: 0;
          font-size: 0.88rem;
          color: #6b5e82;
        }

        .mnt-card {
          background: rgba(255, 255, 255, 0.97);
          border-radius: 24px;
          padding: 22px 24px;
          border: 1px solid #ebe2fa;
          box-shadow: 0 10px 28px rgba(45, 16, 84, 0.04);
        }

        .mnt-flag-banner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 11px 15px;
          margin-bottom: 14px;
          border-radius: 14px;
          flex-wrap: wrap;
        }
        .mnt-flag-banner.high {
          background: #fef2f2;
          border: 1.5px solid #f87171;
          color: #991b1b;
        }
        .mnt-flag-banner.warning {
          background: #fffbeb;
          border: 1.5px solid #fbbf24;
          color: #92400e;
        }

        /* Active Video Call Room */
        .mnt-call-box {
          background: linear-gradient(160deg, #24074d 0%, #3b126e 100%);
          color: #ffffff;
          border: 1px solid #4c1d95;
          box-shadow: 0 18px 42px rgba(36, 7, 77, 0.22);
        }
        .mnt-video-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }
        .mnt-video-tile {
          position: relative;
          border-radius: 18px;
          overflow: hidden;
          background: #14042c;
          aspect-ratio: 16 / 10;
          border: 1px solid rgba(255, 255, 255, 0.14);
        }
        .mnt-video-tile video {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .mnt-video-label {
          position: absolute;
          left: 12px;
          bottom: 12px;
          padding: 4px 12px;
          border-radius: 999px;
          background: rgba(20, 4, 44, 0.72);
          backdrop-filter: blur(6px);
          color: #ffffff;
          font-size: 0.74rem;
          font-weight: 700;
        }
        .mnt-call-notes {
          width: 100%;
          margin-top: 14px;
          padding: 12px 15px;
          border-radius: 14px;
          border: 1px solid rgba(255, 255, 255, 0.18);
          background: rgba(255, 255, 255, 0.12);
          color: #ffffff;
          font-size: 0.84rem;
          outline: none;
          box-sizing: border-box;
          resize: vertical;
        }
        .mnt-call-notes::placeholder {
          color: rgba(255, 255, 255, 0.65);
        }
        .mnt-call-controls {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 14px;
          flex-wrap: wrap;
        }

        /* 2-Column Main Grid */
        .mnt-grid-2 {
          display: grid;
          grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.95fr);
          gap: 18px;
          align-items: start;
        }
        .mnt-session-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 13px 15px;
          border-radius: 16px;
          background: #faf7ff;
          border: 1px solid #f0e8fc;
          margin-bottom: 10px;
          flex-wrap: wrap;
        }
        .mnt-session-row:last-child {
          margin-bottom: 0;
        }
        .mnt-init-badge {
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
        .mnt-status-pill {
          display: inline-block;
          padding: 2px 9px;
          border-radius: 999px;
          font-size: 0.68rem;
          font-weight: 700;
          margin-left: 6px;
        }
        .mnt-status-pill.pending {
          background: #fef3c7;
          color: #92400e;
        }
        .mnt-status-pill.approved {
          background: #dcfce7;
          color: #15803d;
        }

        /* Slot Chips */
        .mnt-slots-wrap {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 12px;
        }
        .mnt-slot-chip {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 7px 12px;
          border-radius: 12px;
          font-size: 0.78rem;
          font-weight: 700;
        }
        .mnt-slot-chip.open {
          background: #f3ecfc;
          border: 1px solid #dfd2f5;
          color: #24074d;
        }
        .mnt-slot-chip.booked {
          background: #dcfce7;
          border: 1px solid #bbf7d0;
          color: #15803d;
        }

        /* Inputs & Buttons */
        .mnt-input {
          width: 100%;
          padding: 11px 15px;
          border-radius: 14px;
          border: 1px solid #e7ddf7;
          background: #ebe4f5;
          color: #160c28;
          font-size: 0.85rem;
          font-family: inherit;
          outline: none;
          box-sizing: border-box;
          margin-bottom: 12px;
        }
        .mnt-input:focus {
          border-color: #6d28d9;
          background: #ffffff;
          box-shadow: 0 0 0 3px rgba(109, 40, 217, 0.09);
        }
        .mnt-btn-primary {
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
        }
        .mnt-btn-accept {
          width: auto !important;
          margin: 0 !important;
          padding: 8px 15px;
          border-radius: 999px;
          border: none;
          background: #15803d;
          color: #ffffff;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
        }
        .mnt-btn-soft {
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
        .mnt-btn-danger {
          width: auto !important;
          margin: 0 !important;
          padding: 8px 15px;
          border-radius: 999px;
          border: 1px solid #fecaca;
          background: #fee2e2;
          color: #b91c1c;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
        }

        @media (max-width: 900px) {
          .mnt-grid-2,
          .mnt-video-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {/* Top Pill Navbar */}
      <div className="mnt-topbar-wrap">
        <header className="mnt-topbar">
          <div className="mnt-brand">Eternia · Expert Mentor</div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {user?.publicId && <span className="mnt-id-chip">{user.publicId}</span>}
            <button className="mnt-avatar-btn" onClick={logout} title="Sign out">
              {user?.username?.slice(0, 2).toUpperCase() || "MN"}
            </button>
          </div>
        </header>
      </div>

      {toast && <div className="usr-toast">{toast}</div>}

      <main className="mnt-container">
        <div>
          <div className="mnt-kicker">COUNSELOR WORKSPACE</div>
          <h1 className="mnt-title">Welcome, {user?.username}</h1>
          <p className="mnt-sub">
            Publish your available time slots, approve student requests, and conduct 30-minute video sessions.
          </p>
        </div>

        {/* Active Video Consultation Room */}
        {activeRoom && (
          <div className="mnt-card mnt-call-box">
            {flagAlert && (
              <div
                className={`mnt-flag-banner ${
                  flagAlert.severity === "HIGH" ? "high" : "warning"
                }`}
              >
                <div style={{ fontSize: "0.82rem" }}>
                  <strong>
                    {flagAlert.severity === "HIGH"
                      ? "🚨 Crisis Safety Flag:"
                      : "🚩 Unwanted Language Flag:"}
                  </strong>{" "}
                  Detected{" "}
                  <b>
                    {flagAlert.matchedWords?.length
                      ? `"${flagAlert.matchedWords.join('", "')}"`
                      : "flagged language"}
                  </b>{" "}
                  during session.
                </div>
                <button
                  type="button"
                  className="mnt-btn-soft"
                  onClick={() => setFlagAlert(null)}
                >
                  Dismiss
                </button>
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px", flexWrap: "wrap", gap: "8px" }}>
              <div>
                <span style={{ fontSize: "0.66rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#c4b5fd" }}>
                  LIVE VIDEO CONSULTATION
                </span>
                <h3 style={{ margin: "2px 0 0", fontSize: "1.08rem", fontWeight: 800 }}>
                  Session with {activeRoom.student?.username || "Student"}
                </h3>
              </div>
              <span
                style={{
                  padding: "4px 11px",
                  borderRadius: "999px",
                  background: "rgba(16, 185, 129, 0.2)",
                  color: "#6ee7b7",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                }}
              >
                ● Encrypted Room
              </span>
            </div>

            <div className="mnt-video-grid">
              <div className="mnt-video-tile">
                <video ref={remoteVideoRef} autoPlay playsInline />
                <span className="mnt-video-label">
                  {activeRoom.student?.username || "Student"}
                </span>
              </div>
              <div className="mnt-video-tile">
                <video ref={localVideoRef} autoPlay muted playsInline />
                <span className="mnt-video-label">You ({user?.username})</span>
              </div>
            </div>

            <textarea
              className="mnt-call-notes"
              rows={2}
              placeholder="Private counselor session notes..."
              value={sessionNotes}
              onChange={(e) => setSessionNotes(e.target.value)}
            />

            <div className="mnt-call-controls">
              <button
                type="button"
                className="mnt-btn-soft"
                onClick={() => {
                  const t = streamRef.current?.getAudioTracks()[0];
                  if (t) {
                    t.enabled = !t.enabled;
                    setMuted(!t.enabled);
                  }
                }}
              >
                {muted ? "🔇 Unmute" : "🎙️ Mute"}
              </button>
              <button
                type="button"
                className="mnt-btn-soft"
                onClick={() => {
                  const t = streamRef.current?.getVideoTracks()[0];
                  if (t) {
                    t.enabled = !t.enabled;
                    setCameraOff(!t.enabled);
                  }
                }}
              >
                {cameraOff ? "📷 Camera On" : "🚫 Camera Off"}
              </button>
              <button
                type="button"
                className="mnt-btn-primary"
                style={{ background: "#ffffff", color: "#24074d" }}
                onClick={() => handleCompleteSession(activeRoom.id)}
              >
                Save &amp; Complete
              </button>
              <button type="button" className="mnt-btn-danger" onClick={endCall}>
                Leave Room
              </button>
            </div>
          </div>
        )}

        {/* Main 2-Column Workspace */}
        <div className="mnt-grid-2">
          {/* Left Column: Student Booking Requests & Confirmed Appointments */}
          <div className="mnt-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 800, color: "#160c28" }}>
                Student Video Appointments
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
                {upcomingSessions.length} active
              </span>
            </div>

            {upcomingSessions.length === 0 && (
              <div style={{ textAlign: "center", padding: "2.25rem 1rem", color: "#7c6d96", fontSize: "0.85rem" }}>
                No booking requests or upcoming sessions right now.
              </div>
            )}

            {upcomingSessions.map((s) => {
              const studentName = s.student?.username || "Student";
              const isPending = s.status === "PENDING_APPROVAL";

              return (
                <div key={s.id} className="mnt-session-row">
                  <div style={{ display: "flex", alignItems: "center", gap: "11px" }}>
                    <span className="mnt-init-badge">
                      {studentName.slice(0, 2).toUpperCase()}
                    </span>
                    <div>
                      <strong style={{ display: "block", fontSize: "0.88rem", color: "#160c28" }}>
                        {studentName}
                        <span
                          className={`mnt-status-pill ${
                            isPending ? "pending" : "approved"
                          }`}
                        >
                          {isPending ? "Awaiting Your Approval" : s.status}
                        </span>
                      </strong>
                      <small style={{ display: "block", color: "#7c6d96", fontSize: "0.74rem", marginTop: "2px" }}>
                        Slot: {new Date(s.scheduled_at).toLocaleString()} (30 mins)
                      </small>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                    {isPending ? (
                      <>
                        <button
                          type="button"
                          className="mnt-btn-accept"
                          onClick={() => handleBookingResponse(s.id, "ACCEPT")}
                        >
                          ✓ Accept Slot
                        </button>
                        <button
                          type="button"
                          className="mnt-btn-danger"
                          onClick={() => handleBookingResponse(s.id, "DECLINE")}
                        >
                          ✕ Decline
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="mnt-btn-primary"
                          onClick={() => joinVideoRoom(s)}
                        >
                          Join Video
                        </button>
                        <button
                          type="button"
                          className="mnt-btn-soft"
                          onClick={() => handleCompleteSession(s.id)}
                        >
                          Complete
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Publish Availability Slots + Counselor Profile */}
          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            {/* Upload Available Time Slots */}
            <div className="mnt-card">
              <h3 style={{ margin: "0 0 4px", fontSize: "1.05rem", fontWeight: 800, color: "#160c28" }}>
                Upload Available Time Slots
              </h3>
              <p style={{ margin: "0 0 12px", fontSize: "0.78rem", color: "#7c6d96" }}>
                Students can only book the 30-minute windows you publish here.
              </p>

              <form
                onSubmit={handleAddSlot}
                style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}
              >
                <input
                  type="datetime-local"
                  className="mnt-input"
                  style={{ flex: 1, marginBottom: 0 }}
                  value={newSlotTime}
                  onChange={(e) => setNewSlotTime(e.target.value)}
                />
                <button
                  type="submit"
                  className="mnt-btn-primary"
                  disabled={addingSlot}
                >
                  {addingSlot ? "Adding..." : "+ Add Slot"}
                </button>
              </form>

              <div className="mnt-slots-wrap">
                {slots.length === 0 ? (
                  <small style={{ color: "#7c6d96", fontSize: "0.78rem" }}>
                    No upcoming availability slots published yet.
                  </small>
                ) : (
                  slots.map((sl) => (
                    <div
                      key={sl.id}
                      className={`mnt-slot-chip ${sl.is_booked ? "booked" : "open"}`}
                    >
                      <span>
                        🗓️{" "}
                        {new Date(sl.slot_start).toLocaleString([], {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                        {sl.is_booked
                          ? ` · Booked (${sl.student?.username || "Student"})`
                          : " · Open"}
                      </span>
                      {!sl.is_booked && (
                        <button
                          type="button"
                          onClick={() => handleDeleteSlot(sl.id)}
                          title="Remove slot"
                          style={{
                            width: "auto",
                            padding: "0 4px",
                            background: "transparent",
                            border: "none",
                            color: "#b91c1c",
                            fontWeight: 800,
                            cursor: "pointer",
                          }}
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Counselor Directory Profile */}
            <form
              className="mnt-card"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await api("/mentor/profile", {
                    method: "PATCH",
                    body: JSON.stringify({ specialty, bio }),
                  });
                  notify("Counselor profile updated!");
                  loadData();
                } catch (err) {
                  notify(err.message);
                }
              }}
            >
              <h3 style={{ margin: "0 0 4px", fontSize: "1.05rem", fontWeight: 800, color: "#160c28" }}>
                Counselor Directory Profile
              </h3>
              <p style={{ margin: "0 0 14px", fontSize: "0.78rem", color: "#7c6d96" }}>
                Update how students see your clinical focus and counseling approach.
              </p>

              <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 700, color: "#6b5e82", marginBottom: "5px" }}>
                Specialty
              </label>
              <input
                className="mnt-input"
                placeholder="Specialty (e.g., Clinical Psychologist, Exam Stress)"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
              />

              <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 700, color: "#6b5e82", marginBottom: "5px" }}>
                Bio &amp; Approach
              </label>
              <textarea
                className="mnt-input"
                rows={3}
                placeholder="Short bio & counseling approach..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />

              <button className="mnt-btn-primary" type="submit" style={{ width: "100%" }}>
                Save Profile
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}