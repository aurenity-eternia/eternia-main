import { useEffect, useRef, useState } from "react";
import {
  Video,
  Search,
  Star,
  Calendar,
  Clock,
  Mic,
  MicOff,
  Camera,
  CameraOff,
  PhoneOff,
  Stethoscope,
  UserRound,
  Wallet,
  ArrowRight,
  X,
  ShieldCheck,
} from "lucide-react";
import { api } from "../../api";
import CallWindow from "../../components/CallWindow";
import CallEndedNotice from "../../components/CallEndedNotice";
import SessionRecordingConsent from "../../components/SessionRecordingConsent";
import { createWebRTCSession } from "../../utils/webrtcRoom";
import { payForService } from "../../utils/servicePayment";
import { cancelUserSession } from "../../utils/cancelSession";
import { raiseComplaint } from "../../utils/raiseComplaint";
import "../../style/ExpertConnectTab.css";

const MAX_SECONDS = 30 * 60; // 30 minutes limit

const AVATAR_GRADIENTS = [
  "linear-gradient(135deg, #662d64 0%, #9d509a 100%)",
  "linear-gradient(135deg, #5b21b6 0%, #8b5cf6 100%)",
  "linear-gradient(135deg, #4c1d95 0%, #c026d3 100%)",
  "linear-gradient(135deg, #6d28d9 0%, #db2777 100%)",
];

const CARD_ACCENTS = [
  "linear-gradient(90deg, #662d64 0%, #a855f7 100%)",
  "linear-gradient(90deg, #5b21b6 0%, #3b82f6 100%)",
  "linear-gradient(90deg, #9333ea 0%, #ec4899 100%)",
];

const SPECIALTY_FILTERS = ["All", "Counselor", "Psychologist", "Stress & Anxiety", "Academic"];

