export default function StatusBadge({ status = "neutral", label, size = "md", className = "" }) {
  // Normalize status key
  const normalized = (status || "").toLowerCase().trim();

  let dotColor = "var(--text-muted)";
  let badgeClass = "badge-neutral";

  if (["indexed", "active", "online", "mastered", "success", "solid understanding"].includes(normalized)) {
    badgeClass = "badge-success";
    dotColor = "#16a34a";
  } else if (["processing", "uploading", "in_progress", "developing", "coming along nicely"].includes(normalized)) {
    badgeClass = "badge-processing";
    dotColor = "#ea580c";
  } else if (["error", "failed", "weak", "needs_focus", "focus areas"].includes(normalized)) {
    badgeClass = "badge-danger";
    dotColor = "#dc2626";
  } else if (["selected", "target", "ready"].includes(normalized)) {
    badgeClass = "badge-selected";
    dotColor = "#18181b";
  }

  return (
    <span className={`status-badge ${badgeClass} size-${size} ${className}`} role="status">
      <span className="status-badge-dot" style={{ backgroundColor: dotColor }} aria-hidden="true" />
      <span className="status-badge-text">{label || status}</span>
    </span>
  );
}
