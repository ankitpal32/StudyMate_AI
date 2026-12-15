import { IconFileText, IconArrowRight } from "../ui/Icons";

const PAGE_META = {
  Dashboard: {
    title: "Dashboard",
    subtitle: "Overview of your study library, quizzes, and learning insights",
  },
  Documents: {
    title: "Study Materials",
    subtitle: "Upload, search, and manage indexed course documents",
  },
  "Ask AI": {
    title: "Ask AI",
    subtitle: "Multi-turn Q&A grounded in your uploaded study materials",
  },
  Summary: {
    title: "Summaries",
    subtitle: "Structured overviews, key concepts, and definitions",
  },
  MCQs: {
    title: "MCQ Practice",
    subtitle: "Active recall quizzes with explanations and score tracking",
  },
  Flashcards: {
    title: "Flashcards",
    subtitle: "Interactive spaced-recall cards with keyboard navigation",
  },
  Performance: {
    title: "Performance",
    subtitle: "Real quiz history, score trends, and topic accuracy",
  },
  "Weak Topics": {
    title: "Weak Topics",
    subtitle: "Topics grouped by Strong, Developing, and Needs Practice",
  },
  "Study Plan": {
    title: "Study Plan",
    subtitle: "Personalized multi-day schedule focused on weak topics",
  },
  Settings: {
    title: "Preferences",
    subtitle: "Configure workspace defaults and study session settings",
  },
};

export default function DashboardTopbar({
  activePage,
  isOfflineFallback,
  selectedDocument,
  onBackToHome,
  onSelectPage,
  onToggleMobileSidebar,
}) {
  const meta = PAGE_META[activePage] || PAGE_META.Dashboard;

  return (
    <header className="dashboard-topbar">
      <div className="dashboard-topbar-left">
        <button
          type="button"
          className="btn-mobile-sidebar-toggle"
          onClick={onToggleMobileSidebar}
          aria-label="Toggle navigation menu"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        <div className="dashboard-topbar-titles">
          <div className="dashboard-topbar-title-row">
            <h1 className="dashboard-topbar-title">{meta.title}</h1>
          </div>
          <p className="dashboard-workspace-subtitle">{meta.subtitle}</p>
        </div>
      </div>

      <div className="dashboard-topbar-right">
        <button
          type="button"
          className="dashboard-grounding-indicator"
          onClick={() => onSelectPage && onSelectPage("Documents")}
          title={
            selectedDocument
              ? `Scoped to: ${selectedDocument.filename}`
              : "Using all uploaded documents — click to manage"
          }
        >
          <IconFileText size={14} className="grounding-icon" />
          <span className="grounding-text">
            {selectedDocument ? selectedDocument.filename : "All Documents"}
          </span>
        </button>

        {isOfflineFallback ? (
          <div
            className="dashboard-status-pill status-offline-mode"
            title="Backend unreachable — offline demo fallback active"
          >
            <span className="dashboard-status-dot dot-amber" aria-hidden="true" />
            <span>Offline Demo</span>
          </div>
        ) : (
          <div
            className="dashboard-status-pill status-connected"
            title="Connected to FastAPI backend"
          >
            <span className="dashboard-status-dot dot-green" aria-hidden="true" />
            <span>Connected</span>
          </div>
        )}

        <button
          type="button"
          className="btn-topbar-back-home"
          onClick={onBackToHome}
          aria-label="View landing page"
        >
          <span>Landing</span>
          <IconArrowRight size={13} />
        </button>
      </div>
    </header>
  );
}
