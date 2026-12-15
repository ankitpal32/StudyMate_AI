import { useEffect } from "react";
import { IconAlertTriangle, IconX } from "./Icons";

export default function ConfirmationDialog({
  isOpen,
  title,
  message,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  isDestructive = true,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onCancel} role="dialog" aria-modal="true" aria-labelledby="dialog-title">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-icon-badge" aria-hidden="true">
            <IconAlertTriangle size={20} />
          </div>
          <div className="modal-title-col">
            <h3 id="dialog-title" className="modal-title">{title}</h3>
            {message && <p className="modal-message">{message}</p>}
          </div>
          <button type="button" className="btn-modal-close" onClick={onCancel} aria-label="Close dialog">
            <IconX size={16} />
          </button>
        </div>

        <div className="modal-actions-footer">
          <button type="button" className="btn-secondary-action" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={isDestructive ? "btn-danger-action" : "btn-primary-action"}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
