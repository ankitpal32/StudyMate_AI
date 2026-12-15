import { useEffect } from "react";

/**
 * Custom hook to manage page title, canonical, and dynamic robots indexing meta tags.
 * Ensures the public landing page remains indexed while private application dashboard
 * views are flagged with "noindex, nofollow".
 */
export function useSEO({ view, activeDashboardPage }) {
  useEffect(() => {
    // 1. Update Document Title
    if (view === "landing") {
      document.title =
        "StudyMate AI — AI-Powered Learning Assistant for Notes & Revision";
    } else {
      const pageNames = {
        Dashboard: "Overview Workspace",
        "Ask AI": "Ask StudyMate",
        Summary: "Structured Summaries",
        MCQs: "Practice Quizzes",
        Flashcards: "Flashcard Revision",
        Performance: "Quiz Performance",
        "Weak Topics": "Topic Diagnostics",
        "Study Plan": "7-Day Study Plan",
      };
      const pageLabel = pageNames[activeDashboardPage] || activeDashboardPage;
      document.title = `${pageLabel} — StudyMate AI Workspace`;
    }

    // 2. Manage Dynamic Robots Meta Tag for Indexing Control
    let robotsMeta = document.querySelector('meta[name="robots"]');
    if (!robotsMeta) {
      robotsMeta = document.createElement("meta");
      robotsMeta.setAttribute("name", "robots");
      document.head.appendChild(robotsMeta);
    }

    if (view === "landing") {
      robotsMeta.setAttribute(
        "content",
        "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1"
      );
    } else {
      // Strictly prevent search indexing of private user study sessions, documents, and diagnostics
      robotsMeta.setAttribute("content", "noindex, nofollow");
    }

    // 3. Keep Canonical tag clean
    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (canonicalLink) {
      canonicalLink.setAttribute("href", "https://studymate.ai/");
    }
  }, [view, activeDashboardPage]);
}
