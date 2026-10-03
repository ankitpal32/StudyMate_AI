import { useState, useEffect } from "react";

/**
 * Custom hook to manage top-level navigation between Landing and Dashboard
 * and handle URL hash persistence (#dashboard, #dashboard?page=MCQs, #privacy, #terms)
 */
export function useNavigation() {
  const [view, setView] = useState(() => {
    if (typeof window !== "undefined" && window.location.hash.startsWith("#dashboard")) {
      return "dashboard";
    }
    return "landing";
  });

  const [activeDashboardPage, setActiveDashboardPage] = useState(() => {
    if (typeof window !== "undefined" && window.location.hash.includes("?page=")) {
      const pageParam = window.location.hash.split("?page=")[1];
      return decodeURIComponent(pageParam);
    }
    return "Dashboard";
  });

  // Listen for hash changes so browser Back/Forward buttons and direct links work seamlessly
  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash.startsWith("#dashboard")) {
        setView("dashboard");
        if (window.location.hash.includes("?page=")) {
          const pageParam = window.location.hash.split("?page=")[1];
          setActiveDashboardPage(decodeURIComponent(pageParam));
        }
      } else {
        setView("landing");
      }
    };

    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  const openDashboard = (page = "Dashboard") => {
    setActiveDashboardPage(page);
    setView("dashboard");
    window.location.hash =
      page === "Dashboard"
        ? "#dashboard"
        : `#dashboard?page=${encodeURIComponent(page)}`;
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const backToLanding = () => {
    setView("landing");
    window.location.hash = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const changeDashboardPage = (page) => {
    setActiveDashboardPage(page);
    window.location.hash =
      page === "Dashboard"
        ? "#dashboard"
        : `#dashboard?page=${encodeURIComponent(page)}`;
  };

  return {
    view,
    activeDashboardPage,
    openDashboard,
    backToLanding,
    changeDashboardPage,
  };
}
