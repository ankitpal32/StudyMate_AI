export default function DashboardSidebar({
  activePage,
  onSelectPage,
  onBackToHome,
}) {
  const navItems = [
    { id: "Dashboard", label: "Dashboard" },
    { id: "Ask AI", label: "Ask StudyMate" },
    { id: "Summary", label: "Summary" },
    { id: "MCQs", label: "MCQ Practice" },
    { id: "Flashcards", label: "Flashcards" },
    { id: "Performance", label: "Performance" },
    { id: "Weak Topics", label: "Weak Topics" },
    { id: "Study Plan", label: "Study Plan" },
  ];

  return (
    <aside className="dashboard-sidebar">
      {/* Return to Landing Page Action */}
      <button
        type="button"
        className="btn-back-home"
        onClick={onBackToHome}
        title="Return to Landing Page"
        aria-label="Return to Landing Page"
      >
        <span className="back-arrow" aria-hidden="true">←</span>
        <span>Back to Home</span>
      </button>

      {/* Brand Identity */}
      <div
        className="dashboard-sidebar-logo"
        onClick={() => onSelectPage("Dashboard")}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") onSelectPage("Dashboard");
        }}
      >
        <div className="dashboard-logo-icon">S</div>
        <div>
          <h2 className="dashboard-logo-title">StudyMate</h2>
          <span className="dashboard-logo-sub">AI Learning Assistant</span>
        </div>
      </div>

      {/* Vertical Sidebar Navigation */}
      <nav className="dashboard-sidebar-nav" aria-label="Dashboard Sidebar Navigation">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`dashboard-sidebar-button ${activePage === item.id ? "active" : ""}`}
            onClick={() => onSelectPage(item.id)}
            aria-current={activePage === item.id ? "page" : undefined}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {/* Student Workspace Profile Footer */}
      <div className="dashboard-sidebar-bottom">
        <div className="dashboard-student-card">
          <div className="dashboard-avatar">S</div>
          <div>
            <strong className="dashboard-student-name">Student Workspace</strong>
            <span className="dashboard-student-status">Active Session</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
