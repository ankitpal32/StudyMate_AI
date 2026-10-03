export default function LandingFooter({ onOpenApp, onOpenLegal }) {
  const scrollTo = (id) => {
    if (id === "top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const el = document.getElementById(id);
    if (el) {
      const navOffset = 76;
      const elementPosition = el.getBoundingClientRect().top + window.pageYOffset;
      window.scrollTo({
        top: elementPosition - navOffset,
        behavior: "smooth",
      });
    }
  };

  return (
    <footer className="landing-footer">
      <div className="section-container footer-container">
        <div className="footer-top">
          <div className="footer-brand">
            <div
              className="logo-brand-row"
              onClick={() => scrollTo("top")}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") scrollTo("top");
              }}
              style={{ cursor: "pointer" }}
              aria-label="StudyMate AI Home"
            >
              <div className="landing-logo-icon">S</div>
              <div>
                <h3 className="footer-title">StudyMate AI</h3>
                <span className="footer-subtitle">AI Learning Assistant</span>
              </div>
            </div>
            <p className="footer-tagline">
              Your personal AI-powered study companion designed for focused comprehension, practice questions, and revision planning.
            </p>
          </div>

          <div className="footer-links-group">
            {/* Column 1: Navigation */}
            <div className="footer-col">
              <span className="footer-col-title">NAVIGATION</span>
              <button type="button" onClick={() => scrollTo("features")}>
                Features
              </button>
              <button type="button" onClick={() => scrollTo("how-it-works")}>
                How It Works
              </button>
              <button type="button" onClick={() => scrollTo("ai-tools")}>
                AI Tools
              </button>
              <button type="button" onClick={() => scrollTo("about")}>
                About
              </button>
            </div>

            {/* Column 2: Product */}
            <div className="footer-col">
              <span className="footer-col-title">PRODUCT</span>
              <button type="button" onClick={onOpenApp}>
                Open StudyMate →
              </button>
            </div>

            {/* Column 3: Legal */}
            <div className="footer-col">
              <span className="footer-col-title">LEGAL</span>
              <button type="button" onClick={() => onOpenLegal?.("privacy")}>
                Privacy Policy
              </button>
              <button type="button" onClick={() => onOpenLegal?.("terms")}>
                Terms & Conditions
              </button>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <p className="footer-note">
            © 2026 StudyMate AI. Built as an AI-powered educational study assistant.
          </p>
          <div className="footer-legal-inline">
            <button
              type="button"
              className="footer-inline-link"
              onClick={() => onOpenLegal?.("privacy")}
            >
              Privacy
            </button>
            <span className="footer-inline-dot">•</span>
            <button
              type="button"
              className="footer-inline-link"
              onClick={() => onOpenLegal?.("terms")}
            >
              Terms
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
