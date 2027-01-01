import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Music,
  Headphones,
  Lock,
  Sparkles,
  Wallet,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat,
  Volume2,
  VolumeX,
} from "lucide-react";
import { api } from "../../api";
import { payForService } from "../../utils/servicePayment";
import "../../style/SoundTherapyTab.css";

const COVER_GRADIENTS = [
  "linear-gradient(135deg, #2d0c57 0%, #6d4aff 100%)",
  "linear-gradient(135deg, #0e2a25 0%, #2b7a57 100%)",
  "linear-gradient(135deg, #3b126e 0%, #b59fd9 100%)",
  "linear-gradient(135deg, #1b1534 0%, #4c1d95 100%)",
];

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export default function SoundTherapyTab({
  sounds: initialSounds = [],
  unlockedIds = [],
  balance = 0,
  globalFree = false,
  profile = null,
  onRefresh,
  notify,
}) {
  const [sounds, setSounds] = useState(initialSounds);
  const [loggedPlayIds, setLoggedPlayIds] = useState([]);
  const [currentTrack, setCurrentTrack] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [isLooping, setIsLooping] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [unlockingId, setUnlockingId] = useState(null);
  const [liveBalance, setLiveBalance] = useState(balance);

  const isIndividual =
    String(profile?.registration_type || "").toUpperCase() === "INDIVIDUAL";

  const audioRef = useRef(null);

  useEffect(() => {
    setLiveBalance(balance);
  }, [balance]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.loop = isLooping;
    }
  }, [isLooping]);

  async function fetchFreshSounds() {
    try {
      const res = await api("/user/sounds");
      if (Array.isArray(res?.sounds)) {
        setSounds(res.sounds);
      }
    } catch {
      if (initialSounds.length > 0) {
        setSounds(initialSounds);
      }
    }
  }

  useEffect(() => {
    if (initialSounds.length > 0) {
      setSounds(initialSounds);
    }
    fetchFreshSounds();
    return () => {
      audioRef.current?.pause();
    };
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set((sounds || []).map((s) => s.category).filter(Boolean))
    );
    return ["All", ...unique];
  }, [sounds]);

  const filteredSounds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (sounds || []).filter((s) => {
      const matchesCat =
        selectedCategory === "All" || s.category === selectedCategory;
      const matchesSearch =
        !q ||
        (s.title || "").toLowerCase().includes(q) ||
        (s.category || "").toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [sounds, selectedCategory, searchQuery]);

  const playableTracks = useMemo(
    () =>
      filteredSounds.filter((s) => {
        const isFree =
          globalFree || !s.is_paid || Number(s.price_eternian) <= 0;
        return isFree || s.is_unlocked || (unlockedIds || []).includes(s.id);
      }),
    [filteredSounds, globalFree, unlockedIds]
  );

  function canPlayTrack(sound) {
    const isFree =
      globalFree || !sound.is_paid || Number(sound.price_eternian) <= 0;
    return (
      isFree || sound.is_unlocked || (unlockedIds || []).includes(sound.id)
    );
  }

  function logPlayOnce(sound) {
    if (loggedPlayIds.includes(sound.id)) return;
    setLoggedPlayIds((prev) => [...prev, sound.id]);
    api(`/user/sounds/${sound.id}/play`, { method: "POST" }).catch(() => {});
  }

  async function handleSelectOrToggle(sound) {
    if (!canPlayTrack(sound)) return;

    const audio = audioRef.current;
    if (!audio) return;

    if (currentTrack?.id === sound.id) {
      if (isPlaying) {
        audio.pause();
      } else {
        await audio.play().catch(() => {});
      }
      return;
    }

    setCurrentTrack(sound);
    setCurrentTime(0);
    setDuration(0);
    audio.src = sound.audio_url;
    audio.load();
    await audio.play().catch(() => {});
    logPlayOnce(sound);
  }

  function handleStepTrack(direction) {
    if (!playableTracks.length) return;
    const currentIndex = playableTracks.findIndex(
      (t) => t.id === currentTrack?.id
    );
    const nextIndex =
      currentIndex === -1
        ? 0
        : (currentIndex + direction + playableTracks.length) %
          playableTracks.length;
    void handleSelectOrToggle(playableTracks[nextIndex]);
  }

  function handleSeek(event) {
    const nextTime = Number(event.target.value);
    setCurrentTime(nextTime);
    if (audioRef.current) {
      audioRef.current.currentTime = nextTime;
    }
  }

  async function handleUnlockTrack(sound) {
    setUnlockingId(sound.id);
    try {
      const paymentOrderId = isIndividual
        ? await payForService("SOUND_THERAPY", { soundId: sound.id })
        : null;
      const res = await api(`/user/sounds/${sound.id}/unlock`, {
        method: "POST",
        body: JSON.stringify({ paymentOrderId }),
      });
      if (typeof res.newBalance === "number") {
        setLiveBalance(res.newBalance);
      }
      if (notify) notify(`Unlocked "${sound.title}"!`);
      await fetchFreshSounds();
      if (onRefresh) onRefresh();
    } catch (err) {
      if (notify) notify(err.message);
    } finally {
      setUnlockingId(null);
    }
  }

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="usr-section">
      <div className={`snd-wrapper ${currentTrack ? "has-dock" : ""}`}>
        <audio
          ref={audioRef}
          preload="metadata"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
          onEnded={() => {
            if (!isLooping && playableTracks.length > 1) {
              handleStepTrack(1);
            } else {
              setIsPlaying(false);
            }
          }}
        />

        {/* SPOTIFY-STYLE SANCTUARY HEADER */}
        <div className="snd-hero">
          <div className="snd-hero-cover">
            <Headphones size={34} strokeWidth={2} />
          </div>

          <div className="snd-hero-copy">
            <div className="snd-badge">
              <Sparkles size={12} strokeWidth={2.2} />
              <span>Eternia Sanctuary · Playlist</span>
            </div>
            <h1>Sound Therapy</h1>
            <p className="snd-hero-sub">
              Calm ambient audio for focus, rest, and emotional decompression ·{" "}
              <strong>{filteredSounds.length}</strong> tracks
            </p>
          </div>

          <div className="snd-header-right">
            {globalFree && (
              <div className="snd-wallet-pill snd-wallet-pill--free">
                <span>All Tracks Free Event</span>
              </div>
            )}
            {!isIndividual && (
              <div className="snd-wallet-pill">
                <Wallet size={15} color="#5c347d" />
                <span>{liveBalance} ETN</span>
              </div>
            )}
            {playableTracks.length > 0 && (
              <button
  type="button"
  className="snd-dock-play"
  aria-label={isPlaying ? "Pause" : "Play"}
  onClick={() => void handleSelectOrToggle(currentTrack)}
>
  {isPlaying ? (
    <Pause size={17} strokeWidth={2.4} />
  ) : (
    <Play size={17} strokeWidth={2.4} fill="currentColor" />
  )}
</button>
            )}
          </div>
        </div>

        {/* FILTER CHIPS + SEARCH */}
        <div className="snd-controls-bar">
          <div className="snd-chip-strip">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`snd-cat-chip ${selectedCategory === cat ? "active" : ""}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="snd-search-wrap">
            <Search size={15} className="snd-search-icon" />
            <input
              type="text"
              className="snd-search-input"
              placeholder="Search tracks or moods..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* TRACK LIST */}
        {filteredSounds.length === 0 ? (
          <div className="snd-empty-state">
            <div className="snd-empty-icon">
              <Music size={22} />
            </div>
            <strong>No soundscapes match your filter</strong>
            <span>Try selecting &ldquo;All&rdquo; or clearing your search query.</span>
          </div>
        ) : (
          <div className="snd-tracklist" role="list">
            <div className="snd-tracklist-head" aria-hidden="true">
              <span>#</span>
              <span>Title</span>
              <span>Category</span>
              <span>Plays</span>
              <span className="snd-col-right">Access</span>
            </div>

            {filteredSounds.map((s, idx) => {
              const isFree =
                globalFree || !s.is_paid || Number(s.price_eternian) <= 0;
              const playable = canPlayTrack(s);
              const isActive = currentTrack?.id === s.id;
              const isRowPlaying = isActive && isPlaying;
              const coverBg = COVER_GRADIENTS[idx % COVER_GRADIENTS.length];

              const statusClass = isFree
                ? "snd-status-pill--free"
                : playable
                  ? "snd-status-pill--unlocked"
                  : "snd-status-pill--paid";

              return (
                <div
                  key={s.id}
                  role="listitem"
                  className={`snd-row ${isActive ? "is-active" : ""} ${
                    !playable ? "is-locked" : ""
                  }`}
                  onClick={() => playable && void handleSelectOrToggle(s)}
                >
                  <div className="snd-row-index">
                    {isRowPlaying ? (
                      <div className="snd-eq-bars" aria-label="Playing">
                        <span style={{ animationDelay: "0s" }} />
                        <span style={{ animationDelay: "0.2s" }} />
                        <span style={{ animationDelay: "0.4s" }} />
                      </div>
                    ) : (
                      <>
                        <span className="snd-num">{idx + 1}</span>
                        {playable ? (
                          <button
                            type="button"
                            className="snd-row-play"
                            aria-label={`Play ${s.title}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleSelectOrToggle(s);
                            }}
                          >
                            <Play size={14} fill="currentColor" />
                          </button>
                        ) : (
                          <Lock size={13} className="snd-row-lock" />
                        )}
                      </>
                    )}
                  </div>

                  <div className="snd-row-track">
                    <div className="snd-row-art" style={{ background: coverBg }}>
                      <Music size={17} color="#ffffff" />
                    </div>
                    <div className="snd-row-titles">
                      <span className="snd-track-title">{s.title}</span>
                      <span className="snd-track-sub">
                        {isRowPlaying ? "Now Playing" : "Guided Ambient Audio"}
                      </span>
                    </div>
                  </div>

                  <div className="snd-row-cat">
                    <span className="snd-cat-pill">{s.category || "Relaxation"}</span>
                  </div>

                  <div className="snd-row-plays">
                    <Headphones size={13} />
                    <span>{s.plays_count || 0}</span>
                  </div>

                  <div
                    className="snd-row-action"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {playable ? (
                      <span className={`snd-status-pill ${statusClass}`}>
                        {isFree ? "FREE" : "UNLOCKED"}
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="snd-unlock-btn"
                        disabled={unlockingId === s.id}
                        onClick={() => void handleUnlockTrack(s)}
                      >
                        {unlockingId === s.id
                          ? "Unlocking..."
                          : `Unlock · ${s.price_eternian} ${isIndividual ? "₹" : "ETN"}`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* STICKY SPOTIFY-STYLE BOTTOM PLAYER DOCK */}
        {currentTrack && (
          <div className="snd-dock" role="region" aria-label="Now playing bar">
            <div className="snd-dock-track">
              <div className="snd-dock-art">
                <Music size={18} />
              </div>
              <div className="snd-dock-meta">
                <strong>{currentTrack.title}</strong>
                <span>{currentTrack.category || "Relaxation"}</span>
              </div>
            </div>

            <div className="snd-dock-center">
              <div className="snd-dock-controls">
                <button
                  type="button"
                  className="snd-icon-btn"
                  aria-label="Previous track"
                  onClick={() => handleStepTrack(-1)}
                >
                  <SkipBack size={16} />
                </button>
                <button
                  type="button"
                  className="snd-dock-play"
                  aria-label={isPlaying ? "Pause" : "Play"}
                  onClick={() => void handleSelectOrToggle(currentTrack)}
                >
                  {isPlaying ? (
                    <Pause size={18} />
                  ) : (
                    <Play size={18} fill="currentColor" />
                  )}
                </button>
                <button
                  type="button"
                  className="snd-icon-btn"
                  aria-label="Next track"
                  onClick={() => handleStepTrack(1)}
                >
                  <SkipForward size={16} />
                </button>
                <button
                  type="button"
                  className={`snd-icon-btn ${isLooping ? "is-on" : ""}`}
                  aria-pressed={isLooping}
                  aria-label="Toggle loop"
                  onClick={() => setIsLooping((v) => !v)}
                >
                  <Repeat size={15} />
                </button>
              </div>

              <div className="snd-progress-wrap">
                <span>{formatTime(currentTime)}</span>
                <input
                  type="range"
                  className="snd-progress-slider"
                  min={0}
                  max={duration || 100}
                  step={0.1}
                  value={currentTime}
                  style={{ "--pct": `${progressPct}%` }}
                  onChange={handleSeek}
                  aria-label="Seek audio"
                />
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            <div className="snd-dock-volume">
              <button
                type="button"
                className="snd-icon-btn"
                aria-label={isMuted ? "Unmute" : "Mute"}
                onClick={() => setIsMuted((m) => !m)}
              >
                {isMuted || volume === 0 ? (
                  <VolumeX size={16} />
                ) : (
                  <Volume2 size={16} />
                )}
              </button>
              <input
                type="range"
                className="snd-volume-slider"
                min={0}
                max={1}
                step={0.02}
                value={isMuted ? 0 : volume}
                onChange={(e) => {
                  setIsMuted(false);
                  setVolume(Number(e.target.value));
                }}
                aria-label="Volume"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}