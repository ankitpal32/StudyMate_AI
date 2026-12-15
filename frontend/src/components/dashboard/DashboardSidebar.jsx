import {
  IconHome,
  IconFolder,
  IconMessageSquare,
  IconFileText,
  IconTarget,
  IconLayers,
  IconTrendingUp,
  IconBrain,
  IconCalendar,
  IconSettings,
  IconArrowLeft,
  IconPanelLeft,
  IconX,
} from "../ui/Icons";

const NAV_GROUPS = [
  {
    label: "OVERVIEW",
    items: [{ id: "Dashboard", label: "Dashboard", icon: IconHome }],
  },
  {
    label: "STUDY",
    items: [
      { id: "Documents", label: "Study Materials", icon: IconFolder },
      { id: "Ask AI", label: "Ask AI", icon: IconMessageSquare },
      { id: "Summary", label: "Summaries", icon: IconFileText },
    ],
  },
  {
    label: "PRACTICE",
    items: [
      { id: "MCQs", label: "MCQ Practice", icon: IconTarget },
      { id: "Flashcards", label: "Flashcards", icon: IconLayers },
    ],
  },
  {
    label: "INSIGHTS",
    items: [
      { id: "Performance", label: "Performance", icon: IconTrendingUp },
      { id: "Weak Topics", label: "Weak Topics", icon: IconBrain },
      { id: "Study Plan", label: "Study Plan", icon: IconCalendar },
    ],
  },
  {
    label: "SETTINGS",
    items: [{ id: "Settings", label: "Preferences", icon: IconSettings }],
  },
];

const MOBILE_BOTTOM_ITEMS = [
  { id: "Dashboard", label: "Home", icon: IconHome },
  { id: "Documents", label: "Materials", icon: IconFolder },
  { id: "Ask AI", label: "Ask AI", icon: IconMessageSquare },
  { id: "MCQs", label: "Practice", icon: IconTarget },
  { id: "Performance", label: "Insights", icon: IconTrendingUp },
];

export default function DashboardSidebar({
  activePage,
  onSelectPage,
  onBackToHome,
  isMobileOpen,
  onCloseMobile,
  isCollapsed,
  onToggleCollapse,
}) {
  const handleNavClick = (pageId) => {
    if (onCloseMobile) onCloseMobile();
    onSelectPage(pageId);
  };

  return (
    <>
      {isMobileOpen && (
        <div
          className="sidebar-mobile-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`dashboard-sidebar ${isMobileOpen ? "mobile-open" : ""} ${
          isCollapsed ? "collapsed" : ""
        }`}
        aria-label="Workspace sidebar"
      >
        <div className="sidebar-mobile-header">
          <span className="sidebar-mobile-title">Navigation</span>
          <button
            type="button"
            className="btn-close-sidebar"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
          >
            <IconX size={18} />
          </button>
        </div>

        {/* Brand & Collapse Toggle */}
        <div className="dashboard-sidebar-top-row">
          <button
            type="button"
            className="dashboard-sidebar-logo"
            onClick={() => handleNavClick("Dashboard")}
            title="StudyMate AI Dashboard"
          >
            <div className="dashboard-logo-icon">
              <span className="logo-letter">S</span>
            </div>
            {!isCollapsed && (
              <div className="dashboard-logo-text-col">
                <span className="dashboard-logo-title">StudyMate AI</span>
                <span className="dashboard-logo-sub">Learning Workspace</span>
              </div>
            )}
          </button>

          <button
            type="button"
            className="btn-sidebar-collapse"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <IconPanelLeft size={16} />
          </button>
        </div>

        {/* Grouped Navigation */}
        <nav className="dashboard-sidebar-nav" aria-label="Main Navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="sidebar-nav-group">
              {!isCollapsed && (
                <span className="nav-group-label">{group.label}</span>
              )}
              {group.items.map((item) => {
                const isActive = activePage === item.id;
                const ItemIcon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`dashboard-sidebar-button ${
                      isActive ? "active" : ""
                    }`}
                    onClick={() => handleNavClick(item.id)}
                    aria-current={isActive ? "page" : undefined}
                    title={isCollapsed ? item.label : undefined}
                  >
                    <span className="sidebar-nav-icon" aria-hidden="true">
                      <ItemIcon size={17} />
                    </span>
                    {!isCollapsed && (
                      <span className="sidebar-nav-label">{item.label}</span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="dashboard-sidebar-bottom">
          <button
            type="button"
            className="btn-back-home"
            onClick={() => {
              if (onCloseMobile) onCloseMobile();
              onBackToHome();
            }}
            title="Return to Landing Page"
            aria-label="Return to Landing Page"
          >
            <IconArrowLeft size={14} className="back-arrow" />
            {!isCollapsed && <span>Landing Page</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="mobile-bottom-nav" aria-label="Mobile quick navigation">
        {MOBILE_BOTTOM_ITEMS.map((item) => {
          const isActive = activePage === item.id;
          const ItemIcon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-bottom-btn ${isActive ? "active" : ""}`}
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? "page" : undefined}
            >
              <ItemIcon size={18} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
