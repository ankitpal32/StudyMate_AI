export default function Hero({ onOpenApp }) {
  const scrollToFeatures = () => {
    const el = document.getElementById("features");
    if (el) {
      const navOffset = 76;
      const pos = el.getBoundingClientRect().top + window.pageYOffset;
      window.scrollTo({ top: pos - navOffset, behavior: "smooth" });
    }
  };

  return (
    <section id="hero" className="hero-section">
      <div className="section-container">
        <div className="hero-grid">
          {/* Left Column: Text & CTAs */}
          <div className="hero-content">
            <div className="eyebrow-pill">
              <span className="pill-dot"></span>
              AI-POWERED LEARNING ASSISTANT
            </div>

            <h1 className="hero-headline">
              Study smarter.<br />
              <span className="headline-highlight">Understand faster.</span>
            </h1>

            <p className="hero-subtext">
              StudyMate AI helps you understand your study material,
              create concise notes, practice concepts, and organize
              your revision in one focused workspace.
            </p>

            <div className="hero-cta-group">
              <button
                type="button"
                className="btn-hero-primary"
                onClick={onOpenApp}
              >
                <span>Start Learning</span>
                <span className="btn-arrow" aria-hidden="true">→</span>
              </button>

              <button
                type="button"
                className="btn-hero-secondary"
                onClick={scrollToFeatures}
              >
                Explore Features
              </button>
            </div>
          </div>

          {/* Right Column: Realistic Static Product UI Preview */}
          <div className="hero-preview-col">
            <div className="hero-mockup-card">
              <div className="mockup-window-chrome">
                <div className="window-dots" aria-hidden="true">
                  <span className="dot dot-red"></span>
                  <span className="dot dot-yellow"></span>
                  <span className="dot dot-green"></span>
                </div>
                <span className="window-address-bar">studymate.ai/workspace</span>
                <span className="window-session-tag">Active Session</span>
              </div>

              <div className="mockup-header">
                <div className="mockup-brand">
                  <div className="mockup-logo">S</div>
                  <div>
                    <strong className="mockup-title">StudyMate AI</strong>
                    <span className="mockup-subtitle">Active Study Session</span>
                  </div>
                </div>
                <div className="mockup-status">
                  <span className="status-ping" aria-hidden="true"></span>
                  ● Ready
                </div>
              </div>

              <div className="mockup-query-bubble">
                <span className="query-eyebrow">QUESTION</span>
                <p className="query-text">What is a PHP variable?</p>
              </div>

              <div className="mockup-response-bubble">
                <div className="response-header">
                  <div className="response-tag">
                    <span>AI Answer</span>
                  </div>
                </div>

                <p className="response-body">
                  A variable in PHP is a named container used to store data.
                  Variables begin with the <code>$</code> symbol, are dynamically
                  typed at runtime, and follow case-sensitive naming conventions.
                </p>

                <div className="mockup-sources-area">
                  <span className="sources-label">Sources:</span>
                  <div className="sources-pills">
                    <span className="source-pill">Page 12</span>
                    <span className="source-pill">Page 18</span>
                    <span className="source-pill">Page 21</span>
                  </div>
                </div>

                <div className="mockup-action-bar">
                  <span className="mockup-input-sim">Ask questions from your notes...</span>
                  <button
                    type="button"
                    className="mockup-send-btn"
                    onClick={onOpenApp}
                  >
                    Open StudyMate →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
