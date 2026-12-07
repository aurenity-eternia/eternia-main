import React, { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { api } from "../../api";

const SOCKET_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/api$/, "");

export default function BlackboxTab({ user, sessions = [], onRefresh, notify }) {
  const [experts, setExperts] = useState([]);
  const [loadingExperts, setLoadingExperts] = useState(true);
  const [selectedSlotByExpert, setSelectedSlotByExpert] = useState({});
  const [bookingExpertId, setBookingExpertId] = useState(null);

  const [inCall, setInCall] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [activeExpertName, setActiveExpertName] = useState("");
  const [muted, setMuted] = useState(false);
  const [seconds, setSeconds] = useState(0);

  const remoteAudioRef = useRef(null);
  const pcRef = useRef(null);
  const socketRef = useRef(null);
  const streamRef = useRef(null);

  async function loadExperts() {
    setLoadingExperts(true);
    try {
      const res = await api("/user/blackbox/experts");
      setExperts(res.experts || []);
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setLoadingExperts(false);
    }
  }

  useEffect(() => {
    loadExperts();
    return () => hangUp();
  }, []);

  useEffect(() => {
    if (!inCall) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [inCall]);

  async function handleBookSlot(expert) {
    const slotId = selectedSlotByExpert[expert.id];
    if (!slotId) {
      if (notify) notify("Please select an available 30-minute time slot first.");
      return;
    }

    setBookingExpertId(expert.id);
    try {
      const res = await api("/user/blackbox/book", {
        method: "POST",
        body: JSON.stringify({ expertId: expert.id, slotId }),
      });
      if (notify) notify(res.message || "Audio consultation slot requested!");
      setSelectedSlotByExpert((prev) => ({ ...prev, [expert.id]: "" }));
      await loadExperts();
      if (onRefresh) onRefresh();
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setBookingExpertId(null);
    }
  }

  async function connectAudioRoom(roomId, expertLabel = "BlackBox Audio Expert") {
    setConnecting(true);
    try {
      // Strictly audio-only WebRTC stream (no video)
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      streamRef.current = stream;

      const pc = new RTCPeerConnection({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
      });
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

      socket.emit("join-room", {
        roomId,
        userId: user.id,
        username: user.username,
      });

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
      setActiveExpertName(expertLabel);
      setInCall(true);
    } catch {
      if (notify) notify("Microphone permission is required for the BlackBox audio call.");
    } finally {
      setConnecting(false);
    }
  }

  async function startInstantAudioCall() {
    setConnecting(true);
    try {
      const res = await api("/user/blackbox/voice", { method: "POST" });
      await connectAudioRoom(res.session.id, "On-Duty BlackBox Expert");
      if (onRefresh) onRefresh();
    } catch (err) {
      setConnecting(false);
      if (notify) notify(err.message);
    }
  }

  function hangUp() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    pcRef.current?.close();
    socketRef.current?.disconnect();
    setInCall(false);
    setMuted(false);
    setActiveExpertName("");
  }

  function toggleMute() {
    const track = streamRef.current?.getAudioTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setMuted(!track.enabled);
    }
  }

  const myBlackboxSessions = (sessions || []).filter((s) => s.session_type === "BLACKBOX");
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");

  return (
    <div className="usr-section">
      <style>{`
        @keyframes bbWavePulse {
          0%, 100% { height: 7px; }
          50% { height: 22px; }
        }
        .bb-top-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          margin-bottom: 1.5rem;
          flex-wrap: wrap;
        }
        .bb-top-bar h1 {
          margin: 2px 0 4px;
          font-size: 2rem;
          font-weight: 800;
          color: #160c28;
          letter-spacing: -0.02em;
        }
        .bb-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: #24074d;
          color: #f3e8ff;
          border-radius: 999px;
          padding: 8px 16px;
          font-size: 0.8rem;
          font-weight: 700;
        }
        .bb-live-banner {
          border-radius: 22px;
          padding: 24px 26px;
          background: linear-gradient(145deg, #1b0a33 0%, #341163 100%);
          color: #ffffff;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          margin-bottom: 1.5rem;
          flex-wrap: wrap;
          box-shadow: 0 16px 34px rgba(36, 7, 77, 0.24);
        }
        .bb-wave-row {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          height: 24px;
          margin-right: 10px;
        }
        .bb-wave-bar {
          width: 3.5px;
          border-radius: 999px;
          background: #6ee7b7;
        }
        .bb-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 18px;
          margin-bottom: 1.75rem;
        }
        .bb-card {
          background: rgba(255, 255, 255, 0.96);
          border-radius: 22px;
          padding: 22px;
          border: 1px solid #ebe2fa;
          box-shadow: 0 10px 26px rgba(45, 16, 84, 0.04);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 14px;
        }
        .bb-slot-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
          margin-top: 8px;
        }
        .bb-slot-chip {
          width: auto !important;
          margin: 0 !important;
          padding: 6px 11px;
          border-radius: 10px;
          font-size: 0.74rem;
          font-weight: 700;
          cursor: pointer;
          border: 1.5px solid #e4d7f7;
          background: #f6f1fd;
          color: #2b0d52;
          transition: all 0.15s ease;
        }
        .bb-slot-chip:hover {
          background: #ece2fb;
        }
        .bb-slot-chip.selected {
          background: #24074d;
          color: #ffffff;
          border-color: #24074d;
        }
        .bb-btn-primary {
          width: 100% !important;
          margin: 0 !important;
          padding: 11px 18px;
          border-radius: 999px;
          border: none;
          background: linear-gradient(90deg, #4c1d95 0%, #24074d 100%);
          color: #ffffff;
          font-size: 0.84rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 6px 16px rgba(36, 7, 77, 0.18);
        }
        .bb-btn-primary:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }
        .bb-appt-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding: 13px 16px;
          border-radius: 15px;
          background: #faf7ff;
          border: 1px solid #ece3fa;
          margin-bottom: 10px;
          flex-wrap: wrap;
        }
        .bb-appt-row:last-child {
          margin-bottom: 0;
        }
      `}</style>

      <audio ref={remoteAudioRef} autoPlay />

      {/* HEADER */}
      <div className="bb-top-bar">
        <div>
          <div className="usr-kicker">1-ON-1 AUDIO CONSULTATIONS · VOICE ONLY</div>
          <h1>BlackBox Audio Sessions</h1>
          <p className="usr-sub">
            Book a 30-minute audio-only consultation slot with a BlackBox Expert or connect immediately.
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
          <span className="bb-pill">🎙️ Audio-Only · Camera Off</span>
          {!inCall && (
            <button
              type="button"
              className="bb-btn-primary"
              style={{ width: "auto" }}
              disabled={connecting}
              onClick={startInstantAudioCall}
            >
              {connecting ? "Connecting..." : "⚡ Instant Audio Call"}
            </button>
          )}
        </div>
      </div>

      {/* LIVE AUDIO CALL BAR */}
      {inCall && (
        <div className="bb-live-banner">
          <div style={{ display: "flex", alignItems: "center" }}>
            <div className="bb-wave-row">
              {[0.1, 0.3, 0.15, 0.35, 0.2].map((d, i) => (
                <span
                  key={i}
                  className="bb-wave-bar"
                  style={
                    !muted
                      ? { animation: `bbWavePulse 0.9s ease-in-out ${d}s infinite` }
                      : { height: "6px", opacity: 0.4 }
                  }
                />
              ))}
            </div>
            <div>
              <span style={{ fontSize: "0.74rem", fontWeight: 700, color: "#6ee7b7" }}>
                ● ENCRYPTED AUDIO CALL LIVE · {mins}:{secs}
              </span>
              <h3 style={{ margin: "3px 0 0", fontSize: "1.18rem", fontWeight: 800 }}>
                Speaking with {activeExpertName}
              </h3>
            </div>
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
            <button
              type="button"
              onClick={toggleMute}
              style={{
                width: "auto",
                margin: 0,
                padding: "10px 18px",
                borderRadius: "999px",
                border: "1px solid rgba(255,255,255,0.3)",
                background: "rgba(255,255,255,0.14)",
                color: "#ffffff",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {muted ? "🔇 Unmute" : "🎙️ Mute"}
            </button>
            <button
              type="button"
              onClick={hangUp}
              style={{
                width: "auto",
                margin: 0,
                padding: "10px 18px",
                borderRadius: "999px",
                border: "none",
                background: "#ef4444",
                color: "#ffffff",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              End Audio Call
            </button>
          </div>
        </div>
      )}

      {/* BLACKBOX AUDIO EXPERTS DIRECTORY */}
      <h3 style={{ margin: "0 0 12px", fontSize: "1.08rem", color: "#160c28" }}>
        Available BlackBox Audio Experts
      </h3>

      {loadingExperts ? (
        <div className="bb-card" style={{ marginBottom: "1.5rem", color: "#6b5e82" }}>
          Loading BlackBox audio experts...
        </div>
      ) : experts.length === 0 ? (
        <div className="bb-card" style={{ marginBottom: "1.5rem", color: "#6b5e82" }}>
          No BlackBox Audio Experts listed yet. Use <strong>Instant Audio Call</strong> above to connect with an on-duty listener.
        </div>
      ) : (
        <div className="bb-grid">
          {experts.map((exp) => (
            <div key={exp.id} className="bb-card">
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <div>
                    <strong style={{ fontSize: "1.04rem", color: "#160c28", display: "block" }}>
                      {exp.username}
                    </strong>
                    {exp.public_id && (
                      <small style={{ fontSize: "0.72rem", color: "#8b7ca6", fontFamily: "monospace" }}>
                        {exp.public_id}
                      </small>
                    )}
                  </div>
                  <span
                    style={{
                      padding: "4px 10px",
                      borderRadius: "999px",
                      background: "#ede9fe",
                      color: "#5b21b6",
                      fontSize: "0.7rem",
                      fontWeight: 700,
                    }}
                  >
                    🎙️ Audio Expert
                  </span>
                </div>

                <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#5b21b6", marginTop: "6px" }}>
                  {exp.specialty || "General Wellbeing & Stress Relief"}
                </div>
                <p style={{ fontSize: "0.82rem", color: "#6b5e82", margin: "8px 0 12px", lineHeight: 1.45 }}>
                  {exp.bio || "1-on-1 voice-only supportive guidance and stress management."}
                </p>

                <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "#5b4d73" }}>
                  Select an open 30-min audio slot:
                </div>
                {(exp.slots || []).length === 0 ? (
                  <p style={{ fontSize: "0.78rem", color: "#8b7ca6", margin: "6px 0 0" }}>
                    No open slots published right now.
                  </p>
                ) : (
                  <div className="bb-slot-chips">
                    {exp.slots.map((sl) => {
                      const isSelected = selectedSlotByExpert[exp.id] === sl.id;
                      return (
                        <button
                          key={sl.id}
                          type="button"
                          className={`bb-slot-chip ${isSelected ? "selected" : ""}`}
                          onClick={() =>
                            setSelectedSlotByExpert((prev) => ({ ...prev, [exp.id]: sl.id }))
                          }
                        >
                          {new Date(sl.slot_start).toLocaleString([], {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                className="bb-btn-primary"
                disabled={!selectedSlotByExpert[exp.id] || bookingExpertId === exp.id}
                onClick={() => handleBookSlot(exp)}
              >
                {bookingExpertId === exp.id ? "Booking Slot..." : "Book 30-Min Audio Slot"}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* STUDENT'S BOOKED BLACKBOX AUDIO APPOINTMENTS */}
      {myBlackboxSessions.length > 0 && (
        <div className="bb-card">
          <h3 style={{ margin: "0 0 12px", fontSize: "1.05rem", color: "#160c28" }}>
            Your BlackBox Audio Appointments
          </h3>
          {myBlackboxSessions.map((s) => {
            const canJoin = ["APPROVED", "ACTIVE", "PENDING"].includes(s.status) && !inCall;
            const statusBg =
              s.status === "APPROVED" || s.status === "ACTIVE"
                ? "#dcfce7"
                : s.status === "PENDING_APPROVAL"
                ? "#fef3c7"
                : s.status === "CANCELLED"
                ? "#fee2e2"
                : "#ede9fe";
            const statusColor =
              s.status === "APPROVED" || s.status === "ACTIVE"
                ? "#15803d"
                : s.status === "PENDING_APPROVAL"
                ? "#92400e"
                : s.status === "CANCELLED"
                ? "#b91c1c"
                : "#5b21b6";

            return (
              <div key={s.id} className="bb-appt-row">
                <div>
                  <strong style={{ fontSize: "0.9rem", color: "#160c28" }}>
                    {s.provider?.username ? `@${s.provider.username}` : "BlackBox Audio Expert"} ·{" "}
                    {new Date(s.scheduled_at || s.created_at).toLocaleString([], {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </strong>
                  <span
                    style={{
                      marginLeft: "8px",
                      padding: "2px 9px",
                      borderRadius: "999px",
                      fontSize: "0.7rem",
                      fontWeight: 700,
                      background: statusBg,
                      color: statusColor,
                    }}
                  >
                    {s.status}
                  </span>
                </div>

                {canJoin && (
                  <button
                    type="button"
                    className="bb-btn-primary"
                    style={{ width: "auto" }}
                    onClick={() =>
                      connectAudioRoom(
                        s.id,
                        s.provider?.username ? `@${s.provider.username}` : "BlackBox Audio Expert"
                      )
                    }
                  >
                    Join Audio Call
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}