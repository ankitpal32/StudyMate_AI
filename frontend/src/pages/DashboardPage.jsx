import { useState, useEffect, useCallback } from "react";
import DashboardLayout from "../components/dashboard/DashboardLayout";
import DashboardHome from "../components/dashboard/DashboardHome";
import DocumentUploadSection from "../components/dashboard/DocumentUploadSection";
import AskAIWorkspace from "../components/dashboard/AskAIWorkspace";
import SummariesWorkspace from "../components/dashboard/SummariesWorkspace";
import MCQWorkspace from "../components/dashboard/MCQWorkspace";
import FlashcardsWorkspace from "../components/dashboard/FlashcardsWorkspace";
import PerformanceWorkspace from "../components/dashboard/PerformanceWorkspace";
import WeakTopicsWorkspace from "../components/dashboard/WeakTopicsWorkspace";
import StudyPlanWorkspace from "../components/dashboard/StudyPlanWorkspace";
import SettingsWorkspace from "../components/dashboard/SettingsWorkspace";
import ToastContainer from "../components/ui/Toast";
import PageHeader from "../components/ui/PageHeader";
import { IconFolder, IconX } from "../components/ui/Icons";
import {
  askQuestion as apiAskQuestion,
  fetchSummary as apiFetchSummary,
  generateMCQs as apiGenerateMCQs,
  generateFlashcards as apiGenerateFlashcards,
  fetchPerformance as apiFetchPerformance,
  submitQuizPerformance as apiSubmitQuizPerformance,
  fetchWeakTopics as apiFetchWeakTopics,
  createStudyPlan as apiCreateStudyPlan,
  fetchDocuments as apiFetchDocuments,
  fetchAIProviders as apiFetchAIProviders,
  selectAIProvider as apiSelectAIProvider,
  setExternalAIConsent as apiSetExternalAIConsent,
} from "../services/api";

const DEFAULT_PREFS = {
  defaultMcqCount: 5,
  defaultFlashcardCount: 5,
  defaultStudyDays: 7,
};

