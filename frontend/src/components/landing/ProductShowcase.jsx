export default function ProductShowcase({ onOpenApp, onOpenPage }) {
  const sidebarItems = [
    { name: "Dashboard", page: "Dashboard" },
    { name: "Ask StudyMate", page: "Ask AI" },
    { name: "Summary", page: "Summary" },
    { name: "MCQ Practice", page: "MCQs" },
    { name: "Flashcards", page: "Flashcards" },
    { name: "Performance", page: "Performance" },
    { name: "Weak Topics", page: "Weak Topics" },
    { name: "Study Plan", page: "Study Plan" },
  ];

  const showcaseCards = [
    {
      num: "01",
      title: "Ask StudyMate",
      desc: "Ask questions from study material",
      page: "Ask AI",
    },
    {
      num: "02",
      title: "Summarize",
      desc: "Turn notes into simple summaries",
      page: "Summary",
    },
    {
      num: "03",
      title: "Practice MCQs",
      desc: "Test understanding with questions",
      page: "MCQs",
    },
    {
      num: "04",
      title: "Study Plan",
      desc: "Personalized revision roadmap",
      page: "Study Plan",
    },
  ];

  const handleNavigate = (page) => {
    if (onOpenPage) onOpenPage(page);
    else if (onOpenApp) onOpenApp();
  };

  return (
    <section className="product-showcase-section" id="showcase">
      <div className="section-container">
        <div className="section-header-center">
          <span className="eyebrow">PRODUCT SHOWCASE</span>
          <h2 className="section-title">Your study workspace, simplified.</h2>
          <p className="section-subtitle">
            A clean, focused environment designed for distraction-free learning.
          </p>
        </div>

        {/* Realistic Dashboard Mockup */}
        <div className="saas-preview-frame">
          <div className="preview-window-chrome">
            <div className="window-dots" aria-hidden="true">
              <span className="dot dot-red"></span>
              <span className="dot dot-yellow"></span>
              <span className="dot dot-green"></span>
            </div>
            <span className="window-address-bar">studymate.ai/app</span>
            <span className="window-session-tag">StudyMate Online</span>
          </div>

          <div className="saas-preview-inner">
            {/* Left side: Realistic StudyMate sidebar */}
            <aside className="preview-sidebar" aria-label="Mockup Sidebar">
              <div className="preview-logo">
                <div className="logo-icon-sm">S</div>
                <div>
                  <div className="logo-title">StudyMate AI</div>
                  <div className="logo-sub">AI Learning Assistant</div>
                </div>
              </div>

              <div className="preview-nav-list">
                {sidebarItems.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`preview-nav-item ${idx === 0 ? "active" : ""}`}
                    onClick={() => handleNavigate(item.page)}
                  >
                    {item.name}
                  </button>
                ))}
              </div>

              <div className="preview-user-bottom">
                <div className="preview-avatar">S</div>
                <div>
                  <div className="preview-user-name">Student Workspace</div>
                  <div className="preview-user-status">StudyMate Online</div>
                </div>
              </div>
            </aside>

            {/* Right side: Dashboard preview */}
            <div className="preview-main">
              <div className="preview-topbar">
                <div>
                  <span className="preview-eyebrow">AI LEARNING ASSISTANT</span>
                  <div className="preview-heading">Dashboard</div>
                </div>
                <div className="preview-pill-status">
                  <span className="pill-dot-green" aria-hidden="true"></span>
                  StudyMate Online
                </div>
              </div>

              {/* Welcome Banner */}
              <div className="preview-welcome-banner">
                <div className="preview-banner-text">
                  <span className="banner-greeting">WELCOME BACK</span>
                  <h3 className="banner-h3">What do you want to learn today?</h3>
                  <p className="banner-p">
                    Ask questions, summarize your notes, practice MCQs, or discover your weak topics.
                  </p>
                </div>
                <button
                  type="button"
                  className="preview-enter-btn"
                  onClick={onOpenApp}
                >
                  Enter Workspace →
                </button>
              </div>

              {/* Four Feature Cards */}
              <div className="preview-action-grid">
                {showcaseCards.map((card, idx) => (
                  <div
                    key={idx}
                    className="preview-action-card"
                    onClick={() => handleNavigate(card.page)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleNavigate(card.page);
                      }
                    }}
                  >
                    <span className="action-tag">{card.num}</span>
                    <h4>{card.title}</h4>
                    <p>{card.desc}</p>
                  </div>
                ))}
              </div>

              {/* Bottom Quick Question */}
              <div className="preview-ask-box">
                <span className="preview-eyebrow">QUICK QUESTION</span>
                <div className="preview-input-row">
                  <span className="preview-mock-input">What is a PHP variable?</span>
                  <button
                    type="button"
                    className="preview-mock-button"
                    onClick={() => handleNavigate("Ask AI")}
                  >
                    Ask AI
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
