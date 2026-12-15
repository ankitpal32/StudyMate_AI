import { useState } from "react";
import PageHeader from "../ui/PageHeader";
import EmptyState from "../ui/EmptyState";
import StatusBadge from "../ui/StatusBadge";
import ConfirmationDialog from "../ui/ConfirmationDialog";
import { IconTarget, IconSearch, IconCheck, IconX, IconRotateCcw } from "../ui/Icons";

export default function MCQWorkspace({
  documents = [],
  selectedDocument,
  onSelectDocument,
  mcqs,
  loading,
  defaultQuestionCount = 5,
  onGenerate,
  onSubmitScore,
}) {
  const [topic, setTopic] = useState(() => mcqs?.topic || "");
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saveState, setSaveState] = useState(null);

  const questionsList =
    mcqs?.mcqs?.questions ||
    mcqs?.questions ||
    (Array.isArray(mcqs?.mcqs) ? mcqs.mcqs : []) ||
    [];

  const getOptions = (q) => {
    if (Array.isArray(q.options)) {
      return q.options.map((text, idx) => [String.fromCharCode(65 + idx), text]);
    }
    return Object.entries(q.options || {});
  };

  const isAnswerCorrect = (q, selectedKey) => {
    if (!selectedKey) return false;
    if (selectedKey === q.correct_answer) return true;
    const match = getOptions(q).find(([k]) => k === selectedKey);
    return match ? match[1] === q.correct_answer : false;
  };

  const score = (() => {
    if (!questionsList.length) return { correct: 0, total: 0, pct: 0 };
    const correct = questionsList.reduce(
      (acc, q, idx) => acc + (isAnswerCorrect(q, selectedAnswers[idx]) ? 1 : 0),
      0
    );
    return {
      correct,
      total: questionsList.length,
      pct: Math.round((correct / questionsList.length) * 100),
    };
  })();

  const answeredCount = Object.keys(selectedAnswers).length;
  const progressPct =
    questionsList.length > 0 ? Math.round((answeredCount / questionsList.length) * 100) : 0;

  const handleGenerate = (e) => {
    e.preventDefault();
    if (!topic.trim() || loading) return;
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setSaveState(null);
    onGenerate(topic.trim(), defaultQuestionCount);
  };

  const confirmSubmit = async () => {
    setConfirmOpen(false);
    setQuizSubmitted(true);
    const status = await onSubmitScore({
      topic: mcqs?.topic || topic.trim() || "Practice Quiz",
      total_questions: score.total,
      correct_answers: score.correct,
      document_id: selectedDocument?.document_id || null,
    });
    setSaveState(status);
  };

  return (
    <div className="workspace-page-card">
      <PageHeader
        eyebrow="ACTIVE RECALL"
        icon={IconTarget}
        title="MCQ Practice"
        subtitle="Generate context-grounded multiple-choice quizzes and save your scores to Performance."
        actions={
          <select
            aria-label="Select document scope"
            className="doc-scope-select"
            value={selectedDocument?.document_id || ""}
            onChange={(e) => {
              const doc = documents.find((d) => d.document_id === e.target.value) || null;
              onSelectDocument(doc);
            }}
          >
            <option value="">All Documents ({documents.length})</option>
            {documents.map((doc) => (
              <option key={doc.document_id} value={doc.document_id}>
                {doc.filename}
              </option>
            ))}
          </select>
        }
      />

      <form className="qa-input-box" onSubmit={handleGenerate}>
        <div className="qa-input-field-wrap">
          <IconSearch size={16} className="qa-input-icon" />
          <input
            type="text"
            className="qa-input-text"
            placeholder="Enter a topic for your quiz..."
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            aria-label="Quiz topic"
          />
        </div>
        <button
          type="submit"
          className="btn-send-question"
          disabled={loading || !topic.trim()}
        >
          {loading ? "Generating..." : `Generate ${defaultQuestionCount} MCQs`}
        </button>
      </form>

      {loading && (
        <div className="qa-loading-skeleton" aria-busy="true" aria-label="Generating quiz">
          <div className="skeleton-header">
            <span className="skeleton-pill" />
            <span className="skeleton-pill short" />
          </div>
          <div className="skeleton-line full" />
          <div className="skeleton-line medium" />
          <div className="skeleton-line full" />
        </div>
      )}

      {(!mcqs || questionsList.length === 0) && !loading && (
        <EmptyState
          icon={IconTarget}
          title={mcqs?.message ? "No matching material found" : "Ready to test your recall?"}
          description={
            mcqs?.message ||
            "Enter a topic above to generate practice questions grounded in your uploaded study materials."
          }
        />
      )}

      {questionsList.length > 0 && !loading && (
        <div className="quiz-player-card">
          {quizSubmitted && (
            <div className="quiz-completion-banner">
              <IconCheck size={22} className="completion-icon" />
              <div>
                <h4>Quiz completed</h4>
                <p>
                  You scored <strong>{score.correct}</strong> out of {score.total} ({score.pct}%).
                  {saveState === "saved" && " Saved to Performance Analytics."}
                </p>
              </div>
            </div>
          )}

          <div className="quiz-status-header">
            <div>
              <h3 className="quiz-topic-title">{mcqs?.topic || topic}</h3>
              <span className="quiz-question-count">
                {answeredCount} of {questionsList.length} answered
              </span>
            </div>
            <StatusBadge
              status={
                quizSubmitted
                  ? score.pct >= 80
                    ? "mastered"
                    : score.pct >= 60
                    ? "developing"
                    : "needs_focus"
                  : "neutral"
              }
              label={quizSubmitted ? `Score: ${score.pct}%` : `${progressPct}% Complete`}
              size="md"
            />
          </div>

          <div className="progress-track" aria-hidden="true">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>

          <div className="quiz-cards-stack">
            {questionsList.map((q, qIdx) => {
              const selectedOpt = selectedAnswers[qIdx];
              const isCorrect = isAnswerCorrect(q, selectedOpt);
              const options = getOptions(q);

              return (
                <div key={qIdx} className="single-question-card">
                  <div className="question-card-meta">
                    <span className="q-badge">Question {qIdx + 1}</span>
                    {q.difficulty && <StatusBadge status="neutral" label={q.difficulty} size="sm" />}
                  </div>

                  <p className="question-prompt-text">{q.question}</p>

                  <div className="options-selection-grid">
                    {options.map(([key, optText]) => {
                      const isSelected = selectedOpt === key;
                      const isRightOpt = q.correct_answer === key || q.correct_answer === optText;
                      let cls = "quiz-option-btn";
                      if (quizSubmitted) {
                        if (isRightOpt) cls += " option-correct";
                        else if (isSelected) cls += " option-incorrect";
                      } else if (isSelected) {
                        cls += " option-selected";
                      }

                      return (
                        <button
                          key={key}
                          type="button"
                          className={cls}
                          onClick={() => {
                            if (quizSubmitted) return;
                            setSelectedAnswers((prev) => ({ ...prev, [qIdx]: key }));
                          }}
                        >
                          <span className="option-choice-letter">{key}</span>
                          <span className="option-choice-text">{optText}</span>
                          {quizSubmitted && isRightOpt && (
                            <IconCheck size={14} className="opt-status-icon text-success" />
                          )}
                          {quizSubmitted && isSelected && !isRightOpt && (
                            <IconX size={14} className="opt-status-icon text-danger" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {quizSubmitted && (
                    <div className={`quiz-explanation-box ${isCorrect ? "verdict-correct" : "verdict-incorrect"}`}>
                      <div className="exp-verdict">
                        {isCorrect ? (
                          <>
                            <IconCheck size={14} />
                            <strong>Correct</strong>
                          </>
                        ) : (
                          <>
                            <IconX size={14} />
                            <strong>Correct answer: {q.correct_answer}</strong>
                          </>
                        )}
                      </div>
                      {q.explanation && <p className="exp-text">{q.explanation}</p>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="quiz-footer-actions">
            {!quizSubmitted ? (
              <button
                type="button"
                className="btn-primary-action"
                onClick={() => setConfirmOpen(true)}
                disabled={answeredCount === 0}
              >
                Submit Quiz ({answeredCount}/{questionsList.length})
              </button>
            ) : (
              <button
                type="button"
                className="btn-secondary-action"
                onClick={() => {
                  setSelectedAnswers({});
                  setQuizSubmitted(false);
                  setSaveState(null);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                <IconRotateCcw size={14} />
                <span>Retake Quiz</span>
              </button>
            )}
          </div>
        </div>
      )}

      <ConfirmationDialog
        isOpen={confirmOpen}
        title="Submit Quiz Answers?"
        message={`You have answered ${answeredCount} of ${questionsList.length} questions. Submit now to grade and save your score?`}
        confirmLabel="Submit Quiz"
        cancelLabel="Review Answers"
        onConfirm={confirmSubmit}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
