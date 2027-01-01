import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../../api";
import CallWindow from "../../components/CallWindow";
import CallEndedNotice from "../../components/CallEndedNotice";
import SessionRecordingConsent from "../../components/SessionRecordingConsent";
import { createWebRTCSession } from "../../utils/webrtcRoom";
import loadRazorpayScript from "../../utils/loadRazorpayScript";
import { cancelUserSession } from "../../utils/cancelSession";
import { raiseComplaint } from "../../utils/raiseComplaint";

function formatBlackboxTime(value) {
  const [hours, minutes] = String(value || "").slice(0, 5).split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return value || "";
  const date = new Date(Date.UTC(2000, 0, 1, hours, minutes));
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  }).format(date);
}

export default function BlackboxTab({ user, sessions = [], onRefresh, notify }) {
  const usesWallet = String(user?.registration_type || "").toUpperCase() === "SPOC";
  const [requestingCall, setRequestingCall] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [referralCode, setReferralCode] = useState("");
  const [appliedCode, setAppliedCode] = useState("");
  const [quoteError, setQuoteError] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [pendingCheckout, setPendingCheckout] = useState(null);
  const [pendingPaymentResponse, setPendingPaymentResponse] = useState(null);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [requestSessionId, setRequestSessionId] = useState(null);
  const [cancellingSession, setCancellingSession] = useState(false);
  const [inCall, setInCall] = useState(false);
  const [peerLeftName, setPeerLeftName] = useState("");
  const [callWindowOpen, setCallWindowOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);

  const remoteAudioRef = useRef(null);
  const sessionRef = useRef(null);
  const callWindowRef = useRef(null);
  const onRefreshRef = useRef(onRefresh);
  const pendingRequestIdsRef = useRef(new Set());
  const autoJoinSessionIdRef = useRef(null);

  useEffect(() => () => {
    sessionRef.current?.cleanup();
    sessionRef.current = null;
    callWindowRef.current?.close();
  }, []);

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
    requestSession?.status === "PENDING";

  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  const loadQuote = useCallback(async (code = "") => {
    setQuoteLoading(true);
    setQuoteError("");
    try {
      const res = await api("/user/blackbox/quote", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
      setQuote(res.quote);
      setAppliedCode(res.code || "");
    } catch (err) {
      setQuote(null);
      setAppliedCode("");
      setQuoteError(err.message || "Could not load the BlackRoom price.");
    } finally {
      setQuoteLoading(false);
    }
  }, []);

  const connectAudioRoom = useCallback(async (roomId) => {
    setConnecting(true);
    setPeerLeftName("");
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
        onPeerLeft: () => {
          sessionRef.current?.cleanup();
          sessionRef.current = null;
          setLocalStream(null);
          setRemoteStream(null);
          setPeerLeftName("Your BlackRoom mentor");
        },
      });

      setSeconds(0);
      setMuted(false);
      setInCall(true);
    } catch (err) {
      if (notify) {
        notify(err.message || "Microphone permission is required for the BlackRoom call.");
      }
      callWindowRef.current?.close();
    } finally {
      setConnecting(false);
    }
  }, [user, notify]);

  useEffect(() => {
    if (!requestSession) return;

    if (requestSession.status === "PENDING") {
      pendingRequestIdsRef.current.add(requestSession.id);
      return;
    }

    if (
      requestSession.status === "ACTIVE" &&
      requestSession.provider_id &&
      pendingRequestIdsRef.current.has(requestSession.id)
    ) {
      pendingRequestIdsRef.current.delete(requestSession.id);
      if (notify) notify("A BlackRoom mentor accepted. Connecting your call...");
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
    if (!inCall || peerLeftName) return undefined;

    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [inCall, peerLeftName]);

  const callLimitSeconds = (Number(requestSession?.max_duration_minutes) || 20) * 60;
  useEffect(() => {
    if (!inCall || peerLeftName || seconds < callLimitSeconds) return;
    hangUp();
    notify?.("Your BlackRoom session time is complete.");
  }, [inCall, peerLeftName, seconds, callLimitSeconds, notify]);

  useEffect(() => {
    if (remoteAudioRef.current && remoteStream) {
      remoteAudioRef.current.srcObject = remoteStream;
      remoteAudioRef.current.play().catch((err) => {
        console.warn("Audio autoplay blocked:", err);
      });
    }
  }, [remoteStream]);

  async function verifyRazorpayPayment(response) {
    setVerifyingPayment(true);
    setPaymentMessage("Verifying your Razorpay payment...");
    try {
      const res = await api("/user/blackbox/payment/verify", {
        method: "POST",
        body: JSON.stringify(response),
      });
      if (res.session) {
        setRequestSessionId(res.session.id);
        setPendingPaymentResponse(null);
        setPendingCheckout(null);
        setCheckoutModalOpen(false);
        setCheckoutOpen(false);
        setPaymentMessage("Payment confirmed. Your mentor request is being sent.");
        if (onRefreshRef.current) await onRefreshRef.current();
        if (notify) notify("Payment confirmed. Your BlackRoom mentor request is ready.");
      } else {
        setPaymentMessage("Payment received. The mentor request is still being confirmed.");
      }
    } catch (err) {
      setPaymentMessage(err.message || "Could not verify your Razorpay payment. Retry verification.");
    } finally {
      setVerifyingPayment(false);
    }
  }

  async function startRazorpayPayment() {
    if (quote && !quote.available) {
      setPaymentMessage("BlackRoom mentors are currently outside their availability hours.");
      return;
    }
    const cleanCode = referralCode.trim().toUpperCase();
    if (cleanCode !== appliedCode) {
      setQuoteError("Apply your referral code before continuing.");
      return;
    }

    setRequestingCall(true);
    setPaymentMessage("");
    try {
      let checkout = pendingCheckout;
      if (!checkout) {
        checkout = await api("/user/blackbox/payment/order", {
          method: "POST",
          body: JSON.stringify({ code: cleanCode || null }),
        });
        if (checkout.session) {
          setRequestSessionId(checkout.session.id);
          setCheckoutOpen(false);
          if (onRefreshRef.current) await onRefreshRef.current();
          if (notify) notify("Your BlackRoom mentor request is ready.");
          return;
        }
        setPendingCheckout(checkout);
      }

      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded || !window.Razorpay) {
        throw new Error("Could not load Razorpay Checkout. Check your internet connection or ad-blocker.");
      }

      const options = {
        key: checkout.keyId,
        amount: checkout.order.amount,
        currency: checkout.order.currency || "INR",
        name: "Eternia Wellbeing",
        description: "BlackRoom mentor session",
        order_id: checkout.order.id,
        handler: (response) => {
          setPendingPaymentResponse(response);
          setCheckoutModalOpen(false);
          void verifyRazorpayPayment(response);
        },
        modal: {
          ondismiss: () => {
            setCheckoutModalOpen(false);
            setPaymentMessage("Checkout closed. Reopen it to retry this payment.");
          },
        },
        theme: { color: "#24074d" },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.on("payment.failed", (response) => {
        setCheckoutModalOpen(false);
        setPaymentMessage(response.error?.description || "Razorpay payment failed. You can try again.");
      });
      setCheckoutModalOpen(true);
      razorpay.open();
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setRequestingCall(false);
    }
  }

  function retryPaymentVerification() {
    if (pendingPaymentResponse) {
      void verifyRazorpayPayment(pendingPaymentResponse);
    }
  }

  function hangUp() {
    callWindowRef.current?.close();
    sessionRef.current?.cleanup();
    sessionRef.current = null;
    setLocalStream(null);
    setRemoteStream(null);
    setInCall(false);
    setMuted(false);
    setPeerLeftName("");
  }

  function toggleMute() {
    const track = localStream?.getAudioTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setMuted(!track.enabled);
    }
  }

  function handleCallAction() {
    callWindowRef.current?.open();
    if (mentorAccepted && requestSession) {
      void connectAudioRoom(requestSession.id);
      return;
    }

    setCheckoutOpen(true);
    setPaymentMessage("");
    if (!quote) void loadQuote();
  }

  const remainingCallSeconds = Math.max(0, callLimitSeconds - seconds);
  const mins = String(Math.floor(remainingCallSeconds / 60)).padStart(2, "0");
  const secs = String(remainingCallSeconds % 60).padStart(2, "0");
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
    ? "Your private, audio-only BlackRoom conversation is live."
    : waitingForMentor
    ? "Your request has been sent to BlackRoom mentors. We’ll connect you as soon as one accepts."
    : connecting
    ? "Your mentor accepted. Please allow microphone access to join the call."
    : "Connect with the first available BlackRoom mentor for a private audio conversation.";

  return (
    <div className="usr-section blackroom-theme">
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
        .bb-checkout-card {
          max-width: 620px;
          margin: 0 auto;
          padding: 28px;
          border: 1px solid #e3d6f7;
          border-radius: 24px;
          background: #ffffff;
          box-shadow: 0 20px 50px rgba(36, 7, 77, 0.08);
        }
        .bb-checkout-card h2 { margin: 0 0 8px; color: #160c28; }
        .bb-checkout-desc { margin: 0 0 20px; color: #6b5e82; line-height: 1.5; }
        .bb-checkout-total {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          padding: 12px 0;
          border-bottom: 1px solid #eee8f8;
          color: #55486c;
        }
        .bb-checkout-total.final { color: #24074d; font-size: 1.12rem; font-weight: 800; }
        .bb-checkout-input {
          width: 100%;
          box-sizing: border-box;
          margin: 8px 0 10px;
          padding: 13px 15px;
          border: 1px solid #dfd3f5;
          border-radius: 12px;
          font: inherit;
        }
        .bb-checkout-secondary {
          padding: 11px 18px;
          border: 1px solid #dfd3f5;
          border-radius: 999px;
          background: #ffffff;
          color: #24074d;
          font-weight: 700;
          cursor: pointer;
        }
        .bb-checkout-error { color: #b91c1c; font-size: 0.84rem; }
        @media (max-width: 600px) {
          .bb-call-stage { min-height: 460px; padding: 22px 16px; border-radius: 20px; }
          .bb-call-stage h2 { font-size: 1.45rem !important; }
          .bb-call-stage button { width: 100%; max-width: 280px; }
          .bb-checkout-card { padding: 22px 18px; border-radius: 20px; }
        }
        .blackroom-theme {
          width: 100%;
          max-width: 720px;
          margin: 0 auto;
          min-height: calc(100dvh - 8rem);
          padding: 1.5rem;
          border: 1px solid #282333;
          border-radius: 28px;
          background:
            radial-gradient(ellipse at 50% 0%, rgba(84, 55, 127, 0.2), transparent 55%),
            #121018;
          color: #f3efff;
        }
        .blackroom-theme .usr-kicker { color: #b6a4d6; }
        .blackroom-theme .bb-call-title,
        .blackroom-theme .bb-call-stage h2 { color: #f6f1ff !important; }
        .blackroom-theme .bb-call-stage {
          min-height: min(620px, calc(100dvh - 12rem));
          border-color: #342b45;
          background:
            radial-gradient(circle at 50% 35%, #211a2d 0%, #17131f 68%, #110f17 100%);
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.38);
        }
        .blackroom-theme .bb-call-visual .bb-call-ripple {
          border-color: rgba(192, 154, 255, 0.26);
        }
        .blackroom-theme .bb-call-orb {
          background: radial-gradient(circle at 34% 28%, #eee4ff 0%, #b18bdf 30%, #7040a6 62%, #26133d 100%);
          box-shadow: 0 0 36px rgba(156, 110, 220, 0.34), 0 0 80px rgba(91, 33, 182, 0.2), inset -15px -18px 30px rgba(18, 9, 31, 0.4), inset 10px 12px 24px rgba(255,255,255,.62);
        }
        .blackroom-theme .bb-call-status {
          background: #292333;
          color: #d7cce8;
        }
        .blackroom-theme .bb-call-status.is-active {
          background: #3a2a50;
          color: #e7d8ff;
        }
        .blackroom-theme .bb-call-status.is-active .bb-call-status-dot { background: #bd8cff; }
        .blackroom-theme .bb-call-description,
        .blackroom-theme .bb-call-note { color: #b9aecb; }
        .blackroom-theme .bb-call-timer {
          border-color: #453752;
          background: #211b2b;
          color: #e9dcff;
        }
        .blackroom-theme .bb-call-control,
        .blackroom-theme .bb-checkout-secondary {
          border-color: #4a3c5b;
          background: #25202f;
          color: #e8def5;
        }
        .blackroom-theme .bb-call-control:hover,
        .blackroom-theme .bb-checkout-secondary:hover {
          background: #342a43;
        }
        .blackroom-theme .bb-checkout-card {
          border-color: #342b45;
          background: #191621;
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.4);
          color: #f3efff;
        }
        .blackroom-theme .bb-checkout-card h2 { color: #f6f1ff; }
        .blackroom-theme .bb-checkout-desc { color: #b9aecb; }
        .blackroom-theme .bb-checkout-total {
          border-color: #342b45;
          color: #c9bfd8;
        }
        .blackroom-theme .bb-checkout-total.final { color: #e8d9ff; }
        .blackroom-theme .bb-checkout-input {
          border-color: #453752;
          background: #100e15;
          color: #f3efff;
        }
        .blackroom-theme .bb-checkout-input::placeholder { color: #8e829f; }
        .blackroom-theme .bb-checkout-card label { color: #e1d5f0 !important; }
        .blackroom-theme .bb-checkout-error { color: #ff9aab; }
        .blackroom-theme .bb-checkout-card > div[style] {
          border-color: #44334a !important;
          background: #29202e !important;
          color: #e5d5ef !important;
        }
        .blackroom-theme .bb-call-actions span[style] { color: #c8bdd5 !important; }
        @media (max-height: 720px) {
          .blackroom-theme { padding: 1rem; }
          .blackroom-theme .bb-call-stage { min-height: 0; padding: 18px 20px; }
          .blackroom-theme .bb-call-visual { width: min(44vh, 220px); margin-bottom: 0.7rem; }
        }
        @media (max-width: 600px) {
          .blackroom-theme { min-height: calc(100dvh - 7rem); padding: 0.75rem; border-radius: 22px; }
        }
      `}</style>

      <audio ref={remoteAudioRef} autoPlay playsInline />

      <header className="bb-call-header">
        <div>
          <div className="usr-kicker">PRIVATE MENTOR SUPPORT</div>
          <h1 className="bb-call-title">BlackRoom</h1>
        </div>
      </header>

      {checkoutOpen && !inCall && (
        <section className="bb-checkout-card" aria-live="polite">
          <div className="usr-kicker">{usesWallet ? "ETERNIA MONEY WALLET" : "SECURE RAZORPAY CHECKOUT"}</div>
          <h2>Speak to a mentor</h2>
          <p className="bb-checkout-desc">
            {usesWallet
              ? "Pay with your Eternian Money wallet."
              : "Pay directly with Razorpay."}
          </p>

          <div style={{ margin: "0 0 16px", padding: "11px 13px", borderRadius: 12, background: quote?.available ? "#f0fdf4" : "#fff7ed", border: `1px solid ${quote?.available ? "#bbf7d0" : "#fed7aa"}`, color: quote?.available ? "#166534" : "#9a3412", fontSize: 13, fontWeight: 700 }}>
            {quote?.availability
              ? `Mentors available daily ${formatBlackboxTime(quote.availability.start)}–${formatBlackboxTime(quote.availability.end)} ${quote.availability.timezone === "Asia/Kolkata" ? "IST" : quote.availability.timezone}`
              : "Loading mentor availability..."}
            {quote?.availability && !quote.available && " · Booking opens during these hours."}
          </div>

          <div className="bb-checkout-total">
            <span>Session price</span>
            <strong>{quoteLoading ? "Loading..." : usesWallet ? `${Math.ceil(Number(quote?.priceInr || 0))} Eternia Money` : `₹${Number(quote?.priceInr || 0).toFixed(2)}`}</strong>
          </div>
          {Number(quote?.discountPercent || 0) > 0 && (
            <div className="bb-checkout-total">
              <span>Referral discount ({quote.discountPercent}%)</span>
              <strong>{usesWallet ? `-${Math.ceil(Number(quote.discountInr || 0))} Eternia Money` : `-₹${Number(quote.discountInr || 0).toFixed(2)}`}</strong>
            </div>
          )}
          <div className="bb-checkout-total final">
            <span>Total to pay</span>
            <strong>{quoteLoading ? "Loading..." : usesWallet ? `${Math.ceil(Number(quote?.payableInr || 0))} Eternia Money` : `₹${Number(quote?.payableInr || 0).toFixed(2)}`}</strong>
          </div>

          <label htmlFor="blackbox-referral" style={{ display: "block", marginTop: 20, color: "#3f2d5c", fontWeight: 700 }}>
            Referral code
          </label>
          <input
            id="blackbox-referral"
            className="bb-checkout-input"
            type="text"
            placeholder="Enter your referral code"
            value={referralCode}
            disabled={Boolean(pendingCheckout)}
            onChange={(event) => {
              setReferralCode(event.target.value.toUpperCase());
              setAppliedCode("");
              setQuote(null);
              setQuoteError("");
            }}
          />
          <div className="bb-call-actions" style={{ justifyContent: "flex-start" }}>
            <button
              type="button"
              className="bb-checkout-secondary"
              disabled={quoteLoading || Boolean(pendingCheckout)}
              onClick={() => void loadQuote(referralCode)}
            >
              {quoteLoading ? "Checking..." : "Apply code"}
            </button>
            <span style={{ color: "#6b5e82", fontSize: "0.82rem" }}>
              Enter an admin-issued code to get its discount.
            </span>
          </div>
          {quoteError && <p className="bb-checkout-error">{quoteError}</p>}
          {paymentMessage && <p className="bb-checkout-desc" role="status">{paymentMessage}</p>}
          {pendingPaymentResponse && (
            <button
              type="button"
              className="bb-checkout-secondary"
              disabled={verifyingPayment}
              onClick={retryPaymentVerification}
            >
              {verifyingPayment ? "Verifying..." : "Retry payment verification"}
            </button>
          )}

          <div className="bb-call-actions" style={{ marginTop: 22 }}>
            <button
              type="button"
              className="bb-call-action"
              disabled={requestingCall || checkoutModalOpen || verifyingPayment || Boolean(pendingPaymentResponse) || quoteLoading || !quote || !quote.available}
              onClick={() => void startRazorpayPayment()}
            >
              {requestingCall
                ? usesWallet ? "Using wallet..." : "Opening Razorpay..."
                : checkoutModalOpen
                ? "Complete payment in Razorpay..."
                : quote && !quote.available
                ? `Available ${formatBlackboxTime(quote.availability.start)}–${formatBlackboxTime(quote.availability.end)} IST`
                : Number(quote?.payableInr || 0) === 0
                ? "Start free session"
                : usesWallet
                ? `Pay ${Math.ceil(Number(quote?.payableInr || 0))} Eternia Money`
                : `Pay ₹${Number(quote?.payableInr || 0).toFixed(2)} with Razorpay`}
            </button>
            <button
              type="button"
              className="bb-checkout-secondary"
              onClick={() => {
                callWindowRef.current?.close();
                setCheckoutOpen(false);
              }}
            >
              Back
            </button>
          </div>
          <p className="bb-call-note">Your audio-only session can run for up to {quote?.sessionDurationMinutes || 20} minutes.</p>
        </section>
      )}
      {!checkoutOpen && requestSession && !callWindowOpen && (
        <button type="button" className="bb-call-control" onClick={() => callWindowRef.current?.open()}>
          Open call in a separate window
        </button>
      )}
      <CallWindow
        ref={callWindowRef}
        title="Eternia BlackRoom call"
        wrapperClassName="blackroom-theme"
        onOpenChange={setCallWindowOpen}
        onBlocked={() => notify("Allow pop-ups to open the call in a separate window. The call will continue here.")}
      >
      {checkoutOpen && !inCall ? (
      <div className="bb-call-stage">
        <p>Complete checkout in the dashboard. The call will open in this window when your mentor is ready.</p>
      </div>
      ) : (
      <section className="bb-call-stage" aria-live="polite">
        {peerLeftName && (
          <CallEndedNotice participantName={peerLeftName} onClose={hangUp} />
        )}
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

          {inCall && (
            <SessionRecordingConsent
              sessionId={requestSession?.id}
              active={inCall}
              isSessionMember
              localStream={localStream}
              remoteStream={remoteStream}
              notify={notify}
            />
          )}

          {inCall ? (
            <>
              <div className="bb-call-timer">TIME REMAINING · {mins}:{secs}</div>
              <div className="bb-call-actions">
                <div className="bb-call-controls">
                <button type="button" className="bb-call-control" onClick={toggleMute}>
                  {muted ? "Unmute microphone" : "Mute microphone"}
                </button>
                <button type="button" className="bb-call-control" onClick={() => raiseComplaint(requestSession?.id, notify)}>
                  Raise complaint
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

          {requestSession && !["CANCELLED", "COMPLETED"].includes(requestSession.status) && (
            <button
              type="button"
              className="bb-checkout-secondary"
              disabled={cancellingSession}
              onClick={async () => {
                setCancellingSession(true);
                await cancelUserSession(requestSession.id, {
                  notify,
                  onCancelled: async () => {
                    hangUp();
                    setRequestSessionId(null);
                    if (onRefreshRef.current) await onRefreshRef.current();
                  },
                });
                setCancellingSession(false);
              }}
              style={{ marginTop: 12 }}
            >
              {cancellingSession ? "Cancelling..." : "Cancel session & request refund"}
            </button>
          )}

          {!inCall && <p className="bb-call-note">Your audio-only session can run for up to {requestSession?.max_duration_minutes || 20} minutes.</p>}
      </section>
      )}
      </CallWindow>
    </div>
  );
}
