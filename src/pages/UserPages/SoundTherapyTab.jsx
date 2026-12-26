import React, { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../api";
import { payForService } from "../../utils/servicePayment";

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
  const isIndividual = String(profile?.registration_type || "").toUpperCase() === "INDIVIDUAL";

  const [progressMap, setProgressMap] = useState({});
  const [claimedMap, setClaimedMap] = useState({});

  const audioRefs = useRef({});
  const listenedSecondsRef = useRef({});
  const lastTickRef = useRef({});
  const claimedIdsRef = useRef(new Set());

  useEffect(() => {
    setLiveBalance(balance);
  }, [balance]);

  // Hydrate permanent claimed state & saved listen progress from backend response
  function hydrateSoundState(list) {
    setSounds(list);
    const nextClaimed = {};
    const nextProgress = {};

    (list || []).forEach((s) => {
      const alreadyClaimed = Boolean(
        s.xp_claimed || s.user_progress?.reward_claimed
      );
      if (alreadyClaimed) {
        claimedIdsRef.current.add(s.id);
        nextClaimed[s.id] = true;
        nextProgress[s.id] = 100;
      }

      const savedSecs = Number(
        s.listened_seconds ?? s.user_progress?.listened_seconds ?? 0
      );
      if (savedSecs > 0 && !listenedSecondsRef.current[s.id]) {
        listenedSecondsRef.current[s.id] = savedSecs;
      }

      const savedPct = Math.round(Number(s.user_progress?.completion_pct || 0));
      if (savedPct > 0) {
        nextProgress[s.id] = Math.max(nextProgress[s.id] || 0, savedPct);
      }
    });

    setClaimedMap((prev) => ({ ...prev, ...nextClaimed }));
    setProgressMap((prev) => ({ ...prev, ...nextProgress }));
  }

  async function fetchFreshSounds() {
    try {
      const res = await api("/user/sounds");
      if (Array.isArray(res?.sounds)) {
        hydrateSoundState(res.sounds);
      }
    } catch {
      if (initialSounds.length > 0) {
        hydrateSoundState(initialSounds);
      }
    }
  }

  useEffect(() => {
    if (initialSounds.length > 0) {
      hydrateSoundState(initialSounds);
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

    lastTickRef.current[sound.id] = Date.now();
    setActiveAudioId(sound.id);

    if (playingId !== sound.id) {
      setPlayingId(sound.id);
      api(`/user/sounds/${sound.id}/play`, { method: "POST" }).catch(() => {});
    }
  }

  function checkAndTransferReward(sound, accumulated, duration) {
    const alreadyRewarded = Boolean(
      sound.xp_claimed ||
        sound.user_progress?.reward_claimed ||
        claimedMap[sound.id] ||
        claimedIdsRef.current.has(sound.id)
    );
    if (alreadyRewarded) return;

    const pct = Math.min(100, Math.round((accumulated / duration) * 100));
    setProgressMap((prev) => ({
      ...prev,
      [sound.id]: Math.max(prev[sound.id] || 0, pct),
    }));

    if (pct >= 70 && !claimedIdsRef.current.has(sound.id)) {
      claimedIdsRef.current.add(sound.id);

      api(`/user/sounds/${sound.id}/progress`, {
        method: "POST",
        body: JSON.stringify({
          listenedSeconds: Math.ceil(accumulated),
          totalDuration: Math.floor(duration),
        }),
      })
        .then((res) => {
          setClaimedMap((prev) => ({ ...prev, [sound.id]: true }));
          setProgressMap((prev) => ({ ...prev, [sound.id]: 100 }));
          setSounds((prev) =>
            prev.map((item) =>
              item.id === sound.id ? { ...item, xp_claimed: true } : item
            )
          );

          if (typeof res.newBalance === "number") {
            setLiveBalance(res.newBalance);
          }

          if ((res.rewardAwarded || res.xpAwarded > 0) && !res.alreadyClaimed) {
            if (notify) {
              notify(
                res.message ||
                  `🎉 70% completed! +${res.xpEarned ?? res.xpAwarded ?? sound.xp_reward ?? 25} XP transferred!`
              );
            }
            if (onRefresh) onRefresh();
          }
        })
        .catch((err) => {
          claimedIdsRef.current.delete(sound.id);
          if (notify) notify(err.message || "Failed to transfer reward.");
        });
    }
  }

  function handleTimeUpdate(e, sound) {
    const audio = e.currentTarget;
    if (!audio.duration || audio.paused) return;

    const alreadyRewarded = Boolean(
      sound.xp_claimed ||
        sound.user_progress?.reward_claimed ||
        claimedMap[sound.id] ||
        claimedIdsRef.current.has(sound.id)
    );

    if (alreadyRewarded) return;

    const now = Date.now();
    const prevTick = lastTickRef.current[sound.id] || now;
    const deltaSec = Math.min(1.5, (now - prevTick) / 1000);
    lastTickRef.current[sound.id] = now;

    const baseSeconds =
      listenedSecondsRef.current[sound.id] ??
      Number(sound.listened_seconds ?? sound.user_progress?.listened_seconds ?? 0);
    const accumulated = baseSeconds + deltaSec;
    listenedSecondsRef.current[sound.id] = accumulated;

    checkAndTransferReward(sound, accumulated, audio.duration);
  }

  return (
    <div className="usr-section">
      <style>{`
        @keyframes sndEqBar {
          0%, 100% { height: 5px; }
          50% { height: 18px; }
        }
        .snd-top-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          margin-bottom: 1.35rem;
          flex-wrap: wrap;
        }
        .snd-top-bar h1 {
          margin: 2px 0 4px;
          font-size: clamp(1.55rem, 4.2vw, 2rem);
          font-weight: 800;
          color: #160c28;
          letter-spacing: -0.02em;
        }
        .snd-header-right {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .snd-wallet-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: #ffffff;
          border: 1px solid #e4d8f8;
          border-radius: 999px;
          padding: 9px 18px;
          font-size: 0.85rem;
          font-weight: 700;
          color: #24074d;
          box-shadow: 0 8px 20px rgba(45, 16, 84, 0.05);
          white-space: nowrap;
        }
        .snd-controls-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 1.4rem;
          flex-wrap: wrap;
        }
        .snd-chip-strip {
          display: flex;
          align-items: center;
          gap: 8px;
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          scrollbar-width: none;
          max-width: 100%;
          padding-bottom: 2px;
        }
        .snd-chip-strip::-webkit-scrollbar {
          display: none;
        }
        .snd-cat-chip {
          width: auto !important;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          white-space: nowrap;
          flex-shrink: 0;
          padding: 7px 16px;
          border-radius: 999px;
          border: 1px solid #e3d7f7;
          background: #ffffff;
          color: #4b3b66;
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.18s ease;
        }
        .snd-cat-chip:hover {
          border-color: #7c3aed;
          color: #24074d;
        }
        .snd-cat-chip.active {
          background: #24074d;
          border-color: #24074d;
          color: #ffffff;
          box-shadow: 0 4px 12px rgba(36, 7, 77, 0.2);
        }
        .snd-search-wrap {
          position: relative;
          width: 260px;
          max-width: 100%;
        }
        .snd-search-wrap svg {
          position: absolute;
          left: 14px;
          top: 50%;
          transform: translateY(-50%);
          color: #8b7ca6;
          pointer-events: none;
        }
        .snd-search-input {
          width: 100%;
          padding: 9px 14px 9px 38px;
          border-radius: 999px;
          border: 1px solid #e4daf5;
          background: #ffffff;
          color: #160c28;
          font-size: 16px;
          outline: none;
          box-sizing: border-box;
          box-shadow: 0 4px 12px rgba(45, 16, 84, 0.03);
        }
        .snd-search-input:focus {
          border-color: #6d28d9;
          box-shadow: 0 0 0 3px rgba(109, 40, 217, 0.1);
        }
        .snd-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 20px;
        }
        .snd-card {
          background: rgba(255, 255, 255, 0.96);
          border-radius: 22px;
          overflow: hidden;
          border: 1px solid #ebe2fa;
          box-shadow: 0 12px 30px rgba(45, 16, 84, 0.05);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          min-width: 0;
          transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1),
                      box-shadow 0.22s ease,
                      border-color 0.22s ease;
        }
        .snd-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 18px 38px rgba(45, 16, 84, 0.11);
          border-color: #cbb5f2;
        }
        .snd-card.is-playing {
          border-color: #34d399;
          box-shadow: 0 16px 36px rgba(16, 185, 129, 0.16);
        }
        .snd-card-banner {
          position: relative;
          padding: 20px 22px;
          color: #ffffff;
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 12px;
        }
        .snd-disc-icon {
          width: 46px;
          height: 46px;
          border-radius: 14px;
          background: rgba(255, 255, 255, 0.12);
          border: 1px solid rgba(255, 255, 255, 0.24);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .snd-eq-bars {
          display: inline-flex;
          align-items: flex-end;
          gap: 3px;
          height: 18px;
        }
        .snd-eq-bars span {
          width: 3px;
          border-radius: 999px;
          background: #6ee7b7;
          animation: sndEqBar 0.85s ease-in-out infinite;
        }
        .snd-status-pill {
          padding: 5px 12px;
          border-radius: 999px;
          font-size: 0.72rem;
          font-weight: 800;
          letter-spacing: 0.04em;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .snd-card-body {
          padding: 18px 22px 20px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .snd-meta-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          font-size: 0.78rem;
          color: #6b5e82;
          flex-wrap: wrap;
        }
        .snd-cat-pill {
          padding: 3px 10px;
          border-radius: 999px;
          background: #f3ecfc;
          color: #4c1d95;
          font-weight: 700;
          font-size: 0.74rem;
        }
        .snd-progress-track {
          width: 100%;
          height: 6px;
          border-radius: 999px;
          background: #efe7fb;
          overflow: hidden;
        }
        .snd-progress-fill {
          height: 100%;
          border-radius: 999px;
          transition: width 0.25s ease;
        }
        .snd-audio-player {
          width: 100%;
          height: 40px;
          border-radius: 999px;
          outline: none;
        }
        .snd-unlock-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 10px 14px;
          border-radius: 14px;
          background: #faf7ff;
          border: 1px dashed #d8c7f5;
          flex-wrap: wrap;
        }
        .snd-unlock-btn {
          width: auto !important;
          white-space: nowrap;
          padding: 8px 18px;
          border-radius: 999px;
          border: none;
          background: linear-gradient(90deg, #4c1d95 0%, #24074d 100%);
          color: #ffffff;
          font-size: 0.82rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 6px 14px rgba(36, 7, 77, 0.22);
          transition: transform 0.18s ease, box-shadow 0.18s ease;
        }
        .snd-unlock-btn:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 8px 18px rgba(36, 7, 77, 0.3);
        }
        .snd-unlock-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        @media (max-width: 860px) {
          .snd-grid {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 600px) {
          .snd-search-wrap {
            width: 100%;
          }
          .snd-card-banner,
          .snd-card-body {
            padding: 16px;
          }
          .snd-unlock-btn {
            width: 100% !important;
          }
        }
      `}</style>

      {/* HEADER + WALLET BALANCE */}
      <div className="snd-top-bar">
        <div>
          <div className="usr-kicker">WELLBEING LIBRARY · CURATED SOUNDSCAPES</div>
          <h1>Sound Therapy</h1>
          <p className="usr-sub">
            Listen to 70% of any soundscape to earn one-time Wellbeing XP.
          </p>
        </div>

        <div className="snd-header-right">
          {globalFree && (
            <div
              className="snd-wallet-pill"
              style={{ background: "#dcfce7", borderColor: "#bbf7d0", color: "#15803d" }}
            >
              <span>✨ All Tracks Free Event</span>
            </div>
          )}
          {!isIndividual && <div className="snd-wallet-pill">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4c1d95" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v10M9 10h6M9 14h6" />
            </svg>
            <span>{liveBalance} ETN</span>
          </div>}
        </div>
      </div>

      {/* CATEGORY CHIPS + SEARCH INPUT */}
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
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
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
        <div
          style={{
            textAlign: "center",
            padding: "3rem 1.5rem",
            background: "#ffffff",
            borderRadius: "22px",
            border: "1px solid #ebe2fa",
            color: "#6b5e82",
          }}
        >
          <div style={{ fontSize: "2rem", marginBottom: "8px" }}>🎵</div>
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
            const isFree = globalFree || !s.is_paid || Number(s.price_eternian) <= 0;
            const canPlay =
              isFree || s.is_unlocked || (unlockedIds || []).includes(s.id);
            const isCurrentlyPlaying = activeAudioId === s.id;
            const bannerBg = CARD_GRADIENTS[idx % CARD_GRADIENTS.length];

            const isClaimed = Boolean(
              s.xp_claimed ||
                s.user_progress?.reward_claimed ||
                claimedMap[s.id]
            );
            const currentPct = isClaimed
              ? 100
              : Math.max(
                  progressMap[s.id] || 0,
                  Math.round(Number(s.user_progress?.completion_pct || 0))
                );
            const targetFillPct = Math.min(100, Math.round((currentPct / 70) * 100));

            return (
              <div
                key={s.id}
                className={`snd-card ${isCurrentlyPlaying ? "is-playing" : ""}`}
              >
                <div className="snd-card-banner" style={{ background: bannerBg }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
                    <div className="snd-disc-icon">
                      {isCurrentlyPlaying ? (
                        <div className="snd-eq-bars">
                          <span style={{ animationDelay: "0s" }} />
                          <span style={{ animationDelay: "0.2s" }} />
                          <span style={{ animationDelay: "0.4s" }} />
                          <span style={{ animationDelay: "0.15s" }} />
                        </div>
                      ) : (
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#a7f3d0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M9 18V5l12-2v13" />
                          <circle cx="6" cy="18" r="3" />
                          <circle cx="18" cy="16" r="3" />
                        </svg>
                      )}
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <h4
                        style={{
                          margin: "0 0 3px",
                          fontSize: "1.06rem",
                          fontWeight: 800,
                          color: "#ffffff",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {s.title}
                      </h4>
                      <span
                        style={{
                          fontSize: "0.76rem",
                          color: "rgba(255, 255, 255, 0.78)",
                        }}
                      >
                        {isCurrentlyPlaying ? "● Now Playing" : "Guided Ambient Audio"}
                      </span>
                    </div>
                  </div>

                  <span
                    className="snd-status-pill"
                    style={
                      isFree
                        ? { background: "rgba(167, 243, 208, 0.2)", color: "#a7f3d0", border: "1px solid rgba(167, 243, 208, 0.35)" }
                        : canPlay
                        ? { background: "rgba(233, 213, 255, 0.2)", color: "#f3e8ff", border: "1px solid rgba(233, 213, 255, 0.35)" }
                        : { background: "rgba(250, 204, 21, 0.2)", color: "#fde68a", border: "1px solid rgba(250, 204, 21, 0.4)" }
                    }
                  >
                    {isFree ? "FREE" : canPlay ? "UNLOCKED" : `${s.price_eternian} ${isIndividual ? "INR" : "ETN"}`}
                  </span>
                </div>

                <div className="snd-card-body">
                  <div className="snd-meta-row">
                    <span className="snd-cat-pill">{s.category || "Relaxation"}</span>
                    <span
                      style={{
                        fontWeight: 700,
                        color: isClaimed ? "#15803d" : "#4c1d95",
                      }}
                    >
                      {isClaimed
                        ? `✅ Claimed (+${s.xp_reward ?? 25} XP · +${s.etn_reward ?? 5} ETN)`
                        : `🎁 ${currentPct}% / 70% (+${s.xp_reward ?? 25} XP · +${s.etn_reward ?? 5} ETN)`}
                    </span>
                    <span>🎧 {s.plays_count || 0} plays</span>
                  </div>

                  <div className="snd-progress-track">
                    <div
                      className="snd-progress-fill"
                      style={{
                        width: `${isClaimed ? 100 : targetFillPct}%`,
                        background: isClaimed
                          ? "#16a34a"
                          : "linear-gradient(90deg, #7c3aed 0%, #24074d 100%)",
                      }}
                    />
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
                      onTimeUpdate={(e) => handleTimeUpdate(e, s)}
                      onPause={() => {
                        delete lastTickRef.current[s.id];
                        if (activeAudioId === s.id) setActiveAudioId(null);
                      }}
                      onEnded={(e) => {
                        const audio = e.currentTarget;
                        if (!isClaimed) {
                          const now = Date.now();
                          const prevTick = lastTickRef.current[s.id] || now;
                          const deltaSec = Math.min(1.5, (now - prevTick) / 1000);
                          const baseSeconds =
                            listenedSecondsRef.current[s.id] ??
                            Number(s.listened_seconds ?? s.user_progress?.listened_seconds ?? 0);
                          const accumulated = baseSeconds + deltaSec;
                          listenedSecondsRef.current[s.id] = accumulated;

                          if (audio.duration) {
                            checkAndTransferReward(s, accumulated, audio.duration);
                          }
                        }

                        delete lastTickRef.current[s.id];
                        if (activeAudioId === s.id) setActiveAudioId(null);
                      }}
                    />
                  ) : (
                    <div className="snd-unlock-row">
                      <span style={{ fontSize: "0.8rem", color: "#4b3b66", fontWeight: 600 }}>
                        🔒 Premium Sanctuary Track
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
  );
}
