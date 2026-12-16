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
  const heading = inCall
    ? "You’re connected"
    : waitingForMentor
    ? "Finding your mentor"
    : connecting
    ? "Connecting your call"
    : "A space to talk";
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
        .bb-call-page {
          min-height: 580px;
          display: grid;
          place-items: center;
          padding: 32px 16px;
        }
        .bb-call-card {
          width: min(100%, 720px);
          box-sizing: border-box;
          padding: 48px 30px;
          border: 1px solid #e8def6;
          border-radius: 30px;
          background:
            radial-gradient(circle at 50% 0%, rgba(196, 181, 253, 0.3), transparent 42%),
            #ffffff;
          box-shadow: 0 24px 70px rgba(45, 16, 84, 0.1);
          text-align: center;
        }
        .bb-call-orb {
          width: 142px;
          height: 142px;
          display: grid;
          place-items: center;
          margin: 0 auto 28px;
          border-radius: 50%;
          background: linear-gradient(145deg, #5b21b6, #24074d);
          box-shadow: 0 0 0 12px rgba(124, 58, 237, 0.08), 0 18px 38px rgba(36, 7, 77, 0.26);
          color: #ffffff;
          font-size: 3rem;
          transition: transform 0.3s ease, box-shadow 0.3s ease;
        }
        .bb-call-orb.is-waiting {
          animation: bbCallPulse 1.8s ease-in-out infinite;
        }
        .bb-call-orb.is-live {
          box-shadow: 0 0 0 12px rgba(16, 185, 129, 0.12), 0 18px 38px rgba(36, 7, 77, 0.26);
        }
        @keyframes bbCallPulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.045); }
        }
        .bb-call-kicker {
          margin-bottom: 10px;
          color: #6d28d9;
          font-size: 0.72rem;
          font-weight: 800;
          letter-spacing: 0.12em;
          text-transform: uppercase;
        }
        .bb-call-title {
          margin: 0;
          color: #160c28;
          font-size: clamp(1.8rem, 5vw, 2.45rem);
          font-weight: 800;
          letter-spacing: -0.035em;
        }
        .bb-call-description {
          max-width: 470px;
          margin: 12px auto 24px;
          color: #6b5e82;
          font-size: 0.98rem;
          line-height: 1.65;
        }
        .bb-call-action {
          min-width: 190px;
          padding: 14px 30px;
          border: 0;
          border-radius: 999px;
          background: linear-gradient(135deg, #5b21b6, #24074d);
          box-shadow: 0 10px 24px rgba(91, 33, 182, 0.25);
          color: #ffffff;
          font-size: 0.98rem;
          font-weight: 800;
          cursor: pointer;
        }
        .bb-call-action:disabled {
          cursor: wait;
          opacity: 0.68;
        }
        .bb-call-controls {
          display: flex;
          justify-content: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .bb-call-control {
          padding: 11px 20px;
          border: 1px solid #ded2f0;
          border-radius: 999px;
          background: #f7f3fc;
          color: #351260;
          font-size: 0.9rem;
          font-weight: 750;
          cursor: pointer;
        }
        .bb-call-control.end {
          border-color: #fecaca;
          background: #fff1f2;
          color: #b91c1c;
        }
        .bb-call-timer {
          margin: -10px 0 20px;
          color: #15803d;
          font-size: 0.86rem;
          font-weight: 800;
          letter-spacing: 0.08em;
        }
        .bb-call-note {
          margin: 20px 0 0;
          color: #9185a5;
          font-size: 0.76rem;
        }
        @media (max-width: 600px) {
          .bb-call-card { padding: 38px 20px; border-radius: 24px; }
          .bb-call-orb { width: 120px; height: 120px; font-size: 2.6rem; }
        }
      `}</style>

      <audio ref={remoteAudioRef} autoPlay playsInline />

      <main className="bb-call-page">
        <section className="bb-call-card" aria-live="polite">
          <div
            className={`bb-call-orb${waitingForMentor ? " is-waiting" : ""}${inCall ? " is-live" : ""}`}
            aria-hidden="true"
          >
            🎙️
          </div>
          <div className="bb-call-kicker">Private · Audio only</div>
          <h1 className="bb-call-title">{heading}</h1>
          <p className="bb-call-description">{description}</p>

          {inCall ? (
            <>
              <div className="bb-call-timer">CALL IN PROGRESS · {mins}:{secs}</div>
              <div className="bb-call-controls">
                <button type="button" className="bb-call-control" onClick={toggleMute}>
                  {muted ? "Unmute microphone" : "Mute microphone"}
                </button>
                <button type="button" className="bb-call-control end" onClick={hangUp}>
                  End call
                </button>
              </div>
            </>
          ) : (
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
                : "Join call"}
            </button>
          )}

          {!inCall && <p className="bb-call-note">Your call is audio-only and may last up to 30 minutes.</p>}
        </section>
      </main>
    </div>
  );
}
