export default function HowItWorks() {
  const steps = [
    {
      num: "01",
      title: "Study Material",
      desc: "Bring your study material into your StudyMate workflow.",
    },
    {
      num: "02",
      title: "Learn & Practice",
      desc: "Ask questions, summarize concepts, generate MCQs and flashcards.",
    },
    {
      num: "03",
      title: "Improve",
      desc: "Review weak topics and organize your study plan.",
    },
  ];

  return (
    <section id="how-it-works" className="howitworks-section">
      <div className="section-container">
        <div className="section-header-center">
          <span className="eyebrow">HOW IT WORKS</span>
          <h2 className="section-title">A simple three-step study workflow.</h2>
          <p className="section-subtitle">
            Move from unorganized study notes to complete concept mastery in three steps.
          </p>
        </div>

        <div className="timeline-container">
          <div className="timeline-connector-line" aria-hidden="true"></div>
          <div className="timeline-grid">
            {steps.map((s, index) => (
              <div key={index} className="timeline-card">
                <div className="timeline-step-badge">
                  <span className="step-num">{s.num}</span>
                </div>
                <h3 className="timeline-title">{s.title}</h3>
                <p className="timeline-desc">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
