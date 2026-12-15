import LandingPage from "./pages/LandingPage";
import DashboardPage from "./pages/DashboardPage";
import ErrorBoundary from "./components/ui/ErrorBoundary";
import { useNavigation } from "./hooks/useNavigation";
import { useSEO } from "./hooks/useSEO";
import "./index.css";

export default function App() {
  const {
    view,
    activeDashboardPage,
    openDashboard,
    backToLanding,
  } = useNavigation();

  // Manage SEO metadata, titles, and robots indexing controls dynamically
  useSEO({ view, activeDashboardPage });

  return (
    <div className="studymate-application-root">
      <ErrorBoundary onHome={backToLanding}>
        {view === "landing" ? (
          <LandingPage
            onOpenApp={() => openDashboard("Dashboard")}
            onOpenPage={(page) => openDashboard(page)}
          />
        ) : (
          <DashboardPage
            initialPage={activeDashboardPage}
            onBackToHome={backToLanding}
          />
        )}
      </ErrorBoundary>
    </div>
  );
}