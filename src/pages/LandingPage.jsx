import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import IntroSplash from "../lanadingPage/component/IntroSplash";
import Navbar from "../lanadingPage/component/Navbar";
import HeroSection from "../lanadingPage/pages/Hero";
import ServicesSection from "../lanadingPage/pages/ServicesSection";
import AboutSection from "../lanadingPage/component/AboutSection";
import aboutGirlImg from "../lanadingPage/assest/image2.png";
import faqBg from "../lanadingPage/assest/image2.png";
import FaqSection from "../lanadingPage/component/FaqSection";
import Footer from "../lanadingPage/component/Footer";
import Eternia from "../lanadingPage/component/EterniaAcronymBanner";

const LandingPage = () => {
  const navigate = useNavigate();
  const [showIntro, setShowIntro] = useState(true);

  const handleSelectService = (serviceId) => {
    navigate("/login", { state: { service: serviceId } });
  };

  return (
    <div style={{ width: "100%", overflowX: "clip" }}>
      {showIntro && <IntroSplash onComplete={() => setShowIntro(false)} />}

      <Navbar />
      <HeroSection />
      <Eternia />
      <ServicesSection onSelectService={handleSelectService} />
      <AboutSection illustrationSrc={aboutGirlImg} />
      <FaqSection backgroundImage={faqBg} />
      <Footer />
    </div>
  );
};

export default LandingPage;