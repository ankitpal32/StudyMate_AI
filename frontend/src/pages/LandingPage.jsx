import { useState, useEffect } from "react";
import LandingNavbar from "../components/landing/LandingNavbar";
import Hero from "../components/landing/Hero";
import ValueStrip from "../components/landing/ValueStrip";
import ProblemSection from "../components/landing/ProblemSection";
import SolutionSection from "../components/landing/SolutionSection";
import FeaturesSection from "../components/landing/FeaturesSection";
import HowItWorks from "../components/landing/HowItWorks";
import AIToolsSection from "../components/landing/AIToolsSection";
import ProductShowcase from "../components/landing/ProductShowcase";
import AboutSection from "../components/landing/AboutSection";
import FAQ from "../components/landing/FAQ";
import FinalCTA from "../components/landing/FinalCTA";
import LandingFooter from "../components/landing/LandingFooter";
import LegalModal from "../components/landing/LegalModal";

export default function LandingPage({ onOpenApp, onOpenPage }) {
  const [legalModal, setLegalModal] = useState(null);

  useEffect(() => {
    const checkHash = () => {
      if (window.location.hash === "#privacy") setLegalModal("privacy");
      else if (window.location.hash === "#terms") setLegalModal("terms");
    };
    checkHash();
    window.addEventListener("hashchange", checkHash);
    return () => window.removeEventListener("hashchange", checkHash);
  }, []);

  const handleCloseLegal = () => {
    setLegalModal(null);
    if (window.location.hash === "#privacy" || window.location.hash === "#terms") {
      history.replaceState(null, "", window.location.pathname);
    }
  };

  const handleOpenLegal = (type) => {
    setLegalModal(type);
    window.location.hash = type;
  };

  return (
    <div className="landing-page-root">
      <LandingNavbar onOpenApp={onOpenApp} />
      <main id="main-content">
        <Hero onOpenApp={onOpenApp} />
        <ValueStrip />
        <ProblemSection />
        <SolutionSection onOpenApp={onOpenApp} />
        <FeaturesSection onOpenPage={onOpenPage} />
        <HowItWorks />
        <AIToolsSection onOpenPage={onOpenPage} />
        <ProductShowcase onOpenApp={onOpenApp} onOpenPage={onOpenPage} />
        <AboutSection />
        <FAQ />
        <FinalCTA onOpenApp={onOpenApp} />
      </main>
      <LandingFooter onOpenApp={onOpenApp} onOpenLegal={handleOpenLegal} />
      {legalModal && <LegalModal type={legalModal} onClose={handleCloseLegal} />}
    </div>
  );
}
