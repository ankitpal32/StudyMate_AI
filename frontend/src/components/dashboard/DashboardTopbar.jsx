export default function DashboardTopbar({
  activePage,
  isOfflineFallback,
  onBackToHome,
}) {
  const getPageTitle = (page) => {
    switch (page) {
      case "Ask AI":
        return "Ask StudyMate";
      case "Summary":
        return "Concept Summarizer";
      case "MCQs":
        return "MCQ Practice";
      case "Flashcards":
        return "AI Flashcards";
      case "Performance":
        return "Performance Analytics";
      case "Weak Topics":
        return "Weak Topics Diagnostic";
      case "Study Plan":
        return "7-Day Study Plan";
      default:
        return "Study Workspace";
    }
  };

  return (
    <header className="dashboard-topbar">
      <div className="dashboard-topbar-left">
        <button
          type="button"
          className="btn-topbar-back-home"
          onClick={onBackToHome}
          aria-label="Return to Landing Page"
        >
          <span aria-hidden="true">←</span> Landing Page
        </button>
        <div className="dashboard-topbar-headings">
          <span className="dashboard-topbar-eyebrow">AI LEARNING ASSISTANT</span>
          <h1 className="dashboard-topbar-title">{getPageTitle(activePage)}</h1>
        </div>
      </div>

      <div className="dashboard-topbar-right">
        {isOfflineFallback ? (
          <div className="dashboard-status-pill status-offline-mode" title="Operating with local study dataset">
            <span className="dashboard-status-dot dot-amber" aria-hidden="true"></span>
            <span>Offline Demo Dataset</span>
          </div>
        ) : (
          <div className="dashboard-status-pill status-connected" title="StudyMate connected and ready">
            <span className="dashboard-status-dot dot-green" aria-hidden="true"></span>
            <span>StudyMate Online</span>
          </div>
        )}
      </div>
    </header>
  );
}
