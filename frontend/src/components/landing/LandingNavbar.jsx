import { useState, useEffect } from "react";

export default function LandingNavbar({ onOpenApp }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 15);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Prevent background scrolling when mobile menu is open & handle Escape key
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
      const handleKeyDown = (e) => {
        if (e.key === "Escape") {
          setMobileMenuOpen(false);
        }
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        document.body.style.overflow = "";
        window.removeEventListener("keydown", handleKeyDown);
      };
    } else {
      document.body.style.overflow = "";
    }
  }, [mobileMenuOpen]);

  const scrollToSection = (id) => {
    setMobileMenuOpen(false);
    if (id === "top" || id === "hero") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const element = document.getElementById(id);
    if (element) {
      const navOffset = 76;
      const elementPosition = element.getBoundingClientRect().top + window.pageYOffset;
      window.scrollTo({
        top: elementPosition - navOffset,
        behavior: "smooth",
      });
    }
  };

  const handleOpenApp = () => {
    setMobileMenuOpen(false);
    onOpenApp();
  };

  return (
    <header className={`landing-navbar ${scrolled ? "nav-scrolled" : ""}`}>
      <div className="landing-nav-container">
        {/* LEFT: Logo + Title */}
        <div
          className="landing-nav-brand"
          onClick={() => scrollToSection("top")}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") scrollToSection("top");
          }}
          aria-label="StudyMate Home"
        >
          <div className="landing-logo-icon">S</div>
          <div className="landing-brand-text">
            <span className="landing-brand-name">StudyMate AI</span>
            <span className="landing-brand-sub">AI Learning Assistant</span>
          </div>
        </div>

        {/* CENTER: Navigation Links (Strictly Horizontal on Desktop) */}
        <nav className="landing-nav-links" aria-label="Main Navigation">
          <button
            type="button"
            className="landing-nav-link"
            onClick={() => scrollToSection("features")}
          >
            Features
          </button>
          <button
            type="button"
            className="landing-nav-link"
            onClick={() => scrollToSection("how-it-works")}
          >
            How It Works
          </button>
          <button
            type="button"
            className="landing-nav-link"
            onClick={() => scrollToSection("ai-tools")}
          >
            AI Tools
          </button>
          <button
            type="button"
            className="landing-nav-link"
            onClick={() => scrollToSection("about")}
          >
            About
          </button>
        </nav>

        {/* RIGHT: Primary CTA & Mobile Toggle */}
        <div className="landing-nav-actions">
          <button
            type="button"
            className="landing-cta-btn"
            onClick={handleOpenApp}
            aria-label="Open StudyMate dashboard"
          >
            <span>Open StudyMate</span>
            <span className="cta-arrow" aria-hidden="true">→</span>
          </button>

          {/* Clean Accessible Mobile Hamburger Button */}
          <button
            type="button"
            className={`landing-hamburger-btn ${mobileMenuOpen ? "is-active" : ""}`}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
          >
            <span className="hamburger-line line-1"></span>
            <span className="hamburger-line line-2"></span>
            <span className="hamburger-line line-3"></span>
          </button>
        </div>
      </div>

      {/* MOBILE MENU DROPDOWN (Directly below navbar) */}
      {mobileMenuOpen && (
        <div
          className="landing-mobile-overlay"
          onClick={() => setMobileMenuOpen(false)}
          role="presentation"
        >
          <div
            className="landing-mobile-drawer"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation"
          >
            <div className="landing-mobile-links">
              <button
                type="button"
                className="landing-mobile-item"
                onClick={() => scrollToSection("top")}
              >
                <span>Home</span>
              </button>
              <button
                type="button"
                className="landing-mobile-item"
                onClick={() => scrollToSection("features")}
              >
                <span>Features</span>
              </button>
              <button
                type="button"
                className="landing-mobile-item"
                onClick={() => scrollToSection("how-it-works")}
              >
                <span>How It Works</span>
              </button>
              <button
                type="button"
                className="landing-mobile-item"
                onClick={() => scrollToSection("ai-tools")}
              >
                <span>AI Tools</span>
              </button>
              <button
                type="button"
                className="landing-mobile-item"
                onClick={() => scrollToSection("about")}
              >
                <span>About</span>
              </button>
            </div>

            <div className="landing-mobile-divider"></div>

            <div className="landing-mobile-footer">
              <button
                type="button"
                className="landing-mobile-cta"
                onClick={handleOpenApp}
              >
                <span>Open StudyMate</span>
                <span className="cta-arrow" aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
