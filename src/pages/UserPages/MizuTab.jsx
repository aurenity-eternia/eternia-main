import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../../api";
import MemoryConsentModal from "../../features/companion/MemoryConsentModal";
import image from "../../assets/mizu-character.webp";

const AUDIO_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/wav",
];

const MAX_AUDIO_SIZE_BYTES = 15 * 1024 * 1024;
const LIVE_CONNECTION_TIMEOUT_MS = 30_000;
const LIVE_THINKING_TIMEOUT_MS = 15_000;
const LIVE_INPUT_SAMPLE_RATE = 16000;
const LIVE_WORKLET_FRAME_SAMPLES = 1600;
const DEFAULT_LIVE_OUTPUT_SAMPLE_RATE = 24000;
const SPEECH_THRESHOLD = 0.025;
const BARGE_IN_RMS_THRESHOLD = 0.04;
const SPEECH_END_SILENCE_MS = 550;
const BARGE_IN_SUSTAINED_SPEECH_MS = 600;
const BARGE_IN_PAUSE_TOLERANCE_MS = 120;
const DAILY_LIMIT_MSG =
  "Your 4-hour daily chat limit with Mizu has ended. Come back tomorrow to continue.";

function getSupportedAudioType() {
  if (typeof MediaRecorder === "undefined") return "";
  return AUDIO_TYPES.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}

function collapseRepeatedWords(text) {
  if (typeof text !== "string") return "";
  const matches = [...text.matchAll(/[\w\u0900-\u0963\u0966-\u097F]+/gu)];
  if (matches.length < 2) return text;

  let output = "";
  let cursor = 0;
  let previousWord = null;
  for (const match of matches) {
    const word = match[0];
    const separator = text.slice(cursor, match.index);
    if (
      previousWord === word.toLocaleLowerCase() &&
      !/[^\s,;:!?]/u.test(separator)
    ) {
      cursor = match.index + word.length;
      continue;
    }
    output += separator + word;
    cursor = match.index + word.length;
    previousWord = word.toLocaleLowerCase();
  }
  return output + text.slice(cursor);
}

function decodeBase64ToBytes(encodedAudio) {
  const decoded = atob(encodedAudio);
  const bytes = new Uint8Array(decoded.length);
  for (let index = 0; index < decoded.length; index += 1) {
    bytes[index] = decoded.charCodeAt(index);
  }
  return bytes;
}

