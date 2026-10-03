export default function SolutionSection({ onOpenApp }) {
  const solutions = [
    {
      title: "Grounded Conceptual Answers",
      desc: "Direct answers with source/page references so students can trace information back to their study material.",
    },
    {
      title: "Targeted Weak Topic Analytics",
      desc: "Analyze practice performance and highlight areas that need more attention.",
    },
    {
      title: "Immediate Study Routines",
      desc: "Generate summaries, flashcards, quizzes, and structured revision schedules.",
    },
  ];

  return (
    <section className="solution-section" id="solution">
      <div className="section-container">
        <div className="section-header-center">
          <span className="eyebrow">HOW STUDYMATE SOLVES IT</span>
          <h2 className="section-title">Turn scattered study material into a focused learning workflow.</h2>
        </div>

        <div className="solution-horizontal-list">
          {solutions.map((item, idx) => (
            <div key={idx} className="solution-horizontal-card">
              <div className="solution-check-badge" aria-hidden="true">✓</div>
              <div className="solution-card-body">
                <h3 className="solution-card-title">{item.title}</h3>
                <p className="solution-card-desc">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="solution-cta-wrapper">
          <button
            type="button"
            className="btn-solution-cta"
            onClick={onOpenApp}
          >
            <span>Open StudyMate</span>
            <span className="btn-arrow" aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </section>
  );
}
