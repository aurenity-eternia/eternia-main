import React from "react";

export default function ThinkingLoader({
  message = "Thinking...",
  subtext = "Gathering your wellbeing space",
  fullScreen = false,
}) {
  return (
    <div className={fullScreen ? "etn-think-overlay" : "etn-think-inline"}>
      <style>{`
        .etn-think-overlay {
          position: fixed;
          inset: 0;
          z-index: 9999;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: rgba(245, 242, 250, 0.88);
          backdrop-filter: blur(10px);
          padding: 24px;
          text-align: center;
        }
        .etn-think-inline {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 2.75rem 1.5rem;
          border-radius: 22px;
          background: rgba(255, 255, 255, 0.94);
          border: 1px solid #ebe2fa;
          box-shadow: 0 10px 28px rgba(45, 16, 84, 0.04);
          text-align: center;
        }

        /* Person & Thought Bubble Keyframes */
        @keyframes etnHeadTilt {
          0%, 100% { transform: rotate(-2deg) translateY(0px); }
          50% { transform: rotate(3deg) translateY(-2px); }
        }
        @keyframes etnBlink {
          0%, 44%, 48%, 100% { transform: scaleY(1); }
          46% { transform: scaleY(0.1); }
        }
        @keyframes etnBubble1 {
          0%, 100% { opacity: 0.25; transform: scale(0.8); }
          30%, 75% { opacity: 1; transform: scale(1.08); }
        }
        @keyframes etnBubble2 {
          0%, 20%, 100% { opacity: 0.2; transform: scale(0.8); }
          45%, 80% { opacity: 1; transform: scale(1.08); }
        }
        @keyframes etnCloudFloat {
          0%, 100% { transform: translateY(0px) scale(0.98); }
          50% { transform: translateY(-4px) scale(1.03); }
        }
        @keyframes etnDotPulse {
          0%, 80%, 100% { opacity: 0.3; transform: translateY(0); }
          40% { opacity: 1; transform: translateY(-3px); }
        }

        .etn-think-head {
          transform-origin: 72px 98px;
          animation: etnHeadTilt 3.2s ease-in-out infinite;
        }
        .etn-think-eye {
          transform-origin: center;
          transform-box: fill-box;
          animation: etnBlink 4s infinite;
        }
        .etn-bubble-sm {
          transform-origin: center;
          transform-box: fill-box;
          animation: etnBubble1 2.4s ease-in-out infinite;
        }
        .etn-bubble-md {
          transform-origin: center;
          transform-box: fill-box;
          animation: etnBubble2 2.4s ease-in-out infinite;
        }
        .etn-thought-cloud {
          transform-origin: 138px 42px;
          animation: etnCloudFloat 2.8s ease-in-out infinite;
        }
        .etn-cloud-dot-1 { animation: etnDotPulse 1.4s ease-in-out 0s infinite; }
        .etn-cloud-dot-2 { animation: etnDotPulse 1.4s ease-in-out 0.2s infinite; }
        .etn-cloud-dot-3 { animation: etnDotPulse 1.4s ease-in-out 0.4s infinite; }

        .etn-think-title {
          margin: 10px 0 3px;
          font-size: 1.02rem;
          font-weight: 800;
          color: #160c28;
          letter-spacing: -0.01em;
        }
        .etn-think-sub {
          margin: 0;
          font-size: 0.82rem;
          color: #6b5e82;
        }
      `}</style>

      <svg
        width="180"
        height="145"
        viewBox="0 0 180 145"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Soft Ambient Halo */}
        <circle cx="76" cy="84" r="48" fill="#EFE7FB" />

        {/* Shoulders / Torso */}
        <path
          d="M36 136C36 114.461 53.4609 97 75 97C96.5391 97 114 114.461 114 136H36Z"
          fill="#24074D"
        />
        {/* Collar Accent */}
        <path d="M64 97L75 110L86 97H64Z" fill="#DDD6FE" />

        {/* Tilting Head Group */}
        <g className="etn-think-head">
          {/* Neck */}
          <rect x="68" y="84" width="14" height="16" rx="6" fill="#F6C8A8" />

          {/* Face */}
          <rect x="52" y="46" width="44" height="46" rx="22" fill="#FAD2B6" />

          {/* Hair */}
          <path
            d="M50 64C50 47.4315 61.4315 38 75 38C88.5685 38 98 47.4315 98 62C98 56 91 52 83 52C73 52 67 57 58 57C54 57 51 60 50 64Z"
            fill="#1B0A33"
          />

          {/* Eyes (Looking Upward Toward Thought Cloud) */}
          <g className="etn-think-eye">
            <circle cx="67" cy="65" r="2.6" fill="#160C28" />
            <circle cx="84" cy="64" r="2.6" fill="#160C28" />
          </g>

          {/* Thoughtful Eyebrows */}
          <path
            d="M62 59.5C64.5 58 68 58 70.5 59.5"
            stroke="#1B0A33"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M80 57.5C82.5 56 86 56.5 88.5 58.5"
            stroke="#1B0A33"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Contemplative Slight Smile */}
          <path
            d="M71 78C73.5 79.5 77.5 79 79.5 77.5"
            stroke="#9A5B47"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>

        {/* Arm & Hand Resting on Chin */}
        <path
          d="M94 134L99 107C100 101 95 95 89 93L81 90"
          stroke="#4C1D95"
          strokeWidth="11"
          strokeLinecap="round"
        />
        <circle cx="79" cy="89" r="5.5" fill="#FAD2B6" />

        {/* Rising Thought Bubbles */}
        <circle className="etn-bubble-sm" cx="105" cy="64" r="4" fill="#DDD6FE" />
        <circle className="etn-bubble-md" cx="115" cy="53" r="6.5" fill="#C4B5FD" />

        {/* Thought Cloud */}
        <g className="etn-thought-cloud">
          <path
            d="M124 44C119.582 44 116 40.4183 116 36C116 32.1642 118.699 28.9597 122.304 28.1806C123.621 22.9058 128.393 19 134.083 19C139.216 19 143.606 22.1778 145.367 26.678C146.197 26.4472 147.072 26.3235 147.976 26.3235C153.512 26.3235 158 30.8114 158 36.3471C158 40.5764 155.382 44.1932 151.682 45.6644H124V44Z"
            fill="#FFFFFF"
            stroke="#C4B5FD"
            strokeWidth="2.2"
          />
          <circle className="etn-cloud-dot-1" cx="130" cy="34" r="2.4" fill="#4C1D95" />
          <circle className="etn-cloud-dot-2" cx="138" cy="34" r="2.4" fill="#4C1D95" />
          <circle className="etn-cloud-dot-3" cx="146" cy="34" r="2.4" fill="#4C1D95" />
        </g>
      </svg>

      <h4 className="etn-think-title">{message}</h4>
      {subtext && <p className="etn-think-sub">{subtext}</p>}
    </div>
  );
}