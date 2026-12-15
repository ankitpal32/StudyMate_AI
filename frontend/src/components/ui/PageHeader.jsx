export default function PageHeader({
  eyebrow,
  icon: Icon,
  title,
  subtitle,
  actions,
  className = "",
}) {
  return (
    <header className={`page-header-container ${className}`}>
      <div className="page-header-content">
        {eyebrow && <span className="page-header-eyebrow">{eyebrow}</span>}
        <div className="page-header-title-row">
          {Icon && (
            <div className="page-header-icon-wrap" aria-hidden="true">
              {typeof Icon === "function" ? <Icon size={22} /> : Icon}
            </div>
          )}
          <h1 className="page-header-title">{title}</h1>
        </div>
        {subtitle && <p className="page-header-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </header>
  );
}
