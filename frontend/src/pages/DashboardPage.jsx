import { useState } from "react";
import DashboardLayout from "../components/dashboard/DashboardLayout";
import {
  askQuestion as apiAskQuestion,
  fetchSummary as apiFetchSummary,
  generateMCQs as apiGenerateMCQs,
  generateFlashcards as apiGenerateFlashcards,
  fetchPerformance as apiFetchPerformance,
  fetchWeakTopics as apiFetchWeakTopics,
  createStudyPlan as apiCreateStudyPlan,
} from "../services/api";
import {
  demoQuestions,
  mockDefaultFlashcards,
  mockDefaultPerformance,
  mockDefaultWeakTopics,
  mockDefaultStudyPlan,
} from "../data/mockData";

export default function DashboardPage({ initialPage = "Dashboard", onBackToHome }) {
  const [activePage, setActivePage] = useState(initialPage);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isOfflineFallback, setIsOfflineFallback] = useState(false);

  // Feature states
  const [summary, setSummary] = useState(null);
  const [mcqs, setMcqs] = useState(null);
  const [flashcards, setFlashcards] = useState(null);
  const [performance, setPerformance] = useState(null);
  const [weakTopics, setWeakTopics] = useState(null);
  const [studyPlan, setStudyPlan] = useState(null);

  // Interactive Quiz State
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Interactive Flashcard State
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [masteredCards, setMasteredCards] = useState({});

  // Study Plan Task Checklist State
  const [completedTasks, setCompletedTasks] = useState({});

  // Raw JSON display toggle (for backward compatibility & developer inspectability)
  const [showRawJson, setShowRawJson] = useState({});

  const toggleRaw = (pageKey) => {
    setShowRawJson((prev) => ({ ...prev, [pageKey]: !prev[pageKey] }));
  };

  // 1. Ask Question
  const handleAskQuestion = async (customQ) => {
    const qText = (customQ || question).trim();
    if (!qText) return;

    setLoading(true);
    setAnswer("");
    setSources([]);

    const result = await apiAskQuestion(qText);
    setAnswer(result.answer);
    setSources(result.sources || []);
    setIsOfflineFallback(result.isFallback);
    setLoading(false);
  };

  // 2. Summary
  const handleGetSummary = async (topicOverride) => {
    const t = topicOverride || question || "PHP variables and data types";
    setLoading(true);

    const result = await apiFetchSummary(t);
    setSummary(result.summary);
    setIsOfflineFallback(result.isFallback);
    setLoading(false);
  };

  // 3. MCQs
  const handleGetMCQs = async (topicOverride) => {
    const t = topicOverride || question || "PHP variables";
    setLoading(true);
    setSelectedAnswers({});
    setQuizSubmitted(false);

    const result = await apiGenerateMCQs(t, 5);
    setMcqs(result.mcqs);
    setIsOfflineFallback(result.isFallback);
    setLoading(false);
  };

  // 4. Flashcards
  const handleGetFlashcards = async (topicOverride) => {
    const t = topicOverride || question || "PHP variables";
    setLoading(true);
    setCurrentCardIndex(0);
    setIsFlipped(false);

    const result = await apiGenerateFlashcards(t, 5);
    setFlashcards(result.flashcards);
    setIsOfflineFallback(result.isFallback);
    setLoading(false);
  };

  // 5. Performance
  const handleGetPerformance = async () => {
    setLoading(true);

    const result = await apiFetchPerformance();
    setPerformance(result.performance);
    setIsOfflineFallback(result.isFallback);
    setLoading(false);
  };

  // 6. Weak Topics
  const handleGetWeakTopics = async () => {
    setLoading(true);

    const result = await apiFetchWeakTopics();
    setWeakTopics(result.weakTopics);
    setIsOfflineFallback(result.isFallback);
    setLoading(false);
  };

  // 7. Study Plan
  const handleGetStudyPlan = async () => {
    setLoading(true);

    const result = await apiCreateStudyPlan(7);
    setStudyPlan(result.studyPlan);
    setIsOfflineFallback(result.isFallback);
    setLoading(false);
  };

  const changePage = (page) => {
    setActivePage(page);

    if (page === "Performance" && !performance) {
      handleGetPerformance();
    }
    if (page === "Weak Topics" && !weakTopics) {
      handleGetWeakTopics();
    }
    if (page === "Study Plan" && !studyPlan) {
      handleGetStudyPlan();
    }
  };

  // MCQ handlers
  const handleSelectOption = (qIdx, opt) => {
    if (quizSubmitted) return;
    setSelectedAnswers((prev) => ({
      ...prev,
      [qIdx]: opt,
    }));
  };

  const handleSubmitQuiz = () => {
    setQuizSubmitted(true);
  };

  const handleResetQuiz = () => {
    setSelectedAnswers({});
    setQuizSubmitted(false);
  };

  // -------------------------------------------------------------
  // Data Normalization & Safe Fallbacks (Handles undefined/null/different API shapes)
  // -------------------------------------------------------------

  // 1. Flashcards Normalization
  const rawCards =
    (Array.isArray(flashcards) ? flashcards : null) ||
    flashcards?.flashcards ||
    flashcards?.cards ||
    mockDefaultFlashcards?.flashcards ||
    mockDefaultFlashcards?.cards ||
    [];

  const cardsList = Array.isArray(rawCards) ? rawCards : [];
  const safeCardIndex =
    cardsList.length > 0
      ? Math.min(Math.max(0, currentCardIndex), cardsList.length - 1)
      : 0;
  const currentCard = cardsList[safeCardIndex] || null;

  const handleNextCard = () => {
    if (!cardsList || cardsList.length === 0) return;
    setIsFlipped(false);
    setCurrentCardIndex((prev) => (prev + 1) % cardsList.length);
  };

  const handlePrevCard = () => {
    if (!cardsList || cardsList.length === 0) return;
    setIsFlipped(false);
    setCurrentCardIndex((prev) => (prev - 1 + cardsList.length) % cardsList.length);
  };

  const toggleMastered = (idx) => {
    setMasteredCards((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  // 2. MCQs Normalization
  const questionsList = Array.isArray(mcqs?.questions)
    ? mcqs.questions
    : Array.isArray(mcqs)
    ? mcqs
    : Array.isArray(mcqs?.mcqs?.questions)
    ? mcqs.mcqs.questions
    : [];

  const calculateScore = () => {
    if (!questionsList || questionsList.length === 0) {
      return { correct: 0, total: 0, pct: 0 };
    }
    let correct = 0;
    questionsList.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correct_answer) {
        correct++;
      }
    });
    const total = questionsList.length;
    const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
    return { correct, total, pct };
  };

  // 3. Summary Normalization
  const activeSummary = summary;
  const summaryKeyPoints =
    activeSummary?.key_concepts ||
    activeSummary?.key_points ||
    activeSummary?.summary?.key_concepts ||
    activeSummary?.summary?.key_points ||
    [];
  const summaryDefinitions =
    activeSummary?.important_definitions ||
    activeSummary?.definitions ||
    activeSummary?.summary?.important_definitions ||
    activeSummary?.summary?.definitions ||
    [];
  const summaryRevisionPoints =
    activeSummary?.revision_points ||
    activeSummary?.summary?.revision_points ||
    [];
  const summaryOverviewText =
    typeof activeSummary?.summary === "string"
      ? activeSummary.summary
      : activeSummary?.summary?.summary || "";

  // 4. Performance Normalization
  const attemptsList = Array.isArray(performance?.attempts)
    ? performance.attempts
    : Array.isArray(performance)
    ? performance
    : Array.isArray(mockDefaultPerformance?.attempts)
    ? mockDefaultPerformance.attempts
    : [];

  // 5. Weak Topics Normalization
  const activeWeakTopics = weakTopics || mockDefaultWeakTopics;
  const weakList = Array.isArray(activeWeakTopics?.weak_topics)
    ? activeWeakTopics.weak_topics
    : [];
  const developingList = Array.isArray(activeWeakTopics?.developing_topics)
    ? activeWeakTopics.developing_topics
    : [];
  const strongList = Array.isArray(activeWeakTopics?.strong_topics)
    ? activeWeakTopics.strong_topics
    : [];

  // 6. Study Plan Normalization
  const activeStudyPlan = studyPlan?.plan || studyPlan || mockDefaultStudyPlan;
  const planDaysList = Array.isArray(activeStudyPlan?.days)
    ? activeStudyPlan.days
    : [];

  return (
    <DashboardLayout
      activePage={activePage}
      onSelectPage={changePage}
      onBackToHome={onBackToHome}
      isOfflineFallback={isOfflineFallback}
    >
      {/* ========================================================
          TAB 1: DASHBOARD
         ======================================================== */}
      {activePage === "Dashboard" && (
        <>
          {/* Welcome Banner */}
          <div className="welcome">
            <div>
              <p className="eyebrow">WELCOME BACK</p>
              <h2>What do you want to learn today?</h2>
              <p>
                Ask questions, summarize your notes, practice MCQs, or
                discover your weak topics.
              </p>
            </div>
          </div>

          {/* 4 Feature Cards */}
          <div className="feature-grid">
            <button
              type="button"
              className="feature-card"
              onClick={() => changePage("Ask AI")}
            >
              <span>01</span>
              <h3>Ask StudyMate</h3>
              <p>Ask questions from your uploaded study material.</p>
            </button>

            <button
              type="button"
              className="feature-card"
              onClick={() => {
                changePage("Summary");
                if (!summary) handleGetSummary();
              }}
            >
              <span>02</span>
              <h3>Summarize</h3>
              <p>Turn long study material into simple notes.</p>
            </button>

            <button
              type="button"
              className="feature-card"
              onClick={() => {
                changePage("MCQs");
                if (!mcqs) handleGetMCQs();
              }}
            >
              <span>03</span>
              <h3>Practice MCQs</h3>
              <p>Test your understanding with questions.</p>
            </button>

            <button
              type="button"
              className="feature-card"
              onClick={() => {
                changePage("Study Plan");
                if (!studyPlan) handleGetStudyPlan();
              }}
            >
              <span>04</span>
              <h3>Study Plan</h3>
              <p>Get a personalized revision roadmap.</p>
            </button>
          </div>

          {/* Analytics Snapshot Strip */}
          <div className="dashboard-stats-strip">
            <div className="stat-card">
              <span className="stat-label">Subject Tracked</span>
              <strong className="stat-value">PHP & Web Eng.</strong>
              <span className="stat-sub">Chapter 1–4 Uploaded</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Practice Accuracy</span>
              <strong className="stat-value">72% Avg</strong>
              <span className="stat-sub">5 Test Attempts</span>
            </div>
            <div className="stat-card stat-alert">
              <span className="stat-label">Priority Review</span>
              <strong className="stat-value">Arrays & Scope</strong>
              <button
                type="button"
                className="stat-btn-link"
                onClick={() => changePage("Weak Topics")}
              >
                View weak topics →
              </button>
            </div>
            <div className="stat-card">
              <span className="stat-label">Active Plan</span>
              <strong className="stat-value">Day 1 of 7</strong>
              <button
                type="button"
                className="stat-btn-link"
                onClick={() => changePage("Study Plan")}
              >
                Open schedule →
              </button>
            </div>
          </div>

          {/* Quick Ask Box */}
          <div className="ask-box">
            <p className="eyebrow">QUICK QUESTION</p>
            <h3>Ask anything from your notes</h3>

            <div className="quick-suggestions-row">
              <span className="suggest-label">Try:</span>
              {demoQuestions.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  className="quick-chip"
                  onClick={() => {
                    setQuestion(q.query);
                    handleAskQuestion(q.query);
                    changePage("Ask AI");
                  }}
                >
                  {q.label}
                </button>
              ))}
            </div>

            <div className="question-row">
              <input
                type="text"
                placeholder="Ask about variables, arrays, scope, functions..."
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAskQuestion()}
              />
              <button
                type="button"
                onClick={() => {
                  handleAskQuestion();
                  changePage("Ask AI");
                }}
                disabled={loading}
              >
                {loading ? "Searching..." : "Ask AI"}
              </button>
            </div>
          </div>
        </>
      )}

      {/* ========================================================
          TAB 2: ASK AI
         ======================================================== */}
      {activePage === "Ask AI" && (
        <div className="page-card">
          <p className="eyebrow">GROUNDED RETRIEVAL</p>
          <h2>Ask StudyMate</h2>
          <p className="page-sub">
            Ask any question. Answers are retrieved directly from your course
            handouts and notes with page citations.
          </p>

          <div className="quick-suggestions-row">
            <span className="suggest-label">Suggestions:</span>
            {demoQuestions.map((q) => (
              <button
                key={q.id}
                type="button"
                className="quick-chip"
                onClick={() => {
                  setQuestion(q.query);
                  handleAskQuestion(q.query);
                }}
              >
                {q.label}
              </button>
            ))}
          </div>

          <div className="question-row large">
            <input
              type="text"
              placeholder="e.g. What is a variable in PHP? How does scope work?"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAskQuestion()}
            />
            <button
              type="button"
              onClick={() => handleAskQuestion()}
              disabled={loading}
            >
              {loading ? "Searching..." : "Ask StudyMate"}
            </button>
          </div>

          {/* Formatted Answer Card */}
          {answer && (
            <div className="answer-card-presentation">
              <div className="answer-card-header">
                <span className="answer-badge">AI Answer</span>
                <span className="answer-status">Verified Ground Truth</span>
              </div>
              <div className="answer-text-body">
                {answer.split("\n\n").map((para, pIdx) => (
                  <p key={pIdx}>{para}</p>
                ))}
              </div>

              {/* Source citations */}
              {sources && sources.length > 0 && (
                <div className="sources-container">
                  <span className="sources-title">Verified Page Sources:</span>
                  <div className="sources-list">
                    {sources.map((src, idx) => (
                      <div key={idx} className="source-citation-pill">
                        <span className="source-page">
                          Page {typeof src === "object" ? src.page || idx + 1 : src}
                        </span>
                        {typeof src === "object" && src.section && (
                          <span className="source-sec"> • {src.section}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Raw JSON preservation fallback */}
          {answer && (
            <div className="raw-toggle-wrap">
              <button
                type="button"
                className="btn-toggle-raw"
                onClick={() => toggleRaw("ask")}
              >
                {showRawJson.ask ? "Hide Raw Data" : "Inspect Raw Response JSON"}
              </button>
              {showRawJson.ask && (
                <pre className="result">
                  {JSON.stringify({ question, answer, sources }, null, 2)}
                </pre>
              )}
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          TAB 3: SUMMARY
         ======================================================== */}
      {activePage === "Summary" && (
        <div className="page-card">
          <p className="eyebrow">KNOWLEDGE SYNTHESIS</p>
          <h2>Concept Summary</h2>
          <p className="page-sub">
            Convert long, dense study handouts into clear, high-yield revision
            bullet points and key definitions.
          </p>

          <div className="question-row large">
            <input
              type="text"
              placeholder="Enter a topic to summarize (default: PHP variables)"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleGetSummary()}
            />
            <button
              type="button"
              onClick={() => handleGetSummary()}
              disabled={loading}
            >
              {loading ? "Generating..." : "Generate Summary"}
            </button>
          </div>

          {/* Formatted Summary Presentation */}
          {summary && (
            <div className="summary-presentation">
              <div className="summary-header-box">
                <span className="summary-tag">REVISION NOTES</span>
                <h3 className="summary-topic-title">
                  {summary.topic || "Core Principles & Notes"}
                </h3>
              </div>

              {/* Key Concept Takeaways */}
              {summaryKeyPoints.length > 0 && (
                <div className="summary-points-box">
                  <h4>Key Takeaways</h4>
                  <ul className="summary-points-list">
                    {summaryKeyPoints.map((pt, idx) => (
                      <li key={idx}>{pt}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Important Definitions */}
              {summaryDefinitions.length > 0 && (
                <div className="definitions-grid">
                  {summaryDefinitions.map((item, idx) => {
                    const isObj = typeof item === "object" && item !== null;
                    const term = isObj
                      ? item.term || `Concept ${idx + 1}`
                      : item.includes(":")
                      ? item.split(":")[0].trim()
                      : `Definition ${idx + 1}`;
                    const definition = isObj
                      ? item.definition || item.meaning || ""
                      : item.includes(":")
                      ? item.substring(item.indexOf(":") + 1).trim()
                      : item;

                    return (
                      <div key={idx} className="def-card">
                        <strong className="def-term">{term}</strong>
                        <p className="def-meaning">{definition}</p>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Revision summary body */}
              {summaryOverviewText && (
                <div className="summary-body-text">
                  <h4>Detailed Overview</h4>
                  <p>{summaryOverviewText}</p>
                </div>
              )}

              {/* Revision Points */}
              {summaryRevisionPoints.length > 0 && (
                <div className="summary-points-box">
                  <h4>Revision Points</h4>
                  <ul className="summary-points-list">
                    {summaryRevisionPoints.map((pt, idx) => (
                      <li key={idx}>{pt}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Sources */}
              {summary.sources && summary.sources.length > 0 && (
                <div className="summary-sources-row">
                  <span>Based on material from:</span>
                  {summary.sources.map((s, idx) => (
                    <span key={idx} className="summary-src-pill">
                      Page {typeof s === "object" ? s.page || idx + 1 : s}
                      {typeof s === "object" && s.section ? `: ${s.section}` : ""}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Raw JSON preservation fallback */}
          {summary && (
            <div className="raw-toggle-wrap">
              <button
                type="button"
                className="btn-toggle-raw"
                onClick={() => toggleRaw("summary")}
              >
                {showRawJson.summary ? "Hide Raw Data" : "Inspect Raw Response JSON"}
              </button>
              {showRawJson.summary && (
                <pre className="result">{JSON.stringify(summary, null, 2)}</pre>
              )}
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          TAB 4: MCQs PRACTICE
         ======================================================== */}
      {activePage === "MCQs" && (
        <div className="page-card">
          <p className="eyebrow">ACTIVE RECALL</p>
          <h2>MCQ Practice Quiz</h2>
          <p className="page-sub">
            Test yourself with multiple-choice questions generated from your
            syllabus. Choose your answer and get immediate feedback.
          </p>

          <div className="question-row large">
            <input
              type="text"
              placeholder="Topic for practice quiz (e.g. PHP variables, arrays)"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleGetMCQs()}
            />
            <button
              type="button"
              onClick={() => handleGetMCQs()}
              disabled={loading}
            >
              {loading ? "Generating Quiz..." : "Generate MCQs"}
            </button>
          </div>

          {/* Interactive Quiz Player */}
          {mcqs && questionsList.length > 0 && (
            <div className="quiz-player-container">
              <div className="quiz-meta-header">
                <div>
                  <h3 className="quiz-topic-name">
                    {mcqs.topic || "Practice Assessment"}
                  </h3>
                  <span className="quiz-count">
                    {questionsList.length} Questions
                  </span>
                </div>
                {quizSubmitted && (
                  <div className="quiz-score-pill">
                    Score: <strong>{calculateScore().correct}</strong> /{" "}
                    {calculateScore().total} ({calculateScore().pct}%)
                  </div>
                )}
              </div>

              {/* Questions List */}
              <div className="quiz-questions-list">
                {questionsList.map((q, qIdx) => {
                  const selectedOpt = selectedAnswers[qIdx];
                  const isCorrect = selectedOpt === q.correct_answer;

                  return (
                    <div key={q.id || qIdx} className="quiz-question-card">
                      <div className="question-top-row">
                        <span className="q-number">Question {qIdx + 1}</span>
                        {q.difficulty && (
                          <span
                            className={`q-difficulty diff-${q.difficulty.toLowerCase()}`}
                          >
                            {q.difficulty}
                          </span>
                        )}
                      </div>

                      <p className="q-question-text">{q.question}</p>

                      {/* Options Grid */}
                      <div className="quiz-options-grid">
                        {q.options &&
                          q.options.map((opt, oIdx) => {
                            const isThisSelected = selectedOpt === opt;
                            let btnStateClass = "";

                            if (quizSubmitted) {
                              if (opt === q.correct_answer) {
                                btnStateClass = "option-correct";
                              } else if (isThisSelected) {
                                btnStateClass = "option-wrong";
                              }
                            } else if (isThisSelected) {
                              btnStateClass = "option-selected";
                            }

                            return (
                              <button
                                key={oIdx}
                                type="button"
                                className={`quiz-option-btn ${btnStateClass}`}
                                onClick={() => handleSelectOption(qIdx, opt)}
                                disabled={quizSubmitted}
                              >
                                <span className="option-letter">
                                  {String.fromCharCode(65 + oIdx)}
                                </span>
                                <span className="option-text">{opt}</span>
                              </button>
                            );
                          })}
                      </div>

                      {/* Explanation Reveal */}
                      {quizSubmitted && (
                        <div
                          className={`explanation-box ${isCorrect ? "exp-correct" : "exp-wrong"}`}
                        >
                          <strong>{isCorrect ? "✓ Correct!" : "✗ Incorrect."}</strong>
                          <p>{q.explanation}</p>
                          {q.source_page && (
                            <span className="exp-page">
                              Reference: Page {q.source_page}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Quiz Submit / Reset Controls */}
              <div className="quiz-controls-row">
                {!quizSubmitted ? (
                  <button
                    type="button"
                    className="btn-submit-quiz"
                    onClick={handleSubmitQuiz}
                    disabled={Object.keys(selectedAnswers).length === 0}
                  >
                    Submit Quiz & Check Answers
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-reset-quiz"
                    onClick={handleResetQuiz}
                  >
                    Try Again
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Raw JSON preservation fallback */}
          {mcqs && (
            <div className="raw-toggle-wrap">
              <button
                type="button"
                className="btn-toggle-raw"
                onClick={() => toggleRaw("mcqs")}
              >
                {showRawJson.mcqs ? "Hide Raw Data" : "Inspect Raw Response JSON"}
              </button>
              {showRawJson.mcqs && (
                <pre className="result">{JSON.stringify(mcqs, null, 2)}</pre>
              )}
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          TAB 5: FLASHCARDS
         ======================================================== */}
      {activePage === "Flashcards" && (
        <div className="page-card">
          <p className="eyebrow">SPACED RECALL</p>
          <h2>Interactive AI Flashcards</h2>
          <p className="page-sub">
            Click the card to flip between definition and explanation. Track
            mastery as you review.
          </p>

          <div className="question-row large">
            <input
              type="text"
              placeholder="Topic for flashcards (e.g. PHP variables, scope)"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleGetFlashcards()}
            />
            <button
              type="button"
              onClick={() => handleGetFlashcards()}
              disabled={loading}
            >
              {loading ? "Generating..." : "Generate Flashcards"}
            </button>
          </div>

          {/* 3D Flip Flashcard Player */}
          {cardsList.length > 0 && currentCard ? (
            <div className="flashcard-player-area">
              <div className="flashcard-deck-meta">
                <span className="deck-counter">
                  Card {safeCardIndex + 1} of {cardsList.length}
                </span>
                <span className="deck-topic">
                  {flashcards?.topic || mockDefaultFlashcards?.topic || "PHP Fundamentals"}
                </span>
              </div>

              {/* The Flippable Card */}
              <div
                className={`flashcard-scene ${isFlipped ? "is-flipped" : ""}`}
                onClick={() => setIsFlipped(!isFlipped)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setIsFlipped(!isFlipped)}
              >
                <div className="flashcard-inner">
                  {/* Front: Concept/Term */}
                  <div className="flashcard-face flashcard-front">
                    <div className="card-top-tag">
                      <span className="diff-pill">
                        {currentCard.difficulty || "Core Concept"}
                      </span>
                      <span className="hint-pill">Click to reveal answer</span>
                    </div>
                    <div className="card-main-text">
                      <h3>{currentCard.front || currentCard.question || "Flashcard Question"}</h3>
                    </div>
                    <span className="card-flip-prompt">Tap card to flip ↺</span>
                  </div>

                  {/* Back: Definition & Details */}
                  <div className="flashcard-face flashcard-back">
                    <div className="card-top-tag">
                      <span className="verified-pill">Answer & Analysis</span>
                      {(currentCard.page || currentCard.source_page) && (
                        <span className="card-page">
                          Page {currentCard.page || currentCard.source_page}
                        </span>
                      )}
                    </div>
                    <div className="card-answer-text">
                      <p>{currentCard.back || currentCard.answer || "Answer explanation"}</p>
                    </div>
                    <span className="card-flip-prompt">Tap card to flip ↺</span>
                  </div>
                </div>
              </div>

              {/* Controls */}
              <div className="deck-controls-row">
                <button
                  type="button"
                  className="btn-deck-nav"
                  onClick={handlePrevCard}
                  disabled={cardsList.length <= 1}
                >
                  ← Previous
                </button>

                <button
                  type="button"
                  className={`btn-mastery ${masteredCards[safeCardIndex] ? "is-mastered" : ""}`}
                  onClick={() => toggleMastered(safeCardIndex)}
                >
                  {masteredCards[safeCardIndex]
                    ? "✓ Mastered"
                    : "Mark as Mastered"}
                </button>

                <button
                  type="button"
                  className="btn-deck-nav"
                  onClick={handleNextCard}
                  disabled={cardsList.length <= 1}
                >
                  Next →
                </button>
              </div>
            </div>
          ) : (
            <div className="flashcard-empty-state" style={{ textAlign: "center", padding: "2rem", color: "#64748b" }}>
              <p>No flashcards loaded yet. Enter a topic above to generate a revision deck.</p>
            </div>
          )}

          {/* Raw JSON preservation fallback */}
          {flashcards && (
            <div className="raw-toggle-wrap">
              <button
                type="button"
                className="btn-toggle-raw"
                onClick={() => toggleRaw("flashcards")}
              >
                {showRawJson.flashcards
                  ? "Hide Raw Data"
                  : "Inspect Raw Response JSON"}
              </button>
              {showRawJson.flashcards && (
                <pre className="result">
                  {JSON.stringify(flashcards, null, 2)}
                </pre>
              )}
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          TAB 6: PERFORMANCE
         ======================================================== */}
      {activePage === "Performance" && (
        <div className="page-card">
          <p className="eyebrow">REVISION INSIGHTS</p>
          <h2>Performance Analytics</h2>
          <p className="page-sub">
            Track your mock quiz attempts, score evolution, and topic mastery.
          </p>

          <button
            type="button"
            className="btn-fetch-action"
            onClick={handleGetPerformance}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "Refresh Analytics"}
          </button>

          {/* Performance Presentation */}
          <div className="performance-analytics-wrapper">
            {/* 4 Metric Cards */}
            <div className="analytics-metrics-grid">
              <div className="perf-metric-card">
                <span className="perf-label">TOTAL QUIZ ATTEMPTS</span>
                <span className="perf-big-num">
                  {performance?.total_attempts ?? mockDefaultPerformance.total_attempts}
                </span>
                <span className="perf-hint">Completed assessments</span>
              </div>
              <div className="perf-metric-card">
                <span className="perf-label">OVERALL ACCURACY</span>
                <span className="perf-big-num green-highlight">72%</span>
                <span className="perf-hint">+8% vs last week</span>
              </div>
              <div className="perf-metric-card">
                <span className="perf-label">CONCEPTS MASTERED</span>
                <span className="perf-big-num">14 / 20</span>
                <span className="perf-hint">70% Syllabus coverage</span>
              </div>
              <div className="perf-metric-card">
                <span className="perf-label">ACTIVE STREAK</span>
                <span className="perf-big-num">3 Days</span>
                <span className="perf-hint">Keep the momentum going!</span>
              </div>
            </div>

            {/* Recent Attempts Table */}
            <div className="perf-history-section">
              <h3>Recent Quiz Attempts</h3>
              <div className="attempts-table-wrap">
                <table className="attempts-table">
                  <thead>
                    <tr>
                      <th>Topic</th>
                      <th>Score</th>
                      <th>Accuracy</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attemptsList.map((att, idx) => {
                      const total = Number(att.total_questions ?? att.total ?? 0);
                      const correct = Number(
                        att.correct_answers ??
                          (total > 0 && att.score <= total
                            ? att.score
                            : Math.round((Number(att.score || 0) / 100) * total))
                      );
                      const rawScore = Number(att.score ?? 0);
                      const pct =
                        total > 0
                          ? Math.round((correct / total) * 100)
                          : Math.round(rawScore <= 100 ? rawScore : 0);
                      const scoreDisplay = total > 0 ? `${correct} / ${total}` : `${pct}%`;

                      return (
                        <tr key={idx}>
                          <td>
                            <strong>{att.topic || "Practice Quiz"}</strong>
                          </td>
                          <td>{scoreDisplay}</td>
                          <td>
                            <span
                              className={`accuracy-badge ${pct >= 75 ? "badge-high" : pct >= 50 ? "badge-mid" : "badge-low"}`}
                            >
                              {pct}%
                            </span>
                          </td>
                          <td>{att.date || "Recent"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Raw JSON preservation fallback */}
          {performance && (
            <div className="raw-toggle-wrap">
              <button
                type="button"
                className="btn-toggle-raw"
                onClick={() => toggleRaw("performance")}
              >
                {showRawJson.performance
                  ? "Hide Raw Data"
                  : "Inspect Raw Response JSON"}
              </button>
              {showRawJson.performance && (
                <pre className="result">
                  {JSON.stringify(performance, null, 2)}
                </pre>
              )}
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          TAB 7: WEAK TOPICS
         ======================================================== */}
      {activePage === "Weak Topics" && (
        <div className="page-card">
          <p className="eyebrow">DIAGNOSTIC ENGINE</p>
          <h2>Weak Topics Analysis</h2>
          <p className="page-sub">
            StudyMate highlights which topics need more practice based on your
            test results so you can prioritize your study sessions.
          </p>

          <button
            type="button"
            className="btn-fetch-action"
            onClick={handleGetWeakTopics}
            disabled={loading}
          >
            {loading ? "Analyzing..." : "Run Topic Diagnostic"}
          </button>

          {/* Diagnostics Presentation Grid */}
          <div className="diag-cards-grid">
            {/* 1. Weak Topics */}
            <div className="diag-card card-weak">
              <div className="diag-card-header">
                <span className="diag-indicator dot-red"></span>
                <h4>Needs Immediate Practice</h4>
              </div>
              <ul className="diag-topics-list">
                {weakList.length > 0 ? (
                  weakList.map((t, idx) => (
                    <li key={idx} className="diag-topic-item">
                      <div className="diag-topic-top">
                        <strong className="diag-topic-name">
                          {typeof t === "object" ? t.topic : t}
                        </strong>
                        {typeof t === "object" && (t.accuracy || t.average_score !== undefined) && (
                          <span className="diag-pct">
                            {t.accuracy || `${t.average_score}%`}
                          </span>
                        )}
                      </div>
                      {typeof t === "object" && t.recommendation && (
                        <p className="diag-rec">{t.recommendation}</p>
                      )}
                    </li>
                  ))
                ) : (
                  <li className="diag-topic-item" style={{ color: "#94a3b8", fontStyle: "italic" }}>
                    No weak topics identified yet.
                  </li>
                )}
              </ul>
            </div>

            {/* 2. Developing Topics */}
            <div className="diag-card card-developing">
              <div className="diag-card-header">
                <span className="diag-indicator dot-amber"></span>
                <h4>Developing Comprehension</h4>
              </div>
              <ul className="diag-topics-list">
                {developingList.length > 0 ? (
                  developingList.map((t, idx) => (
                    <li key={idx} className="diag-topic-item">
                      <div className="diag-topic-top">
                        <strong className="diag-topic-name">
                          {typeof t === "object" ? t.topic : t}
                        </strong>
                        {typeof t === "object" && (t.accuracy || t.average_score !== undefined) && (
                          <span className="diag-pct">
                            {t.accuracy || `${t.average_score}%`}
                          </span>
                        )}
                      </div>
                      {typeof t === "object" && t.recommendation && (
                        <p className="diag-rec">{t.recommendation}</p>
                      )}
                    </li>
                  ))
                ) : (
                  <li className="diag-topic-item" style={{ color: "#94a3b8", fontStyle: "italic" }}>
                    No developing topics recorded.
                  </li>
                )}
              </ul>
            </div>

            {/* 3. Strong Topics */}
            <div className="diag-card card-strong">
              <div className="diag-card-header">
                <span className="diag-indicator dot-green"></span>
                <h4>Strong & Mastered</h4>
              </div>
              <ul className="diag-topics-list">
                {strongList.length > 0 ? (
                  strongList.map((t, idx) => (
                    <li key={idx} className="diag-topic-item">
                      <div className="diag-topic-top">
                        <strong className="diag-topic-name">
                          {typeof t === "object" ? t.topic : t}
                        </strong>
                        {typeof t === "object" && (t.accuracy || t.average_score !== undefined) && (
                          <span className="diag-pct">
                            {t.accuracy || `${t.average_score}%`}
                          </span>
                        )}
                      </div>
                      {typeof t === "object" && t.recommendation && (
                        <p className="diag-rec">{t.recommendation}</p>
                      )}
                    </li>
                  ))
                ) : (
                  <li className="diag-topic-item" style={{ color: "#94a3b8", fontStyle: "italic" }}>
                    No mastered topics recorded yet.
                  </li>
                )}
              </ul>
            </div>
          </div>

          {/* Raw JSON preservation fallback */}
          {weakTopics && (
            <div className="raw-toggle-wrap">
              <button
                type="button"
                className="btn-toggle-raw"
                onClick={() => toggleRaw("weakTopics")}
              >
                {showRawJson.weakTopics
                  ? "Hide Raw Data"
                  : "Inspect Raw Response JSON"}
              </button>
              {showRawJson.weakTopics && (
                <pre className="result">
                  {JSON.stringify(weakTopics, null, 2)}
                </pre>
              )}
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          TAB 8: STUDY PLAN
         ======================================================== */}
      {activePage === "Study Plan" && (
        <div className="page-card">
          <p className="eyebrow">STRUCTURED ROADMAP</p>
          <h2>Personalized 7-Day Study Plan</h2>
          <p className="page-sub">
            Follow this day-by-day revision schedule tailored to balance core
            learning, practice quizzes, and your weak topics.
          </p>

          <button
            type="button"
            className="btn-fetch-action"
            onClick={handleGetStudyPlan}
            disabled={loading}
          >
            {loading ? "Generating Plan..." : "Generate 7-Day Plan"}
          </button>

          {/* Study Plan Timeline Presentation */}
          {activeStudyPlan && (
            <div className="study-plan-timeline-container">
              <div className="plan-header-banner">
                <span className="plan-badge">7-DAY TAILORED SCHEDULE</span>
                <h3 className="plan-title">
                  {activeStudyPlan.title || "Personalized Revision Roadmap"}
                </h3>
                <p className="plan-overview">
                  {activeStudyPlan.overview || "Daily focus tasks to reinforce weak topics."}
                </p>
              </div>

              <div className="plan-days-timeline">
                {planDaysList.map((dayObj, dIdx) => {
                  const dayNum = dayObj.day ?? dIdx + 1;
                  const dayKey = `day-${dayNum}`;
                  const dayTasks = Array.isArray(dayObj.tasks) ? dayObj.tasks : [];

                  return (
                    <div key={dayNum} className="plan-day-card">
                      <div className="day-card-left">
                        <div className="day-number-badge">Day {dayNum}</div>
                        {dayObj.estimated_minutes && (
                          <span className="day-time-tag">
                            ⏱ {dayObj.estimated_minutes} min
                          </span>
                        )}
                      </div>

                      <div className="day-card-right">
                        <h4 className="day-topic-title">{dayObj.topic || `Focus Area ${dayNum}`}</h4>
                        {dayObj.goal && (
                          <p className="day-goal-text">
                            <strong>Daily Goal:</strong> {dayObj.goal}
                          </p>
                        )}

                        {dayTasks.length > 0 && (
                          <div className="day-tasks-list">
                            <span className="tasks-eyebrow">ACTION ITEMS:</span>
                            {dayTasks.map((task, tIdx) => {
                              const taskKey = `${dayKey}-task-${tIdx}`;
                              const isChecked = !!completedTasks[taskKey];

                              return (
                                <label
                                  key={tIdx}
                                  className={`task-checkbox-item ${isChecked ? "task-done" : ""}`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => {
                                      setCompletedTasks((prev) => ({
                                        ...prev,
                                        [taskKey]: !prev[taskKey],
                                      }));
                                    }}
                                  />
                                  <span className="task-custom-checkbox"></span>
                                  <span className="task-label-text">{task}</span>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Raw JSON preservation fallback */}
          {studyPlan && (
            <div className="raw-toggle-wrap">
              <button
                type="button"
                className="btn-toggle-raw"
                onClick={() => toggleRaw("studyPlan")}
              >
                {showRawJson.studyPlan
                  ? "Hide Raw Data"
                  : "Inspect Raw Response JSON"}
              </button>
              {showRawJson.studyPlan && (
                <pre className="result">
                  {JSON.stringify(studyPlan, null, 2)}
                </pre>
              )}
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
