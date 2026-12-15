import { IconFileText } from "./Icons";

export default function SourceCitation({
  source,
  filename,
  page,
  section,
  score,
  onClick,
  className = "",
}) {
  const resolvedFilename =
    filename ||
    (source && typeof source === "object"
      ? source.filename || source.document_name || source.source || source.document || "Course Document"
      : typeof source === "string"
      ? source
      : "Course Document");

  const resolvedPage =
    page !== undefined
      ? page
      : source && typeof source === "object"
      ? source.page || source.page_number
      : null;

  const resolvedSection =
    section ||
    (source && typeof source === "object"
      ? source.section || (source.chunk_id !== undefined ? `chunk #${source.chunk_id}` : null)
      : null);

  const resolvedScore =
    score !== undefined
      ? score
      : source && typeof source === "object"
      ? source.relevance_score || source.score
      : undefined;

  return (
    <div
      className={`source-citation-badge ${onClick ? "clickable" : ""} ${className}`}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      title={resolvedFilename}
    >
      <div className="source-citation-icon" aria-hidden="true">
        <IconFileText size={14} />
      </div>
      <span className="source-doc-name">{resolvedFilename}</span>
      {resolvedPage && <span className="source-page-tag">p. {resolvedPage}</span>}
      {resolvedSection && <span className="source-section-tag">{resolvedSection}</span>}
      {resolvedScore !== undefined && (
        <span className="source-relevance-pill" title="Relevance match">
          {Math.round(resolvedScore * 100)}% match
        </span>
      )}
    </div>
  );
}
