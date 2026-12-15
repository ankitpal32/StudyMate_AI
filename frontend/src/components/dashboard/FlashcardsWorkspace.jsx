import { useState, useEffect, useCallback } from "react";
import PageHeader from "../ui/PageHeader";
import EmptyState from "../ui/EmptyState";
import {
  IconLayers,
  IconSearch,
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
} from "../ui/Icons";

export default function FlashcardsWorkspace({
  documents = [],
  selectedDocument,
  onSelectDocument,
  flashcards,
  loading,
  defaultCardCount = 5,
  onGenerate,
}) {
  const [topic, setTopic] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [mastered, setMastered] = useState({});

  const cards =
    flashcards?.flashcards?.flashcards ||
    (Array.isArray(flashcards?.flashcards) ? flashcards.flashcards : null) ||
    flashcards?.cards ||
    [];

  const safeIdx = cards.length > 0 ? Math.min(currentIndex, cards.length - 1) : 0;
  const currentCard = cards[safeIdx];

  const handleNext = useCallback(() => {
    if (cards.length <= 1) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % cards.length);
  }, [cards.length]);

  const handlePrev = useCallback(() => {
    if (cards.length <= 1) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev - 1 + cards.length) % cards.length);
  }, [cards.length]);

  useEffect(() => {
    if (cards.length === 0) return;
    const onKeyDown = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT") {
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        handleNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrev();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cards.length, handleNext, handlePrev]);

  const handleGenerate = (e) => {
    e.preventDefault();
    if (!topic.trim() || loading) return;
    setCurrentIndex(0);
    setIsFlipped(false);
    setMastered({});
    onGenerate(topic.trim(), defaultCardCount);
  };

  const masteredCount = Object.values(mastered).filter(Boolean).length;
  const progressPct = cards.length > 0 ? Math.round(((safeIdx + 1) / cards.length) * 100) : 0;

  return (
    <div className="workspace-page-card">
      <PageHeader
        eyebrow="SPACED RECALL"
        icon={IconLayers}
        title="Flashcards"
        subtitle="Flip through key terms and definitions. Use Left/Right arrow keys and Space/Enter to flip."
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
            placeholder="Enter a topic for flashcards..."
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            aria-label="Flashcards topic"
          />
        </div>
        <button
          type="submit"
          className="btn-send-question"
          disabled={loading || !topic.trim()}
        >
          {loading ? "Generating..." : `Generate ${defaultCardCount} Cards`}
        </button>
      </form>

      {loading && (
        <div className="qa-loading-skeleton" aria-busy="true" aria-label="Generating flashcards">
          <div className="skeleton-header">
            <span className="skeleton-pill" />
            <span className="skeleton-pill short" />
          </div>
          <div className="skeleton-line full" />
          <div className="skeleton-line medium" />
        </div>
      )}

      {cards.length === 0 && !loading && (
        <EmptyState
          icon={IconLayers}
          title={flashcards?.message ? "No matching material found" : "No flashcards generated yet"}
          description={
            flashcards?.message ||
            "Enter a topic above to generate interactive revision flashcards from your study materials."
          }
        />
      )}

      {cards.length > 0 && currentCard && !loading && (
        <div className="flashcard-deck-container">
          <div className="flashcard-deck-header">
            <span className="deck-counter-badge">
              Card {safeIdx + 1} of {cards.length}
            </span>
            <span className="deck-topic-name">
              {flashcards?.topic || topic} · {masteredCount} mastered
            </span>
          </div>

          <div className="progress-track" aria-hidden="true">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>

          <div
            className={`flashcard-3d-scene ${isFlipped ? "is-flipped" : ""}`}
            onClick={() => setIsFlipped((prev) => !prev)}
            role="button"
            tabIndex={0}
            aria-pressed={isFlipped}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setIsFlipped((prev) => !prev);
              }
            }}
            aria-label={`Flashcard ${safeIdx + 1} of ${cards.length}. ${
              isFlipped ? "Showing answer" : "Showing question"
            }. Press Enter or Space to flip.`}
          >
            <div className="flashcard-3d-inner">
              <div className="flashcard-side flashcard-front-side">
                <div className="card-badge-row">
                  <span className="card-diff-tag">{currentCard.difficulty || "Concept"}</span>
                  <span className="card-instruction-tag">Click or Space to flip</span>
                </div>
                <div className="card-center-prompt">
                  <h3>{currentCard.front || currentCard.question}</h3>
                </div>
                <span className="card-flip-hint">Question</span>
              </div>

              <div className="flashcard-side flashcard-back-side">
                <div className="card-badge-row">
                  <span className="card-verified-tag">Answer</span>
                </div>
                <div className="card-center-answer">
                  <p>{currentCard.back || currentCard.answer}</p>
                </div>
                <span className="card-flip-hint">Click or Space to flip back</span>
              </div>
            </div>
          </div>

          <div className="flashcard-nav-controls">
            <button
              type="button"
              className="btn-deck-arrow"
              onClick={handlePrev}
              disabled={cards.length <= 1}
            >
              <IconArrowLeft size={14} />
              <span>Previous</span>
            </button>

            <button
              type="button"
              className={`btn-toggle-mastery ${mastered[safeIdx] ? "is-mastered" : ""}`}
              onClick={() => setMastered((prev) => ({ ...prev, [safeIdx]: !prev[safeIdx] }))}
            >
              <IconCheck size={14} />
              <span>{mastered[safeIdx] ? "Mastered" : "Mark Mastered"}</span>
            </button>

            <button
              type="button"
              className="btn-deck-arrow"
              onClick={handleNext}
              disabled={cards.length <= 1}
            >
              <span>Next</span>
              <IconArrowRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
