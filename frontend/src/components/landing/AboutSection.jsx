export default function AboutSection() {
  const blocks = [
    {
      num: "01",
      title: "Focused Comprehension",
      desc: "StudyMate helps break down complex notes and lecture slides into clear explanations without distraction.",
    },
    {
      num: "02",
      title: "Active Practice",
      desc: "Testing yourself through multiple-choice questions and flashcards supports active recall instead of passive reading.",
    },
    {
      num: "03",
      title: "Identify Weak Spots",
      desc: "Review performance to concentrate study time on topics that need more attention.",
    },
    {
      num: "04",
      title: "Organized Revision",
      desc: "Turn broad syllabi into manageable, structured revision steps.",
    },
  ];

  return (
    <section id="about" className="about-section">
      <div className="section-container">
        <div className="section-header-center">
          <span className="eyebrow">ABOUT STUDYMATE</span>
          <h2 className="section-title">Built to make studying more focused.</h2>
          <p className="section-subtitle">
            StudyMate is an AI learning assistant designed to help students organize materials, test their comprehension, and plan productive revision sessions.
          </p>
        </div>

        <div className="about-pillars-grid">
          {blocks.map((b, idx) => (
            <div key={idx} className="about-pillar-card">
              <span className="about-pillar-num">{b.num}</span>
              <h3 className="about-pillar-title">{b.title}</h3>
              <p className="about-pillar-desc">{b.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
