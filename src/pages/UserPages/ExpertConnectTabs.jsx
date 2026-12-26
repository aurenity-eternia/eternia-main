import React, { useEffect, useRef, useState } from "react";
import { api } from "../../api";
import { createWebRTCSession } from "../../utils/webrtcRoom";
import { payForService } from "../../utils/servicePayment";
import { cancelUserSession } from "../../utils/cancelSession";

const MAX_SECONDS = 30 * 60; // 30 minutes limit

const AVATAR_GRADIENTS = [
  "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)",
  "linear-gradient(135deg, #a855f7 0%, #ec4899 100%)",
  "linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)",
  "linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)",
];

const SPECIALTY_FILTERS = ["All", "Counselor", "Psychologist", "Stress & Anxiety", "Academic"];

export default function ExpertConnectTab({
  user,
  sessions = [],
  balance = 0,
  pricing,
  onRefresh,
  notify,
}) {
  const [experts, setExperts] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [apptFilter, setApptFilter] = useState("UPCOMING");

  const [selectedExpert, setSelectedExpert] = useState(null);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlotId, setSelectedSlotId] = useState(null);
  const [bookingId, setBookingId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  const [activeCallRoom, setActiveCallRoom] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(MAX_SECONDS);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);

  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const sessionRef = useRef(null);

  const sessionCost = pricing?.price ?? 10;
  const isIndividual = String(user?.registration_type || "").toUpperCase() === "INDIVIDUAL";

  useEffect(() => {
    api("/user/experts")
      .then((res) => setExperts(res.experts || []))
      .catch((err) => notify(err.message));
    return () => endCall();
  }, []);

  useEffect(() => {
    if (!activeCallRoom) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          endCall();
          notify("30-minute Expert Connect session ended.");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeCallRoom]);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream, activeCallRoom]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
      remoteVideoRef.current.play().catch(() => {});
    }
  }, [remoteStream, activeCallRoom]);

  async function openBookingModal(exp) {
    setSelectedExpert(exp);
    setSelectedSlotId(null);
    setAvailableSlots([]);
    setLoadingSlots(true);
    try {
      const res = await api(`/user/experts/${exp.id}/slots`);
      const fetched = res.slots || [];
      setAvailableSlots(fetched);
      if (fetched.length > 0) setSelectedSlotId(fetched[0].id);
    } catch (err) {
      notify(err.message || "Could not load available slots.");
    } finally {
      setLoadingSlots(false);
    }
  }

  async function startVideoCall(roomId) {
    try {
      sessionRef.current?.cleanup();
      setSecondsLeft(MAX_SECONDS);
      setMuted(false);
      setCameraOff(false);
      setActiveCallRoom(roomId);

      sessionRef.current = await createWebRTCSession({
        roomId,
        user,
        role: "USER",
        wantVideo: true,
        onLocalStream: setLocalStream,
        onRemoteStream: setRemoteStream,
        onError: notify,
      });
    } catch (err) {
      notify(err.message || "Camera/Mic permission required for video call.");
      setActiveCallRoom(null);
    }
  }

  function endCall() {
    sessionRef.current?.cleanup();
    sessionRef.current = null;
    setLocalStream(null);
    setRemoteStream(null);
    setActiveCallRoom(null);
  }

  async function handleConfirmSlotBooking() {
    if (!selectedExpert || !selectedSlotId) {
      notify("Please select an available time slot.");
      return;
    }
    setBookingId(selectedExpert.id);
    try {
      const paymentOrderId = isIndividual ? await payForService("EXPERT_CONNECT") : null;
      const res = await api("/user/experts/book", {
        method: "POST",
        body: JSON.stringify({
          expertId: selectedExpert.id,
          slotId: selectedSlotId,
          paymentOrderId,
        }),
      });
      notify(
        res.message ||
          `${sessionCost} ETN reserved! Waiting for ${selectedExpert.username} to accept your time slot.`
      );
      setSelectedExpert(null);
      setSelectedSlotId(null);
      if (onRefresh) onRefresh();
    } catch (err) {
      notify(err.message);
    } finally {
      setBookingId(null);
    }
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const allAppointments = (sessions || []).filter((s) => s.session_type === "APPOINTMENT");
  const upcomingAppointments = allAppointments.filter(
    (s) => s.status !== "COMPLETED" && s.status !== "CANCELLED"
  );
  const pastAppointments = allAppointments.filter(
    (s) => s.status === "COMPLETED" || s.status === "CANCELLED"
  );
  const visibleAppointments =
    apptFilter === "UPCOMING" ? upcomingAppointments : pastAppointments;

  const filteredExperts = experts.filter((exp) => {
    const q = searchQuery.trim().toLowerCase();
    const spec = (exp.specialty || "Mental Health Professional").toLowerCase();
    const matchesSearch =
      !q || (exp.username || "").toLowerCase().includes(q) || spec.includes(q);
    const matchesCategory =
      selectedCategory === "All" || spec.includes(selectedCategory.toLowerCase());
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="usr-section">
      <style>{`
        .exp-top-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          margin-bottom: 1.5rem;
          flex-wrap: wrap;
        }
        .exp-top-bar h1 {
          margin: 2px 0 4px;
          font-size: clamp(1.55rem, 4.2vw, 2.05rem);
          font-weight: 800;
          color: #160c28;
          letter-spacing: -0.02em;
        }
        .exp-wallet-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: #ffffff;
          border: 1px solid #e4d8f8;
          border-radius: 999px;
          padding: 9px 18px;
          font-size: 0.86rem;
          font-weight: 700;
          color: #24074d;
          box-shadow: 0 8px 20px rgba(45, 16, 84, 0.06);
          white-space: nowrap;
        }

        .exp-studio-box {
          background: linear-gradient(155deg, #1b0a33 0%, #2a104f 100%);
          border-radius: 24px;
          padding: 22px;
          margin-bottom: 2rem;
          border: 1px solid rgba(255, 255, 255, 0.16);
          box-shadow: 0 20px 44px rgba(24, 9, 48, 0.28);
          color: #ffffff;
        }
        .exp-studio-box button {
          width: auto !important;
        }
        .exp-timer-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: rgba(255, 255, 255, 0.12);
          border: 1px solid rgba(255, 255, 255, 0.24);
          padding: 6px 16px;
          border-radius: 999px;
          font-weight: 700;
          font-size: 0.88rem;
          color: #f3e8ff;
        }
        .exp-live-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #4ade80;
          box-shadow: 0 0 0 4px rgba(74, 222, 128, 0.25);
        }

        .exp-appt-box {
          background: rgba(255, 255, 255, 0.96);
          border-radius: 22px;
          padding: 1.5rem 1.75rem;
          border: 1px solid #ebe2fa;
          box-shadow: 0 10px 28px rgba(45, 16, 84, 0.04);
          margin-bottom: 2rem;
        }
        .exp-appt-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 1rem;
          flex-wrap: wrap;
        }
        .exp-appt-title {
          margin: 0;
          font-size: 1.08rem;
          font-weight: 700;
          color: #160c28;
        }
        .exp-filter-row {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .exp-filter-pill {
          width: auto !important;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          white-space: nowrap;
          padding: 7px 16px;
          border-radius: 999px;
          border: none;
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
        }
        .exp-filter-pill.active {
          background: #24074d;
          color: #ffffff;
        }
        .exp-filter-pill.inactive {
          background: #f1eafc;
          color: #5b4d73;
        }
        .exp-empty-box {
          min-height: 112px;
          border-radius: 16px;
          background: #faf7ff;
          border: 1px dashed #dfd1f7;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4px;
          color: #7c6d96;
          font-size: 0.88rem;
          text-align: center;
          padding: 1rem;
        }
        .exp-appt-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 14px 18px;
          border-radius: 16px;
          background: #faf7ff;
          border: 1px solid #ece3fa;
          margin-bottom: 10px;
          flex-wrap: wrap;
        }
        .exp-appt-row:last-child {
          margin-bottom: 0;
        }
        .exp-pending-pill {
          padding: 7px 14px;
          border-radius: 999px;
          background: #fef3c7;
          border: 1px solid #fcd34d;
          color: #92400e;
          font-size: 0.78rem;
          font-weight: 700;
          white-space: nowrap;
        }
        .exp-rejoin-btn {
          width: auto !important;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          white-space: nowrap;
          padding: 9px 20px;
          border-radius: 999px;
          border: none;
          background: linear-gradient(90deg, #4c1d95 0%, #24074d 100%);
          color: #ffffff;
          font-size: 0.84rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 6px 16px rgba(36, 7, 77, 0.22);
          flex-shrink: 0;
        }

        .exp-section-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 14px;
          margin-bottom: 0.9rem;
          flex-wrap: wrap;
        }
        .exp-section-head h3 {
          margin: 0;
          font-size: 1.15rem;
          font-weight: 800;
          color: #160c28;
        }
        .exp-chip-strip {
          display: flex;
          align-items: center;
          gap: 8px;
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          scrollbar-width: none;
          padding-bottom: 4px;
          margin-bottom: 1.35rem;
        }
        .exp-chip-strip::-webkit-scrollbar {
          display: none;
        }
        .exp-cat-chip {
          width: auto !important;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          white-space: nowrap;
          flex-shrink: 0;
          padding: 7px 16px;
          border-radius: 999px;
          border: 1px solid #e3d7f7;
          background: #ffffff;
          color: #4b3b66;
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
        }
        .exp-cat-chip.active {
          background: #24074d;
          border-color: #24074d;
          color: #ffffff;
        }
        .exp-search-wrap {
          position: relative;
          width: 270px;
          max-width: 100%;
        }
        .exp-search-wrap svg {
          position: absolute;
          left: 14px;
          top: 50%;
          transform: translateY(-50%);
          color: #8b7ca6;
          pointer-events: none;
        }
        .exp-search-input {
          width: 100%;
          padding: 9px 14px 9px 38px;
          border-radius: 999px;
          border: 1px solid #e4daf5;
          background: #ffffff;
          color: #160c28;
          font-size: 16px;
          outline: none;
          box-sizing: border-box;
        }

        .exp-cards-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 20px;
        }
        .exp-lavender-card {
          position: relative;
          background: linear-gradient(155deg, #cbb3eb 0%, #bfa2e6 55%, #b595e0 100%);
          border-radius: 22px;
          padding: 22px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          border: 1px solid rgba(255, 255, 255, 0.52);
          box-shadow: 0 12px 26px rgba(59, 18, 110, 0.09);
          color: #1c0b36;
          min-width: 0;
        }
        .exp-card-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 10px;
          margin-bottom: 16px;
        }
        .exp-avatar-square {
          width: 48px;
          height: 48px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #ffffff;
          font-weight: 800;
          font-size: 1.05rem;
          flex-shrink: 0;
        }
        .exp-avail-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: rgba(255, 255, 255, 0.94);
          color: #2b0d52;
          padding: 5px 12px;
          border-radius: 999px;
          font-size: 0.72rem;
          font-weight: 700;
          white-space: nowrap;
        }
        .exp-avail-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #16a34a;
        }
        .exp-name {
          margin: 0 0 3px;
          font-size: 1.1rem;
          font-weight: 800;
          color: #160c28;
        }
        .exp-role {
          margin: 0 0 10px;
          font-size: 0.83rem;
          color: #3b2957;
          font-weight: 500;
        }
        .exp-rating-row {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.78rem;
          font-weight: 700;
          color: #2b0d52;
          margin-bottom: 16px;
        }
        .exp-divider {
          height: 1px;
          background: rgba(255, 255, 255, 0.48);
          margin-bottom: 14px;
        }
        .exp-card-bottom {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .exp-cost-label {
          display: block;
          font-size: 0.68rem;
          color: #463266;
          font-weight: 600;
          margin-bottom: 2px;
        }
        .exp-cost-val {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 0.86rem;
          font-weight: 800;
          color: #24074d;
          white-space: nowrap;
        }
        .exp-card-actions {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }
        .exp-profile-link {
          width: auto !important;
          white-space: nowrap;
          background: rgba(255, 255, 255, 0.72);
          border: 1px solid rgba(255, 255, 255, 0.85);
          padding: 7px 13px;
          border-radius: 999px;
          color: #24074d;
          font-size: 0.78rem;
          font-weight: 700;
          cursor: pointer;
        }
        .exp-book-btn {
          width: auto !important;
          white-space: nowrap;
          background: #24074d;
          border: none;
          padding: 7px 15px;
          border-radius: 999px;
          color: #ffffff;
          font-size: 0.78rem;
          font-weight: 700;
          cursor: pointer;
        }

        /* Modal & Slot Picker */
        .exp-modal-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(18, 6, 36, 0.55);
          backdrop-filter: blur(6px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1rem;
          z-index: 120;
          overflow-y: auto;
        }
        .exp-modal-card {
          width: 100%;
          max-width: 480px;
          max-height: 90dvh;
          overflow-y: auto;
          background: #ffffff;
          border-radius: 24px;
          padding: 24px;
          box-shadow: 0 24px 50px rgba(20, 6, 40, 0.28);
          border: 1px solid #ebe2fa;
        }
        .exp-slot-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 8px;
          max-height: 190px;
          overflow-y: auto;
          margin-top: 8px;
        }
        .exp-slot-btn {
          width: 100% !important;
          padding: 10px 12px;
          border-radius: 13px;
          font-size: 0.78rem;
          font-weight: 700;
          cursor: pointer;
          text-align: left;
          transition: all 0.15s ease;
        }
        .exp-slot-btn.selected {
          background: #24074d;
          color: #ffffff;
          border: 1.5px solid #24074d;
        }
        .exp-slot-btn.unselected {
          background: #f6f1fd;
          color: #24074d;
          border: 1.5px solid #dfd3f5;
        }

        @media (max-width: 960px) {
          .exp-cards-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 640px) {
          .exp-cards-grid,
          .exp-slot-grid {
            grid-template-columns: 1fr;
          }
          .exp-search-wrap {
            width: 100%;
          }
          .exp-appt-box,
          .exp-studio-box {
            padding: 16px;
            border-radius: 18px;
          }
          .exp-appt-row {
            padding: 12px 14px;
          }
          .exp-rejoin-btn {
            width: 100% !important;
          }
          .exp-modal-card {
            padding: 18px;
            border-radius: 20px;
          }
        }
      `}</style>

      {/* HEADER + WALLET BALANCE PILL */}
      <div className="exp-top-bar">
        <div>
          <div className="usr-kicker">1-ON-1 COUNSELING · {sessionCost} ETERNIAN / 30 MINS</div>
          <h1>Expert Connect</h1>
          <p className="usr-sub">Choose a counselor&apos;s available time slot and request a 30-minute video session</p>
        </div>
        {!isIndividual && <div className="exp-wallet-pill">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4c1d95" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v10M9 10h6M9 14h6" />
          </svg>
          <span>{balance} ETN</span>
        </div>}
      </div>

      {/* ACTIVE 30-MIN WEBRTC VIDEO CALL STUDIO ROOM */}
      {activeCallRoom && (
        <div className="exp-studio-box">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px", flexWrap: "wrap", gap: "10px" }}>
            <span className="exp-timer-badge">
              <span className="exp-live-dot" />
              Live Counseling · {mins}:{secs} remaining
            </span>
            <small style={{ color: "rgba(233, 213, 255, 0.8)" }}>
              End-to-end encrypted WebRTC video room
            </small>
          </div>
          <div className="usr-video-grid">
            <div className="usr-video-tile">
              <video ref={remoteVideoRef} autoPlay playsInline />
              <span className="usr-video-label">Expert Video</span>
            </div>
            <div className="usr-video-tile local">
              <video ref={localVideoRef} autoPlay muted playsInline />
              <span className="usr-video-label">You ({user.username})</span>
            </div>
          </div>
          <div className="usr-call-controls">
            <button
              type="button"
              className="usr-btn-soft"
              onClick={() => {
                const track = localStream?.getAudioTracks()[0];
                if (track) {
                  track.enabled = !track.enabled;
                  setMuted(!track.enabled);
                }
              }}
            >
              {muted ? "🔇 Unmute" : "🎙️ Mute"}
            </button>
            <button
              type="button"
              className="usr-btn-soft"
              onClick={() => {
                const track = localStream?.getVideoTracks()[0];
                if (track) {
                  track.enabled = !track.enabled;
                  setCameraOff(!track.enabled);
                }
              }}
            >
              {cameraOff ? "📷 Camera On" : "📹 Camera Off"}
            </button>
            <button type="button" className="usr-btn-danger" onClick={endCall}>
              End Video Call
            </button>
          </div>
        </div>
      )}

      {/* MY APPOINTMENTS WHITE CONTAINER */}
      <div className="exp-appt-box">
        <div className="exp-appt-head">
          <h3 className="exp-appt-title">My appointments</h3>
          <div className="exp-filter-row">
            <button
              type="button"
              className={`exp-filter-pill ${apptFilter === "UPCOMING" ? "active" : "inactive"}`}
              onClick={() => setApptFilter("UPCOMING")}
            >
              Upcoming ({upcomingAppointments.length})
            </button>
            <button
              type="button"
              className={`exp-filter-pill ${apptFilter === "PAST" ? "active" : "inactive"}`}
              onClick={() => setApptFilter("PAST")}
            >
              Past ({pastAppointments.length})
            </button>
          </div>
        </div>

        {visibleAppointments.length === 0 ? (
          <div className="exp-empty-box">
            <strong>
              {apptFilter === "UPCOMING"
                ? "No upcoming appointments"
                : "No past appointments yet"}
            </strong>
            <span>Select a counselor below to pick an available 30-minute time slot.</span>
          </div>
        ) : (
          <div>
            {visibleAppointments.map((apt) => {
              const isPending = ["PENDING", "PENDING_APPROVAL"].includes(apt.status);

              return (
                <div key={apt.id} className="exp-appt-row">
                  <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                    <div
                      className="exp-avatar-square"
                      style={{ background: AVATAR_GRADIENTS[0] }}
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3" />
                        <path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4" />
                        <circle cx="20" cy="10" r="2" />
                      </svg>
                    </div>
                    <div>
                      <strong style={{ display: "block", color: "#160c28", fontSize: "0.96rem" }}>
                        {apt.provider?.username || "Assigned Counselor"}
                      </strong>
                      <small style={{ display: "block", color: "#6b5e82", fontSize: "0.82rem", marginTop: "2px" }}>
                        {new Date(apt.scheduled_at).toLocaleString()} · 30 min max
                      </small>
                    </div>
                  </div>

                  {apptFilter === "UPCOMING" ? (
                    isPending ? (
                      <span className="exp-pending-pill">
                        ⏳ Waiting for Mentor Approval
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="exp-rejoin-btn"
                        onClick={() => startVideoCall(apt.id)}
                      >
                        Join Video Call →
                      </button>
                    )
                  ) : (
                    <span className="usr-credit-chip">{apt.status}</span>
                  )}
                  {apptFilter === "UPCOMING" && (
                    <button
                      type="button"
                      className="usr-btn-soft"
                      disabled={cancellingId === apt.id}
                      onClick={async () => {
                        setCancellingId(apt.id);
                        await cancelUserSession(apt.id, { notify, onCancelled: onRefresh });
                        setCancellingId(null);
                      }}
                    >
                      {cancellingId === apt.id ? "Cancelling..." : "Cancel & request refund"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* AVAILABLE EXPERTS HEADER + SEARCH BAR */}
      <div className="exp-section-head">
        <h3>Available experts ({filteredExperts.length})</h3>
        <div className="exp-search-wrap">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            className="exp-search-input"
            placeholder="Search experts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* SPECIALTY FILTER CHIPS */}
      <div className="exp-chip-strip">
        {SPECIALTY_FILTERS.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`exp-cat-chip ${selectedCategory === cat ? "active" : ""}`}
            onClick={() => setSelectedCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* 3-COLUMN LAVENDER EXPERT CARDS */}
      {filteredExperts.length === 0 ? (
        <div className="exp-appt-box" style={{ textAlign: "center", color: "#6b5e82" }}>
          No experts match your current filter.
        </div>
      ) : (
        <div className="exp-cards-grid">
          {filteredExperts.map((exp, idx) => {
            const avatarBg = AVATAR_GRADIENTS[idx % AVATAR_GRADIENTS.length];
            const rating = exp.rating || "4.9";
            const sessionsCount = exp.sessions_count || 24;

            return (
              <div key={exp.id} className="exp-lavender-card">
                <div>
                  <div className="exp-card-top">
                    <div className="exp-avatar-square" style={{ background: avatarBg }}>
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                    </div>
                    <span className="exp-avail-pill">
                      <span className="exp-avail-dot" />
                      {exp.availability_label || "View available slots"}
                    </span>
                  </div>

                  <h4 className="exp-name">{exp.username}</h4>
                  <p className="exp-role">
                    {exp.specialty || "Mental Health Professional"}
                  </p>

                  <div className="exp-rating-row">
                    <span style={{ color: "#f59e0b" }}>★</span>
                    <span>{rating}</span>
                    <span style={{ opacity: 0.6 }}>·</span>
                    <span style={{ fontWeight: 500, color: "#3b2957" }}>
                      {sessionsCount} sessions
                    </span>
                  </div>
                </div>

                <div>
                  <div className="exp-divider" />
                  <div className="exp-card-bottom">
                    <div>
                      <span className="exp-cost-label">Session cost</span>
                      <span className="exp-cost-val">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3b126e" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="9" />
                          <path d="M12 7v10M9 10h6" />
                        </svg>
                        {sessionCost} {isIndividual ? "INR" : "ETN"}
                      </span>
                    </div>

                    <div className="exp-card-actions">
                      <button
                        type="button"
                        className="exp-profile-link"
                        onClick={() => openBookingModal(exp)}
                      >
                        Profile
                      </button>
                      <button
                        type="button"
                        className="exp-book-btn"
                        onClick={() => openBookingModal(exp)}
                      >
                        Pick Slot →
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* EXPERT PROFILE & TIME SLOT SELECTION MODAL */}
      {selectedExpert && (
        <div
          className="exp-modal-backdrop"
          onClick={() => setSelectedExpert(null)}
        >
          <div
            className="exp-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div
                  className="exp-avatar-square"
                  style={{ background: AVATAR_GRADIENTS[0] }}
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </div>
                <div>
                  <h3 style={{ margin: 0, color: "#160c28", fontSize: "1.18rem" }}>
                    {selectedExpert.username}
                  </h3>
                  <small style={{ color: "#6b5e82", fontSize: "0.84rem" }}>
                    {selectedExpert.specialty || "Mental Health Professional"}
                  </small>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedExpert(null)}
                style={{
                  width: "32px",
                  height: "32px",
                  padding: 0,
                  background: "#f3ecfc",
                  border: "none",
                  borderRadius: "50%",
                  cursor: "pointer",
                  fontWeight: 700,
                  color: "#24074d",
                  flexShrink: 0,
                }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                margin: "14px 0",
                padding: "12px 14px",
                borderRadius: "14px",
                background: "#f8f5fc",
                border: "1px solid #ebe2fa",
                fontSize: "0.84rem",
                color: "#3f2d5c",
                lineHeight: 1.5,
              }}
            >
              {selectedExpert.bio ||
                "Certified wellbeing counselor offering confidential 1-on-1 video guidance for stress, anxiety, academic pressure, and personal growth."}
            </div>

            <div style={{ marginBottom: "16px" }}>
              <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 800, color: "#24074d" }}>
                Select an Available 30-Minute Time Slot
              </label>

              {loadingSlots ? (
                <p style={{ fontSize: "0.82rem", color: "#6b5e82", margin: "8px 0" }}>
                  Loading counselor schedule...
                </p>
              ) : availableSlots.length === 0 ? (
                <div
                  style={{
                    marginTop: "8px",
                    padding: "12px",
                    borderRadius: "12px",
                    background: "#faf7ff",
                    border: "1px dashed #dfd1f7",
                    fontSize: "0.8rem",
                    color: "#7c6d96",
                    textAlign: "center",
                  }}
                >
                  This counselor hasn&apos;t uploaded upcoming open time slots yet. Please check back soon.
                </div>
              ) : (
                <div className="exp-slot-grid">
                  {availableSlots.map((slot) => {
                    const isPicked = selectedSlotId === slot.id;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        className={`exp-slot-btn ${isPicked ? "selected" : "unselected"}`}
                        onClick={() => setSelectedSlotId(slot.id)}
                      >
                        🗓️{" "}
                        {new Date(slot.slot_start).toLocaleString([], {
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

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "10px 14px",
                borderRadius: "12px",
                background: "#efe7fb",
                color: "#24074d",
                fontSize: "0.84rem",
                fontWeight: 700,
                marginBottom: "16px",
                gap: "8px",
              }}
            >
              <span>Session Fee (Requires Mentor Approval)</span>
                <span style={{ whiteSpace: "nowrap" }}>{sessionCost} {isIndividual ? "INR" : "ETN"}</span>
            </div>

            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button
                type="button"
                className="usr-btn-soft"
                style={{ flex: 1, width: "auto" }}
                onClick={() => setSelectedExpert(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="usr-btn-primary"
                style={{ flex: 2, width: "auto" }}
                disabled={!selectedSlotId || bookingId === selectedExpert.id}
                onClick={handleConfirmSlotBooking}
              >
                {bookingId === selectedExpert.id
                  ? "Requesting Slot..."
                  : `Request Slot (${sessionCost} ${isIndividual ? "₹" : "ETN"})`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
