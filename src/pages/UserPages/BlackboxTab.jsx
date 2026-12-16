import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../../api";
import { createWebRTCSession } from "../../utils/webrtcRoom";

export default function BlackboxTab({ user, sessions = [], onRefresh, notify }) {
  const [requestingCall, setRequestingCall] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [requestSessionId, setRequestSessionId] = useState(null);
  const [inCall, setInCall] = useState(false);
  const [muted, setMuted] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);

  const remoteAudioRef = useRef(null);
  const sessionRef = useRef(null);
  const onRefreshRef = useRef(onRefresh);
  const pendingRequestIdsRef = useRef(new Set());
  const autoJoinSessionIdRef = useRef(null);

  const blackboxSessions = sessions
    .filter((session) => session.session_type === "BLACKBOX" && !session.slot_id)
    .sort(
      (left, right) =>
        new Date(right.created_at || 0).getTime() -
        new Date(left.created_at || 0).getTime()
    );
  const requestSession =
    blackboxSessions.find((session) => session.id === requestSessionId) ||
    blackboxSessions[0] ||
    null;
  const mentorAccepted =
    requestSession?.status === "ACTIVE" && Boolean(requestSession.provider_id);
  const waitingForMentor =
    requestingCall ||
    (requestSessionId && !blackboxSessions.some((s) => s.id === requestSessionId)) ||
    (requestSession?.status === "PENDING" && !requestSession.provider_id);

  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  const connectAudioRoom = useCallback(async (roomId) => {
    setConnecting(true);
    try {
      sessionRef.current?.cleanup();
      sessionRef.current = await createWebRTCSession({
        roomId,
        user,
        role: "USER",
        wantVideo: false,
        onLocalStream: setLocalStream,
        onRemoteStream: setRemoteStream,
        onError: notify,
      });

      setSeconds(0);
      setMuted(false);
      setInCall(true);
    } catch (err) {
      if (notify) {
        notify(err.message || "Microphone permission is required for the BlackBox call.");
      }
    } finally {
      setConnecting(false);
    }
  }, [user, notify]);

  useEffect(() => {
    if (!requestSession) return;

    if (
      requestSession.status === "PENDING" &&
      !requestSession.provider_id
    ) {
      pendingRequestIdsRef.current.add(requestSession.id);
      return;
    }

    if (
      requestSession.status === "ACTIVE" &&
      requestSession.provider_id &&
      pendingRequestIdsRef.current.has(requestSession.id)
    ) {
      pendingRequestIdsRef.current.delete(requestSession.id);
      if (notify) notify("A BlackBox mentor accepted. Connecting your call...");
    }
  }, [requestSession, notify]);

  useEffect(() => {
    if (
      !mentorAccepted ||
      inCall ||
      connecting ||
      autoJoinSessionIdRef.current === requestSession.id
    ) {
      return;
    }

    autoJoinSessionIdRef.current = requestSession.id;
    void connectAudioRoom(requestSession.id);
  }, [mentorAccepted, requestSession?.id, inCall, connecting, connectAudioRoom]);

  useEffect(() => {
    if (!waitingForMentor) return undefined;

    const refreshTimer = setInterval(() => {
      if (onRefreshRef.current) onRefreshRef.current();
    }, 10000);

    return () => clearInterval(refreshTimer);
  }, [waitingForMentor]);

  useEffect(() => {
    if (!inCall) return undefined;

    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [inCall]);

  useEffect(() => {
    if (remoteAudioRef.current && remoteStream) {
      remoteAudioRef.current.srcObject = remoteStream;
      remoteAudioRef.current.play().catch((err) => {
        console.warn("Audio autoplay blocked:", err);
      });
    }
  }, [remoteStream]);

  async function startCallRequest() {
    setRequestingCall(true);
    try {
      const res = await api("/user/blackbox/voice", { method: "POST" });
      setRequestSessionId(res.session?.id || null);
      if (onRefreshRef.current) await onRefreshRef.current();
      if (notify) notify(res.message || "Your call request has been sent to BlackBox mentors.");
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setRequestingCall(false);
    }
  }

  function hangUp() {
    sessionRef.current?.cleanup();
    sessionRef.current = null;
    setLocalStream(null);
    setRemoteStream(null);
    setInCall(false);
    setMuted(false);
  }

  function toggleMute() {
    const track = localStream?.getAudioTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setMuted(!track.enabled);
    }
  }

  function handleCallAction() {
    if (mentorAccepted && requestSession) {
      void connectAudioRoom(requestSession.id);
      return;
    }

    void startCallRequest();
  }

  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  const voiceState = inCall
    ? "live"
    : waitingForMentor
    ? "waiting"
    : connecting
    ? "connecting"
    : "idle";
  const stateLabel = inCall
    ? "In a private call"
    : waitingForMentor
    ? "Finding an available mentor"
    : connecting
    ? "Connecting your call"
    : "Ready to connect";
  const description = inCall
    ? "Your private, audio-only BlackBox conversation is live."
    : waitingForMentor
    ? "Your request has been sent to BlackBox mentors. We’ll connect you as soon as one accepts."
    : connecting
    ? "Your mentor accepted. Please allow microphone access to join the call."
    : "Connect with the first available BlackBox mentor for a private audio conversation.";

  return (
    <div className="usr-section">
      <style>{`
        .bb-call-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 1rem;
        }
        .bb-call-title {
          margin: 2px 0;
          color: #160c28;
          font-size: clamp(1.55rem, 4.2vw, 1.9rem);
        }
        .bb-call-stage {
          min-height: 500px;
          padding: 32px 24px 28px;
          border: 1px solid #e3d6f7;
          border-radius: 28px;
          background: radial-gradient(circle at 50% 35%, #ffffff 0%, #f6f1ff 68%, #ede3ff 100%);
          box-shadow: 0 20px 50px rgba(36, 7, 77, 0.08);
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          position: relative;
        }
        .bb-call-visual {
          width: min(62vw, 260px);
          aspect-ratio: 1;
          display: grid;
          place-items: center;
          position: relative;
          margin: 0.5rem auto 1.4rem;
          isolation: isolate;
        }
        .bb-call-orb {
          width: 56%;
          aspect-ratio: 1;
          position: relative;
          border-radius: 50%;
          background: radial-gradient(circle at 34% 28%, #ffffff 0%, #f3edff 9%, #c4b5fd 30%, #8b5cf6 54%, #5b21b6 78%, #2e1065 100%);
          box-shadow: 0 0 32px rgba(124, 58, 237, .28), 0 0 72px rgba(91, 33, 182, .16), inset -15px -18px 30px rgba(46, 16, 101, .24), inset 10px 12px 24px rgba(255,255,255,.72);
          animation: bb-orb-float 5s ease-in-out infinite;
          transition: transform .35s ease, filter .35s ease;
        }
        .bb-call-orb::before,
        .bb-call-orb::after {
          content: "";
          position: absolute;
          inset: -17%;
          border: 1.5px solid rgba(124, 58, 237, .28);
          border-radius: 50%;
          transform: rotateX(68deg) rotateZ(-22deg);
          animation: bb-orb-ring 9s linear infinite;
        }
        .bb-call-orb::after {
          inset: -29%;
          border-color: rgba(91, 33, 182, .18);
          transform: rotateX(68deg) rotateZ(38deg);
          animation-duration: 13s;
          animation-direction: reverse;
        }
        .bb-call-orb-core {
          position: absolute;
          inset: 19%;
          border-radius: 50%;
          background: radial-gradient(circle at 35% 30%, rgba(255,255,255,.92), rgba(221,214,254,.34) 38%, rgba(124,58,237,.08) 72%);
          filter: blur(2px);
        }
        .bb-call-ripple {
          position: absolute;
          inset: 5%;
          border: 1.5px solid rgba(124, 58, 237, .2);
          border-radius: 50%;
          animation: bb-ripple 3.2s ease-out infinite;
        }
        .bb-call-ripple:nth-child(2) { animation-delay: 1.6s; }
        .bb-call-visual.waiting .bb-call-orb,
        .bb-call-visual.connecting .bb-call-orb { animation-duration: 1.8s; filter: brightness(1.05) saturate(1.18); }
        .bb-call-visual.live .bb-call-orb { animation-duration: 1.1s; transform: scale(1.11); filter: brightness(1.1) saturate(1.24); }
        .bb-call-visual.waiting .bb-call-ripple,
        .bb-call-visual.connecting .bb-call-ripple,
        .bb-call-visual.live .bb-call-ripple { animation-duration: 1.5s; }
        @keyframes bb-orb-float { 0%,100% { translate: 0 0; } 50% { translate: 0 -9px; } }
        @keyframes bb-orb-ring { to { rotate: 360deg; } }
        @keyframes bb-ripple { 0% { transform: scale(.72); opacity: .68; } 100% { transform: scale(1.45); opacity: 0; } }
        .bb-call-status {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 10px;
          padding: 5px 14px;
          border-radius: 999px;
          background: #f3f4f6;
          color: #4b5563;
          font-size: 0.82rem;
          font-weight: 700;
        }
        .bb-call-status.is-active { background: #ede9fe; color: #5b21b6; }
        .bb-call-status-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #9ca3af;
        }
        .bb-call-status.is-active .bb-call-status-dot { background: #7c3aed; }
        .bb-call-description {
          max-width: 430px;
          margin: 0 auto 22px;
          color: #5b4d75;
          font-size: 0.94rem;
          line-height: 1.5;
        }
        .bb-call-timer {
          margin: 0 0 16px;
          padding: 7px 14px;
          border: 1px solid #e3d6f7;
          border-radius: 999px;
          background: #ffffff;
          color: #24074d;
          font-size: 0.82rem;
          font-weight: 700;
          letter-spacing: 0.04em;
        }
        .bb-call-actions {
          display: flex;
          justify-content: center;
          gap: 10px;
          flex-wrap: wrap;
          width: 100%;
        }
        .bb-call-action {
          min-width: 190px;
          padding: 14px 34px;
          border: 0;
          border-radius: 999px;
          background: linear-gradient(135deg, #24074d 0%, #5b21b6 100%);
          box-shadow: 0 12px 28px rgba(91, 33, 182, 0.28);
          color: #ffffff;
          font-size: 0.95rem;
          font-weight: 700;
          cursor: pointer;
        }
        .bb-call-action:disabled {
          cursor: not-allowed;
          opacity: 0.6;
        }
        .bb-call-controls {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }
        .bb-call-control {
          padding: 12px 20px;
          border: 1px solid #dfd3f5;
          border-radius: 999px;
          background: #ffffff;
          color: #24074d;
          font-size: 0.86rem;
          font-weight: 700;
          cursor: pointer;
        }
        .bb-call-control.end {
          border-color: #fecaca;
          background: #dc2626;
          color: #ffffff;
        }
        .bb-call-note {
          margin: 18px 0 0;
          color: #6b5e82;
          font-size: 0.82rem;
        }
        @media (max-width: 600px) {
          .bb-call-stage { min-height: 460px; padding: 22px 16px; border-radius: 20px; }
          .bb-call-stage h2 { font-size: 1.45rem !important; }
          .bb-call-stage button { width: 100%; max-width: 280px; }
        }
      `}</style>

      <audio ref={remoteAudioRef} autoPlay playsInline />

      <header className="bb-call-header">
        <div>
          <div className="usr-kicker">PRIVATE MENTOR SUPPORT</div>
          <h1 className="bb-call-title">BlackBox</h1>
        </div>
      </header>

      <section className="bb-call-stage" aria-live="polite">
        <div className={`bb-call-visual ${voiceState}`} aria-hidden="true">
          <div className="bb-call-ripple" />
          <div className="bb-call-ripple" />
          <div className="bb-call-orb">
            <div className="bb-call-orb-core" />
          </div>
        </div>

        <h2 style={{ margin: "0 0 6px", fontSize: "1.75rem", color: "#160c28" }}>
          A space to talk.
        </h2>
        <div className={`bb-call-status${inCall || waitingForMentor || connecting ? " is-active" : ""}`}>
          <span className="bb-call-status-dot" />
          <span>{stateLabel}</span>
        </div>
          <p className="bb-call-description">{description}</p>

          {inCall ? (
            <>
              <div className="bb-call-timer">CALL IN PROGRESS · {mins}:{secs}</div>
              <div className="bb-call-actions">
                <div className="bb-call-controls">
                <button type="button" className="bb-call-control" onClick={toggleMute}>
                  {muted ? "Unmute microphone" : "Mute microphone"}
                </button>
                <button type="button" className="bb-call-control end" onClick={hangUp}>
                  End call
                </button>
                </div>
              </div>
            </>
          ) : (
            <div className="bb-call-actions">
              <button
                type="button"
                className="bb-call-action"
                disabled={Boolean(waitingForMentor) || requestingCall || connecting}
                onClick={handleCallAction}
              >
                {requestingCall
                  ? "Sending request..."
                  : waitingForMentor
                  ? "Request sent"
                  : connecting
                  ? "Connecting..."
                  : "Speak to a mentor"}
              </button>
            </div>
          )}

          {!inCall && <p className="bb-call-note">Your call is audio-only and may last up to 30 minutes.</p>}
      </section>
    </div>
  );
}
