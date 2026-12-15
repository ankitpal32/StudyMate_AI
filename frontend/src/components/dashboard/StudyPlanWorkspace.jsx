import { useState } from "react";
import PageHeader from "../ui/PageHeader";
import EmptyState from "../ui/EmptyState";
import { IconCalendar, IconInfo } from "../ui/Icons";

export default function StudyPlanWorkspace({
  studyPlan,
  studyPlanMessage,
  loading,
  defaultDays = 7,
  onGenerate,
}) {
  const [days, setDays] = useState(defaultDays);
  const [completedTasks, setCompletedTasks] = useState({});

  const planDays = studyPlan?.days || studyPlan?.schedule || [];

  return (
    <div className="workspace-page-card">
      <PageHeader
        eyebrow="REVISION ROADMAP"
        icon={IconCalendar}
        title="Personalized Study Plan"
        subtitle="AI-generated schedule grounded in your weak topics and uploaded course materials."
        actions={
          <div className="workspace-header-controls">
            <select
              aria-label="Number of days"
              className="doc-scope-select"
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
            >
              <option value={3}>3 Days</option>
              <option value={5}>5 Days</option>
              <option value={7}>7 Days</option>
              <option value={14}>14 Days</option>
            </select>
            <button
              type="button"
              className="btn-primary-action"
              onClick={() => onGenerate(days)}
              disabled={loading}
            >
              {loading ? "Generating..." : `Generate ${days}-Day Plan`}
            </button>
          </div>
        }
      />

      {loading && (
        <div className="qa-loading-skeleton" aria-busy="true" aria-label="Generating study plan">
          <div className="skeleton-header">
            <span className="skeleton-pill" />
            <span className="skeleton-pill short" />
          </div>
          <div className="skeleton-line full" />
          <div className="skeleton-line medium" />
          <div className="skeleton-line full" />
        </div>
      )}

      {!studyPlan && !loading && (
        <EmptyState
          icon={IconCalendar}
          title="No study plan generated yet"
          description={
            studyPlanMessage ||
            "Click Generate above to create a personalized revision schedule targeting your weak topics."
          }
        />
      )}

      {studyPlan && !loading && (
        <div className="study-plan-container">
          <div className="plan-overview-banner">
            <span className="plan-tag">{planDays.length}-DAY REVISION PLAN</span>
            <h3 className="plan-main-title">{studyPlan.title || "Personalized Study Plan"}</h3>
            <p className="plan-overview-text">{studyPlan.overview}</p>
            {Array.isArray(studyPlan.weak_topics) && studyPlan.weak_topics.length > 0 && (
              <div className="plan-priority-tags">
                <span>Priority topics:</span>
                {studyPlan.weak_topics.map((t, i) => (
                  <span key={i} className="weak-topic-pill">
                    {t}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="workspace-tip-card">
            <IconInfo size={16} className="tip-icon" />
            <p className="tip-text">
              Check off daily tasks below to track your progress during this session.
            </p>
          </div>

          <div className="plan-days-timeline">
            {planDays.map((dayObj, dIdx) => {
              const dayNum = dayObj.day ?? dIdx + 1;
              const tasks = Array.isArray(dayObj.tasks) ? dayObj.tasks : [];

              return (
                <div key={dayNum} className="timeline-day-card">
                  <div className="day-badge-col">
                    <span className="day-number-tag">Day {dayNum}</span>
                  </div>
                  <div className="day-content-col">
                    <h4 className="day-focus-title">{dayObj.topic || `Focus Area ${dayNum}`}</h4>
                    {dayObj.goal && (
                      <p className="day-goal-desc">
                        <strong>Goal:</strong> {dayObj.goal}
                      </p>
                    )}
                    {tasks.length > 0 && (
                      <div className="day-checklist-area">
                        {tasks.map((task, tIdx) => {
                          const key = `d-${dayNum}-t-${tIdx}`;
                          const checked = !!completedTasks[key];
                          return (
                            <label
                              key={key}
                              className={`checklist-item-label ${checked ? "item-completed" : ""}`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setCompletedTasks((prev) => ({ ...prev, [key]: !prev[key] }))
                                }
                              />
                              <span className="custom-check-box" />
                              <span className="task-text-body">{task}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
