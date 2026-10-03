export default function ValueStrip() {
  const items = [
    {
      title: "Ask AI",
      tag: "Ground Truth",
      desc: "Instant conceptual answers directly grounded in your study material.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      ),
    },
    {
      title: "Summarize",
      tag: "Synthesize",
      desc: "Turn dense lectures and slide decks into high-yield revision notes.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="21" y1="10" x2="3" y2="10" />
          <line x1="21" y1="6" x2="3" y2="6" />
          <line x1="21" y1="14" x2="3" y2="14" />
          <line x1="15" y1="18" x2="3" y2="18" />
        </svg>
      ),
    },
    {
      title: "Practice",
      tag: "Active Recall",
      desc: "Generate targeted MCQs with answer choices and detailed explanations.",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      ),
    },
    {
      title: "Revise",
      tag: "Retention",
      desc: "Diagnose weak topics and follow a personalized day-by-day plan.",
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
    <section className="valuestrip-section">
      <div className="section-container">
        <div className="valuestrip-header">
          <span className="eyebrow">DESIGNED FOR RETENTION</span>
          <h2 className="valuestrip-title">Everything you need for smarter revision</h2>
        </div>

        <div className="valuestrip-grid">
          {items.map((item, idx) => (
            <div key={idx} className="valuestrip-card">
              <div className="valuestrip-top-row">
                <div className="valuestrip-icon">{item.icon}</div>
                <span className="valuestrip-num">0{idx + 1}</span>
              </div>
              <div className="valuestrip-meta">
                <span className="valuestrip-tag">{item.tag}</span>
                <h3 className="valuestrip-card-title">{item.title}</h3>
              </div>
              <p className="valuestrip-desc">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
