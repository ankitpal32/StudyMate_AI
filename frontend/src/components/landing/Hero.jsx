import { IconArrowRight, IconFileText, IconCheck, IconMessageSquare, IconTarget, IconTrendingUp } from "../ui/Icons";

export default function Hero({ onOpenApp }) {
  const scrollToHowItWorks = () => {
    const el = document.getElementById("how-it-works");
    if (el) {
      const navOffset = 72;
      const pos = el.getBoundingClientRect().top + window.pageYOffset;
      window.scrollTo({ top: pos - navOffset, behavior: "smooth" });
    }
  };

  return (
    <section id="hero" className="hero-section">
      <div className="section-container">
        <div className="hero-grid">
          <div className="hero-content">
            <div className="eyebrow-pill">
              <span className="pill-dot" aria-hidden="true" />
              <span>RAG-Powered Study Workspace</span>
            </div>

            <h1 className="hero-headline">
              Study smarter. Understand better. Achieve more.
            </h1>

            <p className="hero-subtext">
              Your personal AI study companion to understand documents, generate practice questions, create summaries, and improve your learning.
            </p>

            <div className="hero-cta-group">
              <button
                type="button"
                className="btn-hero-primary"
                onClick={onOpenApp}
              >
                <span>Get Started</span>
                <IconArrowRight size={15} className="btn-arrow" />
              </button>

              <a
                href="#how-it-works"
                className="btn-hero-secondary"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToHowItWorks();
                }}
              >
                How It Works
              </a>
            </div>

            <div className="hero-trust-strip">
              <div className="trust-item">
                <IconCheck size={14} className="trust-check" />
                <span>Grounded in your uploaded notes</span>
              </div>
              <div className="trust-item">
                <IconCheck size={14} className="trust-check" />
                <span>Page &amp; section source citations</span>
              </div>
              <div className="trust-item">
                <IconCheck size={14} className="trust-check" />
                <span>PDF, DOCX, TXT &amp; MD supported</span>
              </div>
            </div>
          </div>

          {/* Right Column: Clean Linear-Inspired Product Preview */}
          <div className="hero-preview-col" id="product-preview">
            <div className="hero-mockup-card">
              <div className="mockup-window-chrome">
                <div className="window-dots" aria-hidden="true">
                  <span className="dot dot-red" />
                  <span className="dot dot-yellow" />
                  <span className="dot dot-green" />
                </div>
                <span className="window-address-bar">StudyMate AI · Workspace</span>
                <span className="window-session-tag">Document Scoped</span>
              </div>

              <div className="mockup-body-split">
                <div className="mockup-mini-rail" aria-hidden="true">
                  <div className="rail-item active"><IconMessageSquare size={14} /></div>
                  <div className="rail-item"><IconFileText size={14} /></div>
                  <div className="rail-item"><IconTarget size={14} /></div>
                  <div className="rail-item"><IconTrendingUp size={14} /></div>
                </div>

                <div className="mockup-workspace-pane">
                  <div className="mockup-doc-bar">
                    <IconFileText size={13} />
                    <span>lecture_notes.pdf</span>
                    <span className="mockup-chip-lime">Indexed</span>
                  </div>

                  <div className="mockup-qa-block">
                    <div className="mockup-q-bubble">
                      How does ChromaDB retrieve relevant passages?
                    </div>
                    <div className="mockup-a-bubble">
                      <p>
                        StudyMate embeds your query with <code>all-MiniLM-L6-v2</code> and retrieves the top matching chunks from ChromaDB before Gemini synthesizes a grounded answer.
                      </p>
                      <div className="mockup-citations-row">
                        <span className="mockup-cite-pill">lecture_notes.pdf · Page 4</span>
                        <span className="mockup-cite-pill">Page 7</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
