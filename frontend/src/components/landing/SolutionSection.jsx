import { IconFileText, IconSearch, IconCheck, IconLayers, IconBrain, IconArrowRight } from "../ui/Icons";

export default function SolutionSection({ onOpenApp }) {
  const benefits = [
    {
      title: "Study from your own notes",
      desc: "Upload your specific lecture handouts, textbook chapters, or PDFs to ask questions and revise directly from your curriculum.",
      icon: IconFileText,
    },
    {
      title: "Find relevant explanations more quickly",
      desc: "Semantic retrieval searches across all indexed chunks to deliver clear explanations without flipping through hundreds of pages.",
      icon: IconSearch,
    },
    {
      title: "Keep source references available",
      desc: "Every answer cites exact document names and page numbers so you can independently cross-reference the source material.",
      icon: IconCheck,
    },
    {
      title: "Turn reading material into practice",
      desc: "Instantly transform passive textbook reading into active recall through auto-generated practice MCQs and flashcards.",
      icon: IconLayers,
    },
    {
      title: "Focus revision on topics needing more work",
      desc: "Performance diagnostics highlight priority topics based on your quiz accuracy so you spend time where it matters most.",
      icon: IconBrain,
    },
  ];

  return (
    <section className="solution-section" id="benefits">
      <div className="section-container">
        <div className="section-header-center">
          <span className="eyebrow">PRACTICAL BENEFITS</span>
          <h2 className="section-title">Designed for how students actually study.</h2>
          <p className="section-subtitle">
            StudyMate AI focuses on making your revision workflow efficient, verified, and productive.
          </p>
        </div>

        <div className="benefits-grid">
          {benefits.map((item, idx) => {
            const BenefitIcon = item.icon;
            return (
              <div key={idx} className="benefit-card">
                <div className="benefit-icon-badge" aria-hidden="true">
                  <BenefitIcon size={18} />
                </div>
                <div className="benefit-card-body">
                  <h3 className="benefit-card-title">{item.title}</h3>
                  <p className="benefit-card-desc">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="solution-cta-wrapper">
          <button
            type="button"
            className="btn-solution-cta"
            onClick={onOpenApp}
            aria-label="Start studying now"
          >
            <span>Start Studying</span>
            <IconArrowRight size={14} className="btn-arrow" />
          </button>
        </div>
      </div>
    </section>
  );
}
