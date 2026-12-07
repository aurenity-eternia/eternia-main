import React, { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "../context/AuthContext";
import { api } from "../api";
import "../style/UserDashboard.css";

const SOCKET_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/api$/, "");

export default function BlackboxDashboard() {
  const { user, logout } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [slots, setSlots] = useState([]);
  const [profileForm, setProfileForm] = useState({ specialty: "", bio: "" });
  const [slotStart, setSlotStart] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [addingSlot, setAddingSlot] = useState(false);

  const [activeRoom, setActiveRoom] = useState(null);
  const [activePeerLabel, setActivePeerLabel] = useState("");
  const [muted, setMuted] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [toast, setToast] = useState("");

  const remoteAudioRef = useRef(null);
  const pcRef = useRef(null);
  const socketRef = useRef(null);
  const streamRef = useRef(null);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  async function loadDashboard() {
    try {
      const res = await api("/blackbox/dashboard");
      setSessions(res.sessions || []);
      setSlots(res.slots || []);
      if (res.profile) {
        setProfileForm({
          specialty: res.profile.specialty || "",
          bio: res.profile.bio || "",
        });
      }
    } catch (err) {
      notify(err.message);
    }
  }

  useEffect(() => {
    loadDashboard();
    return () => hangUp();
  }, []);

  useEffect(() => {
    if (!activeRoom) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [activeRoom]);

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api("/blackbox/profile", {
        method: "PATCH",
        body: JSON.stringify(profileForm),
      });
      notify("BlackBox audio profile updated.");
    } catch (err) {
      notify(err.message);
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleAddSlot(e) {
    e.preventDefault();
    if (!slotStart) return;
    setAddingSlot(true);
    try {
      const res = await api("/blackbox/availability", {
        method: "POST",
        body: JSON.stringify({
          slotStart: new Date(slotStart).toISOString(),
          durationMinutes: 30,
        }),
      });
      setSlotStart("");
      notify(res.message || "30-min audio slot published.");
      loadDashboard();
    } catch (err) {
      notify(err.message);
    } finally {
      setAddingSlot(false);
    }
  }

  async function handleDeleteSlot(slotId) {
    try {
      await api(`/blackbox/availability/${slotId}`, { method: "DELETE" });
      notify("Slot removed.");
      loadDashboard();
    } catch (err) {
      notify(err.message);
    }
  }

  async function handleRespondBooking(sessionId, action) {
    try {
      const res = await api(`/blackbox/sessions/${sessionId}/respond`, {
        method: "PATCH",
        body: JSON.stringify({ action }),
      });
      notify(res.message || `Booking ${action.toLowerCase()}ed.`);
      loadDashboard();
    } catch (err) {
      notify(err.message);
    }
  }

  async function joinVoiceRoom(session) {
    const roomId = session.id;
    try {
      // Strictly audio-only WebRTC stream (no camera)
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      streamRef.current = stream;

      const pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
      pcRef.current = pc;
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      pc.ontrack = (e) => {
        if (remoteAudioRef.current) remoteAudioRef.current.srcObject = e.streams[0];
      };

      const socket = io(SOCKET_URL);
      socketRef.current = socket;
      pc.onicecandidate = (e) => {
        if (e.candidate) socket.emit("webrtc-ice-candidate", { roomId, candidate: e.candidate });
      };

      socket.emit("join-room", { roomId, userId: user.id, username: user.username });

      socket.on("peer-joined", async () => {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit("webrtc-offer", { roomId, offer });
      });

      socket.on("webrtc-offer", async ({ offer }) => {
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit("webrtc-answer", { roomId, answer });
      });

      socket.on("webrtc-answer", async ({ answer }) => {
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
      });

      socket.on("webrtc-ice-candidate", async ({ candidate }) => {
        if (candidate) await pc.addIceCandidate(new RTCIceCandidate(candidate));
      });

      setSeconds(0);
      setMuted(false);
      setActivePeerLabel(
        session.student?.username ? `@${session.student.username}` : session.caller_label || "Student"
      );
      setActiveRoom(roomId);
    } catch {
      notify("Microphone permission required for audio call.");
    }
  }

  function hangUp() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    pcRef.current?.close();
    socketRef.current?.disconnect();
    setActiveRoom(null);
    setActivePeerLabel("");
  }

  // Slot-booked requests start with status "PENDING" (and slot_id set)
  const pendingRequests = sessions.filter(
    (s) => (s.status === "PENDING" || s.status === "PENDING_APPROVAL") && s.slot_id
  );
  // Approved scheduled slots + instant active calls
  const activeAndUpcoming = sessions.filter(
    (s) => ["APPROVED", "ACTIVE"].includes(s.status) || (s.status === "PENDING" && !s.slot_id)
  );
  const completedSessions = sessions.filter((s) => s.status === "COMPLETED");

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
          <div className="bbx-kicker">BLACKBOX AUDIO DESK · VOICE-ONLY COUNSELING</div>
          <h1 className="bbx-title">Welcome, {user?.username}</h1>
          <p className="bbx-sub">
            Manage your 30-minute audio consultation slots, approve student bookings, and host encrypted voice-only sessions.
          </p>
        </div>

        <audio ref={remoteAudioRef} autoPlay />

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
                  const t = streamRef.current?.getAudioTracks()[0];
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

        {/* ROW 1: PROFILE & 30-MINUTE AUDIO SLOTS */}
        <div className="bbx-grid-2">
          <form className="bbx-card" onSubmit={handleSaveProfile}>
            <h3 style={{ margin: "0 0 4px", fontSize: "1.05rem", fontWeight: 800 }}>
              BlackBox Audio Profile
            </h3>
            <p style={{ margin: "0 0 14px", fontSize: "0.78rem", color: "#7c6d96" }}>
              Shown to students when booking a 1-on-1 audio session with you.
            </p>
            <input
              className="bbx-input"
              placeholder="Specialty (e.g., Stress, Career Anxiety, Burnout)"
              value={profileForm.specialty}
              onChange={(e) => setProfileForm({ ...profileForm, specialty: e.target.value })}
            />
            <textarea
              className="bbx-input"
              rows={3}
              placeholder="Short bio about your audio counseling approach..."
              value={profileForm.bio}
              onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
            />
            <button type="submit" className="bbx-btn-primary" disabled={savingProfile}>
              {savingProfile ? "Saving..." : "Save Profile"}
            </button>
          </form>

          <div className="bbx-card">
            <h3 style={{ margin: "0 0 4px", fontSize: "1.05rem", fontWeight: 800 }}>
              Publish 30-Min Audio Slots
            </h3>
            <p style={{ margin: "0 0 14px", fontSize: "0.78rem", color: "#7c6d96" }}>
              Students can book open windows for 1-on-1 voice-only calls.
            </p>

            <form
              onSubmit={handleAddSlot}
              style={{ display: "flex", gap: "8px", marginBottom: "14px", flexWrap: "wrap" }}
            >
              <input
                type="datetime-local"
                className="bbx-input"
                style={{ flex: 1, marginBottom: 0 }}
                value={slotStart}
                onChange={(e) => setSlotStart(e.target.value)}
                required
              />
              <button type="submit" className="bbx-btn-primary" disabled={addingSlot}>
                {addingSlot ? "Adding..." : "+ Add Slot"}
              </button>
            </form>

            {slots.length === 0 ? (
              <p style={{ margin: 0, fontSize: "0.8rem", color: "#8b7ca6" }}>
                No upcoming slots published yet.
              </p>
            ) : (
              slots.map((sl) => (
                <div key={sl.id} className="bbx-list-row" style={{ padding: "10px 14px" }}>
                  <div>
                    <strong style={{ fontSize: "0.82rem", display: "block" }}>
                      {new Date(sl.slot_start).toLocaleString([], {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}{" "}
                      (30m)
                    </strong>
                    <small style={{ fontSize: "0.74rem", color: sl.is_booked ? "#15803d" : "#6b5e82" }}>
                      {sl.is_booked
                        ? `Booked by @${sl.student?.username || "Student"}`
                        : "Open for booking"}
                    </small>
                  </div>
                  {!sl.is_booked && (
                    <button
                      type="button"
                      className="bbx-btn-danger"
                      style={{ padding: "5px 12px", fontSize: "0.75rem" }}
                      onClick={() => handleDeleteSlot(sl.id)}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* ROW 2: PENDING BOOKING REQUESTS */}
        {pendingRequests.length > 0 && (
          <div className="bbx-card">
            <h3 style={{ margin: "0 0 12px", fontSize: "1.05rem", fontWeight: 800 }}>
              Pending Audio Booking Requests ({pendingRequests.length})
            </h3>
            {pendingRequests.map((s) => (
              <div key={s.id} className="bbx-list-row">
                <div>
                  <strong style={{ fontSize: "0.9rem" }}>
                    {s.student?.username ? `@${s.student.username}` : s.caller_label}
                    <span className="bbx-status-pill" style={{ background: "#fef3c7", color: "#92400e" }}>
                      PENDING APPROVAL
                    </span>
                  </strong>
                  <small style={{ display: "block", color: "#6b5e82", fontSize: "0.76rem", marginTop: "2px" }}>
                    Requested time: {new Date(s.scheduled_at || s.created_at).toLocaleString()}
                  </small>
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    type="button"
                    className="bbx-btn-primary"
                    onClick={() => handleRespondBooking(s.id, "ACCEPT")}
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    className="bbx-btn-danger"
                    onClick={() => handleRespondBooking(s.id, "DECLINE")}
                  >
                    Decline &amp; Refund
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ROW 3: CONFIRMED & ACTIVE AUDIO ROOMS */}
        <div className="bbx-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 800 }}>
              Scheduled &amp; Live Audio Sessions (30-Min Limit)
            </h3>
            <span className="bbx-status-pill">{activeAndUpcoming.length} active</span>
          </div>

          {activeAndUpcoming.length === 0 ? (
            <p style={{ margin: 0, fontSize: "0.84rem", color: "#7c6d96" }}>
              No confirmed or active BlackBox audio calls right now.
            </p>
          ) : (
            activeAndUpcoming.map((s) => (
              <div key={s.id} className="bbx-list-row">
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <span className="bbx-badge">🎙️</span>
                  <div>
                    <strong style={{ display: "block", fontSize: "0.9rem" }}>
                      {s.student?.username ? `@${s.student.username}` : s.caller_label}
                      <span className="bbx-status-pill">{s.status}</span>
                    </strong>
                    <small style={{ display: "block", color: "#7c6d96", fontSize: "0.75rem", marginTop: "2px" }}>
                      {new Date(s.scheduled_at || s.created_at).toLocaleString()} · Audio-Only
                    </small>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    type="button"
                    className="bbx-btn-primary"
                    onClick={() => joinVoiceRoom(s)}
                  >
                    Join Audio Call
                  </button>
                  <button
                    type="button"
                    className="bbx-btn-soft"
                    onClick={async () => {
                      await api(`/blackbox/sessions/${s.id}/complete`, { method: "PATCH" });
                      hangUp();
                      loadDashboard();
                      notify("Audio session marked completed.");
                    }}
                  >
                    Mark Done
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* ROW 4: COMPLETED HISTORY */}
        {completedSessions.length > 0 && (
          <div className="bbx-card">
            <h3 style={{ margin: "0 0 12px", fontSize: "1rem", fontWeight: 800 }}>
              Completed Audio Sessions ({completedSessions.length})
            </h3>
            {completedSessions.slice(0, 10).map((s) => (
              <div key={s.id} className="bbx-list-row" style={{ opacity: 0.85 }}>
                <div>
                  <strong style={{ fontSize: "0.86rem" }}>
                    {s.student?.username ? `@${s.student.username}` : s.caller_label}
                  </strong>
                  <small style={{ display: "block", color: "#7c6d96", fontSize: "0.74rem" }}>
                    {new Date(s.scheduled_at || s.created_at).toLocaleString()}
                  </small>
                </div>
                <span className="bbx-status-pill" style={{ background: "#dcfce7", color: "#15803d" }}>
                  COMPLETED
                </span>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}