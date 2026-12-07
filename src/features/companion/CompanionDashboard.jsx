import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSaaraAuth } from "../auth/AuthContext";
import {
  ensureSaaraConversation,
  getDailyVoiceUsage,
  getMemoryConsent,
  createVoiceSessionTicket,
} from "./companionApi";
import OnboardingModal from "./OnboardingModal";
import MemoryConsentModal from "./MemoryConsentModal";

export default function CompanionDashboard() {
  const { user } = useSaaraAuth();
  const [compact, setCompact] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showConsentModal, setShowConsentModal] = useState(false);

  const [conversation, setConversation] = useState(null);
  const [dailyUsage, setDailyUsage] = useState(null);
  const [usageError, setUsageError] = useState("");
  const [sessionState, setSessionState] = useState("idle"); // idle | connecting | listening | thinking | speaking
  const [sessionError, setSessionError] = useState("");

  const wsRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioCtxRef = useRef(null);

  // Check per-user onboarding flag in localStorage
  useEffect(() => {
    if (!user?.id) return;
    const key = `saara_onboarded_${user.id}`;
    if (!localStorage.getItem(key)) {
      setShowOnboarding(true);
    }
  }, [user?.id]);

  const loadDailyUsage = useCallback(async () => {
    if (!user?.id) return;
    setUsageError("");
    try {
      const usage = await getDailyVoiceUsage(user);
      setDailyUsage(usage);
    } catch (err) {
      setUsageError(err.message || "Unable to verify daily voice limit.");
    }
  }, [user]);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;

    async function initSaara() {
      try {
        const conv = await ensureSaaraConversation(user);
        if (active) setConversation(conv);
      } catch (err) {
        if (active) setSessionError(err.message);
      }

      loadDailyUsage();

      try {
        const consent = await getMemoryConsent(user);
        if (active && consent && consent.decided === false) {
          setShowConsentModal(true);
        }
      } catch {
        // Memory consent check failed non-fatally; voice chat remains available
      }
    }

    initSaara();
    return () => {
      active = false;
    };
  }, [user, loadDailyUsage]);

  const stopSession = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setSessionState("idle");
  }, []);

  useEffect(() => () => stopSession(), [stopSession]);

  async function startSession() {
    if (!user?.id) return;
    setSessionError("");
    setSessionState("connecting");

    try {
      const conv = conversation || (await ensureSaaraConversation(user));
      if (!conversation) setConversation(conv);

      const { ticket, wsUrl } = await createVoiceSessionTicket(user, conv.id);

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;

      const ws = new WebSocket(`${wsUrl}?ticket=${encodeURIComponent(ticket)}`);
      wsRef.current = ws;

      ws.onopen = () => {
        setSessionState("listening");
        startAudioCapture(stream, ws);
      };

      ws.onmessage = async (event) => {
        if (typeof event.data === "string") {
          try {
            const msg = JSON.parse(event.data);
            if (msg.type === "status" && msg.state) {
              setSessionState(msg.state);
            } else if (msg.type === "error") {
              setSessionError(msg.message || "Voice session error.");
            }
          } catch {
            // ignore non-JSON control frames
          }
        } else if (event.data instanceof Blob) {
          setSessionState("speaking");
          const url = URL.createObjectURL(event.data);
          const audio = new Audio(url);
          audio.onended = () => {
            URL.revokeObjectURL(url);
            if (wsRef.current?.readyState === WebSocket.OPEN) {
              setSessionState("listening");
            }
          };
          await audio.play().catch(() => {});
        }
      };

      ws.onerror = () => {
        setSessionError("Voice connection interrupted.");
        stopSession();
      };

      ws.onclose = () => {
        stopSession();
        loadDailyUsage();
      };
    } catch (err) {
      setSessionError(err.message || "Could not start Saara voice session.");
      stopSession();
    }
  }

  function startAudioCapture(stream, ws) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const audioCtx = new AudioContextClass({ sampleRate: 16000 });
    audioCtxRef.current = audioCtx;

    const source = audioCtx.createMediaStreamSource(stream);
    const processor = audioCtx.createScriptProcessor(4096, 1, 1);

    processor.onaudioprocess = (e) => {
      if (ws.readyState !== WebSocket.OPEN) return;
      const input = e.inputBuffer.getChannelData(0);
      const pcm16 = new Int16Array(input.length);
      for (let i = 0; i < input.length; i++) {
        const s = Math.max(-1, Math.min(1, input[i]));
        pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
      }
      ws.send(pcm16.buffer);
    };

    source.connect(processor);
    processor.connect(audioCtx.destination);
  }

  function handleOnboardingComplete() {
    if (user?.id) {
      localStorage.setItem(`saara_onboarded_${user.id}`, "1");
    }
    setShowOnboarding(false);
  }

  const isRunning = sessionState !== "idle";
  const isLimitReached = Boolean(dailyUsage?.is_limit_reached);
  const speakDisabled = Boolean(usageError) || isLimitReached || sessionState === "connecting";

  const statusLabel = {
    idle: "Ready to talk",
    connecting: "Connecting...",
    listening: "Listening...",
    thinking: "Thinking...",
    speaking: "Saara is speaking...",
  }[sessionState];

  return (
    <div className={`saara-screen ${compact ? "compact" : ""}`}>
      <button
        type="button"
        className="saara-window-toggle"
        onClick={() => setCompact((v) => !v)}
        title={compact ? "Expand window" : "Compact window"}
      >
        {compact ? "⤢" : "⤡"}
      </button>

      <div className="saara-brand">
        <div className="saara-brand-name">
          SA<span>A</span>RA
        </div>
        <div className="saara-brand-caption">ETERNIA AI WELLBEING COMPANION</div>
      </div>

      <div className="saara-experience">
        <h2 className="saara-heading">
          Hi, {user?.username || "Friend"}
        </h2>

        <div className={`saara-status ${sessionState}`}>
          <span className="saara-status-indicator" />
          {statusLabel}
        </div>

        <p className="saara-description">
          Tap Speak for a natural, hands-free voice conversation. Saara listens, reflects, and supports you in real time.
        </p>

        {!isRunning ? (
          <button
            type="button"
            className="saara-session-button speak"
            disabled={speakDisabled}
            onClick={startSession}
          >
            <svg className="saara-mic-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" y1="19" x2="12" y2="22" />
            </svg>
            {sessionState === "connecting" ? "Connecting..." : "Speak"}
          </button>
        ) : (
          <button
            type="button"
            className="saara-session-button stop"
            onClick={stopSession}
          >
            <span className="saara-stop-icon" />
            End Session
          </button>
        )}

        {usageError && (
          <div className="saara-error">
            <div>{usageError}</div>
            <button
              type="button"
              onClick={loadDailyUsage}
              style={{
                marginTop: "8px",
                padding: "5px 12px",
                borderRadius: "999px",
                border: "1px solid #b91c1c",
                background: "#ffffff",
                color: "#b91c1c",
                fontWeight: 700,
                fontSize: "0.78rem",
                cursor: "pointer",
              }}
            >
              Retry daily limit check
            </button>
          </div>
        )}

        {isLimitReached && (
          <div className="saara-error">
            Daily 4-hour voice limit reached. Your allowance resets tomorrow.
          </div>
        )}

        {sessionError && <div className="saara-error">{sessionError}</div>}
      </div>

      <div className="saara-footer">
        <span />
        PRIVATE · REAL-TIME · ETERNIA SANCTUARY
        <span />
      </div>

      <OnboardingModal
        open={showOnboarding}
        onComplete={handleOnboardingComplete}
      />

      <MemoryConsentModal
        open={!showOnboarding && showConsentModal}
        onDecided={() => setShowConsentModal(false)}
      />
    </div>
  );
}