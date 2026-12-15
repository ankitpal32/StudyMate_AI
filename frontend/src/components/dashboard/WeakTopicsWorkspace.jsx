import PageHeader from "../ui/PageHeader";
import EmptyState from "../ui/EmptyState";
import StatusBadge from "../ui/StatusBadge";
import { IconBrain, IconTarget, IconCalendar } from "../ui/Icons";

export default function WeakTopicsWorkspace({
  weakTopics,
  loading,
  onRefresh,
  onPracticeTopic,
  onOpenStudyPlan,
}) {
  const weakList = weakTopics?.weak_topics || [];
  const developingList = weakTopics?.developing_topics || [];
  const strongList = weakTopics?.strong_topics || [];
  const hasAny = weakList.length > 0 || developingList.length > 0 || strongList.length > 0;

  const renderTierColumn = (title, badgeStatus, items, emptyText, tagClass) => (
    <div className="diagnostic-column">
      <div className="diag-column-header">
        <StatusBadge status={badgeStatus} label={title} size="sm" />
        <span className="diag-count-pill">{items.length}</span>
      </div>
      <ul className="diag-items-stack">
        {items.length > 0 ? (
          items.map((t, idx) => {
            const topicName = typeof t === "object" ? t.topic : t;
            const avg = typeof t === "object" ? t.average_score : null;
            const attempts = typeof t === "object" ? t.attempts : null;
            return (
              <li key={idx} className="diag-item-box">
                <div className="diag-item-top">
                  <strong className="diag-item-title">{topicName}</strong>
                  {avg !== null && avg !== undefined && (
                    <span className={`diag-score-tag ${tagClass}`}>{avg}%</span>
                  )}
                </div>
                {attempts !== null && attempts !== undefined && (
                  <span className="diag-attempts-meta">
                    {attempts} quiz attempt{attempts === 1 ? "" : "s"}
                  </span>
                )}
                {badgeStatus !== "mastered" && (
                  <button
                    type="button"
                    className="btn-diag-action"
                    onClick={() => onPracticeTopic(topicName)}
                  >
                    <IconTarget size={13} />
                    <span>Practice {topicName}</span>
                  </button>
                )}
              </li>
            );
          })
        ) : (
          <li className="diag-empty-placeholder">{emptyText}</li>
        )}
      </ul>
    </div>
  );

  return (
    <div className="workspace-page-card">
      <PageHeader
        eyebrow="DIAGNOSTICS"
        icon={IconBrain}
        title="Weak Topics"
        subtitle="Topics automatically classified from your submitted quiz scores: Strong (≥ 80%), Developing (60–79%), Needs Practice (< 60%)."
        actions={
          <div className="workspace-header-controls">
            <button
              type="button"
              className="btn-secondary-action"
              onClick={onRefresh}
              disabled={loading}
            >
              {loading ? "Analyzing..." : "Refresh"}
            </button>
            <button
              type="button"
              className="btn-primary-action"
              onClick={onOpenStudyPlan}
            >
              <IconCalendar size={14} />
              <span>Build Study Plan</span>
            </button>
          </div>
        }
      />

      {!hasAny && !loading ? (
        <EmptyState
          icon={IconBrain}
          title="No topic diagnostics available yet"
          description="Complete at least one MCQ Practice quiz to classify your strong, developing, and weak topics."
          action={
            <button
              type="button"
              className="btn-primary-action"
              onClick={() => onPracticeTopic("")}
            >
              Start MCQ Practice
            </button>
          }
        />
      ) : (
        <div className="diagnostics-columns-grid">
          {renderTierColumn(
            "Needs Practice (< 60%)",
            "needs_focus",
            weakList,
            "No topics below 60%.",
            "tag-red"
          )}
          {renderTierColumn(
            "Developing (60% – 79%)",
            "developing",
            developingList,
            "No developing topics.",
            "tag-amber"
          )}
          {renderTierColumn(
            "Strong (≥ 80%)",
            "mastered",
            strongList,
            "Complete quizzes with 80%+ to master topics.",
            "tag-green"
          )}
        </div>
      )}
    </div>
  );
}
