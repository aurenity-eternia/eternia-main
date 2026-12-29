import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Music,
  Headphones,
  Lock,
  Sparkles,
  Wallet,
} from "lucide-react";
import { api } from "../../api";
import { payForService } from "../../utils/servicePayment";
import "../../style/SoundTherapyTab.css";

const CARD_GRADIENTS = [
  "linear-gradient(145deg, #0e221d 0%, #193b32 58%, #0b1a16 100%)",
  "linear-gradient(145deg, #1b1035 0%, #311a5c 58%, #140b29 100%)",
  "linear-gradient(145deg, #0d2137 0%, #173a5e 58%, #0a1829 100%)",
  "linear-gradient(145deg, #231338 0%, #3e2063 58%, #180c26 100%)",
];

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
  const [playingId, setPlayingId] = useState(null);
  const [activeAudioId, setActiveAudioId] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [unlockingId, setUnlockingId] = useState(null);
  const [liveBalance, setLiveBalance] = useState(balance);

  const isIndividual =
    String(profile?.registration_type || "").toUpperCase() === "INDIVIDUAL";

  const audioRefs = useRef({});

  useEffect(() => {
    setLiveBalance(balance);
  }, [balance]);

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
      Object.values(audioRefs.current).forEach((el) => el?.pause());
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

  function handleAudioPlay(sound) {
    Object.entries(audioRefs.current).forEach(([id, el]) => {
      if (String(id) !== String(sound.id) && el && !el.paused) {
        el.pause();
      }
    });

    setActiveAudioId(sound.id);

    if (playingId !== sound.id) {
      setPlayingId(sound.id);
      api(`/user/sounds/${sound.id}/play`, { method: "POST" }).catch(() => {});
    }
  }

  return (
    <div className="usr-section">
      <div className="snd-wrapper">
        {/* HERO HEADER */}
        <div className="snd-hero">
          <div>
            <div className="snd-badge">
              <Sparkles size={13} strokeWidth={2.2} />
              <span>WELLBEING LIBRARY · CURATED SOUNDSCAPES</span>
            </div>
            <h1>Sound Therapy</h1>
            <p className="snd-hero-sub">
              Calm ambient audio for focus, rest, and emotional decompression.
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
          </div>
        </div>

        {/* CATEGORY CHIPS + SEARCH */}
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
              placeholder="Search soundscapes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* SOUND LIBRARY GRID */}
        {filteredSounds.length === 0 ? (
          <div className="snd-empty-state">
            <div className="snd-empty-icon">
              <Music size={22} />
            </div>
            <strong style={{ display: "block", color: "#160c28", fontSize: "1rem" }}>
              No soundscapes match your filter
            </strong>
            <span style={{ fontSize: "0.85rem" }}>
              Try selecting &ldquo;All&rdquo; or clearing your search query.
            </span>
          </div>
        ) : (
          <div className="snd-grid">
            {filteredSounds.map((s, idx) => {
              const isFree =
                globalFree || !s.is_paid || Number(s.price_eternian) <= 0;
              const canPlay =
                isFree || s.is_unlocked || (unlockedIds || []).includes(s.id);
              const isCurrentlyPlaying = activeAudioId === s.id;
              const bannerBg = CARD_GRADIENTS[idx % CARD_GRADIENTS.length];

              const statusClass = isFree
                ? "snd-status-pill--free"
                : canPlay
                  ? "snd-status-pill--unlocked"
                  : "snd-status-pill--paid";

              return (
                <div
                  key={s.id}
                  className={`snd-card ${isCurrentlyPlaying ? "is-playing" : ""}`}
                >
                  <div className="snd-card-banner" style={{ background: bannerBg }}>
                    <div className="snd-banner-left">
                      <div className="snd-disc-icon">
                        {isCurrentlyPlaying ? (
                          <div className="snd-eq-bars">
                            <span style={{ animationDelay: "0s" }} />
                            <span style={{ animationDelay: "0.2s" }} />
                            <span style={{ animationDelay: "0.4s" }} />
                            <span style={{ animationDelay: "0.15s" }} />
                          </div>
                        ) : (
                          <Music size={22} color="#a7f3d0" />
                        )}
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <h4 className="snd-track-title">{s.title}</h4>
                        <span className="snd-track-sub">
                          {isCurrentlyPlaying
                            ? "Now Playing"
                            : "Guided Ambient Audio"}
                        </span>
                      </div>
                    </div>

                    <span className={`snd-status-pill ${statusClass}`}>
                      {isFree
                        ? "FREE"
                        : canPlay
                          ? "UNLOCKED"
                          : `${s.price_eternian} ${isIndividual ? "INR" : "ETN"}`}
                    </span>
                  </div>

                  <div className="snd-card-body">
                    <div className="snd-meta-row">
                      <span className="snd-cat-pill">
                        {s.category || "Relaxation"}
                      </span>
                      <span className="snd-plays-meta">
                        <Headphones size={14} />
                        <span>{s.plays_count || 0} plays</span>
                      </span>
                    </div>

                    {canPlay ? (
                      <audio
                        ref={(el) => {
                          audioRefs.current[s.id] = el;
                        }}
                        className="snd-audio-player"
                        controls
                        src={s.audio_url}
                        onPlay={() => handleAudioPlay(s)}
                        onPause={() => {
                          if (activeAudioId === s.id) setActiveAudioId(null);
                        }}
                        onEnded={() => {
                          if (activeAudioId === s.id) setActiveAudioId(null);
                        }}
                      />
                    ) : (
                      <div className="snd-unlock-row">
                        <span className="snd-unlock-label">
                          <Lock size={14} />
                          <span>Premium Sanctuary Track</span>
                        </span>
                        <button
                          type="button"
                          className="snd-unlock-btn"
                          disabled={unlockingId === s.id}
                          onClick={() => handleUnlockTrack(s)}
                        >
                          {unlockingId === s.id
                            ? "Unlocking..."
                            : `Unlock (${s.price_eternian} ${isIndividual ? "₹" : "ETN"})`}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}