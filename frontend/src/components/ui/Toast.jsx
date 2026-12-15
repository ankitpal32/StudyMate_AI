import { IconCheck, IconX, IconInfo, IconAlertTriangle } from "./Icons";

export default function ToastContainer({ toasts = [], onDismiss }) {
  if (!toasts.length) return null;

  const getIcon = (type) => {
    switch (type) {
      case "success":
        return <IconCheck size={15} />;
      case "error":
        return <IconAlertTriangle size={15} />;
      case "warning":
        return <IconAlertTriangle size={15} />;
      default:
        return <IconInfo size={15} />;
    }
  };

  return (
    <div className="toast-viewport" aria-live="polite" aria-label="Notifications">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`toast-item toast-${toast.type || "info"}`}
          role="status"
        >
          <span className="toast-icon" aria-hidden="true">
            {getIcon(toast.type)}
          </span>
          <span className="toast-message">{toast.message}</span>
          <button
            type="button"
            className="toast-close"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
          >
            <IconX size={13} />
          </button>
        </div>
      ))}
    </div>
  );
}
