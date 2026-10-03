export default function FeaturesSection({ onOpenPage }) {
  const featuresList = [
    {
      id: "Ask AI",
      num: "01",
      category: "Q&A",
      title: "Ask StudyMate",
      description: "Ask questions from your study material.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      ),
    },
    {
      id: "Summary",
      num: "02",
      category: "SYNTHESIS",
      title: "Smart Summaries",
      description: "Turn long material into concise revision notes.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="8" y1="6" x2="21" y2="6" />
          <line x1="8" y1="12" x2="21" y2="12" />
          <line x1="8" y1="18" x2="21" y2="18" />
          <line x1="3" y1="6" x2="3.01" y2="6" />
          <line x1="3" y1="12" x2="3.01" y2="12" />
          <line x1="3" y1="18" x2="3.01" y2="18" />
        </svg>
      ),
    },
    {
      id: "MCQs",
      num: "03",
      category: "ASSESSMENT",
      title: "MCQ Practice",
      description: "Generate practice questions for revision.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      ),
    },
    {
      id: "Flashcards",
      num: "04",
      category: "ACTIVE RECALL",
      title: "AI Flashcards",
      description: "Create quick revision cards.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
        </svg>
      ),
    },
    {
      id: "Weak Topics",
      num: "05",
      category: "DIAGNOSTICS",
      title: "Weak Topics",
      description: "Identify topics that need more practice.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      ),
    },
    {
      id: "Study Plan",
      num: "06",
      category: "SCHEDULE",
      title: "Study Plan",
      description: "Create a structured revision plan.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      ),
    },
  ];

  return (
    <section id="features" className="features-section">
      <div className="section-container">
        <div className="section-header-center">
          <span className="eyebrow">FEATURES</span>
          <h2 className="section-title">Everything you need to master your coursework.</h2>
          <p className="section-subtitle">
            StudyMate unites notes, active recall, question generation, and revision planning in one simple workspace.
          </p>
        </div>

        <div className="features-clean-grid">
          {featuresList.map((item, index) => (
            <div
              key={index}
              className="feature-clean-card"
              onClick={() => onOpenPage(item.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onOpenPage(item.id);
                }
              }}
              aria-label={`Open ${item.title}`}
            >
              <div className="feature-top-row">
                <div className="feature-clean-icon">{item.icon}</div>
                <span className="feature-category-label">{item.num} / {item.category}</span>
              </div>
              <h3 className="feature-clean-title">{item.title}</h3>
              <p className="feature-clean-desc">{item.description}</p>
              <div className="feature-clean-action">
                <span>Try {item.title}</span>
                <span className="action-arrow" aria-hidden="true">→</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
