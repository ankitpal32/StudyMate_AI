export default function HowItWorks() {
  const steps = [
    {
      step: "01",
      title: "Upload your study material.",
      description:
        "Drop PDF, DOCX, TXT, or Markdown notes. StudyMate extracts readable text, chunks it with overlap, and indexes embeddings in ChromaDB.",
    },
    {
      step: "02",
      title: "Ask questions and understand concepts.",
      description:
        "Query your notes in natural language. Relevant passages are retrieved first so Gemini answers with exact page and section citations.",
    },
    {
      step: "03",
      title: "Generate summaries and practice questions.",
      description:
        "Create structured revision summaries, multiple-choice quizzes, and interactive flashcards tailored to any topic or document.",
    },
    {
      step: "04",
      title: "Track your progress and improve.",
      description:
        "Submit quizzes to record your scores, surface weak topics automatically, and generate a targeted multi-day study plan.",
    },
  ];

  return (
    <section id="how-it-works" className="how-it-works-section">
      <div className="section-container">
        <div className="section-header-center">
          <span className="eyebrow">WORKFLOW</span>
          <h2 className="section-title">From raw notes to exam readiness in four steps.</h2>
          <p className="section-subtitle">
            A clear, repeatable study loop powered by retrieval-augmented generation and active recall.
          </p>
        </div>

        <div className="how-steps-grid">
          {steps.map((item) => (
            <div key={item.step} className="how-step-card">
              <span className="how-step-badge">{item.step}</span>
              <h3 className="how-step-title">{item.title}</h3>
              <p className="how-step-desc">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
