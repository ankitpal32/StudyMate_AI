// StudyMate AI - Centralized Frontend API Service
// Connects to FastAPI backend (http://127.0.0.1:8000)
// Uses mock data only when backend is unreachable (offline/demo fallback)

import {
  demoQuestions,
  mockDefaultSummary,
  mockDefaultMCQs,
  mockDefaultFlashcards,
  mockDefaultPerformance,
  mockDefaultWeakTopics,
  mockDefaultStudyPlan,
} from "../data/mockData.js";

export const API_BASE_URL =
  import.meta.env?.VITE_API_BASE_URL || "http://127.0.0.1:8000";

export const DEFAULT_TIMEOUT_MS = Number(
  import.meta.env?.VITE_API_TIMEOUT_MS || 10000
);

export const AI_TIMEOUT_MS = Number(
  import.meta.env?.VITE_AI_TIMEOUT_MS || 45000
);

/**
 * Fetch helper with configurable timeout.
 * - Throws/returns error on HTTP 4xx/5xx from live backend.
 * - Falls back to mock data only when backend is unreachable (network/offline).
 */
async function fetchWithFallback(
  endpoint,
  options = {},
  fallbackData = null,
  { timeoutMs = DEFAULT_TIMEOUT_MS } = {}
) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const parsed = await response.json().catch(() => null);

    if (!response.ok) {
      const detail =
        parsed?.detail ||
        parsed?.message ||
        `Request failed with HTTP ${response.status}`;
      return { data: null, isFallback: false, error: detail };
    }

    return { data: parsed, isFallback: false, error: null };
  } catch (err) {
    clearTimeout(timeoutId);
    const isAbort = err?.name === "AbortError";
    if (isAbort) {
      return {
        data: null,
        isFallback: false,
        error: `Request timed out after ${Math.round(timeoutMs / 1000)}s. Please try again.`,
      };
    }
    console.warn(
      `StudyMate API unreachable at ${endpoint}, utilizing offline mock data:`,
      err?.message || err
    );
    return {
      data: fallbackData,
      isFallback: true,
      error: null,
    };
  }
}

/**
 * 1. Ask StudyMate a question
 * POST /ask { question, history, document_id? }
 */
export async function askQuestion(questionText, history = [], documentId = null) {
  const qText = questionText.trim();

  const matched = demoQuestions.find(
    (d) =>
      d.query.toLowerCase() === qText.toLowerCase() ||
      d.label.toLowerCase() === qText.toLowerCase()
  );

  const fallback = matched
    ? { answer: matched.answer, sources: matched.sources }
    : {
        answer: `Offline Demo Mode: Backend is unreachable. Start the FastAPI server to get grounded answers from your uploaded study materials for "${qText}".`,
        sources: [],
      };

  const payload = { question: qText, history };
  if (documentId) {
    payload.document_id = documentId;
  }

  const { data, isFallback, error } = await fetchWithFallback(
    "/ask",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    fallback,
    { timeoutMs: AI_TIMEOUT_MS }
  );

  if (error) {
    throw new Error(error);
  }

  return {
    answer: data?.answer ?? fallback.answer,
    sources: data?.sources ?? fallback.sources,
    isFallback,
  };
}

/**
 * Document Management APIs
 */
