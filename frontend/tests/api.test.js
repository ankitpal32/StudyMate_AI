import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";

// Stub import.meta.env for Node test runner if needed
import {
  AI_TIMEOUT_MS,
  DEFAULT_TIMEOUT_MS,
  askQuestion,
  fetchSummary,
  generateMCQs,
  generateFlashcards,
  submitQuizPerformance,
  fetchWeakTopics,
  createStudyPlan,
  fetchAIProviders,
  selectAIProvider,
  setExternalAIConsent,
} from "../src/services/api.js";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("StudyMate AI Frontend API Client", () => {
  it("uses appropriate non-2.5s timeouts for standard and AI requests", () => {
    assert.ok(DEFAULT_TIMEOUT_MS >= 10000, "DEFAULT_TIMEOUT_MS should be >= 10s");
    assert.ok(AI_TIMEOUT_MS >= 30000, "AI_TIMEOUT_MS should be >= 30s");
  });

  it("forwards document_id in askQuestion, fetchSummary, generateMCQs, and generateFlashcards", async () => {
    const capturedBodies = [];
    globalThis.fetch = async (url, opts) => {
      capturedBodies.push({ url, body: JSON.parse(opts.body) });
      return {
        ok: true,
        status: 200,
        json: async () => ({ answer: "ok", sources: [], summary: {}, mcqs: {}, flashcards: {} }),
      };
    };

    await askQuestion("What is a Pod?", [], "doc_123");
    await fetchSummary("Pods", "doc_123");
    await generateMCQs("Pods", 3, "doc_123");
    await generateFlashcards("Pods", 4, "doc_123");

    assert.equal(capturedBodies.length, 4);
    for (const req of capturedBodies) {
      assert.equal(req.body.document_id, "doc_123");
    }
    assert.equal(capturedBodies[2].body.number_of_questions, 3);
    assert.equal(capturedBodies[3].body.number_of_cards, 4);
  });

  it("throws on HTTP 4xx/5xx instead of silently falling back to mock data", async () => {
    globalThis.fetch = async () => ({
      ok: false,
      status: 500,
      json: async () => ({ detail: "Internal Gemini error" }),
    });

    await assert.rejects(
      () => fetchSummary("PHP Variables", "doc_1"),
      /Internal Gemini error/
    );
  });

  it("falls back to offline mock data only when backend is unreachable", async () => {
    globalThis.fetch = async () => {
      throw new TypeError("fetch failed");
    };

    const res = await fetchWeakTopics();
    assert.equal(res.isFallback, true);
    assert.ok(res.weakTopics);
  });

  it("submits quiz performance to POST /performance", async () => {
    let captured;
    globalThis.fetch = async (url, opts) => {
      captured = { url, method: opts.method, body: JSON.parse(opts.body) };
      return {
        ok: true,
        status: 201,
        json: async () => ({ status: "success", record: { score: 80 } }),
      };
    };

    const res = await submitQuizPerformance({
      topic: "PHP Variables",
      total_questions: 5,
      correct_answers: 4,
      document_id: "doc_123",
    });

    assert.match(captured.url, /\/performance$/);
    assert.equal(captured.method, "POST");
    assert.deepEqual(captured.body, {
      topic: "PHP Variables",
      total_questions: 5,
      correct_answers: 4,
      document_id: "doc_123",
    });
    assert.equal(res.status, "success");
  });

  it("handles createStudyPlan failed status without falling back to mock data", async () => {
    globalThis.fetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        status: "failed",
        plan: null,
        message: "No weak topics found yet.",
      }),
    });

    const res = await createStudyPlan(7);
    assert.equal(res.studyPlan, null);
    assert.equal(res.isFallback, false);
    assert.equal(res.message, "No weak topics found yet.");
  });

  it("fetches and selects AI providers", async () => {
    globalThis.fetch = async (url) => ({
      ok: true,
      status: 200,
      json: async () => ({
        selected_mode: "auto",
        providers: [{ name: "groq", configured: true }],
        url,
      }),
    });

    const list = await fetchAIProviders(true);
    assert.match(list.url, /\/ai\/providers\?check_health=true$/);

    const sel = await selectAIProvider("groq");
    assert.match(sel.url, /\/ai\/provider$/);

    const consent = await setExternalAIConsent(true);
    assert.match(consent.url, /\/ai\/consent$/);
  });
});
