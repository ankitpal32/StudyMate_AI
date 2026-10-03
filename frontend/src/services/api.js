// StudyMate AI - Centralized Frontend API Service
// Connects to FastAPI backend (http://127.0.0.1:8000)
// Includes graceful fallback to offline mock data for seamless demo/offline experience

import {
  demoQuestions,
  mockDefaultSummary,
  mockDefaultMCQs,
  mockDefaultFlashcards,
  mockDefaultPerformance,
  mockDefaultWeakTopics,
  mockDefaultStudyPlan,
} from "../data/mockData";

export const API_BASE_URL = "http://127.0.0.1:8000";

/**
 * Robust fetch helper with timeout and fallback support
 */
async function fetchWithFallback(endpoint, options = {}, fallbackData = null) {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500); // 2.5s timeout

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return { data, isFallback: false, error: null };
  } catch (err) {
    console.warn(`StudyMate API unreachable at ${endpoint}, utilizing offline mock data:`, err.message);
    return { data: fallbackData, isFallback: true, error: err.message };
  }
}

/**
 * 1. Ask StudyMate a question
 * POST /ask { question, history }
 */
export async function askQuestion(questionText, history = []) {
  const qText = questionText.trim();

  // Check demo questions first for high-fidelity responses
  const matched = demoQuestions.find(
    (d) =>
      d.query.toLowerCase() === qText.toLowerCase() ||
      d.label.toLowerCase() === qText.toLowerCase()
  );

  const fallback = matched
    ? { answer: matched.answer, sources: matched.sources }
    : {
        answer: `Regarding "${qText}":\n\nIn PHP and software engineering, this concept forms a key foundation. Variables and data structures dynamically assign memory based on runtime requirements. For detailed exploration of this topic from your course handouts, refer to sections on variable lifecycle and scope.`,
        sources: [
          { page: 12, section: "Foundational Syntax" },
          { page: 18, section: "Data Structures & Scope" },
        ],
      };

  const { data, isFallback } = await fetchWithFallback(
    "/ask",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: qText, history }),
    },
    fallback
  );

  return {
    answer: data?.answer || fallback.answer,
    sources: data?.sources || fallback.sources,
    isFallback,
  };
}

/**
 * 2. Generate a concept summary
 * POST /summary { topic }
 */
export async function fetchSummary(topic) {
  const t = topic.trim() || "PHP variables and data types";
  const fallback = mockDefaultSummary;

  const { data, isFallback } = await fetchWithFallback(
    "/summary",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic: t }),
    },
    fallback
  );

  return {
    summary: data || fallback,
    isFallback,
  };
}

/**
 * 3. Generate Multiple Choice Questions (MCQs)
 * POST /mcqs { topic, number_of_questions }
 */
export async function generateMCQs(topic, numberOfQuestions = 5) {
  const t = topic.trim() || "PHP variables and arrays";
  const fallback = mockDefaultMCQs;

  const { data, isFallback } = await fetchWithFallback(
    "/mcqs",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic: t, number_of_questions: numberOfQuestions }),
    },
    fallback
  );

  return {
    mcqs: data || fallback,
    isFallback,
  };
}

/**
 * 4. Generate Revision Flashcards
 * POST /flashcards { topic, number_of_cards }
 */
export async function generateFlashcards(topic, numberOfCards = 5) {
  const t = topic.trim() || "PHP variables and functions";
  const fallback = mockDefaultFlashcards;

  const { data, isFallback } = await fetchWithFallback(
    "/flashcards",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic: t, number_of_cards: numberOfCards }),
    },
    fallback
  );

  return {
    flashcards: data || fallback,
    isFallback,
  };
}

/**
 * 5. Fetch Performance Analytics
 * GET /performance
 */
export async function fetchPerformance() {
  const fallback = mockDefaultPerformance;

  const { data, isFallback } = await fetchWithFallback(
    "/performance",
    { method: "GET" },
    fallback
  );

  return {
    performance: data || fallback,
    isFallback,
  };
}

/**
 * 6. Fetch Weak Topics Diagnostics
 * GET /weak-topics
 */
export async function fetchWeakTopics() {
  const fallback = mockDefaultWeakTopics;

  const { data, isFallback } = await fetchWithFallback(
    "/weak-topics",
    { method: "GET" },
    fallback
  );

  return {
    weakTopics: data || fallback,
    isFallback,
  };
}

/**
 * 7. Generate Personalized Study Plan
 * POST /study-plan { days }
 */
export async function createStudyPlan(days = 7) {
  const fallback = mockDefaultStudyPlan;

  const { data, isFallback } = await fetchWithFallback(
    "/study-plan",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ days }),
    },
    fallback
  );

  return {
    studyPlan: data?.plan || data || fallback.plan || fallback,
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
