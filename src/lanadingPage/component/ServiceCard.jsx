
import React from "react";
import "../style/ServiceCard.css";

const puzzlePaths = {
  leftTop: `
    M 30 5
    H 285
    Q 295 25 295 55
    V 82
    C 395 82 395 105 420 105
    C 445 105 445 82 445 82
    V 55
    Q 445 5 495 5
    H 570
    Q 595 5 595 30
    V 190
    Q 595 225 560 225
    H 325
    Q 300 225 300 250
    C 300 275 275 275 275 250
    Q 275 225 250 225
    H 30
    Q 5 225 5 200
    V 30
    Q 5 5 30 5
    Z
  `,

  leftBottom: `
    M 30 5
    H 250
    Q 275 5 275 -20
    C 275 -45 300 -45 300 -20
    Q 300 5 325 5
    H 570
    Q 595 5 595 30
    V 200
    Q 595 225 570 225
    H 30
    Q 5 225 5 200
    V 30
    Q 5 5 30 5
    Z
  `,

  rightTop: `
    M 30 5
    H 250
    Q 275 5 275 -20
    C 275 -45 300 -45 300 -20
    Q 300 5 325 5
    H 570
    Q 595 5 595 30
    V 200
    Q 595 225 570 225
    H 30
    Q 5 225 5 200
    V 30
    Q 5 5 30 5
    Z
  `,

  rightBottom: `
    M 30 5
    H 570
    Q 595 5 595 30
    V 200
    Q 595 225 570 225
    H 325
    Q 300 225 300 250
    C 300 275 275 275 275 250
    Q 275 225 250 225
    H 30
    Q 5 225 5 200
    V 30
    Q 5 5 30 5
    Z
  `,

  center: `
    M 30 5
    H 250
    C 275 5 275 -20 300 -20
    C 325 -20 325 5 350 5
    H 570
    Q 595 5 595 30
    V 185
    Q 595 210 570 210
    H 350
    C 325 210 325 235 300 235
    C 275 235 275 210 250 210
    H 30
    Q 5 210 5 185
    V 30
    Q 5 5 30 5
    Z
  `,
};

const ServiceCard = ({
  id,
  title,
  description,
  image,
  icon,
  href = "#",
  theme = "purple",
  shape = "leftTop",
}) => {
  const clipId = `puzzle-clip-${id}`;

  return (
    <article className={`puzzle-card ${theme}`}>
      <svg
        className="puzzle-svg"
        viewBox="0 0 600 280"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <path d={puzzlePaths[shape]} />
          </clipPath>

          <linearGradient id={`${clipId}-overlay`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#100918" stopOpacity=".28" />
            <stop offset="100%" stopColor="#100918" stopOpacity=".72" />
          </linearGradient>
        </defs>

        {/* Image */}
        <image
          href={image}
          width="600"
          height="280"
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${clipId})`}
        />

        {/* Image tint */}
        <path
          d={puzzlePaths[shape]}
          fill={`url(#${clipId}-overlay)`}
        />

        {/* Glowing outline */}
        <path
          d={puzzlePaths[shape]}
          className="puzzle-outline"
        />
      </svg>

      {/* Card Content */}
      <div className="puzzle-card-content">
        <div className="puzzle-card-heading">
          <span className="puzzle-icon">{icon}</span>
          <h3>{title}</h3>
        </div>

        <p>{description}</p>

        <a
          href={href}
          className="puzzle-card-button"
          aria-label={`Explore ${title}`}
        >
          →
        </a>
      </div>
    </article>
  );
};

export default ServiceCard;
