import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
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
import GallerySection from "../lanadingPage/component/GallerySection";
import TestimonialSection from "../lanadingPage/component/TestimonialSection";
const LandingPage = () => {
  const navigate = useNavigate();
  const [showIntro, setShowIntro] = useState(true);
  const [landingContent, setLandingContent] = useState(null);

  useEffect(() => {
    let active = true;
    api("/landing-content")
      .then((content) => {
        if (active) setLandingContent(content);
      })
      .catch((error) => {
        console.error("Could not load editable landing content.", error);
      });
    return () => {
      active = false;
    };
  }, []);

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
      <GallerySection
        items={
          landingContent
            ? landingContent.gallery.map((item) => ({
                ...item,
                src: item.image_url,
              }))
            : undefined
        }
      />
      <TestimonialSection
        items={
          landingContent
            ? landingContent.testimonials.map((item) => ({
                ...item,
                avatar: item.avatar_url,
                image: item.image_url,
              }))
            : undefined
        }
      />
      <FaqSection backgroundImage={faqBg} />
      <Footer />
    </div>
  );
};

export default LandingPage;