import { useState } from "react";
import PageHeader from "../ui/PageHeader";
import EmptyState from "../ui/EmptyState";
import { IconFileText, IconSearch, IconBookOpen, IconCheck, IconSparkles } from "../ui/Icons";

export default function SummariesWorkspace({
  documents = [],
  selectedDocument,
  onSelectDocument,
  summary,
  loading,
  onGenerate,
}) {
  const [topic, setTopic] = useState("");

  const activeSummary = summary;
  const overviewText =
    (typeof activeSummary?.summary === "string"
      ? activeSummary.summary
      : activeSummary?.summary?.summary) ||
    activeSummary?.text ||
    activeSummary?.content ||
    "";

  const keyConcepts =
    activeSummary?.key_concepts ||
    activeSummary?.key_points ||
    activeSummary?.summary?.key_concepts ||
    [];

  const definitions =
    activeSummary?.important_definitions ||
    activeSummary?.definitions ||
    activeSummary?.summary?.important_definitions ||
    [];

  const revisionPoints =
    activeSummary?.revision_points ||
    activeSummary?.summary?.revision_points ||
    [];

  const sources = activeSummary?.sources || activeSummary?.summary?.sources || [];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!topic.trim() || loading) return;
    onGenerate(topic.trim());
  };

  return (
    <div className="workspace-page-card">
      <PageHeader
        eyebrow="KNOWLEDGE SYNTHESIS"
        icon={IconFileText}
        title="Summaries"
        subtitle="Generate structured revision notes, key concepts, and definitions from your documents."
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

      <form className="qa-input-box" onSubmit={handleSubmit}>
        <div className="qa-input-field-wrap">
          <IconSearch size={16} className="qa-input-icon" />
          <input
            type="text"
            className="qa-input-text"
            placeholder="Enter topic or chapter to summarize..."
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            aria-label="Topic to summarize"
          />
        </div>
        <button
          type="submit"
          className="btn-send-question"
          disabled={loading || !topic.trim()}
        >
          {loading ? "Summarizing..." : "Create Summary"}
        </button>
      </form>

      {loading && (
        <div className="qa-loading-skeleton" aria-busy="true" aria-label="Generating summary">
          <div className="skeleton-header">
            <span className="skeleton-pill" />
            <span className="skeleton-pill short" />
          </div>
          <div className="skeleton-line full" />
          <div className="skeleton-line medium" />
          <div className="skeleton-line full" />
        </div>
      )}

      {!summary && !loading && (
        <EmptyState
          icon={IconFileText}
          title="Enter a topic to generate a structured summary"
          description="StudyMate retrieves matching passages from your selected document and extracts key concepts, definitions, and revision points."
        />
      )}

      {summary && !loading && (
        <div className="summary-workspace-container">
          <div className="summary-banner-header">
            <span className="summary-badge">STRUCTURED SUMMARY</span>
            <h3 className="summary-topic-title">{summary.topic || topic}</h3>
          </div>

          {(overviewText || summary.message) && (
            <div className="summary-card-block">
              <div className="card-block-header">
                <IconFileText size={16} className="block-icon" />
                <h4>Overview</h4>
              </div>
              <p className="overview-paragraph">{overviewText || summary.message}</p>
            </div>
          )}

          {keyConcepts.length > 0 && (
            <div className="summary-card-block">
              <div className="card-block-header">
                <IconBookOpen size={16} className="block-icon" />
                <h4>Key Concepts</h4>
              </div>
              <ul className="summary-takeaways-list">
                {keyConcepts.map((pt, idx) => (
                  <li key={idx} className="takeaway-item">
                    <IconCheck size={14} className="check-bullet" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {definitions.length > 0 && (
            <div className="summary-card-block">
              <div className="card-block-header">
                <IconFileText size={16} className="block-icon" />
                <h4>Important Definitions</h4>
              </div>
              <div className="definitions-card-grid">
                {definitions.map((def, idx) => {
                  const term = typeof def === "string" ? def.split(":")[0] : def.term || `Term ${idx + 1}`;
                  const meaning =
                    typeof def === "string"
                      ? def.split(":").slice(1).join(":").trim()
                      : def.definition || def.meaning || "";
                  return (
                    <div key={idx} className="definition-card">
                      <strong className="def-term-heading">{term}</strong>
                      {meaning && <p className="def-meaning-text">{meaning}</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {revisionPoints.length > 0 && (
            <div className="summary-card-block">
              <div className="card-block-header">
                <IconSparkles size={16} className="block-icon" />
                <h4>Exam Revision Points</h4>
              </div>
              <ul className="summary-takeaways-list">
                {revisionPoints.map((pt, idx) => (
                  <li key={idx} className="takeaway-item">
                    <IconCheck size={14} className="check-bullet" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {sources.length > 0 && (
            <div className="summary-sources-strip">
              <span className="sources-strip-label">Sources:</span>
              {sources.map((src, idx) => (
                <span key={idx} className="summary-source-pill">
                  {typeof src === "string"
                    ? src
                    : `${src.filename || "Document"} · ${src.source_location || `Page ${src.page}`}`}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
