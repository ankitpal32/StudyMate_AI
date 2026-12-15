export default function MetricCard({
  icon: Icon,
  label,
  value,
  subtext,
  highlight = false,
  className = "",
}) {
  return (
    <div className={`metric-card ${highlight ? "metric-highlight" : ""} ${className}`}>
      <div className="metric-header-row">
        <span className="metric-label">{label}</span>
        {Icon && (
          <div className="metric-icon-wrap" aria-hidden="true">
            {typeof Icon === "function" ? <Icon size={16} /> : Icon}
          </div>
        )}
      </div>
      <div className="metric-value-row">
        <span className="metric-value">{value}</span>
      </div>
      {subtext && <span className="metric-subtext">{subtext}</span>}
    </div>
  );
}
