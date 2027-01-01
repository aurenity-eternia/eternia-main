import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../../api";

function formatBytes(bytes) {
  const size = Number(bytes || 0);
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown date" : date.toLocaleString();
}

async function fetchSessionRecordings() {
  const response = await api("/admin/session-recordings");
  return response.recordings || [];
}

export default function SessionRecordingsTab({ notify }) {
  const [recordings, setRecordings] = useState([]);
  const [audioUrls, setAudioUrls] = useState({});
  const [fullyPlayedIds, setFullyPlayedIds] = useState(() => new Set());
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const notifyRef = useRef(notify);

  useEffect(() => {
    notifyRef.current = notify;
  }, [notify]);

  const loadRecordings = useCallback(async () => {
    try {
      setRecordings(await fetchSessionRecordings());
    } catch (error) {
      notifyRef.current(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchSessionRecordings()
      .then((nextRecordings) => {
        if (active) setRecordings(nextRecordings);
      })
      .catch((error) => {
        if (active) notifyRef.current(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function playRecording(recordingId) {
    setBusyId(recordingId);
    try {
      const response = await api(`/admin/session-recordings/${recordingId}/url`);
      setAudioUrls((current) => ({ ...current, [recordingId]: response.url }));
    } catch (error) {
      notify(error.message);
    } finally {
      setBusyId("");
    }
  }

  async function markReviewed(recordingId) {
    setBusyId(recordingId);
    try {
      await api(`/admin/session-recordings/${recordingId}/review`, { method: "PATCH" });
      setRecordings((current) => current.map((recording) =>
        recording.id === recordingId
          ? { ...recording, reviewed_at: new Date().toISOString() }
          : recording
      ));
      notify("Recording marked as reviewed.");
    } catch (error) {
      notify(error.message);
    } finally {
      setBusyId("");
    }
  }

  async function deleteRecording(recordingId) {
    if (!window.confirm("Delete this reviewed audio recording permanently?")) return;
    setBusyId(recordingId);
    try {
      await api(`/admin/session-recordings/${recordingId}`, { method: "DELETE" });
      setRecordings((current) => current.filter((recording) => recording.id !== recordingId));
      setAudioUrls((current) => {
        const next = { ...current };
        delete next[recordingId];
        return next;
      });
      notify("Recording deleted.");
    } catch (error) {
      notify(error.message);
    } finally {
      setBusyId("");
    }
  }

  return (
    <section className="adm-card" style={{ padding: 24 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 18 }}>
        <div>
          <h2 style={{ margin: 0 }}>Session audio recordings</h2>
          <p style={{ margin: "6px 0 0", color: "#6d5b82" }}>
            Private audio only. Playback and deletion are restricted to admins; deletion requires review.
          </p>
        </div>
        <button
          type="button"
          className="adm-btn-soft"
          onClick={() => {
            setLoading(true);
            void loadRecordings();
          }}
          disabled={loading}
        >
          Refresh
        </button>
      </header>

      {loading ? <p>Loading recordings…</p> : recordings.length === 0 ? (
        <p>No session recordings are available.</p>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {recordings.map((recording) => {
            const session = recording.session || {};
            return (
              <article
                key={recording.id}
                style={{ display: "grid", gap: 10, padding: 16, border: "1px solid #e6dcf6", borderRadius: 14, background: "#fff" }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                  <div>
                    <strong>{session.session_type || "Session"} · {session.student?.username || "Member"} and {session.provider?.username || "Provider"}</strong>
                    <div style={{ marginTop: 4, color: "#6d5b82", fontSize: 13 }}>
                      Recorded {formatDate(recording.created_at)} · {formatBytes(recording.file_size_bytes)} · {recording.mime_type}
                    </div>
                  </div>
                  <span style={{ fontWeight: 700, color: recording.reviewed_at ? "#187443" : "#8a5b12" }}>
                    {recording.reviewed_at ? `Reviewed ${formatDate(recording.reviewed_at)}` : "Needs review"}
                  </span>
                </div>

                {audioUrls[recording.id] ? (
                  <audio
                    controls
                    preload="none"
                    src={audioUrls[recording.id]}
                    onEnded={() => setFullyPlayedIds((current) => new Set(current).add(recording.id))}
                    onError={() => {
                      setAudioUrls((current) => {
                        const next = { ...current };
                        delete next[recording.id];
                        return next;
                      });
                      notify("The secure audio link expired. Request playback again.");
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    className="adm-btn-soft"
                    onClick={() => void playRecording(recording.id)}
                    disabled={busyId === recording.id}
                  >
                    {busyId === recording.id ? "Preparing audio…" : "Play recording"}
                  </button>
                )}

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {!recording.reviewed_at && (
                    <button
                      type="button"
                      className="adm-btn-primary"
                      onClick={() => void markReviewed(recording.id)}
                      disabled={busyId === recording.id || !fullyPlayedIds.has(recording.id)}
                      title={!fullyPlayedIds.has(recording.id) ? "Play the complete recording before marking it reviewed." : ""}
                    >
                      {fullyPlayedIds.has(recording.id) ? "Mark reviewed" : "Listen before review"}
                    </button>
                  )}
                  {recording.reviewed_at && (
                    <button
                      type="button"
                      className="adm-btn-soft"
                      onClick={() => void deleteRecording(recording.id)}
                      disabled={busyId === recording.id}
                      style={{ color: "#a4262c" }}
                    >
                      Delete recording
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
