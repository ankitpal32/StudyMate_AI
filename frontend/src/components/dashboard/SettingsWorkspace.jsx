import PageHeader from "../ui/PageHeader";
import StatusBadge from "../ui/StatusBadge";
import { IconSettings, IconCheck, IconRotateCcw } from "../ui/Icons";

export default function SettingsWorkspace({
  preferences,
  onUpdatePreferences,
  aiProviders,
  providerLoading,
  onRefreshProviders,
  onSelectProvider,
  onToggleConsent,
  onToast,
}) {
  const handleChange = (key, value) => {
    onUpdatePreferences({ ...preferences, [key]: value });
    onToast?.("Preferences saved locally", "success");
  };

  const providersList = aiProviders?.providers || [];
  const configuredProviders = providersList.filter((p) => p.configured && p.enabled);
  const fallbackHistory = aiProviders?.fallback_history || [];
  const consentGranted = Boolean(aiProviders?.external_consent_granted);

  const getBadgeStatus = (status) => {
    if (status === "ready") return "mastered";
    if (status === "rate_limited" || status === "offline" || status === "consent_required") {
      return "developing";
    }
    if (status === "error" || status === "auth_error" || status === "blocked") {
      return "needs_focus";
    }
    return "neutral";
  };

  return (
    <div className="workspace-stack">
      {/* AI Provider Status, Cost Guard & Privacy */}
      <section className="workspace-page-card" aria-label="AI Provider Configuration">
        <PageHeader
          eyebrow="HYBRID ZERO-COST AI (₹0 POLICY)"
          icon={IconSettings}
          title="AI Provider & Privacy Status"
          subtitle="Hybrid routing across Groq free-tier, Gemini free-tier, and local Ollama. Paid models and paid routes are blocked by CostGuard."
          actions={
            <button
              type="button"
              className="btn-secondary-action"
              onClick={() => onRefreshProviders?.(true)}
              disabled={providerLoading}
            >
              <IconRotateCcw size={14} />
              <span>{providerLoading ? "Checking..." : "Check Health"}</span>
            </button>
          }
        />

        <div className="settings-cards-stack">
          {/* Privacy Consent Control */}
          <div className="settings-row-card">
            <div className="settings-row-info">
              <h3>
                Privacy Mode:{" "}
                <StatusBadge
                  status={consentGranted ? "developing" : "mastered"}
                  label={consentGranted ? "Cloud Authorized" : "Local-Only (Ollama)"}
                  size="sm"
                />
              </h3>
              <p>
                When Local-Only is active, document context never leaves your machine. Authorize external cloud processing to use Groq and Gemini free tiers.
              </p>
            </div>
            <button
              type="button"
              className={consentGranted ? "btn-secondary-action" : "btn-primary-action"}
              disabled={providerLoading || !aiProviders}
              onClick={() => onToggleConsent?.(!consentGranted)}
            >
              {consentGranted ? "Switch to Local-Only" : "Authorize Cloud Free Tiers"}
            </button>
          </div>

          {/* Active Provider Selector */}
          <div className="settings-row-card">
            <div className="settings-row-info">
              <h3>Active Provider Mode</h3>
              <p>
                Routing order:{" "}
                <strong>{(aiProviders?.failover_order || ["groq", "gemini", "ollama"]).join(" → ")}</strong>.
                {aiProviders?.last_used_provider && (
                  <> Last active: <strong>{aiProviders.last_used_provider}</strong>.</>
                )}
                {aiProviders?.cost_guard?.zero_cost_only && <> · ₹0 CostGuard Active</>}
              </p>
            </div>
            <select
              aria-label="Select AI provider mode"
              className="doc-scope-select"
              value={aiProviders?.selected_mode || "auto"}
              disabled={providerLoading || !aiProviders}
              onChange={(e) => onSelectProvider?.(e.target.value)}
            >
              <option value="auto">Auto Failover (Recommended)</option>
              {configuredProviders.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.display_name} ({p.mode})
                </option>
              ))}
            </select>
          </div>

          {providersList.length === 0 ? (
            <div className="settings-status-note">
              <span>Backend unreachable — start the FastAPI server to view live provider status.</span>
            </div>
          ) : (
            <div className="provider-status-grid">
              {providersList.map((p) => (
                <div key={p.name} className="provider-status-card">
                  <div className="provider-card-head">
                    <div>
                      <strong className="provider-name">{p.display_name}</strong>
                      <span className="provider-mode-tag">
                        {p.mode === "local" ? "Local" : "Cloud"} · {p.model}
                      </span>
                    </div>
                    <StatusBadge status={getBadgeStatus(p.status)} label={p.status} size="sm" />
                  </div>

                  <div className="provider-metrics-row">
                    <span>Today: <strong>{p.requests_today}</strong></span>
                    <span>Total: <strong>{p.requests_total}</strong></span>
                    <span>429s: <strong>{p.rate_limit_count}</strong></span>
                  </div>

                  {p.last_successful_request && (
                    <p className="provider-health-note">
                      Last success: {p.last_successful_request}
                    </p>
                  )}

                  {p.retry_after_seconds && (
                    <p className="provider-error-note">
                      Retry-After: {p.retry_after_seconds}s
                    </p>
                  )}

                  {p.health?.detail && (
                    <p className="provider-health-note">{p.health.detail}</p>
                  )}

                  {p.last_error && (
                    <p className="provider-error-note" role="status">
                      Last error: {p.last_error}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Fallback History */}
          {fallbackHistory.length > 0 && (
            <div className="settings-row-card">
              <div className="settings-row-info" style={{ width: "100%" }}>
                <h3>Recent Provider Failover History</h3>
                <ul className="fallback-history-list">
                  {[...fallbackHistory].reverse().map((ev, idx) => (
                    <li key={idx}>
                      <span>{ev.timestamp}</span> · <strong>{ev.from} → {ev.to}</strong> ({ev.request_type})
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Study Session Preferences */}
      <section className="workspace-page-card" aria-label="Workspace Preferences">
        <PageHeader
          eyebrow="CONFIGURATION"
          icon={IconSettings}
          title="Workspace Preferences"
          subtitle="Customize default quiz sizes, flashcard deck counts, and study plan duration. Saved locally in your browser."
        />

        <div className="settings-cards-stack">
          <div className="settings-row-card">
            <div className="settings-row-info">
              <h3>Default MCQ Quiz Questions</h3>
              <p>Number of questions requested when generating a new MCQ practice quiz.</p>
            </div>
            <select
              aria-label="Default MCQ quiz questions"
              className="doc-scope-select"
              value={preferences.defaultMcqCount}
              onChange={(e) => handleChange("defaultMcqCount", Number(e.target.value))}
            >
              <option value={3}>3 Questions</option>
              <option value={5}>5 Questions</option>
              <option value={8}>8 Questions</option>
              <option value={10}>10 Questions</option>
            </select>
          </div>

          <div className="settings-row-card">
            <div className="settings-row-info">
              <h3>Default Flashcard Deck Size</h3>
              <p>Number of cards requested when generating a new flashcard deck.</p>
            </div>
            <select
              aria-label="Default flashcard deck size"
              className="doc-scope-select"
              value={preferences.defaultFlashcardCount}
              onChange={(e) => handleChange("defaultFlashcardCount", Number(e.target.value))}
            >
              <option value={5}>5 Cards</option>
              <option value={8}>8 Cards</option>
              <option value={10}>10 Cards</option>
              <option value={15}>15 Cards</option>
            </select>
          </div>

          <div className="settings-row-card">
            <div className="settings-row-info">
              <h3>Default Study Plan Duration</h3>
              <p>Default number of days when creating a personalized study plan.</p>
            </div>
            <select
              aria-label="Default study plan duration"
              className="doc-scope-select"
              value={preferences.defaultStudyDays}
              onChange={(e) => handleChange("defaultStudyDays", Number(e.target.value))}
            >
              <option value={3}>3 Days</option>
              <option value={5}>5 Days</option>
              <option value={7}>7 Days</option>
              <option value={14}>14 Days</option>
            </select>
          </div>

          <div className="settings-status-note">
            <IconCheck size={15} />
            <span>All preferences are stored in browser localStorage and apply immediately.</span>
          </div>
        </div>
      </section>
    </div>
  );
}
