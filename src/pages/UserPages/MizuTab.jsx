import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../../api";
import MemoryConsentModal from "../../features/companion/MemoryConsentModal";

const AUDIO_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/wav",
];

const MAX_AUDIO_SIZE_BYTES = 15 * 1024 * 1024;
const SPEECH_THRESHOLD = 0.025;
const BARGE_IN_RMS_THRESHOLD = 0.04;
const SPEECH_END_SILENCE_MS = 850;
const BARGE_IN_SUSTAINED_SPEECH_MS = 600;
const BARGE_IN_PAUSE_TOLERANCE_MS = 120;
const DAILY_LIMIT_MSG =
  "Your 4-hour daily chat limit with Mizu has ended. Come back tomorrow to continue.";

function getSupportedAudioType() {
  if (typeof MediaRecorder === "undefined") return "";
  return AUDIO_TYPES.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}

export default function MizuTab({ user }) {
  const [saaraState, setSaaraState] = useState("idle"); // idle | listening | thinking | speaking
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

  // Mic & VAD refs
  const streamRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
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

  // Progressive Web Audio playback refs
  const playbackContextRef = useRef(null);
  const playbackSourcesRef = useRef(new Set());
  const playbackNextTimeRef = useRef(0);
  const playbackPendingRef = useRef(0);
  const playbackDecodingRef = useRef(0);
  const playbackStreamCompleteRef = useRef(false);
  const playbackActiveRef = useRef(false);
  const interruptingRef = useRef(false);
  const playbackGenerationRef = useRef(0);

  // WebSocket ref
  const socketRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, showTranscript]);

  const releaseMicrophone = useCallback(() => {
    if (monitorFrameRef.current !== null) {
      cancelAnimationFrame(monitorFrameRef.current);
      monitorFrameRef.current = null;
    }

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

  const stopVoiceSession = useCallback((message = "") => {
    sessionActiveRef.current = false;
    busyRef.current = false;
    playbackActiveRef.current = false;
    interruptingRef.current = false;
    playbackGenerationRef.current += 1;

    releaseMicrophone();

    if (socketRef.current) {
      try {
        if (socketRef.current.readyState === WebSocket.OPEN) {
          socketRef.current.send(JSON.stringify({ type: "close" }));
        }
      } catch {
        // The socket may have disconnected during cleanup.
      }
      socketRef.current.close();
      socketRef.current = null;
    }

    playbackSourcesRef.current.forEach((source) => {
      try {
        source.stop();
      } catch {
        // The source may already have stopped.
      }
    });
    playbackSourcesRef.current.clear();
    playbackPendingRef.current = 0;
    playbackDecodingRef.current = 0;
    playbackStreamCompleteRef.current = false;
    playbackNextTimeRef.current = 0;

    if (playbackContextRef.current) {
      void playbackContextRef.current.close().catch(() => {});
      playbackContextRef.current = null;
    }

    setSaaraState("idle");
    if (message) setError(message);
  }, [releaseMicrophone]);

  // Initialize the user's Saara conversation, quota, history, and consent.
  useEffect(() => {
    mountedRef.current = true;

    async function initSaara() {
      try {
        setIsInitializing(true);
        setError("");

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
              text: m.content,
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
        if (mountedRef.current) setIsInitializing(false);
      }
    }

    void initSaara();

    return () => {
      mountedRef.current = false;
      stopVoiceSession();
    };
  }, [user?.id, stopVoiceSession]);

  function interruptAssistantPlayback() {
    if (!busyRef.current || !playbackActiveRef.current || interruptingRef.current) {
      return;
    }

    interruptingRef.current = true;
    playbackGenerationRef.current += 1;
    playbackActiveRef.current = false;
    playbackStreamCompleteRef.current = true;
    playbackPendingRef.current = 0;
    playbackDecodingRef.current = 0;
    playbackNextTimeRef.current = playbackContextRef.current?.currentTime ?? 0;

    playbackSourcesRef.current.forEach((source) => {
      try {
        source.stop();
      } catch {
        // The source may already have stopped.
      }
    });
    playbackSourcesRef.current.clear();

    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type: "interrupt" }));
    } else {
      interruptingRef.current = false;
    }

    busyRef.current = false;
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
    if (!mountedRef.current || !sessionActiveRef.current) return;

    busyRef.current = false;
    playbackActiveRef.current = false;
    setSaaraState("listening");
  }

  async function playWebSocketAudio(audioBufferData) {
    if (!mountedRef.current || !sessionActiveRef.current || interruptingRef.current) {
      return;
    }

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

      const decoded = await context.decodeAudioData(audioBufferData.slice(0));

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
      source.connect(context.destination);

      const startAt = Math.max(context.currentTime + 0.01, playbackNextTimeRef.current);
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

  // Open & authenticate single-use WebSocket with Saara Python server
  async function ensureLiveSocket() {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      return socketRef.current;
    }

    const { ticket, wsUrl } = await api("/user/saara/ticket", {
      method: "POST",
      body: JSON.stringify({ conversationId: conversationIdRef.current }),
    });

    const socket = new WebSocket(wsUrl);
    socket.binaryType = "arraybuffer";
    socketRef.current = socket;

    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Mizu connection timed out.")), 10000);

      socket.onopen = () => {
        socket.send(JSON.stringify({ type: "authenticate", ticket }));
      };

      socket.onerror = () => {
        clearTimeout(timer);
        reject(new Error("WebSocket connection to Mizu failed."));
      };

      socket.onmessage = (event) => {
        if (event.data instanceof ArrayBuffer) {
          void playWebSocketAudio(event.data);
          return;
        }

        let msg;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }

        if (msg.type === "session_ready") {
          clearTimeout(timer);
          if (typeof msg.remaining_seconds === "number") {
            setRemainingSeconds(msg.remaining_seconds);
            setIsSessionExpired(msg.remaining_seconds <= 0);
          }
          resolve();
          return;
        }

        if (msg.type === "interrupted" || msg.type === "interrupt_acknowledged") {
          interruptingRef.current = false;
          return;
        }

        if (msg.type === "transcript" && msg.text) {
          setMessages((prev) => [
            ...prev,
            { id: `u-${Date.now()}`, role: "user", text: msg.text },
          ]);
          return;
        }

        if (msg.type === "response" && msg.text) {
          setMessages((prev) => [
            ...prev,
            { id: `a-${Date.now()}`, role: "assistant", text: msg.text },
          ]);
          return;
        }

        if (msg.type === "turn_complete") {
          if (typeof msg.remaining_seconds === "number") {
            setRemainingSeconds(msg.remaining_seconds);
            if (msg.remaining_seconds === 0) {
              setIsSessionExpired(true);
              stopVoiceSession(DAILY_LIMIT_MSG);
              return;
            }
          }
          playbackStreamCompleteRef.current = true;
          finishProgressivePlayback();
          return;
        }

        if (msg.type === "session_expired") {
          setIsSessionExpired(true);
          stopVoiceSession(msg.detail || DAILY_LIMIT_MSG);
          return;
        }

        if (msg.type === "error") {
          playbackStreamCompleteRef.current = true;
          setError(msg.detail || "Mizu could not process your voice.");
          finishProgressivePlayback();
        }
      };

      socket.onclose = () => {
        socketRef.current = null;
        interruptingRef.current = false;
        if (mountedRef.current && sessionActiveRef.current && busyRef.current) {
          playbackStreamCompleteRef.current = true;
          setError("Mizu's live connection closed. Please speak again.");
          finishProgressivePlayback();
        }
      };
    });

    return socket;
  }

  async function submitVoiceTurn(audioBlob, mimeType) {
    if (!conversationIdRef.current || !sessionActiveRef.current) return;

    busyRef.current = true;
    playbackPendingRef.current = 0;
    playbackDecodingRef.current = 0;
    playbackStreamCompleteRef.current = false;
    playbackNextTimeRef.current = 0;

    const ext = mimeType.includes("webm") ? "webm" : mimeType.includes("mp4") ? "m4a" : "wav";
    const filename = `saara_recording.${ext}`;

    try {
      setSaaraState("thinking");
      setError("");

      const socket = await ensureLiveSocket();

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
            // Ignore non-JSON frames that are not acknowledgement messages.
          }
        }
        socket.addEventListener("message", onAck);
      });

      socket.send(
        JSON.stringify({
          type: "start_audio",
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
      socket.send(await audioBlob.arrayBuffer());
      socket.send(JSON.stringify({ type: "end_audio" }));
    } catch (err) {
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
      setSaaraState(busyRef.current && playbackActiveRef.current ? "speaking" : "listening");
    } catch (err) {
      setError(err.message || "Unable to start audio recording.");
      setSaaraState("listening");
    }
  }

  function monitorVoiceActivity() {
    const analyser = analyserRef.current;
    if (!analyser || !sessionActiveRef.current) return;

    const buffer = new Float32Array(analyser.fftSize);

    const monitor = () => {
      if (!sessionActiveRef.current) return;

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
      } else {
        if (recorderRef.current?.state === "recording") {
          if (silenceStartRef.current === null) silenceStartRef.current = now;
          if (now - silenceStartRef.current >= SPEECH_END_SILENCE_MS) {
            const recorder = recorderRef.current;
            silenceStartRef.current = null;
            if (recorder?.state === "recording") {
              setSaaraState("thinking");
              recorder.stop();
            }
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
      playbackContextRef.current = audioContext;

      if (audioContext.state === "suspended") await audioContext.resume();

      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.2;
      source.connect(analyser);
      analyserRef.current = analyser;

      // Pre-connect WebSocket immediately when user clicks Speak
      await ensureLiveSocket();

      sessionActiveRef.current = true;
      busyRef.current = false;
      playbackActiveRef.current = false;
      interruptingRef.current = false;

      setIsSessionActive(true);
      setSaaraState("listening");
      monitorVoiceActivity();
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

  return (
    <div className="usr-section">
      <style>{`
        .saara-etn-stage {
          background: radial-gradient(circle at 50% 35%, #ffffff 0%, #f6f1ff 68%, #ede3ff 100%);
          border: 1px solid #e3d6f7;
          border-radius: 28px;
          padding: 32px 24px 28px;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          box-shadow: 0 20px 50px rgba(36, 7, 77, 0.08);
          position: relative;
        }
        .saara-voice-visual {
          width: min(62vw, 260px);
          aspect-ratio: 1;
          display: grid;
          place-items: center;
          position: relative;
          margin: 0.5rem auto 1.4rem;
          isolation: isolate;
        }
        .saara-voice-orb {
          width: 56%;
          aspect-ratio: 1;
          border-radius: 50%;
          position: relative;
          background: radial-gradient(circle at 34% 28%, #ffffff 0%, #f3edff 9%, #c4b5fd 30%, #8b5cf6 54%, #5b21b6 78%, #2e1065 100%);
          box-shadow: 0 0 32px rgba(124, 58, 237, .28), 0 0 72px rgba(91, 33, 182, .16), inset -15px -18px 30px rgba(46, 16, 101, .24), inset 10px 12px 24px rgba(255,255,255,.72);
          transition: transform .35s ease, filter .35s ease;
          animation: saara-orb-float 5s ease-in-out infinite;
        }
        .saara-voice-orb::before, .saara-voice-orb::after {
          content: "";
          position: absolute;
          inset: -17%;
          border-radius: 50%;
          border: 1.5px solid rgba(124, 58, 237, .28);
          transform: rotateX(68deg) rotateZ(-22deg);
          animation: saara-orb-ring 9s linear infinite;
        }
        .saara-voice-orb::after {
          inset: -29%;
          border-color: rgba(91, 33, 182, .18);
          transform: rotateX(68deg) rotateZ(38deg);
          animation-duration: 13s;
          animation-direction: reverse;
        }
        .saara-voice-visual.listening .saara-voice-orb { transform: scale(1.06); filter: saturate(1.14); }
        .saara-voice-visual.thinking .saara-voice-orb { animation-duration: 1.8s; filter: brightness(1.05) saturate(1.18); }
        .saara-voice-visual.speaking .saara-voice-orb { animation-duration: 1.1s; transform: scale(1.11); filter: brightness(1.1) saturate(1.24); }
        .saara-voice-orb-core {
          position: absolute;
          inset: 19%;
          border-radius: 50%;
          background: radial-gradient(circle at 35% 30%, rgba(255,255,255,.92), rgba(221,214,254,.34) 38%, rgba(124,58,237,.08) 72%);
          filter: blur(2px);
        }
        .saara-voice-ripple {
          position: absolute;
          inset: 5%;
          border-radius: 50%;
          border: 1.5px solid rgba(124, 58, 237, .2);
          animation: saara-ripple 3.2s ease-out infinite;
        }
        .saara-voice-visual.speaking .saara-voice-ripple,
        .saara-voice-visual.listening .saara-voice-ripple { animation-duration: 1.5s; }
        .saara-voice-ripple:nth-child(2) { animation-delay: 1.6s; }
        @keyframes saara-orb-float { 0%,100% { translate: 0 0; } 50% { translate: 0 -9px; } }
        @keyframes saara-orb-ring { to { rotate: 360deg; } }
        @keyframes saara-ripple { 0% { transform: scale(.72); opacity: .68; } 100% { transform: scale(1.45); opacity: 0; } }

        @media (max-width: 600px) {
          .saara-etn-stage {
            padding: 22px 16px;
            border-radius: 20px;
          }
          .saara-etn-stage h2 {
            font-size: 1.45rem !important;
          }
          .saara-etn-stage button {
            width: 100%;
            max-width: 280px;
          }
        }
      `}</style>

      {/* Top Bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "1rem",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div>
          <div className="usr-kicker">YOUR AI COMPANION</div>
          <h1 style={{ margin: "2px 0", fontSize: "clamp(1.55rem, 4.2vw, 1.9rem)", color: "#160c28" }}>
            Mizu
          </h1>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setShowTranscript((prev) => !prev)}
            style={{
              padding: "7px 14px",
              borderRadius: "999px",
              background: showTranscript ? "#24074d" : "#ffffff",
              color: showTranscript ? "#ffffff" : "#24074d",
              border: "1px solid #dfd3f5",
              fontSize: "0.8rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {showTranscript ? "Hide History" : `History (${messages.length})`}
          </button>

          {remainingMins !== null && (
            <span
              style={{
                padding: "7px 14px",
                borderRadius: "999px",
                background: "#ffffff",
                border: "1px solid #e3d6f7",
                fontSize: "0.8rem",
                fontWeight: 700,
                color: "#24074d",
              }}
            >
              {remainingMins} mins left today
            </span>
          )}
        </div>
      </div>

      {/* Main Orb Stage */}
      <div className="saara-etn-stage">
        <div className={`saara-voice-visual ${saaraState}`} aria-hidden="true">
          <div className="saara-voice-ripple" />
          <div className="saara-voice-ripple" />
          <div className="saara-voice-orb">
            <div className="saara-voice-orb-core" />
          </div>
        </div>

        <h2 style={{ margin: "0 0 6px", fontSize: "1.75rem", color: "#160c28" }}>
          I’m Mizu.
        </h2>

        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "5px 14px",
            borderRadius: "999px",
            background: isSessionActive ? "#ede9fe" : "#f3f4f6",
            color: isSessionActive ? "#5b21b6" : "#4b5563",
            fontSize: "0.82rem",
            fontWeight: 700,
            marginBottom: "10px",
          }}
        >
          <span
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              background: isSessionActive ? "#7c3aed" : "#9ca3af",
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

        <p
          style={{
            maxWidth: "430px",
            margin: "0 auto 22px",
            color: "#5b4d75",
            fontSize: "0.94rem",
            lineHeight: 1.5,
          }}
        >
          {descriptionText}
        </p>

        <button
          type="button"
          onClick={() => (isSessionActive ? stopVoiceSession() : void startVoiceSession())}
          disabled={isInitializing || !conversationId || isSessionExpired}
          style={{
            padding: "14px 34px",
            borderRadius: "999px",
            border: "none",
            background: isSessionActive
              ? "#dc2626"
              : "linear-gradient(135deg, #24074d 0%, #5b21b6 100%)",
            color: "#ffffff",
            fontWeight: 700,
            fontSize: "0.95rem",
            cursor: isInitializing || !conversationId || isSessionExpired ? "not-allowed" : "pointer",
            opacity: isInitializing || !conversationId || isSessionExpired ? 0.6 : 1,
            boxShadow: isSessionActive
              ? "0 10px 24px rgba(220, 38, 38, 0.25)"
              : "0 12px 28px rgba(91, 33, 182, 0.28)",
          }}
        >
          {isSessionActive ? "⏹ Stop Session" : "🎙️ Speak"}
        </button>

        {error && (
          <p style={{ color: "#b91c1c", fontSize: "0.85rem", fontWeight: 600, marginTop: "14px" }}>
            {error}
          </p>
        )}
      </div>

      {/* Collapsible Transcript */}
      {showTranscript && (
        <div
          style={{
            marginTop: "16px",
            background: "#ffffff",
            border: "1px solid #e3d6f7",
            borderRadius: "22px",
            maxHeight: "280px",
            overflowY: "auto",
            padding: "16px 20px",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          {messages.length === 0 ? (
            <div style={{ textAlign: "center", color: "#6b5e82", fontSize: "0.86rem" }}>
              No messages yet. Click Speak and start talking naturally.
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                style={{
                  alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                  maxWidth: "84%",
                  padding: "10px 14px",
                  borderRadius: "14px",
                  background: m.role === "user" ? "#24074d" : "#f5effd",
                  color: m.role === "user" ? "#ffffff" : "#160c28",
                  fontSize: "0.88rem",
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