export async function fetchDocuments() {
  try {
    const response = await fetch(`${API_BASE_URL}/documents`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    return {
      documents: Array.isArray(data.documents) ? data.documents : [],
      total: data.total_documents || 0,
      error: null,
    };
  } catch (err) {
    console.warn("Could not fetch documents from backend:", err.message);
    return { documents: [], total: 0, error: err.message };
  }
}

export async function uploadDocument(file) {
  const formData = new FormData();
  formData.append("file", file);

  try {
    const response = await fetch(`${API_BASE_URL}/upload`, {
      method: "POST",
      body: formData,
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const errorMsg = data?.detail || `Upload failed with HTTP ${response.status}`;
      return { success: false, error: errorMsg, document: null };
    }

    return {
      success: true,
      error: null,
      document: data?.document,
      message: data?.message || "Document successfully uploaded and indexed.",
    };
  } catch (err) {
    return {
      success: false,
      error: err.message || "Network error occurred while uploading document.",
      document: null,
    };
  }
}

export async function deleteDocument(documentId) {
  try {
    const response = await fetch(`${API_BASE_URL}/documents/${documentId}`, {
      method: "DELETE",
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const errorMsg = data?.detail || `Delete failed with HTTP ${response.status}`;
      return { success: false, error: errorMsg };
    }

    return {
      success: true,
      error: null,
      message: data?.message || "Document deleted successfully.",
    };
  } catch (err) {
    return {
      success: false,
      error: err.message || "Network error occurred while deleting document.",
    };
  }
}

/**
 * 2. Generate a concept summary
 * POST /summary { topic, document_id? }
 */
export async function fetchSummary(topic, documentId = null) {
  const t = topic.trim() || "PHP variables and data types";
  const fallback = mockDefaultSummary;
  const payload = { topic: t };
  if (documentId) {
    payload.document_id = documentId;
  }

  const { data, isFallback, error } = await fetchWithFallback(
    "/summary",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    fallback,
    { timeoutMs: AI_TIMEOUT_MS }
  );

  if (error) {
    throw new Error(error);
  }

  return {
    summary: data,
    isFallback,
  };
}

/**
 * 3. Generate Multiple Choice Questions (MCQs)
 * POST /mcqs { topic, number_of_questions, document_id? }
 */
export async function generateMCQs(
  topic,
  numberOfQuestions = 5,
  documentId = null
) {
  const t = topic.trim() || "PHP variables and arrays";
  const fallback = mockDefaultMCQs;
  const payload = { topic: t, number_of_questions: numberOfQuestions };
  if (documentId) {
    payload.document_id = documentId;
  }

  const { data, isFallback, error } = await fetchWithFallback(
    "/mcqs",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    fallback,
    { timeoutMs: AI_TIMEOUT_MS }
  );

  if (error) {
    throw new Error(error);
  }

  return {
    mcqs: data,
    isFallback,
  };
}

/**
 * 4. Generate Revision Flashcards
 * POST /flashcards { topic, number_of_cards, document_id? }
 */
export async function generateFlashcards(
  topic,
  numberOfCards = 5,
  documentId = null
) {
  const t = topic.trim() || "PHP variables and functions";
  const fallback = mockDefaultFlashcards;
  const payload = { topic: t, number_of_cards: numberOfCards };
  if (documentId) {
    payload.document_id = documentId;
  }

  const { data, isFallback, error } = await fetchWithFallback(
    "/flashcards",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    fallback,
    { timeoutMs: AI_TIMEOUT_MS }
  );

  if (error) {
    throw new Error(error);
  }

  return {
    flashcards: data,
    isFallback,
  };
}

/**
 * 5. Fetch & Submit Performance Analytics
 * GET /performance | POST /performance
 */
export async function fetchPerformance() {
  const fallback = mockDefaultPerformance;

  const { data, isFallback, error } = await fetchWithFallback(
    "/performance",
    { method: "GET" },
    fallback,
    { timeoutMs: DEFAULT_TIMEOUT_MS }
  );

  if (error) {
    throw new Error(error);
  }

  return {
    performance: data,
    isFallback,
  };
}

export async function submitQuizPerformance({
  topic,
  total_questions,
  correct_answers,
  document_id = null,
}) {
  const payload = {
    topic,
    total_questions,
    correct_answers,
  };
  if (document_id) {
    payload.document_id = document_id;
  }

  const response = await fetch(`${API_BASE_URL}/performance`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      data?.detail || `Failed to save quiz score (HTTP ${response.status})`
    );
  }

  return data;
}

/**
 * 6. Fetch Weak Topics Diagnostics
 * GET /weak-topics
 */
export async function fetchWeakTopics() {
  const fallback = mockDefaultWeakTopics;

  const { data, isFallback, error } = await fetchWithFallback(
    "/weak-topics",
    { method: "GET" },
    fallback,
    { timeoutMs: DEFAULT_TIMEOUT_MS }
  );

  if (error) {
    throw new Error(error);
  }

  return {
    weakTopics: data,
    isFallback,
  };
}

/**
 * 7. Generate Personalized Study Plan
 * POST /study-plan { days }
 */
export async function createStudyPlan(days = 7) {
  const fallback = mockDefaultStudyPlan;

  const { data, isFallback, error } = await fetchWithFallback(
    "/study-plan",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ days }),
    },
    fallback,
    { timeoutMs: AI_TIMEOUT_MS }
  );

  if (error) {
    throw new Error(error);
  }

  if (data && data.status === "failed") {
    return {
      studyPlan: null,
      message: data.message || "Could not generate a study plan.",
      isFallback: false,
    };
  }

  return {
    studyPlan: data?.plan || data,
    message: null,
    isFallback,
  };
}

/**
 * 8. Health Check
 * GET /health
 */
export async function checkBackendHealth() {
  try {
    const res = await fetch(`${API_BASE_URL}/health`, { method: "GET" });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * 9. AI Provider Status & Selection
 * GET /ai/providers | POST /ai/provider
 */
export async function fetchAIProviders(checkHealth = false) {
  const query = checkHealth ? "?check_health=true" : "";
  const response = await fetch(`${API_BASE_URL}/ai/providers${query}`, {
    method: "GET",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.detail || `Failed to load AI providers (HTTP ${response.status})`);
  }
  return data;
}

export async function selectAIProvider(provider) {
  const response = await fetch(`${API_BASE_URL}/ai/provider`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ provider }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.detail || `Failed to switch provider (HTTP ${response.status})`);
  }
  return data;
}

export async function setExternalAIConsent(allow) {
  const response = await fetch(`${API_BASE_URL}/ai/consent`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ allow_external_document_context: Boolean(allow) }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.detail || `Failed to update AI privacy consent (HTTP ${response.status})`);
  }
  return data;
}