function getApptCardVariant(status = "") {
  const s = status.toUpperCase();
  if (s === "COMPLETED") {
    return {
      cardClass: "exp-appt-card--completed",
      badgeClass: "exp-status-badge--completed",
      label: status,
    };
  }
  if (s === "CANCELLED") {
    return {
      cardClass: "exp-appt-card--cancelled",
      badgeClass: "exp-status-badge--cancelled",
      label: status,
    };
  }
  if (s === "PENDING" || s === "PENDING_APPROVAL") {
    return {
      cardClass: "exp-appt-card--pending",
      badgeClass: "exp-status-badge--pending",
      label: "Pending Approval",
    };
  }
  return {
    cardClass: "",
    badgeClass: "exp-status-badge--confirmed",
    label: status || "Confirmed",
  };
}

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
  const [ratingDrafts, setRatingDrafts] = useState({});
  const [ratingBusyId, setRatingBusyId] = useState(null);

  const [activeCallRoom, setActiveCallRoom] = useState(null);
  const [peerLeftName, setPeerLeftName] = useState("");
  const [callWindowOpen, setCallWindowOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(MAX_SECONDS);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);

  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const sessionRef = useRef(null);
  const callWindowRef = useRef(null);

  const sessionCost = pricing?.price ?? 10;
  const isIndividual = String(user?.registration_type || "").toUpperCase() === "INDIVIDUAL";
  const currencyLabel = isIndividual ? "INR" : "ETN";
  const activeAppointment = (sessions || []).find((session) => session.id === activeCallRoom);

  function endCall() {
    callWindowRef.current?.close();
    sessionRef.current?.cleanup();
    sessionRef.current = null;
    setLocalStream(null);
    setRemoteStream(null);
    setActiveCallRoom(null);
    setPeerLeftName("");
  }

  useEffect(() => {
    api("/user/experts")
      .then((res) => setExperts(res.experts || []))
      .catch((err) => notify(err.message));
    return () => endCall();
  }, []);

  useEffect(() => {
    if (!activeCallRoom || peerLeftName) return;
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
  }, [activeCallRoom, peerLeftName]);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream, activeCallRoom, callWindowOpen]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
      remoteVideoRef.current.play().catch(() => {});
    }
  }, [remoteStream, activeCallRoom, callWindowOpen]);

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

  async function submitExpertRating(sessionId) {
    const rating = Number(ratingDrafts[sessionId]);
    if (!rating) {
      notify("Choose a rating from 1 to 5 stars.");
      return;
    }
    setRatingBusyId(sessionId);
    try {
      await api(`/user/experts/sessions/${sessionId}/rating`, {
        method: "POST",
        body: JSON.stringify({ rating }),
      });
      await onRefresh?.();
      const { experts: updatedExperts = [] } = await api("/user/experts");
      setExperts(updatedExperts);
      notify("Thanks for rating your Expert session.");
    } catch (error) {
      notify(error.message || "Could not submit your rating.");
    } finally {
      setRatingBusyId(null);
    }
  }

  async function startVideoCall(roomId) {
    callWindowRef.current?.open();
    try {
      sessionRef.current?.cleanup();
      const session = (sessions || []).find((item) => item.id === roomId);
      setSecondsLeft((Number(session?.max_duration_minutes) || 30) * 60);
      setMuted(false);
      setCameraOff(false);
      setActiveCallRoom(roomId);
      setPeerLeftName("");

      sessionRef.current = await createWebRTCSession({
        roomId,
        user,
        role: "USER",
        wantVideo: true,
        onLocalStream: setLocalStream,
        onRemoteStream: setRemoteStream,
        onError: notify,
        onPeerLeft: () => {
          sessionRef.current?.cleanup();
          sessionRef.current = null;
          setLocalStream(null);
          setRemoteStream(null);
          setPeerLeftName(session?.provider?.username || "The expert");
        },
      });
    } catch (err) {
      notify(err.message || "Camera/Mic permission required for video call.");
      setActiveCallRoom(null);
      callWindowRef.current?.close();
    }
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

  const allAppointments = (sessions || []).filter((s) => ["APPOINTMENT", "THURSDAY_CLINIC"].includes(s.session_type));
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

  const selectedSlotObj = availableSlots.find((s) => s.id === selectedSlotId);

  return (
    <div className="usr-section">
      <div className="exp-shell">
        {/* HERO HEADER */}
        <div className="exp-hero">
          <div>
            <div className="exp-badge">
              <Video size={13} strokeWidth={2.2} />
              <span>VIDEO COUNSELING · {sessionCost} {currencyLabel} / 30 MINS</span>
            </div>
            <h1>Expert Connect</h1>
            <p className="exp-hero-sub">
              Confidential 1-on-1 video sessions with certified mental health experts and psychologists.
            </p>
          </div>

          <div className="exp-hero-meta">
            <div className="exp-stat-pill">
              <ShieldCheck size={16} color="#662d64" />
              <span>{upcomingAppointments.length} Upcoming</span>
            </div>
            {!isIndividual && (
              <div className="exp-stat-pill">
                <Wallet size={16} color="#662d64" />
                <span>{balance} ETN</span>
              </div>
            )}
          </div>
        </div>

        {/* ACTIVE 30-MIN WEBRTC VIDEO CALL STUDIO ROOM */}
        {activeCallRoom && !callWindowOpen && (
          <button type="button" className="usr-btn-soft" onClick={() => callWindowRef.current?.open()}>
            Open call in a separate window
          </button>
        )}
        <CallWindow
          ref={callWindowRef}
          title="Eternia Expert Connect call"
          onOpenChange={setCallWindowOpen}
          onBlocked={() => notify("Allow pop-ups to open the call in a separate window. The call will continue here.")}
        >
        {activeCallRoom && (
          <div className="exp-studio-box">
            {peerLeftName && (
              <CallEndedNotice participantName={peerLeftName} onClose={endCall} />
            )}
            <div className="exp-studio-head">
              <span className="exp-timer-badge">
                <span className="exp-live-dot" />
                Live Counseling · {mins}:{secs} remaining
              </span>
              <small style={{ color: "rgba(249, 232, 255, 0.85)" }}>
                End-to-end encrypted WebRTC video room
              </small>
            </div>

            <SessionRecordingConsent
              sessionId={activeAppointment?.id || activeCallRoom}
              active={Boolean(activeCallRoom)}
              isSessionMember
              localStream={localStream}
              remoteStream={remoteStream}
              notify={notify}
            />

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

            <div className="exp-studio-controls">
              <button
                type="button"
                className="usr-btn-soft exp-studio-btn"
                onClick={() => {
                  const track = localStream?.getAudioTracks()[0];
                  if (track) {
                    track.enabled = !track.enabled;
                    setMuted(!track.enabled);
                  }
                }}
              >
                {muted ? <MicOff size={16} /> : <Mic size={16} />}
                <span>{muted ? "Unmute" : "Mute"}</span>
              </button>

              <button
                type="button"
                className="usr-btn-soft exp-studio-btn"
                onClick={() => {
                  const track = localStream?.getVideoTracks()[0];
                  if (track) {
                    track.enabled = !track.enabled;
                    setCameraOff(!track.enabled);
                  }
                }}
              >
                {cameraOff ? <CameraOff size={16} /> : <Camera size={16} />}
                <span>{cameraOff ? "Camera On" : "Camera Off"}</span>
              </button>

              <button
                type="button"
                className="usr-btn-danger exp-studio-btn"
                onClick={endCall}
              >
                <PhoneOff size={16} />
                <span>End Video Call</span>
              </button>
              <button type="button" className="usr-btn-soft exp-studio-btn" onClick={() => raiseComplaint(activeAppointment?.id, notify)}>
                <ShieldCheck size={16} />
                <span>Raise complaint</span>
              </button>
            </div>
          </div>
        )}
        </CallWindow>

        {/* MY APPOINTMENTS */}
        <div className="exp-appt-box">
          <div className="exp-appt-head">
            <h3 className="exp-appt-title">My Appointments</h3>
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
            <div className="exp-appt-grid">
              {visibleAppointments.map((apt) => {
                const isPending = ["PENDING", "PENDING_APPROVAL"].includes(apt.status);
                const variant = getApptCardVariant(apt.status);
                const dt = new Date(apt.scheduled_at);
                const dateLabel = dt.toLocaleDateString([], {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                });
                const timeLabel = dt.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                });

                return (
                  <div key={apt.id} className={`exp-appt-card ${variant.cardClass}`}>
                    <div className="exp-appt-card-top">
                      <div className="exp-appt-provider">
                        <div className="exp-appt-avatar">
                          <Stethoscope size={20} strokeWidth={2} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <strong className="exp-appt-name">
                            {apt.provider?.full_name || apt.provider?.username || "Assigned Counselor"}
                          </strong>
                          <span className="exp-appt-sub">{apt.session_type === "THURSDAY_CLINIC" ? "Free Thursday Clinic" : "1-on-1 Video Counseling"}</span>
                        </div>
                      </div>

                      <span className={`exp-status-badge ${variant.badgeClass}`}>
                        {variant.label}
                      </span>
                    </div>

                    <div className="exp-appt-chips">
                      <span className="exp-appt-chip">
                        <Calendar size={13} />
                        <span>{dateLabel}</span>
                      </span>
                      <span className="exp-appt-chip">
                        <Clock size={13} />
                        <span>{timeLabel} · {apt.max_duration_minutes || 30} min</span>
                      </span>
                    </div>

                    <div className="exp-appt-divider" />

                    <div className="exp-appt-footer">
                      {apptFilter === "UPCOMING" ? (
                        <div className="exp-appt-actions">
                          {!isPending && (
                            <button
                              type="button"
                              className="exp-rejoin-btn"
                              onClick={() => startVideoCall(apt.id)}
                            >
                              <Video size={14} />
                              <span>Join Video Call</span>
                            </button>
                          )}

                          <button
                            type="button"
                            className="usr-btn-soft exp-cancel-btn"
                            disabled={cancellingId === apt.id}
                            onClick={async () => {
                              setCancellingId(apt.id);
                              await cancelUserSession(apt.id, { notify, onCancelled: onRefresh });
                              setCancellingId(null);
                            }}
                          >
                            {cancellingId === apt.id ? "Cancelling..." : "Cancel & refund"}
                          </button>
                        </div>
                      ) : (
                        apt.status === "COMPLETED" && apt.session_type === "APPOINTMENT" ? (
                          apt.expert_rating ? (
                            <span className="exp-appt-sub" style={{ margin: 0 }}>
                              Your rating: {apt.expert_rating}/5
                            </span>
                          ) : (
                            <div className="exp-appt-actions">
                              <label style={{ display: "inline-flex", alignItems: "center", gap: 7, color: "#60576d", fontSize: ".82rem" }}>
                                Rate this session
                                <select
                                  value={ratingDrafts[apt.id] || ""}
                                  onChange={(event) => setRatingDrafts((current) => ({ ...current, [apt.id]: event.target.value }))}
                                  aria-label="Rate your Expert session from one to five stars"
                                >
                                  <option value="">Stars</option>
                                  {[5, 4, 3, 2, 1].map((stars) => <option key={stars} value={stars}>{stars} / 5</option>)}
                                </select>
                              </label>
                              <button type="button" className="usr-btn-soft" disabled={ratingBusyId === apt.id} onClick={() => submitExpertRating(apt.id)}>
                                {ratingBusyId === apt.id ? "Submitting…" : "Submit rating"}
                              </button>
                            </div>
                          )
                        ) : (
                          <span className="exp-appt-sub" style={{ margin: 0 }}>Session record</span>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* AVAILABLE EXPERTS HEADER + SEARCH */}
        <div className="exp-section-head">
          <h3>Available Experts ({filteredExperts.length})</h3>
          <div className="exp-search-wrap">
            <Search size={15} className="exp-search-icon" />
            <input
              type="text"
              className="exp-search-input"
              placeholder="Search experts or specialty..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* SPECIALTY FILTER CHIPS */}
        {/* <div className="exp-chip-strip">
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
        </div> */}

        {/* 3-COLUMN EDITORIAL CARE CARDS */}
        {filteredExperts.length === 0 ? (
          <div className="exp-appt-box" style={{ textAlign: "center", color: "#60576d" }}>
            No experts match your current filter.
          </div>
        ) : (
          <div className="exp-cards-grid">
            {filteredExperts.map((exp, idx) => {
              const avatarBg = AVATAR_GRADIENTS[idx % AVATAR_GRADIENTS.length];
              const accentBg = CARD_ACCENTS[idx % CARD_ACCENTS.length];
              const hasRating = typeof exp.rating === "number" && !Number.isNaN(exp.rating);

              return (
                <div
                  key={exp.id}
                  className="exp-care-card"
                  style={{ "--exp-accent": accentBg }}
                >
                  <div>
                    <div className="exp-card-top">
                      <div className="exp-avatar-square" style={{ background: avatarBg, overflow: "hidden" }}>
                        {exp.profile_photo_url ? <img src={exp.profile_photo_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <UserRound size={22} strokeWidth={2.1} />}
                      </div>
                      <span className="exp-avail-pill">
                        <span className="exp-avail-dot" />
                        {exp.availability_label || "View available slots"}
                      </span>
                    </div>

                    <h4 className="exp-name">{exp.full_name || exp.username}</h4>
                    <p className="exp-role">
                      {exp.specialty || "Mental Health Professional"}
                    </p>

                    <div className="exp-meta-row">
                      {hasRating && (
                        <>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", color: "#b45309" }}>
                            <Star size={13} fill="#f59e0b" color="#f59e0b" />
                            {Number(exp.rating).toFixed(1)}
                          </span>
                          <span style={{ opacity: 0.45 }}>·</span>
                        </>
                      )}
                      <span style={{ fontWeight: 600, color: "#514b61" }}>
                        {Number(exp.experience_years) || 0} years experience
                      </span>
                      <span style={{ opacity: 0.45 }}>·</span>
                      <span style={{ fontWeight: 600, color: "#514b61" }}>
                        {hasRating ? `${Number(exp.rating_count) || 0} ${Number(exp.rating_count) === 1 ? "review" : "reviews"}` : "No ratings yet"}
                      </span>
                    </div>
                    {Array.isArray(exp.skills) && exp.skills.length > 0 && (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 10 }}>
                        {exp.skills.slice(0, 5).map((skill) => <span key={skill} style={{ borderRadius: 999, padding: "4px 8px", background: "#f4eff9", color: "#58416f", fontSize: ".7rem" }}>{skill}</span>)}
                      </div>
                    )}
                  </div>

                  <div className="exp-card-footer">
                    <div>
                      <span className="exp-cost-label">Session cost</span>
                      <span className="exp-cost-val">
                        {sessionCost} {currencyLabel}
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
                        <span>Pick Slot</span>
                        <ArrowRight size={14} strokeWidth={2.2} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* EXPERT PROFILE & TIME SLOT MODAL */}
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
                    style={{ background: AVATAR_GRADIENTS[0], overflow: "hidden" }}
                  >
                    {selectedExpert.profile_photo_url ? <img src={selectedExpert.profile_photo_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <UserRound size={22} strokeWidth={2.1} />}
                  </div>
                  <div>
                    <h3 style={{ margin: 0, color: "#242039", fontSize: "1.18rem", fontWeight: 800 }}>
                      {selectedExpert.full_name || selectedExpert.username}
                    </h3>
                    <small style={{ color: "#60576d", fontSize: "0.84rem" }}>
                      {selectedExpert.specialty || "Mental Health Professional"}
                    </small>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedExpert(null)}
                  aria-label="Close modal"
                  className="exp-modal-close"
                >
                  <X size={16} strokeWidth={2.3} />
                </button>
              </div>

              <div className="exp-modal-bio">
                {selectedExpert.bio ||
                  "Certified wellbeing counselor offering confidential 1-on-1 video guidance for stress, anxiety, academic pressure, and personal growth."}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, margin: "10px 0 16px", color: "#60576d", fontSize: ".82rem" }}>
                <span>{Number(selectedExpert.experience_years) || 0} years experience</span>
                {typeof selectedExpert.rating === "number" && <span>· {selectedExpert.rating.toFixed(1)} / 5 ({selectedExpert.rating_count || 0} reviews)</span>}
                {Array.isArray(selectedExpert.skills) && selectedExpert.skills.map((skill) => <span key={skill} style={{ borderRadius: 999, padding: "4px 8px", background: "#f4eff9", color: "#58416f", fontSize: ".72rem" }}>{skill}</span>)}
              </div>

              <div style={{ marginBottom: "16px" }}>
                <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 800, color: "#242039" }}>
                  Select an Available 30-Minute Time Slot
                </label>

                {loadingSlots ? (
                  <p style={{ fontSize: "0.84rem", color: "#60576d", margin: "10px 0" }}>
                    Loading counselor schedule...
                  </p>
                ) : availableSlots.length === 0 ? (
                  <div className="exp-modal-empty">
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
                          <Calendar size={14} />
                          <span>
                            {new Date(slot.slot_start).toLocaleString([], {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="exp-modal-fee">
                <span>
                  {selectedSlotObj
                    ? `Slot: ${new Date(selectedSlotObj.slot_start).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })} · Mentor Approval Required`
                    : "Session Fee (Requires Mentor Approval)"}
                </span>
                <span style={{ whiteSpace: "nowrap" }}>
                  {sessionCost} {currencyLabel}
                </span>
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
                  style={{
                    flex: 2,
                    width: "auto",
                    background: "linear-gradient(90deg, #662d64 0%, #451a44 100%)",
                  }}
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
    </div>
  );
}
