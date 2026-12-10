import React, { useEffect, useRef, useState } from "react";
import introVideo from "../assest/intro.mp4"; // Update with your intro animation video path

const IntroSplash = ({ onComplete }) => {
  const videoRef = useRef(null);
  const completedRef = useRef(false);
  const [fading, setFading] = useState(false);

  const finishIntro = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setFading(true);
    setTimeout(() => {
      onComplete();
    }, 500);
  };

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;

    vid.muted = true;
    vid.defaultPlaybackRate = 1.3;
    vid.playbackRate = 1.3;

    const playPromise = vid.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          vid.playbackRate = 1.3;
        })
        .catch((err) => {
          console.warn("Intro video autoplay blocked or failed:", err);
        });
    }

    const fallbackTimer = setTimeout(() => {
      finishIntro();
    }, 10000);

    return () => clearTimeout(fallbackTimer);
  }, []);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100dvh",
        zIndex: 999999,
        backgroundColor: "#ffffff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        opacity: fading ? 0 : 1,
        transition: "opacity 0.5s ease-in-out",
        pointerEvents: fading ? "none" : "auto",
      }}
    >
      <video
        ref={videoRef}
        src={introVideo}
        autoPlay
        muted
        playsInline
        preload="auto"
        onLoadedMetadata={(e) => {
          e.currentTarget.playbackRate = 10.0; // Set playback speed to 2x
        }}
        onEnded={finishIntro}
        onError={(e) => {
          console.error("Intro video failed to load:", e);
          finishIntro();
        }}
        style={{
          width: "clamp(160px, 38vw, 260px)",
          height: "auto",
          maxHeight: "35dvh",
          objectFit: "contain",
          display: "block",
          backgroundColor: "#ffffff",
        }}
      />

      {/* <button
        type="button"
        onClick={finishIntro}
        style={{
          position: "fixed",
          bottom: "24px",
          right: "24px",
          zIndex: 1000000,
          padding: "9px 18px",
          borderRadius: "999px",
          border: "1px solid rgba(150, 116, 189, 0.35)",
          background: "rgba(250, 246, 254, 0.92)",
          backdropFilter: "blur(10px)",
          WebkitBackdropFilter: "blur(10px)",
          color: "#2e1a47",
          fontSize: "0.84rem",
          fontWeight: 600,
          cursor: "pointer",
          boxShadow: "0 4px 14px rgba(46, 26, 71, 0.08)",
        }}
      >
        Skip Intro →
      </button> */}
    </div>
  );
};

export default IntroSplash;