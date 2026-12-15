import MetricCard from "../ui/MetricCard";
import EmptyState from "../ui/EmptyState";
import StatusBadge from "../ui/StatusBadge";
import {
  IconFolder,
  IconMessageSquare,
  IconFileText,
  IconTarget,
  IconLayers,
  IconTrendingUp,
  IconBrain,
  IconCalendar,
  IconArrowRight,
  IconUploadCloud,
} from "../ui/Icons";

export default function DashboardHome({
  documents = [],
  selectedDocument,
  performance,
  weakTopics,
  studyPlan,
  onSelectPage,
  onSelectDocument,
}) {
  const attempts = performance?.attempts || [];
  const totalAttempts = performance?.total_attempts ?? attempts.length;
  const avgAccuracy =
    attempts.length > 0
      ? Math.round(
          attempts.reduce((sum, a) => sum + Number(a.score ?? 0), 0) / attempts.length
        )
      : null;

  const weakList = weakTopics?.weak_topics || [];
  const developingList = weakTopics?.developing_topics || [];
  const strongList = weakTopics?.strong_topics || [];
  const planDays = studyPlan?.days || [];

  const recentAttempts = [...attempts].slice(-4).reverse();

  return (
    <div className="workspace-stack">
      {/* Welcome & Quick Actions Banner */}
      <section className="home-welcome-card" aria-label="Workspace welcome">
        <div className="home-welcome-text">
          <span className="eyebrow">STUDENT OVERVIEW</span>
          <h2 className="home-welcome-title">Welcome back to StudyMate AI</h2>
          <p className="home-welcome-sub">
            {documents.length > 0
              ? `${documents.length} document${documents.length === 1 ? "" : "s"} indexed and ready${
                  selectedDocument ? ` · Active scope: ${selectedDocument.filename}` : ""
                }.`
              : "Upload your first PDF, DOCX, TXT, or Markdown notes to start grounded studying."}
          </p>
        </div>

        <div className="home-quick-actions">
          <button
            type="button"
            className="btn-primary-action"
            onClick={() => onSelectPage("Documents")}
          >
            <IconUploadCloud size={15} />
            <span>Upload Material</span>
          </button>
          <button
            type="button"
            className="btn-secondary-action"
            onClick={() => onSelectPage("Ask AI")}
          >
            <IconMessageSquare size={15} />
            <span>Ask AI</span>
          </button>
          <button
            type="button"
            className="btn-secondary-action"
            onClick={() => onSelectPage("MCQs")}
          >
            <IconTarget size={15} />
            <span>Practice Quiz</span>
          </button>
        </div>
      </section>

      {/* Real Backend Metrics */}
      <section className="performance-metrics-grid" aria-label="Learning metrics">
        <MetricCard
          icon={IconFolder}
          label="UPLOADED DOCUMENTS"
          value={documents.length}
          subtext={selectedDocument ? `Selected: ${selectedDocument.filename}` : "All documents in scope"}
        />
        <MetricCard
          icon={IconTarget}
          label="QUIZ ATTEMPTS"
          value={totalAttempts}
          subtext="Recorded in backend"
        />
        <MetricCard
          icon={IconTrendingUp}
          label="AVERAGE ACCURACY"
          value={avgAccuracy !== null ? `${avgAccuracy}%` : "—"}
          highlight={avgAccuracy !== null}
          subtext={attempts.length > 0 ? "Across submitted quizzes" : "Complete a quiz to track"}
        />
        <MetricCard
          icon={IconBrain}
          label="FOCUS TOPICS"
          value={weakList.length}
          subtext={
            weakList.length > 0
              ? `${developingList.length} developing · ${strongList.length} strong`
              : "Topics below 60% accuracy"
          }
        />
      </section>

      {/* Tool Launchpad */}
      <section className="home-section-card" aria-label="Study tools">
        <div className="home-section-head">
          <h3>Study &amp; Practice Tools</h3>
          <span className="home-section-hint">Choose a workspace</span>
        </div>
        <div className="home-tools-grid">
          {[
            { id: "Ask AI", title: "Ask AI", desc: "Grounded Q&A with citations", icon: IconMessageSquare },
            { id: "Summary", title: "Summaries", desc: "Key concepts & definitions", icon: IconFileText },
            { id: "MCQs", title: "MCQ Practice", desc: "Auto-generated recall quizzes", icon: IconTarget },
            { id: "Flashcards", title: "Flashcards", desc: "3D flip revision cards", icon: IconLayers },
          ].map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                className="home-tool-tile"
                onClick={() => onSelectPage(tool.id)}
              >
                <span className="home-tool-icon" aria-hidden="true">
                  <Icon size={17} />
                </span>
                <div className="home-tool-copy">
                  <strong>{tool.title}</strong>
                  <span>{tool.desc}</span>
                </div>
                <IconArrowRight size={14} className="home-tool-arrow" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Two-Column Real Activity & Insights */}
      <div className="home-two-col-grid">
        {/* Recent Quiz Results */}
        <section className="home-section-card" aria-label="Recent quiz results">
          <div className="home-section-head">
            <h3>Recent Quiz Results</h3>
            <button
              type="button"
              className="btn-link-subtle"
              onClick={() => onSelectPage("Performance")}
            >
              View all <IconArrowRight size={12} />
            </button>
          </div>

          {recentAttempts.length === 0 ? (
            <EmptyState
              icon={IconTrendingUp}
              title="No quiz attempts yet"
              description="Complete an MCQ Practice session to see your real quiz scores here."
              action={
                <button
                  type="button"
                  className="btn-secondary-action"
                  onClick={() => onSelectPage("MCQs")}
                >
                  Start MCQ Practice
                </button>
              }
            />
          ) : (
            <ul className="home-activity-list">
              {recentAttempts.map((att, idx) => {
                const pct = Math.round(Number(att.score ?? 0));
                return (
                  <li key={idx} className="home-activity-row">
                    <div>
                      <strong className="activity-title">{att.topic || "Practice Quiz"}</strong>
                      <span className="activity-meta">
                        {att.correct_answers}/{att.total_questions} correct · {att.date || "Recorded"}
                      </span>
                    </div>
                    <StatusBadge
                      status={pct >= 80 ? "mastered" : pct >= 60 ? "developing" : "needs_focus"}
                      label={`${pct}%`}
                      size="sm"
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Weak Topics & Study Plan Preview */}
        <section className="home-section-card" aria-label="Weak topics and study plan">
          <div className="home-section-head">
            <h3>Weak Topics &amp; Study Plan</h3>
            <button
              type="button"
              className="btn-link-subtle"
              onClick={() => onSelectPage("Weak Topics")}
            >
              Insights <IconArrowRight size={12} />
            </button>
          </div>

          {weakList.length === 0 && planDays.length === 0 ? (
            <EmptyState
              icon={IconCalendar}
              title="No weak topics detected yet"
              description="Submit quizzes to identify focus areas and generate a personalized multi-day study plan."
              action={
                <button
                  type="button"
                  className="btn-secondary-action"
                  onClick={() => onSelectPage("Study Plan")}
                >
                  Open Study Plan
                </button>
              }
            />
          ) : (
            <div className="home-insights-stack">
              {weakList.length > 0 && (
                <div className="home-weak-strip">
                  <span className="insights-mini-label">Needs Practice (&lt; 60%)</span>
                  <div className="home-weak-pills">
                    {weakList.slice(0, 4).map((t, i) => (
                      <span key={i} className="weak-topic-pill">
                        {t.topic} ({t.average_score}%)
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {planDays.length > 0 && (
                <div className="home-plan-preview">
                  <span className="insights-mini-label">
                    Active Plan: {studyPlan.title || `${planDays.length}-Day Revision`}
                  </span>
                  <p className="home-plan-day-preview">
                    Day {planDays[0].day}: <strong>{planDays[0].topic}</strong>
                  </p>
                  <button
                    type="button"
                    className="btn-secondary-action"
                    onClick={() => onSelectPage("Study Plan")}
                  >
                    Open Full Schedule
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Document Library Quick Selector */}
      {documents.length > 0 && (
        <section className="home-section-card" aria-label="Indexed documents">
          <div className="home-section-head">
            <h3>Indexed Documents</h3>
            <button
              type="button"
              className="btn-link-subtle"
              onClick={() => onSelectPage("Documents")}
            >
              Manage all <IconArrowRight size={12} />
            </button>
          </div>
          <div className="home-docs-chips">
            <button
              type="button"
              className={`doc-scope-chip ${!selectedDocument ? "active" : ""}`}
              onClick={() => onSelectDocument(null)}
            >
              All Documents ({documents.length})
            </button>
            {documents.map((doc) => (
              <button
                key={doc.document_id}
                type="button"
                className={`doc-scope-chip ${
                  selectedDocument?.document_id === doc.document_id ? "active" : ""
                }`}
                onClick={() => onSelectDocument(doc)}
              >
                {doc.filename}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
