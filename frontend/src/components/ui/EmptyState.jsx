export default function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  className = "",
}) {
  return (
    <div className={`empty-state-card ${className}`} role="status">
      <div className="empty-state-icon-box">
        {Icon ? (
          typeof Icon === "function" ? <Icon size={28} /> : Icon
        ) : (
          <span className="empty-state-default-glyph">✦</span>
        )}
      </div>
      <h3 className="empty-state-title">{title}</h3>
      {description && <p className="empty-state-desc">{description}</p>}
      {actionLabel && onAction && (
        <button type="button" className="btn-primary-action empty-state-btn" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
