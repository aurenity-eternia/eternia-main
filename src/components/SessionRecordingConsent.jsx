import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api";
import "../style/SessionRecordingConsent.css";

export default function SessionRecordingConsent({
  sessionId,
  active,
  isSessionMember,
  localStream,
  remoteStream,
  notify,
}) {
  const [consentState, setConsentState] = useState({ sessionId: null, status: null });
  const status = consentState.sessionId === sessionId ? consentState.status : null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [recording, setRecording] = useState(false);
  const audioContextRef = useRef(null);
  const recorderRef = useRef(null);
  const discardRecordingRef = useRef(false);
  const activeRef = useRef(active);
  const statusRef = useRef(status);
  const memberRef = useRef(isSessionMember);
  const notifyRef = useRef(notify);
  const reportErrorRef = useRef(null);
  const closeAudioContextRef = useRef(null);

  const reportError = useCallback((message) => {
    setError(message);
    notifyRef.current?.(message);
  }, []);

  const closeAudioContext = useCallback((context) => {
    if (!context || context.state === "closed") return;
    void context.close().catch((closeError) => {
      notifyRef.current?.(`Audio recording cleanup failed: ${closeError.message}`);
    });
  }, []);

  useEffect(() => {
    activeRef.current = active;
    statusRef.current = status;
    memberRef.current = isSessionMember;
    notifyRef.current = notify;
    reportErrorRef.current = reportError;
    closeAudioContextRef.current = closeAudioContext;
  }, [active, closeAudioContext, isSessionMember, notify, reportError, status]);

  useEffect(() => {
    if (!active || !sessionId) return undefined;

    let disposed = false;
    async function refreshConsent() {
      try {
        const nextStatus = await api(`/session-recordings/${sessionId}/consent`);
        if (!disposed) {
          setConsentState({ sessionId, status: nextStatus });
          setError("");
        }
      } catch (requestError) {
        if (!disposed) setError(requestError.message);
      }
    }

    void refreshConsent();
    const intervalId = window.setInterval(refreshConsent, status?.allConsented ? 1000 : 3000);
    return () => {
      disposed = true;
      window.clearInterval(intervalId);
    };
  }, [active, sessionId, status?.allConsented]);

  async function consentToRecording() {
    setBusy(true);
    setError("");
    try {
      const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextConstructor) {
        throw new Error("This browser does not support audio recording.");
      }
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContextConstructor();
      }
      await audioContextRef.current.resume();
      const nextStatus = await api(`/session-recordings/${sessionId}/consent`, {
        method: "POST",
        body: JSON.stringify({ consent: true }),
      });
      setConsentState({ sessionId, status: nextStatus });
    } catch (requestError) {
      reportError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function withdrawConsent() {
    setBusy(true);
    setError("");
    discardRecordingRef.current = true;
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    try {
      const nextStatus = await api(`/session-recordings/${sessionId}/consent`, {
        method: "POST",
        body: JSON.stringify({ consent: false }),
      });
      setConsentState({ sessionId, status: nextStatus });
      setRecording(false);
    } catch (requestError) {
      reportError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (
      !active ||
      !isSessionMember ||
      !sessionId ||
      !status?.allConsented ||
      !localStream?.getAudioTracks().length ||
      !remoteStream?.getAudioTracks().length ||
      recorderRef.current
    ) {
      return undefined;
    }

    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor || !window.MediaRecorder) {
      reportErrorRef.current?.("This browser cannot record the call audio.");
      return undefined;
    }

    let audioContext = audioContextRef.current;
    let createdContext = false;
    if (!audioContext) {
      audioContext = new AudioContextConstructor();
      audioContextRef.current = audioContext;
      createdContext = true;
    }

    let recorder;
    try {
      const destination = audioContext.createMediaStreamDestination();
      audioContext.createMediaStreamSource(localStream).connect(destination);
      audioContext.createMediaStreamSource(remoteStream).connect(destination);
      recorder = new MediaRecorder(destination.stream);
      const chunks = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      recorder.onstop = async () => {
        recorderRef.current = null;
        setRecording(false);
        const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        const shouldDiscard = discardRecordingRef.current || !statusRef.current?.allConsented;
        if (shouldDiscard) {
          if (audioContext.state !== "closed") {
            await audioContext.close().catch((closeError) => {
              reportErrorRef.current?.(`Audio recording cleanup failed: ${closeError.message}`);
            });
          }
          if (audioContextRef.current === audioContext) audioContextRef.current = null;
          discardRecordingRef.current = false;
          return;
        }
        let saved = false;
        if (blob.size > 0) {
          const formData = new FormData();
          const extension = blob.type.includes("mp4") ? "m4a"
            : blob.type.includes("ogg") ? "ogg"
              : blob.type.includes("mpeg") ? "mp3"
                : "webm";
          formData.append("audio", blob, `session-${sessionId}.${extension}`);
          try {
            await api(`/session-recordings/${sessionId}/audio`, {
              method: "POST",
              body: formData,
            });
            saved = true;
          } catch (uploadError) {
            reportErrorRef.current?.(`The call ended, but its audio could not be saved: ${uploadError.message}`);
          }
        } else {
          reportErrorRef.current?.("The call ended without an audio recording to save.");
        }
        if (audioContext.state !== "closed") {
          await audioContext.close().catch((closeError) => {
            reportErrorRef.current?.(`Audio recording cleanup failed: ${closeError.message}`);
          });
        }
        if (audioContextRef.current === audioContext) audioContextRef.current = null;
        if (saved) notifyRef.current?.("Audio recording saved for admin review.");
      };

      void audioContext.resume().then(() => {
        if (!activeRef.current || !statusRef.current?.allConsented || !memberRef.current) return;
        recorder.start(1000);
        recorderRef.current = recorder;
        setRecording(true);
        setError("");
      }).catch((startError) => {
        reportErrorRef.current?.(`Audio recording could not start: ${startError.message}`);
      });
    } catch (recordingError) {
      reportErrorRef.current?.(`Audio recording could not start: ${recordingError.message}`);
      if (createdContext) {
        closeAudioContextRef.current?.(audioContext);
        audioContextRef.current = null;
      }
    }

    return () => {
      if (recorderRef.current === recorder && recorder?.state === "recording") {
        if (!statusRef.current?.allConsented) discardRecordingRef.current = true;
        recorder.stop();
      } else if (
        !recorderRef.current &&
        audioContextRef.current === audioContext &&
        createdContext &&
        audioContext.state !== "closed"
      ) {
        closeAudioContextRef.current?.(audioContext);
        audioContextRef.current = null;
      }
    };
  }, [active, isSessionMember, localStream, remoteStream, sessionId, status?.allConsented]);

  useEffect(() => () => {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
    } else if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      closeAudioContextRef.current?.(audioContextRef.current);
      audioContextRef.current = null;
    }
  }, []);

  if (!active || !sessionId) return null;

  return (
    <section className="src-recording-consent" aria-live="polite">
      <div>
        <strong>Optional call audio recording</strong>
        {!status?.myConsent && (
          <p>Audio is saved only after every participant consents. Only admins can review it; there is no transcription. If you do not consent, do not select the button.</p>
        )}
        {status?.myConsent && !status.allConsented && (
          <p>Your consent is saved. Recording will not start until the other participant also consents.</p>
        )}
        {status?.allConsented && (
          <p>{recording ? "Audio recording is active. Ending the call stops and saves the audio for admin review." : "All participants consented; preparing audio recording."}</p>
        )}
        {error && <p className="src-recording-error" role="alert">{error}</p>}
      </div>
      {!status?.myConsent && (
        <button type="button" onClick={consentToRecording} disabled={busy}>
          {busy ? "Saving consent…" : "I consent to audio recording"}
        </button>
      )}
      {status?.myConsent && (
        <button type="button" onClick={withdrawConsent} disabled={busy}>
          {busy ? "Stopping recording…" : "Withdraw consent and discard audio"}
        </button>
      )}
    </section>
  );
}
