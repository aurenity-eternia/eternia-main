import React from "react";
import { Link } from "react-router-dom";
import {
  Shield,
  Star,
  AudioLines,
  Play,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import Navbar from "../component/Navbar";
import "../style/Hero.css";
import {usePageSeo} from "../../hooks/usePageSeo";

const Hero = () => {
  usePageSeo({
    title: "Eternia - Anonymous Emotional Support & Student Wellbeing Platform",
    description:
      "Feeling lonely, overwhelmed, or looking for someone to talk to? Explore private emotional support, peer connections, expert appointments and wellbeing experiences with Eternia.",
    keywords:
      "Anonymous emotional support, Online emotional support, Student mental health support, Mental wellbeing platform, I need someone to talk to, Anonymous mental health support online, Peer support for students, Emotional support for students, Safe space to talk online, Mental wellness for students, College student wellbeing, Talk to someone anonymously, Student emotional support, Online peer support, Academic stress support, Overthinking help, Someone to talk to online, Student wellbeing platform, Support for young adults, Judgement free support",
    path: "/",
  });

  const trustItems = [
    {
      icon: Shield,
      label: "DPDP Compliant",
      className: "trust-shield",
    },
    {
      icon: Star,
      label: "4.9/5 Rating",
      className: "trust-star",
    },
    {
      icon: AudioLines,
      label: "5 min setup",
      className: "trust-audio",
    },
  ];

  const partners = [
    "Parul University",
    "IIT Bombay Wellness",
    "NMIMS Campus Care",
    "Symbiosis Student Cell",
    "Manipal Wellbeing",
  ];

  return (
    <section className="hero-section hero-enhanced" id="home">
      <style>{`
        .hero-enhanced {
          position: relative;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          background: radial-gradient(circle at 50% 18%, #261248 0%, #110824 52%, #07030f 100%);
          color: #ffffff;
          overflow: hidden;
        }

        .hero-ambient-orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(95px);
          pointer-events: none;
          z-index: 1;
        }
        .hero-orb-left {
          width: 420px;
          height: 420px;
          top: 12%;
          left: -120px;
          background: rgba(126, 34, 206, 0.28);
        }
        .hero-orb-right {
          width: 380px;
          height: 380px;
          bottom: 14%;
          right: -100px;
          background: rgba(91, 33, 182, 0.24);
        }

        .hero-enhanced .hero-container {
          position: relative;
          z-index: 3;
          max-width: 1120px;
          width: 100%;
          margin: 0 auto;
          padding: 6.5rem 1.5rem 3.5rem;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
        }

        .hero-enhanced .hero-content {
          max-width: 780px;
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .hero-enhanced .hero-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 0.45rem;
          padding: 0.45rem 1.05rem;
          border-radius: 999px;
          background: rgba(168, 85, 247, 0.14);
          border: 1px solid rgba(196, 168, 255, 0.28);
          backdrop-filter: blur(8px);
          font-size: 0.74rem;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #e9d5ff;
          margin: 0 0 1.4rem;
        }

        .hero-enhanced .hero-title {
          margin: 0 0 1.25rem;
          font-size: clamp(2.5rem, 5.4vw, 4.35rem);
          font-weight: 800;
          line-height: 1.08;
          letter-spacing: -0.03em;
          color: #ffffff;
        }
        .hero-enhanced .hero-title span {
          display: block;
          background: linear-gradient(120deg, #f3e8ff 0%, #c084fc 50%, #9333ea 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .hero-enhanced .hero-description {
          margin: 0 0 2.15rem;
          max-width: 610px;
          font-size: clamp(0.98rem, 1.5vw, 1.12rem);
          line-height: 1.65;
          color: #cbbfe0;
        }

        .hero-enhanced .hero-buttons {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 1rem;
          flex-wrap: wrap;
          margin-bottom: 2.5rem;
        }

        .hero-enhanced .primary-cta {
          display: inline-flex;
          align-items: center;
          gap: 0.55rem;
          padding: 0.9rem 1.85rem;
          border-radius: 999px;
          background: linear-gradient(135deg, #9333ea 0%, #6b21a8 100%);
          border: 1px solid rgba(233, 213, 255, 0.35);
          color: #ffffff;
          font-size: 0.94rem;
          font-weight: 700;
          text-decoration: none;
          box-shadow: 0 12px 28px rgba(126, 34, 206, 0.42);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .hero-enhanced .primary-cta:hover {
          transform: translateY(-2px);
          box-shadow: 0 16px 36px rgba(147, 51, 234, 0.56);
        }

        .hero-enhanced .secondary-cta {
          display: inline-flex;
          align-items: center;
          gap: 0.65rem;
          padding: 0.85rem 1.65rem;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(216, 180, 254, 0.26);
          backdrop-filter: blur(10px);
          color: #f5f3ff;
          font-size: 0.94rem;
          font-weight: 600;
          text-decoration: none;
          transition: background 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
        }
        .hero-enhanced .secondary-cta:hover {
          background: rgba(255, 255, 255, 0.12);
          border-color: rgba(233, 213, 255, 0.52);
          transform: translateY(-2px);
        }
        .hero-enhanced .play-icon {
          width: 26px;
          height: 26px;
          border-radius: 50%;
          background: rgba(168, 85, 247, 0.28);
          color: #e9d5ff;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .hero-enhanced .trust-indicators {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 1.5rem;
          flex-wrap: wrap;
          padding: 0.7rem 1.4rem;
          border-radius: 999px;
          background: rgba(20, 11, 38, 0.65);
          border: 1px solid rgba(196, 168, 255, 0.16);
          backdrop-filter: blur(10px);
        }
        .hero-enhanced .trust-item {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.84rem;
          font-weight: 600;
          color: #dfd6f0;
        }
        .hero-enhanced .trust-shield { color: #34d399; }
        .hero-enhanced .trust-star { color: #fbbf24; }
        .hero-enhanced .trust-audio { color: #c084fc; }

        .hero-enhanced .partners-section {
          position: relative;
          z-index: 3;
          max-width: 1120px;
          width: 100%;
          margin: 0 auto;
          padding: 1.75rem 1.5rem 2.75rem;
          border-top: 1px solid rgba(196, 168, 255, 0.12);
          text-align: center;
        }
        .hero-enhanced .partners-section h2 {
          margin: 0 0 1.15rem;
          font-size: 0.74rem;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: #9e91b8;
        }
        .hero-enhanced .partners-list {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 1rem;
          flex-wrap: wrap;
        }
        .hero-enhanced .partner-item {
          padding: 0.55rem 1.25rem;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(196, 168, 255, 0.12);
          color: #b8accf;
          font-size: 0.85rem;
          font-weight: 600;
          letter-spacing: 0.02em;
          transition: color 0.2s ease, border-color 0.2s ease, background 0.2s ease;
        }
        .hero-enhanced .partner-item:hover {
          color: #ffffff;
          border-color: rgba(192, 132, 252, 0.35);
          background: rgba(147, 51, 234, 0.12);
        }
      `}</style>

      {/* Background Image & Overlays */}
      <div className="hero-background" />
      <div className="hero-overlay" />
      <div className="hero-vignette" />
      <div className="hero-ambient-orb hero-orb-left" />
      <div className="hero-ambient-orb hero-orb-right" />

      {/* Navbar */}
      <Navbar />

      {/* Hero Content */}
      <div className="hero-container">
        <div className="hero-content">
          <p className="hero-eyebrow">
            <Sparkles size={14} />
            <span>YOUR SAFE SPACE IN CAMPUS...</span>
          </p>

          <h1 className="hero-title">
            Talk . Share . Heal
            <span>Anonymously.</span>
          </h1>

          <p className="hero-description">
            Anonymous counselling, peer support, emotional tools &amp; sound
            therapy—institution-controlled and DPDP-compliant.
          </p>

          <div className="hero-buttons">
            <Link to="/register" className="primary-cta">
              Find My Space
              <ArrowRight size={16} />
            </Link>

            <Link to="/how-it-works" className="secondary-cta">
              <span className="play-icon">
                <Play size={12} fill="currentColor" />
              </span>
              See How It Works
            </Link>
          </div>

          <div className="trust-indicators">
            {trustItems.map((item) => {
              const Icon = item.icon;
              return (
                <div className="trust-item" key={item.label}>
                  <Icon
                    className={item.className}
                    size={18}
                    strokeWidth={1.7}
                  />
                  <span>{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Partners */}
      <div className="partners-section">
        <h2>Our Partners &amp; Clients</h2>

        <div className="partners-list">
          {partners.map((partner, index) => (
            <div className="partner-item" key={index}>
              {partner}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Hero;