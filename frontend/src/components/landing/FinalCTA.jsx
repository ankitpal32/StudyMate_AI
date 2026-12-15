import { IconArrowRight } from "../ui/Icons";

export default function FinalCTA({ onOpenApp }) {
  return (
    <section className="final-cta-section">
      <div className="section-container">
        <div className="final-cta-box">
          <span className="eyebrow final-eyebrow">READY TO BEGIN</span>
          <h2 className="final-cta-title">Your next study session starts here.</h2>

          <p className="final-cta-desc">
            Bring your notes and explore a more focused way to study.
          </p>

          <div className="final-cta-btn-wrap">
            <button
              type="button"
              className="btn-final-cta"
              onClick={onOpenApp}
              aria-label="Start studying now"
            >
              <span>Start Studying</span>
              <IconArrowRight size={15} className="btn-arrow" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