function downsampleToInt16Pcm(
  samples,
  inputSampleRate,
  targetSampleRate = LIVE_INPUT_SAMPLE_RATE
) {
  if (!samples || samples.length === 0) return new ArrayBuffer(0);
  if (inputSampleRate === targetSampleRate) {
    const out = new Int16Array(samples.length);
    for (let i = 0; i < samples.length; i += 1) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out.buffer;
  }

  const ratio = inputSampleRate / targetSampleRate;
  const newLength = Math.max(1, Math.round(samples.length / ratio));
  const out = new Int16Array(newLength);
  for (let i = 0; i < newLength; i += 1) {
    const start = Math.floor(i * ratio);
    const end = Math.min(samples.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    let count = 0;
    for (let j = start; j < end; j += 1) {
      sum += samples[j];
      count += 1;
    }
    const avg = count > 0 ? sum / count : samples[Math.min(samples.length - 1, start)];
    const clamped = Math.max(-1, Math.min(1, avg));
    out[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  return out.buffer;
}

function pcm16LeBytesToAudioBuffer(audioContext, pcmBytes, sampleRate) {
  const usableLength = pcmBytes.byteLength - (pcmBytes.byteLength % 2);
  const sampleCount = usableLength / 2;
  const view = new DataView(pcmBytes.buffer, pcmBytes.byteOffset, usableLength);
  const buffer = audioContext.createBuffer(1, Math.max(1, sampleCount), sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i += 1) {
    channel[i] = view.getInt16(i * 2, true) / 32768;
  }
  return buffer;
}

function MizuLiveAvatar({ state, mouthOpen, blinking }) {
  const isSpeaking = state === "speaking";
  const isThinking = state === "thinking";
  const isListening = state === "listening";

  return (
    <div
      className={`mizu-svg-wrap mizu-character-wrap ${state} ${blinking ? "blinking" : ""}`}
      style={{ "--mizu-mouth-motion": `${Math.max(0, Math.min(1, mouthOpen))}` }}
      aria-label={`Mizu is ${state}`}
      role="img"
    >
      <span className="mizu-character-aura" />
      <span className="mizu-character-ring" />
      <img
        className="mizu-character-art"
        src={image}
        alt="Mizu, your AI companion"
        draggable="false"
      />
      <span className="mizu-character-sparkle mizu-sparkle-one" />
      <span className="mizu-character-sparkle mizu-sparkle-two" />
      <span className="mizu-character-speech-pulse" />
      {isSpeaking && <span className="mizu-speaking-label">Mizu is speaking</span>}
      {isThinking && (
        <span className="mizu-thinking-dots">
          <i />
          <i />
          <i />
        </span>
      )}
      {isListening && <span className="mizu-listening-dot" />}
    </div>
  );
}

export default function MizuTab({ user }) {
  const [saaraState, setSaaraState] = useState("idle");
  const [mouthOpen, setMouthOpen] = useState(0);
  const [blinking, setBlinking] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [showTranscript, setShowTranscript] = useState(false);
  const [error, setError] = useState("");
  const [isInitializing, setIsInitializing] = useState(true);
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [isSessionExpired, setIsSessionExpired] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(null);
  const [showMemoryConsent, setShowMemoryConsent] = useState(false);

  const mountedRef = useRef(true);
  const sessionActiveRef = useRef(false);
  const busyRef = useRef(false);
  const conversationIdRef = useRef(null);
  const activeTurnIdRef = useRef(0);
  const engineRef = useRef("gemini_live");
  const outputSampleRateRef = useRef(DEFAULT_LIVE_OUTPUT_SAMPLE_RATE);
  const thinkingTimeoutRef = useRef(null);

  // Mic & VAD refs
  const streamRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const processorNodeRef = useRef(null);
  const workletFallbackRef = useRef(false);
  const pcmStreamActiveRef = useRef(false);
  const pcmSilenceStartRef = useRef(null);
  const pcmHasSpeechRef = useRef(false);
  const monitorFrameRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const recordedBytesRef = useRef(0);
  const recordingLimitReachedRef = useRef(false);

  const silenceStartRef = useRef(null);
  const speechStartRef = useRef(null);
  const speechPauseStartRef = useRef(null);
  const bargeInCandidateRef = useRef(false);
  const discardRecordingRef = useRef(false);

  // Progressive Web Audio playback & lip-sync refs
  const playbackContextRef = useRef(null);
  const playbackAnalyserRef = useRef(null);
  const lipSyncFrameRef = useRef(null);
  const playbackSourcesRef = useRef(new Set());
  const playbackNextTimeRef = useRef(0);
  const playbackPendingRef = useRef(0);
  const playbackDecodingRef = useRef(0);
  const playbackStreamCompleteRef = useRef(false);
  const playbackActiveRef = useRef(false);
  const interruptingRef = useRef(false);
  const playbackGenerationRef = useRef(0);

  // WebSocket & single-flight guards
  const socketRef = useRef(null);
  const socketPromiseRef = useRef(null);
  const initPromiseRef = useRef(null);
  const bottomRef = useRef(null);
  const userId = user?.id ?? null;

  const clearThinkingTimeout = useCallback(() => {
    if (thinkingTimeoutRef.current !== null) {
      clearTimeout(thinkingTimeoutRef.current);
      thinkingTimeoutRef.current = null;
    }
  }, []);

  const armThinkingTimeout = useCallback(() => {
    clearThinkingTimeout();
    thinkingTimeoutRef.current = setTimeout(() => {
      if (!mountedRef.current || !sessionActiveRef.current) return;
      if (!playbackActiveRef.current && playbackDecodingRef.current === 0) {
        busyRef.current = false;
        playbackStreamCompleteRef.current = false;
        setMouthOpen(0);
        setSaaraState("listening");
        setError("Mizu took too long to respond. Try speaking again.");
      }
    }, LIVE_THINKING_TIMEOUT_MS);
  }, [clearThinkingTimeout]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, showTranscript]);

  useEffect(() => {
    let blinkTimeout;
    let resetTimeout;

    const scheduleBlink = () => {
      const delay = 2600 + Math.random() * 2400;
      blinkTimeout = setTimeout(() => {
        if (!mountedRef.current) return;
        setBlinking(true);
        resetTimeout = setTimeout(() => {
          if (mountedRef.current) setBlinking(false);
          scheduleBlink();
        }, 140);
      }, delay);
    };

    scheduleBlink();
    return () => {
      clearTimeout(blinkTimeout);
      clearTimeout(resetTimeout);
    };
  }, []);

  useEffect(() => {
    if (saaraState !== "speaking") {
      if (lipSyncFrameRef.current !== null) {
        cancelAnimationFrame(lipSyncFrameRef.current);
        lipSyncFrameRef.current = null;
      }
      setMouthOpen(0);
      return;
    }

    const analyser = playbackAnalyserRef.current;
    const data = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;
    let smoothed = 0;

    const tick = (now) => {
      if (!mountedRef.current || saaraState !== "speaking") return;

      let target = 0;
      if (analyser && data) {
        analyser.getByteFrequencyData(data);
        const limit = Math.min(data.length, 28);
        let sum = 0;
        for (let i = 2; i < limit; i++) sum += data[i];
        const avg = sum / Math.max(1, limit - 2) / 255;
        target = Math.min(1, Math.max(0, (avg - 0.08) * 2.4));
      } else {
        target = 0.35 + 0.35 * Math.abs(Math.sin(now * 0.014));
      }

      smoothed += (target - smoothed) * 0.35;
      setMouthOpen(smoothed);
      lipSyncFrameRef.current = requestAnimationFrame(tick);
    };

    lipSyncFrameRef.current = requestAnimationFrame(tick);
    return () => {
      if (lipSyncFrameRef.current !== null) {
        cancelAnimationFrame(lipSyncFrameRef.current);
        lipSyncFrameRef.current = null;
      }
    };
  }, [saaraState]);

  const releaseMicrophone = useCallback(() => {
    if (monitorFrameRef.current !== null) {
      cancelAnimationFrame(monitorFrameRef.current);
      monitorFrameRef.current = null;
    }

    if (processorNodeRef.current) {
      try {
        if (processorNodeRef.current.port) {
          processorNodeRef.current.port.onmessage = null;
        }
        processorNodeRef.current.onaudioprocess = null;
        processorNodeRef.current.disconnect();
      } catch {
        // Ignore disconnect errors.
      }
      processorNodeRef.current = null;
    }
    workletFallbackRef.current = false;
    pcmStreamActiveRef.current = false;
    pcmSilenceStartRef.current = null;
    pcmHasSpeechRef.current = false;

    if (recorderRef.current?.state === "recording") {
      recorderRef.current.onstop = null;
      recorderRef.current.stop();
    }
    recorderRef.current = null;
    chunksRef.current = [];
    recordedBytesRef.current = 0;

    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }

    analyserRef.current = null;
    silenceStartRef.current = null;
    speechStartRef.current = null;
    speechPauseStartRef.current = null;
    bargeInCandidateRef.current = false;
    discardRecordingRef.current = false;
    setIsSessionActive(false);
  }, []);

  const stopVoiceSession = useCallback(
    (message = "") => {
      clearThinkingTimeout();
      activeTurnIdRef.current += 1;
      sessionActiveRef.current = false;
      busyRef.current = false;
      playbackActiveRef.current = false;
      interruptingRef.current = false;
      playbackGenerationRef.current += 1;
      socketPromiseRef.current = null;

      if (lipSyncFrameRef.current !== null) {
        cancelAnimationFrame(lipSyncFrameRef.current);
        lipSyncFrameRef.current = null;
      }

      releaseMicrophone();

      if (socketRef.current) {
        const socket = socketRef.current;
        socketRef.current = null;
        socket.onopen = null;
        socket.onerror = null;
        socket.onmessage = null;
        socket.onclose = null;
        try {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type: "close" }));
          }
        } catch {
          // Ignore socket send errors during teardown.
        }
        try {
          socket.close();
        } catch {
          // Ignore close errors.
        }
      }

      playbackSourcesRef.current.forEach((source) => {
        try {
          source.stop();
        } catch {
          // Ignore already-stopped sources.
        }
      });
      playbackSourcesRef.current.clear();
      playbackPendingRef.current = 0;
      playbackDecodingRef.current = 0;
      playbackStreamCompleteRef.current = false;
      playbackNextTimeRef.current = 0;
      playbackAnalyserRef.current = null;

      if (playbackContextRef.current) {
        void playbackContextRef.current.close().catch(() => {});
        playbackContextRef.current = null;
      }

      setMouthOpen(0);
      setSaaraState("idle");
      if (message) setError(message);
    },
    [clearThinkingTimeout, releaseMicrophone]
  );

  useEffect(() => {
    mountedRef.current = true;

    async function initSaara() {
      if (initPromiseRef.current) {
        return initPromiseRef.current;
      }

      const task = (async () => {
        try {
          if (mountedRef.current) {
            setIsInitializing(true);
            setError("");
          }

          const convRes = await api("/user/saara/conversation", { method: "POST" });
          const [usageRes, historyRes, consentRes] = await Promise.all([
            api("/user/saara/daily-usage").catch((err) => {
              if (mountedRef.current) {
                setError(err.message || "Unable to load Mizu daily usage.");
              }
              return null;
            }),
            api("/user/saara/history").catch((err) => {
              if (mountedRef.current) {
                setError(err.message || "Unable to load Mizu conversation history.");
              }
              return { messages: [] };
            }),
            api("/user/saara/memory-consent").catch((err) => {
              if (mountedRef.current) {
                setError(err.message || "Unable to load Mizu memory preferences.");
              }
              return null;
            }),
          ]);

          if (!mountedRef.current) return;

          if (convRes?.id) {
            setConversationId(convRes.id);
            conversationIdRef.current = convRes.id;
          }

          if (usageRes) {
            setRemainingSeconds(usageRes.remaining_seconds ?? null);
            if (usageRes.is_limit_reached || usageRes.remaining_seconds === 0) {
              setIsSessionExpired(true);
            }
          }

          if (Array.isArray(historyRes?.messages) && historyRes.messages.length > 0) {
            setMessages(
              historyRes.messages.map((m) => ({
                id: m.id,
                role: m.role,
                text: collapseRepeatedWords(m.content),
              }))
            );
          }

          if (consentRes && consentRes.decided === false) {
            setShowMemoryConsent(true);
          }
        } catch (err) {
          if (mountedRef.current) {
            setError(err.message || "Unable to initialize Mizu.");
          }
        } finally {
          initPromiseRef.current = null;
          if (mountedRef.current) setIsInitializing(false);
        }
      })();

      initPromiseRef.current = task;
      return task;
    }

    void initSaara();

    return () => {
      mountedRef.current = false;
      stopVoiceSession();
    };
  }, [userId, stopVoiceSession]);

  function interruptAssistantPlayback() {
    clearThinkingTimeout();
    const cancelledTurnId = activeTurnIdRef.current;
    activeTurnIdRef.current += 1;
    if (!busyRef.current && !playbackActiveRef.current && interruptingRef.current) {
      return;
    }

    interruptingRef.current = true;
    playbackGenerationRef.current += 1;
    playbackActiveRef.current = false;
    playbackStreamCompleteRef.current = false;
    playbackPendingRef.current = 0;
    playbackDecodingRef.current = 0;
    playbackNextTimeRef.current = playbackContextRef.current?.currentTime ?? 0;

    playbackSourcesRef.current.forEach((source) => {
      try {
        source.stop();
      } catch {
        // Ignore already-stopped sources.
      }
    });
    playbackSourcesRef.current.clear();

    if (socketRef.current?.readyState === WebSocket.OPEN) {
      try {
        socketRef.current.send(
          JSON.stringify({
            type: "interrupt",
            turn_id: cancelledTurnId,
          })
        );
      } catch {
        interruptingRef.current = false;
      }
    } else {
      interruptingRef.current = false;
    }

    busyRef.current = false;
    setMouthOpen(0);
    setSaaraState("listening");
  }

  function finishProgressivePlayback() {
    if (
      !playbackStreamCompleteRef.current ||
      playbackPendingRef.current > 0 ||
      playbackDecodingRef.current > 0
    ) {
      return;
    }
    clearThinkingTimeout();
    if (!mountedRef.current || !sessionActiveRef.current) return;

    playbackStreamCompleteRef.current = false;
    busyRef.current = false;
    playbackActiveRef.current = false;
    setMouthOpen(0);
    setSaaraState("listening");
  }

  async function playWebSocketAudio(audioBytes, turnId, audioFormat = "mp3", sampleRate = null) {
    if (
      !mountedRef.current ||
      !sessionActiveRef.current ||
      interruptingRef.current ||
      (turnId !== undefined &&
        turnId !== activeTurnIdRef.current &&
        engineRef.current !== "gemini_live")
    ) {
      return;
    }

    clearThinkingTimeout();
    const playbackGeneration = playbackGenerationRef.current;
    playbackDecodingRef.current += 1;

    try {
      let context = playbackContextRef.current;
      if (!context || context.state === "closed") {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        context = new AudioCtx();
        playbackContextRef.current = context;
      }
      if (context.state === "suspended") {
        await context.resume();
      }

      if (!playbackAnalyserRef.current) {
        const analyser = context.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.65;
        analyser.connect(context.destination);
        playbackAnalyserRef.current = analyser;
      }

      let decoded;
      if (audioFormat === "pcm_s16le") {
        const rate =
          Number(sampleRate) ||
          outputSampleRateRef.current ||
          DEFAULT_LIVE_OUTPUT_SAMPLE_RATE;
        decoded = pcm16LeBytesToAudioBuffer(context, audioBytes, rate);
      } else {
        const copy = audioBytes.slice().buffer;
        decoded = await context.decodeAudioData(copy);
      }

      if (
        !mountedRef.current ||
        !sessionActiveRef.current ||
        playbackGeneration !== playbackGenerationRef.current ||
        interruptingRef.current
      ) {
        return;
      }

      const source = context.createBufferSource();
      source.buffer = decoded;
      source.connect(playbackAnalyserRef.current);

      const startAt = Math.max(context.currentTime + 0.015, playbackNextTimeRef.current);
      playbackNextTimeRef.current = startAt + decoded.duration;
      playbackPendingRef.current += 1;
      playbackSourcesRef.current.add(source);

      source.onended = () => {
        playbackSourcesRef.current.delete(source);
        playbackPendingRef.current = Math.max(0, playbackPendingRef.current - 1);
        finishProgressivePlayback();
      };

      playbackActiveRef.current = true;
      source.start(startAt);
      setSaaraState("speaking");
    } catch (err) {
      if (mountedRef.current && sessionActiveRef.current) {
        setError(`Unable to play Mizu's audio: ${err.message}`);
      }
    } finally {
      playbackDecodingRef.current = Math.max(0, playbackDecodingRef.current - 1);
      finishProgressivePlayback();
    }
  }

  async function ensureLiveSocket() {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      return socketRef.current;
    }
    if (socketPromiseRef.current) {
      return socketPromiseRef.current;
    }

    const connectTask = (async () => {
      const { ticket, wsUrl } = await api("/user/saara/ticket", {
        method: "POST",
        body: JSON.stringify({ conversationId: conversationIdRef.current }),
      });

      const socket = new WebSocket(wsUrl);
      socket.binaryType = "arraybuffer";

      await new Promise((resolve, reject) => {
        let settled = false;
        let connected = false;
        const timer = setTimeout(() => {
          if (settled) return;
          settled = true;
          socket.close();
          reject(new Error("Mizu connection timed out."));
        }, LIVE_CONNECTION_TIMEOUT_MS);

        const finishConnection = (error) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);

          if (error) {
            if (
              socket.readyState === WebSocket.CONNECTING ||
              socket.readyState === WebSocket.OPEN
            ) {
              socket.close();
            }
            reject(error);
            return;
          }

          resolve();
        };

        socket.onopen = () => {
          try {
            socket.send(JSON.stringify({ type: "authenticate", ticket }));
          } catch {
            finishConnection(new Error("WebSocket connection to Mizu failed."));
          }
        };

        socket.onerror = () => {
          finishConnection(new Error("WebSocket connection to Mizu failed."));
        };

        socket.onmessage = (event) => {
          if (settled && !connected) return;
          if (event.data instanceof ArrayBuffer) return;

          let msg;
          try {
            msg = JSON.parse(event.data);
          } catch {
            return;
          }

          if (msg.type === "session_ready") {
            connected = true;
            socketRef.current = socket;
            if (msg.engine === "gemini_live" || msg.engine === "legacy_pipeline") {
              engineRef.current = msg.engine;
            }
            if (typeof msg.output_sample_rate === "number" && msg.output_sample_rate > 0) {
              outputSampleRateRef.current = msg.output_sample_rate;
            }
            if (typeof msg.remaining_seconds === "number") {
              setRemainingSeconds(msg.remaining_seconds);
              setIsSessionExpired(msg.remaining_seconds <= 0);
            }
            finishConnection();
            return;
          }

          if (msg.type === "session_expired") {
            clearThinkingTimeout();
            setIsSessionExpired(true);
            const detail = msg.detail || DAILY_LIMIT_MSG;
            if (!connected) {
              finishConnection(new Error(detail));
            }
            stopVoiceSession(detail);
            return;
          }

          if (msg.type === "audio_started") {
            if (typeof msg.turn_id === "number" || typeof msg.turn_id === "string") {
              activeTurnIdRef.current = msg.turn_id;
            }
            interruptingRef.current = false;
            return;
          }

          if (msg.type === "processing") {
            armThinkingTimeout();
            return;
          }

          if (msg.type === "interrupted" || msg.type === "interrupt_acknowledged") {
            clearThinkingTimeout();
            interruptingRef.current = false;
            playbackStreamCompleteRef.current = true;
            finishProgressivePlayback();
            return;
          }

          if (msg.type === "transcript" && msg.text) {
            clearThinkingTimeout();
            const transcript = collapseRepeatedWords(msg.text);
            setMessages((prev) => {
              if (
                msg.is_final === false &&
                prev.length > 0 &&
                prev[prev.length - 1].role === "user" &&
                prev[prev.length - 1].streaming
              ) {
                const updated = [...prev];
                updated[updated.length - 1] = {
                  ...updated[updated.length - 1],
                  text: transcript,
                };
                return updated;
              }
              if (
                msg.is_final === true &&
                prev.length > 0 &&
                prev[prev.length - 1].role === "user" &&
                prev[prev.length - 1].streaming
              ) {
                const updated = [...prev];
                updated[updated.length - 1] = {
                  ...updated[updated.length - 1],
                  text: transcript,
                  streaming: false,
                };
                return updated;
              }
              return [
                ...prev,
                {
                  id: `u-${Date.now()}-${prev.length}`,
                  role: "user",
                  text: transcript,
                  streaming: msg.is_final === false,
                },
              ];
            });
            return;
          }

          if (msg.type === "response" && msg.text) {
            clearThinkingTimeout();
            const response = collapseRepeatedWords(msg.text);
            setMessages((prev) => [
              ...prev,
              { id: `a-${Date.now()}-${prev.length}`, role: "assistant", text: response },
            ]);
            return;
          }

          if (msg.type === "audio" && typeof msg.audio === "string") {
            clearThinkingTimeout();
            interruptingRef.current = false;
            busyRef.current = true;
            playbackStreamCompleteRef.current = false;
            void playWebSocketAudio(
              decodeBase64ToBytes(msg.audio),
              msg.turn_id,
              msg.format || "mp3",
              msg.sample_rate
            );
            return;
          }

          if (msg.type === "turn_complete") {
            clearThinkingTimeout();
            if (typeof msg.remaining_seconds === "number") {
              setRemainingSeconds(msg.remaining_seconds);
              if (msg.remaining_seconds === 0) {
                setIsSessionExpired(true);
                stopVoiceSession(DAILY_LIMIT_MSG);
                return;
              }
            }
            playbackStreamCompleteRef.current = true;
            if (playbackPendingRef.current === 0 && playbackDecodingRef.current === 0) {
              busyRef.current = false;
              playbackActiveRef.current = false;
              setMouthOpen(0);
              setSaaraState("listening");
            } else {
              finishProgressivePlayback();
            }
            return;
          }

          if (msg.type === "error") {
            clearThinkingTimeout();
            if (!connected) {
              finishConnection(new Error(msg.detail || "Mizu could not connect."));
              return;
            }
            playbackStreamCompleteRef.current = true;
            setError(msg.detail || "Mizu could not process your voice.");
            if (playbackPendingRef.current === 0 && playbackDecodingRef.current === 0) {
              busyRef.current = false;
              playbackActiveRef.current = false;
              setMouthOpen(0);
              setSaaraState("listening");
            } else {
              finishProgressivePlayback();
            }
          }
        };

        socket.onclose = (event) => {
          clearThinkingTimeout();
          if (!connected && !settled) {
            const reason = event.reason ? `: ${event.reason}` : "";
            finishConnection(
              new Error(
                `Mizu connection closed before the session was ready ` +
                  `(WebSocket code ${event.code}${reason}).`
              )
            );
          }

          if (socketRef.current === socket) {
            socketRef.current = null;
          }
          interruptingRef.current = false;
          if (mountedRef.current && sessionActiveRef.current && busyRef.current) {
            playbackStreamCompleteRef.current = true;
            setError("Mizu's live connection closed. Please speak again.");
            if (playbackPendingRef.current === 0 && playbackDecodingRef.current === 0) {
              busyRef.current = false;
              playbackActiveRef.current = false;
              setMouthOpen(0);
              setSaaraState("listening");
            } else {
              finishProgressivePlayback();
            }
          }
        };
      });

      return socket;
    })();

    socketPromiseRef.current = connectTask;
    try {
      return await connectTask;
    } finally {
      if (socketPromiseRef.current === connectTask) {
        socketPromiseRef.current = null;
      }
    }
  }

  async function submitVoiceTurn(audioBlob, mimeType) {
    const turnId = ++activeTurnIdRef.current;
    if (!conversationIdRef.current || !sessionActiveRef.current) return;

    busyRef.current = true;
    playbackPendingRef.current = 0;
    playbackDecodingRef.current = 0;
    playbackStreamCompleteRef.current = false;
    playbackNextTimeRef.current = 0;

    const ext = mimeType.includes("webm")
      ? "webm"
      : mimeType.includes("mp4")
      ? "m4a"
      : "wav";
    const filename = `saara_recording.${ext}`;

    try {
      setSaaraState("thinking");
      armThinkingTimeout();
      setError("");

      const socket = await ensureLiveSocket();
      if (turnId !== activeTurnIdRef.current || socket.readyState !== WebSocket.OPEN) {
        return;
      }

      const ackPromise = new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          socket.removeEventListener("message", onAck);
          reject(new Error("Timed out waiting for Mizu audio acknowledgement."));
        }, 8000);

        function onAck(ev) {
          if (typeof ev.data !== "string") return;
          try {
            const parsed = JSON.parse(ev.data);
            if (parsed.type === "audio_started") {
              clearTimeout(timer);
              socket.removeEventListener("message", onAck);
              resolve();
            } else if (parsed.type === "error") {
              clearTimeout(timer);
              socket.removeEventListener("message", onAck);
              reject(new Error(parsed.detail || "Audio upload rejected."));
            }
          } catch {
            // Ignore non-JSON frames.
          }
        }
        socket.addEventListener("message", onAck);
      });

      socket.send(
        JSON.stringify({
          type: "start_audio",
          turn_id: turnId,
          filename,
          content_type: mimeType || "audio/webm",
          page_context: {
            pageId: "user-mizu-tab",
            pageTitle: "Mizu AI Companion",
            feature: "Wellbeing Companion",
            section: "Voice Chat",
            availableActions: ["talk to peer listener", "book expert session"],
          },
        })
      );

      await ackPromise;
      if (turnId !== activeTurnIdRef.current || socket.readyState !== WebSocket.OPEN) {
        return;
      }
      const audioData = await audioBlob.arrayBuffer();
      if (turnId !== activeTurnIdRef.current || socket.readyState !== WebSocket.OPEN) {
        return;
      }
      socket.send(audioData);
      socket.send(JSON.stringify({ type: "end_audio", turn_id: turnId }));
    } catch (err) {
      clearThinkingTimeout();
      if (!mountedRef.current || !sessionActiveRef.current) return;
      setError(err.message || "Mizu could not process your voice.");
      playbackStreamCompleteRef.current = true;
      busyRef.current = false;
      setSaaraState("listening");
    }
  }

  function startUtteranceRecording() {
    const stream = streamRef.current;
    if (!stream || !sessionActiveRef.current || recorderRef.current) return;
    if (busyRef.current && !playbackActiveRef.current) return;

    try {
      const audioType = getSupportedAudioType();
      const recorder = new MediaRecorder(
        stream,
        audioType ? { mimeType: audioType } : undefined
      );

      chunksRef.current = [];
      recordedBytesRef.current = 0;
      recordingLimitReachedRef.current = false;
      if (!bargeInCandidateRef.current) {
        discardRecordingRef.current = false;
      }
      silenceStartRef.current = null;
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size <= 0) return;
        const nextSize = recordedBytesRef.current + event.data.size;
        if (nextSize > MAX_AUDIO_SIZE_BYTES) {
          recordingLimitReachedRef.current = true;
          if (recorder.state === "recording") recorder.stop();
          return;
        }
        recordedBytesRef.current = nextSize;
        chunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        const audioBlob = new Blob(chunksRef.current, { type: recorder.mimeType });
        chunksRef.current = [];
        recordedBytesRef.current = 0;
        recorderRef.current = null;

        if (!mountedRef.current || !sessionActiveRef.current) return;

        const discard = discardRecordingRef.current;
        discardRecordingRef.current = false;
        bargeInCandidateRef.current = false;

        if (discard) {
          if (busyRef.current && playbackActiveRef.current) setSaaraState("speaking");
          return;
        }

        if (recordingLimitReachedRef.current) {
          recordingLimitReachedRef.current = false;
          setError("Recording exceeded the 15 MB audio limit.");
          setSaaraState("listening");
          return;
        }

        if (audioBlob.size === 0) {
          setSaaraState("listening");
          return;
        }

        void submitVoiceTurn(audioBlob, recorder.mimeType);
      };

      recorder.start(250);
      setSaaraState(
        busyRef.current && playbackActiveRef.current ? "speaking" : "listening"
      );
    } catch (err) {
      setError(err.message || "Unable to start audio recording.");
      setSaaraState("listening");
    }
  }

  function handlePcmFrame(pcmBuffer, rms) {
    if (
      !mountedRef.current ||
      !sessionActiveRef.current ||
      engineRef.current !== "gemini_live"
    ) {
      return;
    }
    const socket = socketRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) return;

    const now = performance.now();

    if (playbackActiveRef.current) {
      if (rms > BARGE_IN_RMS_THRESHOLD) {
        if (speechStartRef.current === null) speechStartRef.current = now;
        if (now - speechStartRef.current >= BARGE_IN_SUSTAINED_SPEECH_MS) {
          speechStartRef.current = null;
          interruptAssistantPlayback();
        }
      } else {
        speechStartRef.current = null;
      }
    }

    if (rms > SPEECH_THRESHOLD) {
      pcmSilenceStartRef.current = null;
      if (!pcmStreamActiveRef.current) {
        pcmStreamActiveRef.current = true;
        pcmHasSpeechRef.current = true;
        const turnId = ++activeTurnIdRef.current;
        try {
          socket.send(
            JSON.stringify({
              type: "start_audio",
              turn_id: turnId,
              page_context: {
                pageId: "user-mizu-tab",
                pageTitle: "Mizu AI Companion",
                feature: "Wellbeing Companion",
                section: "Voice Chat",
                availableActions: ["talk to peer listener", "book expert session"],
              },
            })
          );
        } catch {
          pcmStreamActiveRef.current = false;
          return;
        }
      }
      if (pcmBuffer.byteLength > 0) {
        try {
          socket.send(pcmBuffer);
        } catch {
          pcmStreamActiveRef.current = false;
        }
      }
    } else if (pcmStreamActiveRef.current) {
      if (pcmBuffer.byteLength > 0) {
        try {
          socket.send(pcmBuffer);
        } catch {
          pcmStreamActiveRef.current = false;
          return;
        }
      }
      if (pcmSilenceStartRef.current === null) pcmSilenceStartRef.current = now;
      if (now - pcmSilenceStartRef.current >= SPEECH_END_SILENCE_MS) {
        pcmStreamActiveRef.current = false;
        pcmSilenceStartRef.current = null;
        if (pcmHasSpeechRef.current) {
          pcmHasSpeechRef.current = false;
          busyRef.current = true;
          setSaaraState("thinking");
          armThinkingTimeout();
          try {
            socket.send(
              JSON.stringify({ type: "end_audio", turn_id: activeTurnIdRef.current })
            );
          } catch {
            clearThinkingTimeout();
            busyRef.current = false;
            setSaaraState("listening");
          }
        }
      }
    }
  }

  async function attachGeminiLivePcmStreamer(audioContext, source) {
    if (processorNodeRef.current) return;

    if (audioContext.audioWorklet && typeof AudioWorkletNode !== "undefined") {
      try {
        await audioContext.audioWorklet.addModule("/mizu-pcm-processor.js");
        if (!mountedRef.current || !sessionActiveRef.current) return;

        const workletNode = new AudioWorkletNode(audioContext, "mizu-pcm-processor", {
          numberOfInputs: 1,
          numberOfOutputs: 0,
          processorOptions: {
            targetSampleRate: LIVE_INPUT_SAMPLE_RATE,
            frameSamples: LIVE_WORKLET_FRAME_SAMPLES,
          },
        });
        processorNodeRef.current = workletNode;

        workletNode.port.onmessage = (event) => {
          const payload = event.data;
          if (!payload?.buffer) return;
          handlePcmFrame(payload.buffer, payload.rms ?? 0);
        };

        source.connect(workletNode);
        return;
      } catch {
        workletFallbackRef.current = true;
      }
    }

    const processor = audioContext.createScriptProcessor(4096, 1, 1);
    processorNodeRef.current = processor;

    processor.onaudioprocess = (event) => {
      const input = event.inputBuffer.getChannelData(0);
      let sum = 0;
      for (let i = 0; i < input.length; i += 1) sum += input[i] * input[i];
      const rms = Math.sqrt(sum / Math.max(1, input.length));
      const pcmBuffer = downsampleToInt16Pcm(
        input,
        audioContext.sampleRate,
        LIVE_INPUT_SAMPLE_RATE
      );
      handlePcmFrame(pcmBuffer, rms);
    };

    const muteGain = audioContext.createGain();
    muteGain.gain.value = 0;
    source.connect(processor);
    processor.connect(muteGain);
    muteGain.connect(audioContext.destination);
  }

  function monitorVoiceActivity() {
    if (engineRef.current === "gemini_live") return;
    const analyser = analyserRef.current;
    if (!analyser || !sessionActiveRef.current) return;

    const buffer = new Float32Array(analyser.fftSize);

    const monitor = () => {
      if (!sessionActiveRef.current || engineRef.current === "gemini_live") return;

      const canListenForBargeIn = busyRef.current && playbackActiveRef.current;

      if (busyRef.current && !canListenForBargeIn) {
        speechStartRef.current = null;
        speechPauseStartRef.current = null;
        if (bargeInCandidateRef.current) {
          bargeInCandidateRef.current = false;
          discardRecordingRef.current = true;
          if (recorderRef.current?.state === "recording") recorderRef.current.stop();
        }
        monitorFrameRef.current = requestAnimationFrame(monitor);
        return;
      }

      analyser.getFloatTimeDomainData(buffer);
      let sum = 0;
      for (let i = 0; i < buffer.length; i++) sum += buffer[i] * buffer[i];
      const rms = Math.sqrt(sum / buffer.length);
      const now = performance.now();

      if (canListenForBargeIn) {
        if (rms > BARGE_IN_RMS_THRESHOLD) {
          speechPauseStartRef.current = null;
          silenceStartRef.current = null;

          if (speechStartRef.current === null) {
            speechStartRef.current = now;
            bargeInCandidateRef.current = true;
            discardRecordingRef.current = true;
            if (!recorderRef.current) startUtteranceRecording();
          }

          if (now - speechStartRef.current >= BARGE_IN_SUSTAINED_SPEECH_MS) {
            if (
              recorderRef.current?.state === "recording" &&
              busyRef.current &&
              playbackActiveRef.current
            ) {
              bargeInCandidateRef.current = false;
              discardRecordingRef.current = false;
              interruptAssistantPlayback();
            }
          }
        } else if (speechStartRef.current !== null) {
          if (speechPauseStartRef.current === null) speechPauseStartRef.current = now;

          if (now - speechPauseStartRef.current >= BARGE_IN_PAUSE_TOLERANCE_MS) {
            speechStartRef.current = null;
            speechPauseStartRef.current = null;
            if (bargeInCandidateRef.current) {
              bargeInCandidateRef.current = false;
              discardRecordingRef.current = true;
              if (recorderRef.current?.state === "recording") recorderRef.current.stop();
            }
          }
        }
      } else if (rms > SPEECH_THRESHOLD) {
        speechStartRef.current = null;
        speechPauseStartRef.current = null;
        if (bargeInCandidateRef.current) {
          bargeInCandidateRef.current = false;
          discardRecordingRef.current = false;
        }
        silenceStartRef.current = null;
        if (!recorderRef.current) startUtteranceRecording();
      } else if (recorderRef.current?.state === "recording") {
        if (silenceStartRef.current === null) silenceStartRef.current = now;
        if (now - silenceStartRef.current >= SPEECH_END_SILENCE_MS) {
          const recorder = recorderRef.current;
          silenceStartRef.current = null;
          if (recorder?.state === "recording") {
            setSaaraState("thinking");
            armThinkingTimeout();
            recorder.stop();
          }
        }
      }

      monitorFrameRef.current = requestAnimationFrame(monitor);
    };

    monitorFrameRef.current = requestAnimationFrame(monitor);
  }

  async function startVoiceSession() {
    if (sessionActiveRef.current || isInitializing || !conversationId) return;

    try {
      setError("");
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      if (!mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioContext = new AudioCtx();
      audioContextRef.current = audioContext;

      if (audioContext.state === "suspended") await audioContext.resume();

      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.2;
      source.connect(analyser);
      analyserRef.current = analyser;

      await ensureLiveSocket();

      sessionActiveRef.current = true;
      busyRef.current = false;
      playbackActiveRef.current = false;
      interruptingRef.current = false;

      setIsSessionActive(true);
      setSaaraState("listening");

      if (engineRef.current === "gemini_live") {
        await attachGeminiLivePcmStreamer(audioContext, source);
      } else {
        monitorVoiceActivity();
      }
    } catch (err) {
      releaseMicrophone();
      setSaaraState("idle");
      setError(err.message || "Unable to activate Mizu's microphone.");
    }
  }

  const stateLabel = {
    idle: "Ready to talk",
    listening: "Listening",
    thinking: "Mizu is thinking",
    speaking: "Mizu is speaking",
  }[saaraState];

  const descriptionText = isSessionExpired
    ? DAILY_LIMIT_MSG
    : isSessionActive
    ? saaraState === "thinking"
      ? "Give me a moment. I'm thinking."
      : saaraState === "speaking"
      ? "I'm speaking. You can interrupt me."
      : "Speak naturally. I'm listening and ready to respond."
    : "Start a conversation with me. Just speak, and I'll respond.";

  const remainingMins =
    remainingSeconds !== null ? Math.floor(remainingSeconds / 60) : null;

  const waveLevels =
    saaraState === "speaking"
      ? [0.45, 0.85, 1, 0.7, 0.95, 0.6, 0.4]
      : saaraState === "listening"
      ? [0.3, 0.55, 0.4, 0.7, 0.45, 0.6, 0.3]
      : saaraState === "thinking"
      ? [0.25, 0.45, 0.65, 0.45, 0.65, 0.45, 0.25]
      : [0.2, 0.3, 0.25, 0.35, 0.25, 0.3, 0.2];

  return (
    <div className="usr-section mizu-compact-wrap">
      <style>{`
        .mizu-compact-wrap {
          max-width: 680px;
          margin: 0 auto;
        }
        .mizu-box {
          background: radial-gradient(circle at 50% 0%, #ffffff 0%, #f6f1ff 68%, #ede3ff 100%);
          border: 1px solid #e3d6f7;
          border-radius: 24px;
          padding: 18px 22px 22px;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          box-shadow: 0 14px 36px rgba(36, 7, 77, 0.08);
        }
        .mizu-box-top {
          width: 100%;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding-bottom: 12px;
          margin-bottom: 12px;
          border-bottom: 1px solid rgba(139, 92, 246, 0.14);
          text-align: left;
        }
        .mizu-box-meta {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .mizu-svg-wrap {
          width: 132px;
          aspect-ratio: 1;
          border-radius: 50%;
          padding: 4px;
          margin: 2px auto 10px;
          background: linear-gradient(145deg, rgba(244, 114, 182, 0.55), rgba(139, 92, 246, 0.45));
          box-shadow: 0 10px 24px rgba(91, 33, 182, 0.14);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
          animation: mizu-float 3.8s ease-in-out infinite;
        }
        .mizu-character-wrap {
          position: relative;
          isolation: isolate;
          width: 230px;
          padding: 5px;
          margin: 8px auto 16px;
          overflow: visible;
          background: linear-gradient(135deg, #a855f7, #6d28d9 48%, #c084fc);
          box-shadow: 0 14px 34px rgba(91, 33, 182, 0.28), 0 0 0 5px rgba(192, 132, 252, 0.13);
          animation: mizu-character-float 4s ease-in-out infinite;
        }
        .mizu-character-art {
          position: relative;
          z-index: 2;
          display: block;
          width: 100%;
          height: 100%;
          aspect-ratio: 1;
          object-fit: cover;
          border-radius: 50%;
          user-select: none;
          filter: saturate(1.04);
          transform-origin: 50% 68%;
          animation: mizu-character-breathe 3.8s ease-in-out infinite;
        }
        .mizu-character-aura {
          position: absolute;
          z-index: -1;
          inset: -13px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(168,85,247,.27), rgba(139,92,246,.08) 58%, transparent 72%);
          animation: mizu-aura 3s ease-in-out infinite;
        }
        .mizu-character-ring {
          position: absolute;
          z-index: 1;
          inset: -5px;
          border: 2px solid rgba(192,132,252,.85);
          border-radius: 50%;
          pointer-events: none;
          animation: mizu-ring-glow 2.8s ease-in-out infinite;
        }
        .mizu-character-sparkle {
          position: absolute;
          z-index: 4;
          width: 9px;
          height: 9px;
          border-radius: 50%;
          background: #fff;
          box-shadow: 0 0 12px 4px rgba(216,180,254,.85);
          pointer-events: none;
          animation: mizu-sparkle 2.4s ease-in-out infinite;
        }
        .mizu-sparkle-one { top: 17%; right: 7%; }
        .mizu-sparkle-two { bottom: 18%; left: 5%; width: 6px; height: 6px; animation-delay: 1.1s; }
        .mizu-character-speech-pulse {
          position: absolute;
          z-index: 1;
          right: -13px;
          top: 42%;
          width: 25px;
          height: 25px;
          border: 2px solid rgba(255,255,255,.95);
          border-radius: 50%;
          background: #a855f7;
          opacity: .0;
          transform: scale(.65);
          pointer-events: none;
        }
        .mizu-speaking-label {
          position: absolute;
          z-index: 5;
          left: 50%;
          bottom: -17px;
          transform: translateX(-50%);
          padding: 5px 11px;
          border-radius: 999px;
          color: #fff;
          background: #5b21b6;
          font-size: 10px;
          font-weight: 700;
          white-space: nowrap;
          box-shadow: 0 4px 12px rgba(91,33,182,.25);
        }
        .mizu-thinking-dots {
          position: absolute;
          z-index: 5;
          right: 2px;
          top: 8%;
          display: flex;
          gap: 4px;
          padding: 8px 10px;
          border-radius: 18px;
          background: rgba(255,255,255,.94);
          box-shadow: 0 4px 15px rgba(36,7,77,.15);
        }
        .mizu-thinking-dots i { width: 6px; height: 6px; border-radius: 50%; background: #7c3aed; animation: mizu-dot-bounce .75s ease-in-out infinite; }
        .mizu-thinking-dots i:nth-child(2) { animation-delay: .12s; }
        .mizu-thinking-dots i:nth-child(3) { animation-delay: .24s; }
        .mizu-listening-dot {
          position: absolute;
          z-index: 5;
          right: 9%;
          bottom: 12%;
          width: 13px;
          height: 13px;
          border: 3px solid #fff;
          border-radius: 50%;
          background: #a78bfa;
          box-shadow: 0 0 0 0 rgba(167,139,250,.7);
          animation: mizu-listen-ping 1.5s infinite;
        }
        .mizu-character-wrap.listening { box-shadow: 0 14px 34px rgba(91,33,182,.3), 0 0 0 7px rgba(167,139,250,.15); }
        .mizu-character-wrap.thinking { animation: mizu-character-think 1.4s ease-in-out infinite; }
        .mizu-character-wrap.thinking .mizu-character-art { animation: mizu-character-think-art 1.4s ease-in-out infinite; }
        .mizu-character-wrap.speaking { animation: mizu-character-speak .48s ease-in-out infinite alternate; }
        .mizu-character-wrap.speaking .mizu-character-art { animation: mizu-character-speak-art .34s ease-in-out infinite alternate; }
        .mizu-character-wrap.speaking .mizu-character-speech-pulse { animation: mizu-speech-pulse .55s ease-out infinite; opacity: 1; }
        .mizu-character-wrap.blinking .mizu-character-art { filter: brightness(.98) saturate(1.04); }
        @keyframes mizu-character-float { 0%,100% { transform: translateY(0) rotate(-.5deg); } 50% { transform: translateY(-8px) rotate(.5deg); } }
        @keyframes mizu-character-breathe { 0%,100% { transform: scale(1); } 50% { transform: scale(1.012); } }
        @keyframes mizu-aura { 0%,100% { opacity: .55; transform: scale(.96); } 50% { opacity: 1; transform: scale(1.06); } }
        @keyframes mizu-ring-glow { 0%,100% { opacity: .65; box-shadow: 0 0 8px rgba(168,85,247,.35); } 50% { opacity: 1; box-shadow: 0 0 19px rgba(168,85,247,.7); } }
        @keyframes mizu-sparkle { 0%,100% { opacity: .25; transform: scale(.55); } 50% { opacity: 1; transform: scale(1.25); } }
        @keyframes mizu-dot-bounce { 0%,80%,100% { transform: translateY(0); opacity: .5; } 40% { transform: translateY(-5px); opacity: 1; } }
        @keyframes mizu-listen-ping { 0% { box-shadow: 0 0 0 0 rgba(167,139,250,.7); } 70% { box-shadow: 0 0 0 10px rgba(167,139,250,0); } 100% { box-shadow: 0 0 0 0 rgba(167,139,250,0); } }
        @keyframes mizu-character-think { 0%,100% { transform: translateY(0) rotate(-1deg); } 50% { transform: translateY(-4px) rotate(1.5deg); } }
        @keyframes mizu-character-think-art { 0%,100% { transform: scale(1); } 50% { transform: scale(1.025) rotate(1deg); } }
        @keyframes mizu-character-speak { from { transform: translateY(0) scale(1); } to { transform: translateY(-3px) scale(1.018); } }
        @keyframes mizu-character-speak-art { from { transform: scale(1) translateY(0); } to { transform: scale(calc(1 + var(--mizu-mouth-motion) * .012)) translateY(-2px); } }
        @keyframes mizu-speech-pulse { 0% { transform: scale(.55); opacity: .9; } 100% { transform: scale(1.9); opacity: 0; } }
        @media (max-width: 600px) { .mizu-character-wrap { width: 190px; } }
        .mizu-wave-box {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          height: 28px;
          padding: 0 14px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.72);
          border: 1px solid #e3d6f7;
          margin: 6px 0 14px;
        }
        .mizu-wave-bar {
          width: 3.5px;
          height: 18px;
          border-radius: 999px;
          background: linear-gradient(180deg, #ec4899 0%, #6d28d9 100%);
          transform-origin: center;
          transition: transform 90ms ease, opacity 200ms ease;
          animation: mizu-wave-idle 2.4s ease-in-out infinite;
        }
        .mizu-wave-box.listening .mizu-wave-bar { animation: mizu-wave-listen 1.1s ease-in-out infinite; }
        .mizu-wave-box.thinking .mizu-wave-bar { animation: mizu-wave-think 0.9s ease-in-out infinite; }
        .mizu-wave-box.speaking .mizu-wave-bar { animation: none; }
        @keyframes mizu-float { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-3px); } }
        @keyframes mizu-wave-idle { 0%, 100% { transform: scaleY(0.28); opacity: 0.45; } 50% { transform: scaleY(0.5); opacity: 0.7; } }
        @keyframes mizu-wave-listen { 0%, 100% { transform: scaleY(0.32); opacity: 0.7; } 50% { transform: scaleY(0.88); opacity: 1; } }
        @keyframes mizu-wave-think { 0%, 100% { transform: scaleY(0.3); opacity: 0.55; } 50% { transform: scaleY(0.75); opacity: 0.95; } }
        @media (max-width: 600px) {
          .mizu-box { padding: 14px 14px 18px; border-radius: 20px; }
          .mizu-box-top { flex-direction: column; align-items: flex-start; }
          .mizu-svg-wrap { width: 116px; }
        }
      `}</style>

      <div className="mizu-box">
        <div className="mizu-box-top">
          <div>
            <div className="usr-kicker">YOUR AI COMPANION</div>
            <h1 style={{ margin: 0, fontSize: "1.45rem", color: "#160c28", lineHeight: 1.15 }}>
              Mizu
            </h1>
          </div>

          <div className="mizu-box-meta">
            <button
              type="button"
              onClick={() => setShowTranscript((prev) => !prev)}
              style={{
                padding: "6px 12px",
                borderRadius: "999px",
                background: showTranscript ? "#24074d" : "#ffffff",
                color: showTranscript ? "#ffffff" : "#24074d",
                border: "1px solid #dfd3f5",
                fontSize: "0.78rem",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {showTranscript ? "Hide History" : `History (${messages.length})`}
            </button>

            {remainingMins !== null && (
              <span
                style={{
                  padding: "6px 12px",
                  borderRadius: "999px",
                  background: "#ffffff",
                  border: "1px solid #e3d6f7",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  color: "#24074d",
                }}
              >
                {remainingMins} mins left
              </span>
            )}
          </div>
        </div>

        <MizuLiveAvatar
          state={saaraState}
          mouthOpen={mouthOpen}
          blinking={blinking}
        />

        <h2 style={{ margin: "0 0 6px", fontSize: "1.45rem", color: "#160c28" }}>
          I’m Mizu.
        </h2>

        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "7px",
            padding: "4px 12px",
            borderRadius: "999px",
            background: isSessionActive ? "#ede9fe" : "#f3f4f6",
            color: isSessionActive ? "#5b21b6" : "#4b5563",
            fontSize: "0.8rem",
            fontWeight: 700,
            marginBottom: "6px",
          }}
        >
          <span
            style={{
              width: "7px",
              height: "7px",
              borderRadius: "50%",
              background: isSessionActive ? "#ec4899" : "#9ca3af",
            }}
          />
          <span>
            {isInitializing
              ? "Preparing your experience"
              : isSessionExpired
              ? "Daily chat limit reached"
              : stateLabel}
          </span>
        </div>

        <div className={`mizu-wave-box ${saaraState}`} aria-hidden="true">
          {waveLevels.map((baseScale, idx) => {
            const dynamicScale =
              saaraState === "speaking"
                ? Math.max(0.22, Math.min(1, baseScale * (0.35 + mouthOpen * 0.95)))
                : undefined;
            return (
              <span
                key={idx}
                className="mizu-wave-bar"
                style={{
                  animationDelay: `${idx * 0.11}s`,
                  ...(dynamicScale !== undefined
                    ? { transform: `scaleY(${dynamicScale})`, opacity: 0.95 }
                    : {}),
                }}
              />
            );
          })}
        </div>

        <p
          style={{
            maxWidth: "400px",
            margin: "0 auto 14px",
            color: "#5b4d75",
            fontSize: "0.88rem",
            lineHeight: 1.45,
          }}
        >
          {descriptionText}
        </p>

        <button
          type="button"
          onClick={() => (isSessionActive ? stopVoiceSession() : void startVoiceSession())}
          disabled={isInitializing || !conversationId || isSessionExpired}
          style={{
            width: "100%",
            maxWidth: "240px",
            padding: "11px 24px",
            borderRadius: "999px",
            border: "none",
            background: isSessionActive
              ? "#dc2626"
              : "linear-gradient(135deg, #24074d 0%, #5b21b6 100%)",
            color: "#ffffff",
            fontWeight: 700,
            fontSize: "0.92rem",
            cursor:
              isInitializing || !conversationId || isSessionExpired
                ? "not-allowed"
                : "pointer",
            opacity: isInitializing || !conversationId || isSessionExpired ? 0.6 : 1,
            boxShadow: isSessionActive
              ? "0 8px 20px rgba(220, 38, 38, 0.24)"
              : "0 10px 24px rgba(91, 33, 182, 0.25)",
          }}
        >
          {isSessionActive ? "⏹ Stop Session" : "🎙️ Speak"}
        </button>

        {error && (
          <p
            style={{
              color: "#b91c1c",
              fontSize: "0.84rem",
              fontWeight: 600,
              marginTop: "10px",
            }}
          >
            {error}
          </p>
        )}
      </div>

      {showTranscript && (
        <div
          style={{
            marginTop: "12px",
            background: "#ffffff",
            border: "1px solid #e3d6f7",
            borderRadius: "20px",
            maxHeight: "260px",
            overflowY: "auto",
            padding: "14px 18px",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          {messages.length === 0 ? (
            <div style={{ textAlign: "center", color: "#6b5e82", fontSize: "0.85rem" }}>
              No messages yet. Click Speak and start talking naturally.
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                style={{
                  alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                  maxWidth: "84%",
                  padding: "9px 13px",
                  borderRadius: "14px",
                  background: m.role === "user" ? "#24074d" : "#f5effd",
                  color: m.role === "user" ? "#ffffff" : "#160c28",
                  fontSize: "0.86rem",
                  lineHeight: 1.45,
                  wordBreak: "break-word",
                }}
              >
                {m.text}
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>
      )}

      <MemoryConsentModal
        open={showMemoryConsent}
        onDecided={() => setShowMemoryConsent(false)}
      />
    </div>
  );
}
