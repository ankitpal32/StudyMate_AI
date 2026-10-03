import DashboardSidebar from "./DashboardSidebar";
import DashboardTopbar from "./DashboardTopbar";

export default function DashboardLayout({
  activePage,
  onSelectPage,
  onBackToHome,
  isOfflineFallback,
  children,
}) {
  return (
    <div className="dashboard-app-root">
      <DashboardSidebar
        activePage={activePage}
        onSelectPage={onSelectPage}
        onBackToHome={onBackToHome}
      />
      <div className="dashboard-main-area">
        <DashboardTopbar
          activePage={activePage}
          isOfflineFallback={isOfflineFallback}
          onBackToHome={onBackToHome}
        />
        <main className="dashboard-content-container">
          {children}
        </main>
      </div>
    </div>
  );
}
