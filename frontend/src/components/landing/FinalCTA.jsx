export default function FinalCTA({ onOpenApp }) {
  return (
    <section className="final-cta-section">
      <div className="section-container">
        <div className="final-cta-box">
          <h2 className="final-cta-title">Ready to study smarter?</h2>

          <p className="final-cta-desc">
            Open StudyMate and start organizing your next study session.
          </p>

          <div className="final-cta-btn-wrap">
            <button
              type="button"
              className="btn-final-cta"
              onClick={onOpenApp}
            >
              <span>Open StudyMate</span>
              <span className="btn-arrow" aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
