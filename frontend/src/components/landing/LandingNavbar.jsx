import { useState, useEffect } from "react";
import { IconArrowRight } from "../ui/Icons";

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
        <a
          href="#top"
          className="landing-nav-brand"
          onClick={(e) => {
            e.preventDefault();
            scrollToSection("top");
          }}
          aria-label="StudyMate AI Home"
        >
          <div className="landing-logo-icon">S</div>
          <div className="landing-brand-text">
            <span className="landing-brand-name">StudyMate AI</span>
            <span className="landing-brand-sub">Learning Workspace</span>
          </div>
        </a>

        {/* CENTER: Navigation Links */}
        <nav className="landing-nav-links" aria-label="Main Navigation">
          <a
            href="#features"
            className="landing-nav-link"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection("features");
            }}
          >
            Features
          </a>
          <a
            href="#how-it-works"
            className="landing-nav-link"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection("how-it-works");
            }}
          >
            How it works
          </a>
          <a
            href="#about"
            className="landing-nav-link"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection("about");
            }}
          >
            About
          </a>
          <a
            href="#faq"
            className="landing-nav-link"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection("faq");
            }}
          >
            FAQ
          </a>
        </nav>

        {/* RIGHT: Primary CTA & Mobile Toggle */}
        <div className="landing-nav-actions">
          <button
            type="button"
            className="landing-cta-btn"
            onClick={handleOpenApp}
            aria-label="Get Started with StudyMate AI"
          >
            <span>Get Started</span>
            <IconArrowRight size={13} className="cta-arrow" />
          </button>

          {/* Clean Accessible Mobile Hamburger Button */}
          <button
            type="button"
            className={`landing-hamburger-btn ${mobileMenuOpen ? "is-active" : ""}`}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
          >
            <span className="hamburger-line line-1" />
            <span className="hamburger-line line-2" />
            <span className="hamburger-line line-3" />
          </button>
        </div>
      </div>

      {/* MOBILE MENU DROPDOWN */}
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
              <a
                href="#features"
                className="landing-mobile-item"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection("features");
                }}
              >
                <span>Features</span>
              </a>
              <a
                href="#how-it-works"
                className="landing-mobile-item"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection("how-it-works");
                }}
              >
                <span>How it works</span>
              </a>
              <a
                href="#about"
                className="landing-mobile-item"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection("about");
                }}
              >
                <span>About</span>
              </a>
              <a
                href="#faq"
                className="landing-mobile-item"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection("faq");
                }}
              >
                <span>FAQ</span>
              </a>
            </div>

            <div className="landing-mobile-actions">
              <button
                type="button"
                className="landing-mobile-cta"
                onClick={handleOpenApp}
              >
                <span>Get Started</span>
                <IconArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
