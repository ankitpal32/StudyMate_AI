export default function Button({
  children,
  onClick,
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  disabled = false,
  icon = null,
  withArrow = false,
  "aria-label": ariaLabel,
  ...props
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`ui-btn ui-btn-${variant} ui-btn-${size} ${className}`}
      {...props}
    >
      {icon && <span className="ui-btn-icon" aria-hidden="true">{icon}</span>}
      <span className="ui-btn-text">{children}</span>
      {withArrow && <span className="ui-btn-arrow" aria-hidden="true">→</span>}
    </button>
  );
}