export default function DashboardPage({ initialPage = "Dashboard", onBackToHome }) {
  const [activePage, setActivePage] = useState(initialPage);
  const [loading, setLoading] = useState(false);
  const [isOfflineFallback, setIsOfflineFallback] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [toasts, setToasts] = useState([]);

  // Backend Data States
  const [documents, setDocuments] = useState([]);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [summary, setSummary] = useState(null);
  const [mcqs, setMcqs] = useState(null);
  const [flashcards, setFlashcards] = useState(null);
  const [performance, setPerformance] = useState(null);
  const [weakTopics, setWeakTopics] = useState(null);
  const [studyPlan, setStudyPlan] = useState(null);
  const [studyPlanMessage, setStudyPlanMessage] = useState(null);
  const [aiProviders, setAiProviders] = useState(null);
  const [providerLoading, setProviderLoading] = useState(false);

  // User Preferences (localStorage)
  const [preferences, setPreferences] = useState(() => {
    try {
      const saved = localStorage.getItem("studymate_preferences");
      return saved ? { ...DEFAULT_PREFS, ...JSON.parse(saved) } : DEFAULT_PREFS;
    } catch {
      return DEFAULT_PREFS;
    }
  });

  const addToast = useCallback((message, type = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const dismissToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const updatePreferences = (next) => {
    setPreferences(next);
    try {
      localStorage.setItem("studymate_preferences", JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const loadDocuments = useCallback(async () => {
    const res = await apiFetchDocuments();
    if (res?.documents) {
      setDocuments(res.documents);
    }
  }, []);

  const loadPerformance = useCallback(async () => {
    const res = await apiFetchPerformance();
    setPerformance(res.performance);
    setIsOfflineFallback(res.isFallback);
  }, []);

  const loadWeakTopics = useCallback(async () => {
    const res = await apiFetchWeakTopics();
    setWeakTopics(res.weakTopics);
    setIsOfflineFallback(res.isFallback);
  }, []);

  const loadAIProviders = useCallback(async (checkHealth = false) => {
    setProviderLoading(true);
    try {
      const report = await apiFetchAIProviders(checkHealth);
      setAiProviders(report);
    } catch {
      // Backend offline; keep null
    } finally {
      setProviderLoading(false);
    }
  }, []);

  const handleSelectProvider = async (providerName) => {
    setProviderLoading(true);
    try {
      const res = await apiSelectAIProvider(providerName);
      if (res?.report) setAiProviders(res.report);
      addToast(`AI provider set to ${providerName}`, "success");
    } catch (err) {
      setErrorMessage(err?.message || "Could not switch AI provider.");
    } finally {
      setProviderLoading(false);
    }
  };

  const handleToggleExternalConsent = async (allow) => {
    setProviderLoading(true);
    try {
      const res = await apiSetExternalAIConsent(allow);
      if (res?.report) setAiProviders(res.report);
      addToast(
        allow
          ? "External cloud document processing authorized"
          : "Privacy mode set to Local-Only (Ollama)",
        "info"
      );
    } catch (err) {
      setErrorMessage(err?.message || "Could not update external AI consent.");
    } finally {
      setProviderLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      apiFetchDocuments(),
      apiFetchPerformance(),
      apiFetchWeakTopics(),
    ]).then(([docsRes, perfRes, weakRes]) => {
      if (!active) return;
      if (docsRes.status === "fulfilled" && docsRes.value?.documents) {
        setDocuments(docsRes.value.documents);
      }
      if (perfRes.status === "fulfilled") {
        setPerformance(perfRes.value.performance);
        if (perfRes.value.isFallback) setIsOfflineFallback(true);
      }
      if (weakRes.status === "fulfilled") {
        setWeakTopics(weakRes.value.weakTopics);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const changePage = (page) => {
    setActivePage(page);
    setErrorMessage(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (page === "Documents") loadDocuments();
    if (page === "Performance") loadPerformance().catch(() => {});
    if (page === "Weak Topics") loadWeakTopics().catch(() => {});
    if (page === "Settings") loadAIProviders(false);
  };

  // Workspace Handlers
  const handleAsk = async (questionText, history) => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const result = await apiAskQuestion(
        questionText,
        history,
        selectedDocument?.document_id
      );
      setIsOfflineFallback(result.isFallback);
      return result;
    } finally {
      setLoading(false);
    }
  };

  const handleGetSummary = async (topic) => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const result = await apiFetchSummary(topic, selectedDocument?.document_id);
      setSummary(result.summary);
      setIsOfflineFallback(result.isFallback);
      addToast("Summary generated", "success");
    } catch (err) {
      setErrorMessage(err?.message || "Could not generate summary.");
    } finally {
      setLoading(false);
    }
  };

  const handleGetMCQs = async (topic, count = preferences.defaultMcqCount) => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const result = await apiGenerateMCQs(
        topic,
        count,
        selectedDocument?.document_id
      );
      setMcqs(result.mcqs);
      setIsOfflineFallback(result.isFallback);
    } catch (err) {
      setErrorMessage(err?.message || "Could not generate quiz questions.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitQuizScore = async (payload) => {
    if (isOfflineFallback) {
      addToast("Offline demo mode: score not saved to backend", "warning");
      return "offline";
    }
    try {
      await apiSubmitQuizPerformance(payload);
      addToast("Quiz score saved to Performance", "success");
      await Promise.allSettled([loadPerformance(), loadWeakTopics()]);
      setStudyPlan(null);
      return "saved";
    } catch (err) {
      setErrorMessage(err?.message || "Could not save quiz score.");
      return "error";
    }
  };

  const handleGetFlashcards = async (topic, count = preferences.defaultFlashcardCount) => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const result = await apiGenerateFlashcards(
        topic,
        count,
        selectedDocument?.document_id
      );
      setFlashcards(result.flashcards);
      setIsOfflineFallback(result.isFallback);
    } catch (err) {
      setErrorMessage(err?.message || "Could not generate flashcards.");
    } finally {
      setLoading(false);
    }
  };

  const handleGetStudyPlan = async (days = preferences.defaultStudyDays) => {
    setLoading(true);
    setErrorMessage(null);
    setStudyPlanMessage(null);
    try {
      const result = await apiCreateStudyPlan(days);
      setStudyPlan(result.studyPlan);
      setStudyPlanMessage(result.message || null);
      setIsOfflineFallback(result.isFallback);
      if (result.studyPlan) {
        addToast(`${days}-day study plan ready`, "success");
      }
    } catch (err) {
      setErrorMessage(err?.message || "Could not generate study plan.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout
      activePage={activePage}
      isOfflineFallback={isOfflineFallback}
      selectedDocument={selectedDocument}
      onSelectPage={changePage}
      onBackToHome={onBackToHome}
    >
      {errorMessage && (
        <div className="doc-banner-alert error" role="alert">
          <IconX size={16} className="doc-banner-icon" />
          <span className="doc-banner-text">{errorMessage}</span>
          <button
            type="button"
            className="doc-banner-close"
            onClick={() => setErrorMessage(null)}
            aria-label="Dismiss error"
          >
            <IconX size={14} />
          </button>
        </div>
      )}

      {activePage === "Dashboard" && (
        <DashboardHome
          documents={documents}
          selectedDocument={selectedDocument}
          performance={performance}
          weakTopics={weakTopics}
          studyPlan={studyPlan}
          onSelectPage={changePage}
          onSelectDocument={setSelectedDocument}
        />
      )}

      {activePage === "Documents" && (
        <div className="workspace-page-card">
          <PageHeader
            eyebrow="DOCUMENT LIBRARY"
            icon={IconFolder}
            title="Study Materials"
            subtitle="Upload PDF, DOCX, TXT, or Markdown notes to index them in ChromaDB."
          />
          <DocumentUploadSection
            documents={documents}
            selectedDocument={selectedDocument}
            onSelectDocument={(doc) => {
              setSelectedDocument(doc);
              if (doc) addToast(`Scoped to ${doc.filename}`, "info");
            }}
            onStartStudying={(doc) => {
              setSelectedDocument(doc);
              changePage("Ask AI");
            }}
            onRefreshDocuments={loadDocuments}
          />
        </div>
      )}

      {activePage === "Ask AI" && (
        <AskAIWorkspace
          documents={documents}
          selectedDocument={selectedDocument}
          onSelectDocument={setSelectedDocument}
          onAsk={handleAsk}
          loading={loading}
          onToast={addToast}
        />
      )}

      {activePage === "Summary" && (
        <SummariesWorkspace
          documents={documents}
          selectedDocument={selectedDocument}
          onSelectDocument={setSelectedDocument}
          summary={summary}
          loading={loading}
          onGenerate={handleGetSummary}
        />
      )}

      {activePage === "MCQs" && (
        <MCQWorkspace
          documents={documents}
          selectedDocument={selectedDocument}
          onSelectDocument={setSelectedDocument}
          mcqs={mcqs}
          loading={loading}
          defaultQuestionCount={preferences.defaultMcqCount}
          onGenerate={handleGetMCQs}
          onSubmitScore={handleSubmitQuizScore}
        />
      )}

      {activePage === "Flashcards" && (
        <FlashcardsWorkspace
          documents={documents}
          selectedDocument={selectedDocument}
          onSelectDocument={setSelectedDocument}
          flashcards={flashcards}
          loading={loading}
          defaultCardCount={preferences.defaultFlashcardCount}
          onGenerate={handleGetFlashcards}
        />
      )}

      {activePage === "Performance" && (
        <PerformanceWorkspace
          performance={performance}
          loading={loading}
          onRefresh={() => {
            setLoading(true);
            loadPerformance()
              .then(() => addToast("Analytics refreshed", "success"))
              .catch((err) => setErrorMessage(err?.message || "Failed to refresh."))
              .finally(() => setLoading(false));
          }}
          onNavigate={changePage}
        />
      )}

      {activePage === "Weak Topics" && (
        <WeakTopicsWorkspace
          weakTopics={weakTopics}
          loading={loading}
          onRefresh={() => {
            setLoading(true);
            loadWeakTopics()
              .then(() => addToast("Weak topics updated", "success"))
              .catch((err) => setErrorMessage(err?.message || "Failed to refresh."))
              .finally(() => setLoading(false));
          }}
          onPracticeTopic={(topicName) => {
            changePage("MCQs");
            if (topicName) {
              handleGetMCQs(topicName);
            }
          }}
          onOpenStudyPlan={() => changePage("Study Plan")}
        />
      )}

      {activePage === "Study Plan" && (
        <StudyPlanWorkspace
          studyPlan={studyPlan}
          studyPlanMessage={studyPlanMessage}
          loading={loading}
          defaultDays={preferences.defaultStudyDays}
          onGenerate={handleGetStudyPlan}
        />
      )}

      {activePage === "Settings" && (
        <SettingsWorkspace
          preferences={preferences}
          onUpdatePreferences={updatePreferences}
          aiProviders={aiProviders}
          providerLoading={providerLoading}
          onRefreshProviders={loadAIProviders}
          onSelectProvider={handleSelectProvider}
          onToggleConsent={handleToggleExternalConsent}
          onToast={addToast}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </DashboardLayout>
  );
}
