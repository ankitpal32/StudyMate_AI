export default function AIToolsSection({ onOpenPage }) {
  const tools = [
    {
      name: "Ask StudyMate",
      page: "Ask AI",
      description: "Ask questions and get answers grounded directly in your study material.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      ),
    },
    {
      name: "Summary",
      page: "Summary",
      description: "Generate structured notes, key definitions, and revision summaries.",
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
      name: "MCQ Practice",
      page: "MCQs",
      description: "Generate practice multiple-choice questions with answer explanations.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      ),
    },
    {
      name: "Flashcards",
      page: "Flashcards",
      description: "Turn concepts and terms into quick revision flashcards.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
        </svg>
      ),
    },
    {
      name: "Performance",
      page: "Performance",
      description: "Track test attempts, quiz scores, and learning progress.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
        </svg>
      ),
    },
    {
      name: "Weak Topics",
      page: "Weak Topics",
      description: "Identify topics that need more practice based on test results.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      ),
    },
    {
      name: "Study Plan",
      page: "Study Plan",
      description: "Create a structured day-by-day revision schedule.",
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
    <section id="ai-tools" className="aitools-section">
      <div className="section-container">
        <div className="section-header-center">
          <span className="eyebrow">AI TOOLS</span>
          <h2 className="section-title">Built for every stage of your study routine.</h2>
          <p className="section-subtitle">
            All tools work together inside the StudyMate dashboard to support your learning process.
          </p>
        </div>

        <div className="tools-grid-clean">
          {tools.map((t, idx) => (
            <div
              key={idx}
              className="tool-card-clean"
              onClick={() => onOpenPage(t.page)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onOpenPage(t.page);
                }
              }}
              aria-label={`Launch ${t.name}`}
            >
              <div className="tool-card-icon">{t.icon}</div>
              <h3 className="tool-card-name">{t.name}</h3>
              <p className="tool-card-desc">{t.description}</p>
              <span className="tool-card-cta">
                Launch tool <span aria-hidden="true">→</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
