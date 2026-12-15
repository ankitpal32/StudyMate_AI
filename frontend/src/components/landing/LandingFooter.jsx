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
            <a
              href="#top"
              className="logo-brand-row"
              onClick={(e) => {
                e.preventDefault();
                scrollTo("top");
              }}
              style={{ cursor: "pointer", textDecoration: "none", color: "inherit" }}
              aria-label="StudyMate AI Home"
            >
              <div className="landing-logo-icon">S</div>
              <div>
                <h3 className="footer-title">StudyMate AI</h3>
                <span className="footer-subtitle">Learning Workspace</span>
              </div>
            </a>
            <p className="footer-tagline">
              An AI-powered learning workspace designed to help students upload study materials, ask grounded questions, create summaries, practice MCQs, and plan revision.
            </p>
          </div>

          <div className="footer-links-group">
            {/* Column 1: Navigation */}
            <div className="footer-col">
              <span className="footer-col-title">NAVIGATION</span>
              <a
                href="#product-preview"
                onClick={(e) => {
                  e.preventDefault();
                  scrollTo("product-preview");
                }}
              >
                Product
              </a>
              <a
                href="#features"
                onClick={(e) => {
                  e.preventDefault();
                  scrollTo("features");
                }}
              >
                Features
              </a>
              <a
                href="#how-it-works"
                onClick={(e) => {
                  e.preventDefault();
                  scrollTo("how-it-works");
                }}
              >
                How It Works
              </a>
              <a
                href="#faq"
                onClick={(e) => {
                  e.preventDefault();
                  scrollTo("faq");
                }}
              >
                FAQ
              </a>
            </div>

            {/* Column 2: Product */}
            <div className="footer-col">
              <span className="footer-col-title">WORKSPACE</span>
              <button type="button" onClick={onOpenApp}>
                Start Studying →
              </button>
            </div>

            {/* Column 3: Legal */}
            <div className="footer-col">
              <span className="footer-col-title">INFORMATION</span>
              <a
                href="#privacy"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenLegal?.("privacy");
                }}
              >
                Privacy Notice
              </a>
              <a
                href="#terms"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenLegal?.("terms");
                }}
              >
                Terms of Use
              </a>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <p className="footer-note">
            © {new Date().getFullYear()} StudyMate AI. Built as an AI-powered educational study assistant.
          </p>
          <div className="footer-legal-inline">
            <a
              href="#privacy"
              className="footer-inline-link"
              onClick={(e) => {
                e.preventDefault();
                onOpenLegal?.("privacy");
              }}
            >
              Privacy
            </a>
            <span className="footer-inline-dot">•</span>
            <a
              href="#terms"
              className="footer-inline-link"
              onClick={(e) => {
                e.preventDefault();
                onOpenLegal?.("terms");
              }}
            >
              Terms
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
