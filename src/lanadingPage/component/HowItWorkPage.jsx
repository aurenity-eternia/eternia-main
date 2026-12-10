import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  ShieldCheck,
  Sparkles,
  QrCode,
  Headphones,
  Users,
  AlertCircle,
} from "lucide-react";
import Navbar from "../component/Navbar";

const WALKTHROUGH_STEPS = [
  {
    step: "01",
    time: "0:00",
    seconds: 0,
    icon: QrCode,
    title: "Scan Campus QR & Stay 100% Anonymous",
    desc: "Join using your institute's SPOC code and a custom alias—no email, phone number, or real name ever stored.",
  },
  {
    step: "02",
    time: "0:04",
    seconds: 4,
    icon: Headphones,
    title: "Vent in BlackBox or Unwind with Sound Therapy",
    desc: "Enter encrypted voice-only rooms to talk freely, chat with Mizu 24/7, or listen to curated grounding audio.",
  },
  {
    step: "03",
    time: "0:08",
    seconds: 8,
    icon: Users,
    title: "Connect with Trained Peers & Certified Experts",
    desc: "Book 1-on-1 peer support chats or private 30-minute video consultations covered by your institution.",
  },
];

function formatTime(secs) {
  if (!Number.isFinite(secs) || secs < 0) return "0:00";
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

export default function HowItWorksPage({
  videoSrc = "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
  posterSrc = "",
}) {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [activeStep, setActiveStep] = useState(0);
  const [videoError, setVideoError] = useState(false);

  async function togglePlay() {
    const vid = videoRef.current;
    if (!vid) return;
    try {
      if (vid.paused) {
        await vid.play();
        setIsPlaying(true);
      } else {
        vid.pause();
        setIsPlaying(false);
      }
    } catch {
      vid.muted = true;
      setIsMuted(true);
      await vid.play();
      setIsPlaying(true);
    }
  }

  function toggleMute() {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setIsMuted(vid.muted);
  }

  function handleFullscreen() {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.requestFullscreen) {
      vid.requestFullscreen();
    } else if (vid.webkitRequestFullscreen) {
      vid.webkitRequestFullscreen();
    }
  }

  function handleScrub(e) {
    const vid = videoRef.current;
    if (!vid || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    vid.currentTime = ratio * duration;
    setCurrentTime(vid.currentTime);
  }

  async function jumpToChapter(index, seconds) {
    setActiveStep(index);
    const vid = videoRef.current;
    if (!vid) return;
    vid.currentTime = Math.min(seconds, duration || seconds);
    try {
      await vid.play();
      setIsPlaying(true);
    } catch {
      vid.muted = true;
      setIsMuted(true);
      await vid.play();
      setIsPlaying(true);
    }
  }

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="hiw-page">
      <style>{`
        .hiw-page {
          min-height: 100vh;
          background:
            radial-gradient(circle at 12% 14%, rgba(169, 139, 203, 0.22) 0%, transparent 45%),
            radial-gradient(circle at 88% 20%, rgba(244, 196, 48, 0.16) 0%, transparent 42%),
            linear-gradient(180deg, #faf6fe 0%, #ffffff 42%, #f7f2fc 100%);
          color: #160e21;
          padding-bottom: 5rem;
          font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }

        .hiw-container {
          max-width: 1080px;
          margin: 0 auto;
          padding: 6.5rem 1.5rem 0;
        }

        .hiw-top-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          margin-bottom: 2rem;
          flex-wrap: wrap;
        }

        .hiw-back-link {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.58rem 1.15rem;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.92);
          border: 1px solid rgba(169, 139, 203, 0.45);
          box-shadow: 0 4px 14px rgba(46, 26, 71, 0.08);
          color: #2e1a47;
          font-size: 0.85rem;
          font-weight: 600;
          text-decoration: none;
          transition: background 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
        }
        .hiw-back-link:hover {
          background: #ffffff;
          border-color: #825eaa;
          transform: translateX(-2px);
        }

        .hiw-badge {
          display: inline-flex;
          align-items: center;
          gap: 0.45rem;
          padding: 0.45rem 1.05rem;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.94);
          border: 1px solid rgba(169, 139, 203, 0.45);
          box-shadow: 0 4px 14px rgba(46, 26, 71, 0.08);
          color: #462c63;
          font-size: 0.74rem;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
        }

        .hiw-header {
          text-align: center;
          max-width: 720px;
          margin: 0 auto 2.5rem;
        }
        .hiw-title {
          margin: 0.5rem 0 0.85rem;
          font-size: clamp(2rem, 4.2vw, 3.1rem);
          font-weight: 800;
          line-height: 1.1;
          letter-spacing: -0.03em;
          color: #160e21;
        }
        .hiw-title span {
          background: linear-gradient(120deg, #2e1a47 0%, #6d4798 52%, #b58316 100%);
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .hiw-sub {
          margin: 0;
          font-size: 1rem;
          line-height: 1.65;
          color: #4d3f63;
          font-weight: 500;
        }

        /* Video Showcase Frame */
        .hiw-video-shell {
          position: relative;
          border-radius: 26px;
          padding: 10px;
          background: linear-gradient(145deg, rgba(255, 255, 255, 0.96), rgba(235, 224, 248, 0.85));
          border: 1px solid rgba(169, 139, 203, 0.45);
          box-shadow: 0 24px 60px rgba(46, 26, 71, 0.16), 0 4px 16px rgba(150, 116, 189, 0.18);
          margin-bottom: 2.5rem;
        }

        .hiw-video-inner {
          position: relative;
          width: 100%;
          min-height: 420px;
          border-radius: 18px;
          overflow: hidden;
          background: #160e21;
          aspect-ratio: 16 / 9;
        }

        .hiw-video-el {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          cursor: pointer;
          z-index: 1;
        }

        .hiw-center-play {
          position: absolute;
          inset: 0;
          width: 100% !important;
          height: 100%;
          margin: 0 !important;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 0.95rem;
          background: radial-gradient(circle, rgba(22, 14, 33, 0.28) 0%, rgba(16, 9, 26, 0.62) 100%);
          border: none;
          color: #ffffff;
          cursor: pointer;
          z-index: 3;
        }

        .hiw-play-circle {
          width: 78px;
          height: 78px;
          border-radius: 50%;
          background: linear-gradient(135deg, #f7cf46 0%, #f4c430 100%);
          color: #160e21;
          border: 2px solid #ffffff;
          box-shadow: 0 0 0 12px rgba(244, 196, 48, 0.28), 0 16px 36px rgba(0, 0, 0, 0.42);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.2s ease;
        }
        .hiw-center-play:hover .hiw-play-circle {
          transform: scale(1.07);
        }

        .hiw-error-box {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 0.6rem;
          padding: 1.5rem;
          text-align: center;
          background: #1c1329;
          color: #f3e8ff;
          z-index: 5;
        }

        /* Sleek Floating Glass Control Bar */
        .hiw-video-bar {
          position: absolute;
          left: 16px;
          right: 16px;
          bottom: 16px;
          padding: 8px 12px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.92);
          backdrop-filter: blur(18px) saturate(165%);
          -webkit-backdrop-filter: blur(18px) saturate(165%);
          border: 1px solid rgba(169, 139, 203, 0.5);
          box-shadow: 0 10px 28px rgba(22, 14, 33, 0.24);
          display: flex;
          align-items: center;
          gap: 12px;
          z-index: 4;
        }

        .hiw-ctrl-btn {
          width: auto !important;
          min-width: unset !important;
          margin: 0 !important;
          flex-shrink: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 7px 14px;
          border-radius: 999px;
          border: 1px solid rgba(169, 139, 203, 0.45);
          background: #ffffff;
          color: #160e21;
          font-size: 0.78rem;
          font-weight: 700;
          white-space: nowrap;
          cursor: pointer;
          transition: background 0.18s ease, border-color 0.18s ease;
        }
        .hiw-ctrl-btn:hover {
          background: #f5effc;
          border-color: #825eaa;
        }
        .hiw-ctrl-btn.primary {
          background: #9674bd;
          border-color: #825eaa;
          color: #ffffff;
        }
        .hiw-ctrl-btn.primary:hover {
          background: #825eaa;
        }
        .hiw-ctrl-btn.icon-only {
          width: 34px !important;
          height: 34px;
          padding: 0 !important;
        }

        .hiw-progress-wrap {
          flex: 1;
          min-width: 80px;
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .hiw-progress-track {
          flex: 1;
          height: 6px;
          border-radius: 999px;
          background: rgba(150, 116, 189, 0.24);
          cursor: pointer;
          position: relative;
          overflow: hidden;
        }
        .hiw-progress-fill {
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #9674bd 0%, #f4c430 100%);
          transition: width 0.1s linear;
        }
        .hiw-time-label {
          font-size: 0.74rem;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
          color: #3b2259;
          white-space: nowrap;
          flex-shrink: 0;
        }

        .hiw-bar-tag {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 0.75rem;
          font-weight: 700;
          color: #5b3b82;
          white-space: nowrap;
          flex-shrink: 0;
        }

        /* 3 Step Chapter Cards */
        .hiw-steps-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 1.25rem;
          margin-bottom: 3rem;
        }

        .hiw-step-card {
          width: 100% !important;
          margin: 0 !important;
          padding: 1.5rem;
          border-radius: 22px;
          background: rgba(255, 255, 255, 0.92);
          border: 1px solid rgba(169, 139, 203, 0.35);
          box-shadow: 0 10px 28px rgba(46, 26, 71, 0.07);
          text-align: left;
          cursor: pointer;
          transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
        }
        .hiw-step-card:hover,
        .hiw-step-card.active {
          transform: translateY(-3px);
          background: #ffffff;
          border-color: #9674bd;
          box-shadow: 0 16px 36px rgba(150, 116, 189, 0.2);
        }

        .hiw-step-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 0.95rem;
        }
        .hiw-step-icon {
          width: 40px;
          height: 40px;
          border-radius: 12px;
          background: rgba(150, 116, 189, 0.16);
          color: #6b4696;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .hiw-step-card.active .hiw-step-icon {
          background: #9674bd;
          color: #ffffff;
        }
        .hiw-time-chip {
          padding: 0.28rem 0.7rem;
          border-radius: 999px;
          background: rgba(244, 196, 48, 0.22);
          border: 1px solid rgba(234, 182, 28, 0.45);
          color: #4a3504;
          font-size: 0.72rem;
          font-weight: 700;
        }
        .hiw-step-card h3 {
          margin: 0 0 0.5rem;
          font-size: 1.04rem;
          font-weight: 700;
          color: #160e21;
        }
        .hiw-step-card p {
          margin: 0;
          font-size: 0.86rem;
          line-height: 1.55;
          color: #544569;
        }

        /* Bottom CTA Banner */
        .hiw-cta-banner {
          padding: 2rem 2.25rem;
          border-radius: 24px;
          background: linear-gradient(135deg, #2e1a47 0%, #4c2c72 58%, #653c94 100%);
          border: 1px solid rgba(169, 139, 203, 0.45);
          box-shadow: 0 20px 44px rgba(46, 26, 71, 0.22);
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1.5rem;
          flex-wrap: wrap;
        }
        .hiw-primary-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.55rem;
          padding: 0.9rem 1.85rem;
          border-radius: 999px;
          background: linear-gradient(135deg, #f7cf46 0%, #f4c430 100%);
          border: 1px solid #eab61c;
          color: #160e21;
          font-size: 0.92rem;
          font-weight: 700;
          text-decoration: none;
          box-shadow: 0 10px 26px rgba(244, 196, 48, 0.35);
          transition: transform 0.2s ease, background 0.2s ease;
        }
        .hiw-primary-btn:hover {
          background: linear-gradient(135deg, #fae078 0%, #f7cf46 100%);
          transform: translateY(-2px);
        }

        @media (max-width: 860px) {
          .hiw-steps-grid {
            grid-template-columns: 1fr;
          }
          .hiw-bar-tag {
            display: none;
          }
          .hiw-video-inner {
            min-height: 260px;
          }
        }
      `}</style>

      {/* <Navbar /> */}

      <div className="hiw-container">
        <div className="hiw-top-bar">
          <Link to="/" className="hiw-back-link">
            <ArrowLeft size={16} />
            <span>Back to Home</span>
          </Link>

          <span className="hiw-badge">
            <Sparkles size={14} color="#f4c430" />
            <span>Platform Walkthrough</span>
          </span>
        </div>

        <header className="hiw-header">
          <h1 className="hiw-title">
            How <span>Eternia</span> Protects &amp; Supports You
          </h1>
          <p className="hiw-sub">
            Watch how students join anonymously via their campus SPOC code, vent in BlackBox voice rooms, and connect with certified mental health experts.
          </p>
        </header>

        {/* Video Player Container */}
        <div className="hiw-video-shell">
          <div className="hiw-video-inner">
            <video
              ref={videoRef}
              className="hiw-video-el"
              src={videoSrc}
              poster={posterSrc || undefined}
              preload="metadata"
              playsInline
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onLoadedMetadata={(e) => {
                setDuration(e.currentTarget.duration);
                setVideoError(false);
              }}
              onError={() => setVideoError(true)}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
              onClick={togglePlay}
            />

            {videoError && (
              <div className="hiw-error-box">
                <AlertCircle size={32} color="#f4c430" />
                <strong>Video could not be loaded</strong>
                <span style={{ fontSize: "0.85rem", color: "#dfd3f5", maxWidth: "420px" }}>
                  Place your MP4 file inside <code>frontend/public/walkthrough.mp4</code> and pass{" "}
                  <code>videoSrc="/walkthrough.mp4"</code>.
                </span>
              </div>
            )}

            {!isPlaying && !videoError && (
              <button
                type="button"
                className="hiw-center-play"
                onClick={togglePlay}
                aria-label="Play walkthrough video"
              >
                <span className="hiw-play-circle">
                  <Play size={30} fill="currentColor" />
                </span>
                <span style={{ fontWeight: 700, fontSize: "0.95rem", letterSpacing: "0.02em" }}>
                  Watch Eternia Walkthrough
                </span>
              </button>
            )}

            {/* Sleek Glass Control Bar */}
            <div className="hiw-video-bar">
              <button
                type="button"
                className="hiw-ctrl-btn primary"
                onClick={togglePlay}
              >
                {isPlaying ? <Pause size={14} /> : <Play size={14} />}
                <span>{isPlaying ? "Pause" : "Play"}</span>
              </button>

              <div className="hiw-progress-wrap">
                <div
                  className="hiw-progress-track"
                  onClick={handleScrub}
                  role="slider"
                  aria-label="Video progress"
                  aria-valuenow={Math.round(progressPct)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="hiw-progress-fill"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <span className="hiw-time-label">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              <span className="hiw-bar-tag">
                <ShieldCheck size={14} color="#7a58a1" />
                <span>Zero-Identity Sanctuary</span>
              </span>

              <button
                type="button"
                className="hiw-ctrl-btn"
                onClick={toggleMute}
              >
                {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                <span>{isMuted ? "Muted" : "Sound On"}</span>
              </button>

              <button
                type="button"
                className="hiw-ctrl-btn icon-only"
                onClick={handleFullscreen}
                title="Fullscreen"
                aria-label="Fullscreen"
              >
                <Maximize2 size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Interactive Chapter Cards */}
        <div className="hiw-steps-grid">
          {WALKTHROUGH_STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <button
                key={item.step}
                type="button"
                className={`hiw-step-card ${activeStep === idx ? "active" : ""}`}
                onClick={() => jumpToChapter(idx, item.seconds)}
              >
                <div className="hiw-step-top">
                  <span className="hiw-step-icon">
                    <Icon size={18} />
                  </span>
                  <span className="hiw-time-chip">Jump to {item.time}</span>
                </div>
                <h3>
                  {item.step}. {item.title}
                </h3>
                <p>{item.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <div className="hiw-cta-banner">
          <div>
            <h3 style={{ margin: "0 0 0.35rem", fontSize: "1.25rem", fontWeight: 800, color: "#ffffff" }}>
              Ready to enter your safe space?
            </h3>
            <p style={{ margin: 0, fontSize: "0.9rem", color: "#e9d5ff" }}>
              Use your campus SPOC code or QR invite link to create an anonymous handle in under 60 seconds.
            </p>
          </div>

          <Link to="/register" className="hiw-primary-btn">
            <span>Find My Space</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}