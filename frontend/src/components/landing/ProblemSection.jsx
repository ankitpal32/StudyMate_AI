export default function ProblemSection() {
  const problems = [
    {
      num: "01",
      title: "Too much fragmented material",
      desc: "Important concepts get buried inside dense lecture slides, textbooks, and unorganized course handouts.",
    },
    {
      num: "02",
      title: "Uncertainty about what to revise",
      desc: "Students often don't know which specific topics need more practice until exam day exposes gaps in comprehension.",
    },
    {
      num: "03",
      title: "Manual revision prep takes too long",
      desc: "Creating study summaries, flashcards, and testing yourself manually takes more time than the actual revision process.",
    },
  ];

  return (
    <section className="problem-section" id="problem">
      <div className="section-container">
        <div className="section-header-center">
          <span className="eyebrow">THE STUDY DILEMMA</span>
          <h2 className="section-title">Studying shouldn't feel this complicated.</h2>
          <p className="section-subtitle">
            Most students spend more hours formatting and searching their materials than actually understanding core concepts.
          </p>
        </div>

        <div className="problem-editorial-grid">
          {problems.map((p, idx) => (
            <div key={idx} className="problem-editorial-card">
              <div className="problem-num-tag">{p.num}</div>
              <h3 className="problem-card-title">{p.title}</h3>
              <p className="problem-card-desc">{p.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
