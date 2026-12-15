import { useState, useEffect } from "react";
import DashboardSidebar from "./DashboardSidebar";
import DashboardTopbar from "./DashboardTopbar";

export default function DashboardLayout({
  activePage,
  onSelectPage,
  onBackToHome,
  isOfflineFallback,
  selectedDocument,
  children,
}) {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem("studymate_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("studymate_sidebar_collapsed", String(isCollapsed));
    } catch {
      // ignore storage errors
    }
  }, [isCollapsed]);

  useEffect(() => {
    if (!isMobileSidebarOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setIsMobileSidebarOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isMobileSidebarOpen]);

  return (
    <div className={`dashboard-app-root ${isCollapsed ? "sidebar-is-collapsed" : ""}`}>
      <DashboardSidebar
        activePage={activePage}
        onSelectPage={onSelectPage}
        onBackToHome={onBackToHome}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
      />
      <div className="dashboard-main-area">
        <DashboardTopbar
          activePage={activePage}
          isOfflineFallback={isOfflineFallback}
          selectedDocument={selectedDocument}
          onBackToHome={onBackToHome}
          onSelectPage={onSelectPage}
          onToggleMobileSidebar={() => setIsMobileSidebarOpen((prev) => !prev)}
        />
        <main className="dashboard-content-container" id="dashboard-main">
          {children}
        </main>
      </div>
    </div>
  );
}
