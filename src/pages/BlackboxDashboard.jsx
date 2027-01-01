import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import ProfileMenu from "../components/ProfileMenu";
import CallWindow from "../components/CallWindow";
import CallEndedNotice from "../components/CallEndedNotice";
import SessionRecordingConsent from "../components/SessionRecordingConsent";
import { api } from "../api";
import { raiseComplaint } from "../utils/raiseComplaint";
import { createWebRTCSession } from "../utils/webrtcRoom";
import "../style/UserDashboard.css";
import eterniaLogo from "../assets/logo.png";

export default function BlackboxDashboard() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [clockNow, setClockNow] = useState(0);
  const [bundleOffers, setBundleOffers] = useState([]);
  const [bundleOfferTimes, setBundleOfferTimes] = useState({});
  const [acceptingBundleId, setAcceptingBundleId] = useState("");
  const [acceptingSessionId, setAcceptingSessionId] = useState(null);
  const [activeCallDuration, setActiveCallDuration] = useState(20);

  const [activeRoom, setActiveRoom] = useState(null);
  const [peerLeftName, setPeerLeftName] = useState("");
  const [callWindowOpen, setCallWindowOpen] = useState(false);
  const [activePeerLabel, setActivePeerLabel] = useState("");
  const [muted, setMuted] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [toast, setToast] = useState("");

  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);

  const remoteAudioRef = useRef(null);
  const sessionRef = useRef(null);
  const callWindowRef = useRef(null);
  const seenIncomingRequestIdsRef = useRef(new Set());
  const seenBundleOfferIdsRef = useRef(new Set());
  const autoCompletedCallRef = useRef(null);

  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  }, []);

  const loadDashboard = useCallback(async (silent = false) => {
    try {
      const [res, offersResponse] = await Promise.all([
        api("/blackbox/dashboard"),
        api("/blackbox/session-bundles/offers"),
      ]);
      const nextSessions = res.sessions || [];
      const nextOffers = offersResponse.offers || [];
      const incomingRequests = nextSessions.filter(
        (session) =>
          session.status === "PENDING" &&
          (!session.provider_id || session.provider_id === user?.id) &&
          !session.slot_id
      );
      if (silent) {
        const newRequests = incomingRequests.filter(
          (session) => !seenIncomingRequestIdsRef.current.has(session.id)
        );
        const newBundleOffers = nextOffers.filter(
          (offer) => !seenBundleOfferIdsRef.current.has(offer.id)
        );
        if (newRequests.length > 0) {
          notify(
            newRequests.length === 1
              ? "New instant BlackBox call request."
              : `${newRequests.length} new instant BlackBox call requests.`
          );
        }
        if (newBundleOffers.length > 0) {
          notify(
            newBundleOffers.length === 1
              ? "New BlackBox bundle request. Choose a time to accept it."
              : `${newBundleOffers.length} new BlackBox bundle requests are waiting.`
          );
        }
      }
      incomingRequests.forEach((session) =>
        seenIncomingRequestIdsRef.current.add(session.id)
      );
      nextOffers.forEach((offer) => seenBundleOfferIdsRef.current.add(offer.id));
      setSessions(nextSessions);
      setClockNow(Date.now());
      setBundleOffers(nextOffers);
      return nextSessions;
    } catch (err) {
      if (!silent) notify(err.message);
      return [];
    }
  }, [notify, user?.id]);

  function hangUp() {
    callWindowRef.current?.close();
    sessionRef.current?.cleanup();
    sessionRef.current = null;
    setLocalStream(null);
    setRemoteStream(null);
    setActiveRoom(null);
    setActivePeerLabel("");
    setPeerLeftName("");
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
    if (!activeRoom || peerLeftName) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [activeRoom, peerLeftName]);

  useEffect(() => {
    if (!activeRoom || peerLeftName || seconds < activeCallDuration * 60 || autoCompletedCallRef.current === activeRoom) return;
    autoCompletedCallRef.current = activeRoom;
    notify("BlackBox session time is complete.");
    void markSessionComplete(activeRoom);
  }, [activeRoom, activeCallDuration, peerLeftName, seconds]);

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

  async function acceptBundleOffer(offer) {
    const scheduledAt = bundleOfferTimes[offer.id];
    if (!scheduledAt || Number.isNaN(new Date(scheduledAt).getTime())) {
      notify("Choose a date and time for this session.");
      return;
    }
    setAcceptingBundleId(offer.id);
    try {
      const result = await api(`/blackbox/session-bundles/offers/${offer.id}/accept`, {
        method: "POST",
        body: JSON.stringify({ scheduledAt: new Date(scheduledAt).toISOString() }),
      });
      notify(result.message || "Session accepted and scheduled.");
      setBundleOfferTimes((current) => {
        const next = { ...current };
        delete next[offer.id];
        return next;
      });
      await loadDashboard();
    } catch (err) {
      notify(err.message);
      await loadDashboard(true);
    } finally {
      setAcceptingBundleId("");
    }
  }

  async function startScheduledBundleSession(session) {
    setAcceptingSessionId(session.id);
    try {
      await api(`/blackbox/sessions/${session.id}/start`, { method: "PATCH" });
      const refreshedSessions = await loadDashboard();
      const activeSession = refreshedSessions.find((item) => item.id === session.id) || session;
      await joinVoiceRoom(activeSession);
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
    const session = sessions.find((item) => item.id === sessionId);
    const isBundleSession = String(session?.notes || "").startsWith("Accepted from session bundle");
    if (!window.confirm(isBundleSession
      ? "Return this bundle session to the provider request pool?"
      : "End this BlackBox session? If you end it during the configured early-end refund window, the user receives a full refund. After that window, no refund is due.")) return;
    try {
      const result = await api(`/blackbox/sessions/${sessionId}/cancel`, {
        method: "POST",
        body: JSON.stringify({ reason: "Cancelled by BlackBox mentor" }),
      });
      if (activeRoom === sessionId) hangUp();
      await loadDashboard();
      notify(result.message || (isBundleSession
        ? "Bundle session returned to the provider request pool."
        : "Session cancelled. Refund pending admin review."));
    } catch (err) {
      notify(err.message);
    }
  }

  async function joinVoiceRoom(session) {
    const roomId = session.id;
    callWindowRef.current?.open();
    setPeerLeftName("");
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
        onPeerLeft: () => {
          sessionRef.current?.cleanup();
          sessionRef.current = null;
          setLocalStream(null);
          setRemoteStream(null);
          setPeerLeftName(session.student?.username ? `@${session.student.username}` : session.caller_label || "The caller");
        },
      });

      setSeconds(0);
      setActiveCallDuration(Number(session.max_duration_minutes) || 20);
      autoCompletedCallRef.current = null;
      setMuted(false);
      setActivePeerLabel(
        session.student?.username ? `@${session.student.username}` : session.caller_label || "Student"
      );
      setActiveRoom(roomId);
    } catch (err) {
      notify(err.message || "Microphone permission required for audio call.");
      callWindowRef.current?.close();
    }
  }

  const incomingRequests = sessions.filter(
    (s) => s.status === "PENDING" && !s.provider_id && !s.slot_id
  );
  const scheduledBundleSessions = sessions.filter(
    (s) =>
      s.status === "PENDING" &&
      s.provider_id === user?.id &&
      String(s.notes || "").startsWith("Accepted from session bundle")
  );
  const assignedCalls = sessions.filter(
    (s) =>
      s.status === "ACTIVE" &&
      s.provider_id === user?.id &&
      !s.slot_id
  );
  const mentorSessions = sessions
    .filter((session) => session.provider_id === user?.id && !session.slot_id)
    .sort((a, b) => new Date(b.started_at || b.created_at) - new Date(a.started_at || a.created_at));
  const todaySessionCount = mentorSessions.filter((session) =>
    new Date(session.started_at || session.created_at).toDateString() === new Date().toDateString()
  ).length;

  const blackboxSecondsLeft = Math.max(0, activeCallDuration * 60 - seconds);
  const callMins = String(Math.floor(blackboxSecondsLeft / 60)).padStart(2, "0");
  const callSecs = String(blackboxSecondsLeft % 60).padStart(2, "0");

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
          display: block;
          width: auto;
          height: 38px;
          max-width: 140px;
          object-fit: contain;
          flex-shrink: 0;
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
        .bbx-stat-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
        .bbx-request-queue { order: 1; }
        .bbx-stat-grid { order: 2; }
        .bbx-audio-element { order: 3; }
        .bbx-active-call { order: 4; }
        .bbx-session-history { order: 5; }
        .bbx-assigned-calls { order: 6; }
        .bbx-stat-card { min-width: 0; padding: 16px 18px; border: 1px solid #e8def6; border-radius: 18px; background: #fff; box-shadow: 0 8px 22px rgba(45, 16, 84, .035); }
        .bbx-stat-label { color: #746486; font-size: .74rem; font-weight: 750; letter-spacing: .04em; }
        .bbx-stat-value { color: #24074d; font-size: 1.55rem; font-weight: 850; margin-top: 5px; line-height: 1.1; }
        .bbx-stat-note { color: #8b7ca6; font-size: .73rem; margin-top: 5px; }
        .bbx-table-wrap { overflow-x: auto; }
        .bbx-session-table { width: 100%; border-collapse: collapse; text-align: left; }
        .bbx-session-table th { padding: 10px 12px; color: #817392; font-size: .68rem; letter-spacing: .06em; text-transform: uppercase; border-bottom: 1px solid #eee6f8; }
        .bbx-session-table td { padding: 13px 12px; color: #342448; font-size: .82rem; border-bottom: 1px solid #f2edf8; }
        .bbx-session-table tr:last-child td { border-bottom: 0; }
        .bbx-session-status { display: inline-block; padding: 4px 9px; border-radius: 999px; background: #f2ebfc; color: #5b21b6; font-size: .68rem; font-weight: 750; }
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
          .bbx-stat-grid { grid-template-columns: 1fr 1fr; }
        }
        @media (max-width: 600px) {
          .bbx-stat-grid { grid-template-columns: 1fr; }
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
          <img src={eterniaLogo} alt="Eternia" className="bbx-brand" />
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {user?.publicId && <span className="bbx-id-chip">{user.publicId}</span>}
            <ProfileMenu />
          </div>
        </header>
      </div>

      {toast && <div className="usr-toast">{toast}</div>}

      <main className="bbx-container">
        <div>
          <div className="bbx-kicker">BLACKBOX MENTOR CALL DESK</div>
          <h1 className="bbx-title">Welcome, {user?.fullName || user?.username}</h1>
          <p className="bbx-sub">
            Accept an incoming request to connect with a user. The first mentor to accept gets the call.
          </p>
        </div>

        <section className="bbx-stat-grid" aria-label="BlackBox session overview">
          <article className="bbx-stat-card">
            <div className="bbx-stat-label">TOTAL SESSIONS</div>
            <div className="bbx-stat-value">{mentorSessions.length}</div>
            <div className="bbx-stat-note">Calls assigned to you</div>
          </article>
          <article className="bbx-stat-card">
            <div className="bbx-stat-label">TODAY</div>
            <div className="bbx-stat-value">{todaySessionCount}</div>
            <div className="bbx-stat-note">Sessions started today</div>
          </article>
          <article className="bbx-stat-card">
            <div className="bbx-stat-label">ACTIVE CALLS</div>
            <div className="bbx-stat-value">{assignedCalls.length}</div>
            <div className="bbx-stat-note">Accepted or live now</div>
          </article>
        </section>

        <audio className="bbx-audio-element" ref={remoteAudioRef} autoPlay playsInline />

        {/* LIVE AUDIO ROOM BANNER */}
        {activeRoom && !callWindowOpen && (
          <button type="button" className="bbx-btn-soft" onClick={() => callWindowRef.current?.open()}>
            Open call in a separate window
          </button>
        )}
        <CallWindow
          ref={callWindowRef}
          title="Eternia BlackRoom call"
          onOpenChange={setCallWindowOpen}
          onBlocked={() => notify("Allow pop-ups to open the call in a separate window. The call will continue here.")}
        >
        {activeRoom && (
          <div className="bbx-active-call">
            {peerLeftName && (
              <CallEndedNotice participantName={peerLeftName} onClose={hangUp} />
            )}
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
              ● AUDIO-ONLY CALL LIVE · {callMins}:{callSecs} LEFT
            </span>
            <h3 style={{ margin: 0, fontSize: "1.18rem", fontWeight: 800 }}>
              Connected with {activePeerLabel} (Camera Disabled)
            </h3>
            <SessionRecordingConsent
              sessionId={activeRoom}
              active={Boolean(activeRoom)}
              isSessionMember={false}
              localStream={localStream}
              remoteStream={remoteStream}
              notify={notify}
            />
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
              <button type="button" className="bbx-btn-soft" onClick={() => raiseComplaint(activeRoom, notify)}>
                Raise complaint
              </button>
              <button type="button" className="bbx-btn-danger" onClick={() => cancelBlackboxSession(activeRoom)}>
                End Audio Call &amp; check refund
              </button>
            </div>
          </div>
        )}
        </CallWindow>

        <section className="bbx-card bbx-session-history">
          <div className="bbx-queue-heading">
            <div>
              <div className="bbx-kicker">SESSION HISTORY</div>
              <h2 className="bbx-section-title">Session time table</h2>
            </div>
            <span className="bbx-queue-count">{mentorSessions.length}</span>
          </div>
          {mentorSessions.length === 0 ? (
            <p className="bbx-muted-copy">Accepted calls will appear here with their date, time, and duration.</p>
          ) : (
            <div className="bbx-table-wrap">
              <table className="bbx-session-table">
                <thead><tr><th>Student</th><th>Date</th><th>Session time</th><th>Duration</th><th>Status</th></tr></thead>
                <tbody>
                  {mentorSessions.slice(0, 12).map((session) => {
                    const stamp = new Date(session.scheduled_at || session.started_at || session.created_at);
                    const duration = session.duration_minutes != null ? `${session.duration_minutes} min` : session.status === "ACTIVE" ? "In progress" : "—";
                    return <tr key={session.id}>
                      <td>{session.student?.username ? `@${session.student.username}` : session.caller_label}</td>
                      <td>{stamp.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" })}</td>
                      <td>{stamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</td>
                      <td>{duration}</td>
                      <td><span className="bbx-session-status">{session.status}</span></td>
                    </tr>;
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="bbx-card bbx-request-queue">
          <div className="bbx-queue-heading">
            <div>
              <div className="bbx-kicker">BUNDLE REQUESTS</div>
              <h2 className="bbx-section-title">BlackBox sessions available</h2>
            </div>
            <span className="bbx-queue-count">{bundleOffers.length}</span>
          </div>
          <p className="bbx-muted-copy">Accept a request and choose a future call time. The first eligible mentor to accept claims each session.</p>
          {bundleOffers.length === 0 ? (
            <p className="bbx-muted-copy">No BlackBox bundle requests are waiting.</p>
          ) : (
            <div className="bbx-request-list">
              {bundleOffers.map((offer) => (
                <form key={offer.id} className="bbx-request-row" onSubmit={(event) => { event.preventDefault(); acceptBundleOffer(offer); }}>
                  <div className="bbx-request-details">
                    <strong>{offer.user?.username ? `@${offer.user.username}` : offer.user?.public_id || "Student"}</strong>
                    <span>Bundle request · {new Date(offer.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className="bbx-row-actions">
                    <input type="datetime-local" value={bundleOfferTimes[offer.id] || ""} onChange={(event) => setBundleOfferTimes((current) => ({ ...current, [offer.id]: event.target.value }))} required aria-label="Choose the BlackBox session time" />
                    <button type="submit" className="bbx-btn-primary" disabled={Boolean(acceptingBundleId)}>
                      {acceptingBundleId === offer.id ? "Accepting…" : "Accept & schedule"}
                    </button>
                  </div>
                </form>
              ))}
            </div>
          )}
        </section>

        <section className="bbx-card bbx-assigned-calls">
          <div className="bbx-queue-heading">
            <div>
              <div className="bbx-kicker">SCHEDULED BUNDLE SESSIONS</div>
              <h2 className="bbx-section-title">Upcoming calls you accepted</h2>
            </div>
            <span className="bbx-queue-count">{scheduledBundleSessions.length}</span>
          </div>
          {scheduledBundleSessions.length === 0 ? (
            <p className="bbx-muted-copy">Accepted BlackBox bundle sessions will appear here.</p>
          ) : (
            <div className="bbx-request-list">
              {scheduledBundleSessions.map((session) => {
                const canStart = new Date(session.scheduled_at).getTime() <= clockNow;
                return (
                  <article key={session.id} className="bbx-request-row">
                    <div className="bbx-request-details">
                      <strong>{session.student?.username ? `@${session.student.username}` : session.caller_label}</strong>
                      <span>{new Date(session.scheduled_at).toLocaleString()}</span>
                    </div>
                    <button
                      type="button"
                      className="bbx-btn-primary"
                      disabled={!canStart || acceptingSessionId !== null || Boolean(activeRoom)}
                      onClick={() => startScheduledBundleSession(session)}
                    >
                      {canStart ? "Start scheduled call" : "Starts at scheduled time"}
                    </button>
                    <button type="button" className="bbx-btn-soft" onClick={() => cancelBlackboxSession(session.id)}>
                      Return to request pool
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>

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

        <section className="bbx-card bbx-assigned-calls">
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
