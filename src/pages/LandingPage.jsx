import React from "react";
import { useNavigate } from "react-router-dom";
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

  const handleSelectService = (serviceId) => {
    navigate("/login", { state: { service: serviceId } });
  };

  return (
    <div>
     
      <HeroSection />
      <Eternia />
      <ServicesSection onSelectService={handleSelectService} />
      
        <AboutSection illustrationSrc={aboutGirlImg}/>
        <FaqSection backgroundImage={faqBg} />
        <Footer />
    </div>
  );
};

export default LandingPage;