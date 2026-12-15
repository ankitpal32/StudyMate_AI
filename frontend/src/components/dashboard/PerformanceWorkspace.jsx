import PageHeader from "../ui/PageHeader";
import MetricCard from "../ui/MetricCard";
import EmptyState from "../ui/EmptyState";
import StatusBadge from "../ui/StatusBadge";
import { IconTrendingUp, IconTarget, IconBookOpen, IconClock } from "../ui/Icons";

export default function PerformanceWorkspace({
  performance,
  loading,
  onRefresh,
  onNavigate,
}) {
  const attempts =
    performance?.attempts ||
    performance?.recent_attempts ||
    performance?.history ||
    [];
  const totalAttempts = performance?.total_attempts ?? attempts.length;

  const avgAccuracy =
    attempts.length > 0
      ? Math.round(
          attempts.reduce((sum, a) => sum + Number(a.score ?? 0), 0) / attempts.length
        )
      : null;

  const uniqueTopics = Array.from(
    new Set(attempts.map((a) => (a.topic || "").trim()).filter(Boolean))
  );

  const latestScore =
    attempts.length > 0 ? Math.round(Number(attempts[attempts.length - 1]?.score ?? 0)) : null;

  // Topic-level average aggregation from real attempts
  const topicAverages = uniqueTopics.map((topicName) => {
    const matching = attempts.filter((a) => (a.topic || "").trim() === topicName);
    const avg = Math.round(
      matching.reduce((s, a) => s + Number(a.score ?? 0), 0) / matching.length
    );
    return { topic: topicName, avg, count: matching.length };
  });

  // SVG Trend Chart points (chronological)
  const trendAttempts = attempts.slice(-12);
  const svgW = 520;
  const svgH = 160;
  const padX = 28;
  const padY = 20;
  const plotW = svgW - padX * 2;
  const plotH = svgH - padY * 2;

  const trendPoints = trendAttempts.map((att, idx) => {
    const x =
      trendAttempts.length === 1
        ? padX + plotW / 2
        : padX + (idx / (trendAttempts.length - 1)) * plotW;
    const pct = Math.max(0, Math.min(100, Number(att.score ?? 0)));
    const y = padY + plotH - (pct / 100) * plotH;
    return { x, y, pct, topic: att.topic || `Quiz ${idx + 1}` };
  });

  const polylinePoints = trendPoints.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <div className="workspace-page-card">
      <PageHeader
        eyebrow="ANALYTICS"
        icon={IconTrendingUp}
        title="Performance Analytics"
        subtitle="Real quiz history, score trends, and topic-level accuracy from your completed quizzes."
        actions={
          <button
            type="button"
            className="btn-secondary-action"
            onClick={onRefresh}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        }
      />

      <div className="performance-metrics-grid">
        <MetricCard
          icon={IconTarget}
          label="TOTAL ATTEMPTS"
          value={totalAttempts}
          subtext="Submitted quizzes"
        />
        <MetricCard
          icon={IconTrendingUp}
          label="OVERALL ACCURACY"
          value={avgAccuracy !== null ? `${avgAccuracy}%` : "—"}
          highlight={avgAccuracy !== null}
          subtext="Mean quiz score"
        />
        <MetricCard
          icon={IconBookOpen}
          label="TOPICS PRACTICED"
          value={uniqueTopics.length}
          subtext="Distinct topics"
        />
        <MetricCard
          icon={IconClock}
          label="LATEST SCORE"
          value={latestScore !== null ? `${latestScore}%` : "—"}
          subtext="Most recent quiz"
        />
      </div>

      {attempts.length === 0 ? (
        <EmptyState
          icon={IconTrendingUp}
          title="No quiz attempts recorded yet"
          description="Complete a quiz in MCQ Practice to track your score trends and topic accuracy."
          action={
            <button
              type="button"
              className="btn-primary-action"
              onClick={() => onNavigate("MCQs")}
            >
              Go to MCQ Practice
            </button>
          }
        />
      ) : (
        <>
          <div className="charts-two-col">
            {/* Score Trend Line Chart */}
            <div className="chart-card">
              <div className="chart-card-head">
                <h3>Score Trend</h3>
                <span className="chart-sub">Last {trendAttempts.length} attempts</span>
              </div>
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="perf-trend-svg"
                role="img"
                aria-label={`Line chart showing quiz score trend across ${trendAttempts.length} attempts`}
              >
                <title>Quiz Score Trend</title>
                {[0, 50, 100].map((val) => {
                  const y = padY + plotH - (val / 100) * plotH;
                  return (
                    <g key={val}>
                      <line
                        x1={padX}
                        y1={y}
                        x2={svgW - padX}
                        y2={y}
                        stroke="#E8E8E2"
                        strokeDasharray="3 3"
                      />
                      <text x={4} y={y + 4} fontSize="10" fill="#737373">
                        {val}%
                      </text>
                    </g>
                  );
                })}
                {trendPoints.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#111111"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={polylinePoints}
                  />
                )}
                {trendPoints.map((p, i) => (
                  <g key={i}>
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r="5"
                      fill="#D9FF3F"
                      stroke="#111111"
                      strokeWidth="2"
                    >
                      <title>{`${p.topic}: ${p.pct}%`}</title>
                    </circle>
                  </g>
                ))}
              </svg>
            </div>

            {/* Topic-Level Accuracy Bars */}
            <div className="chart-card">
              <div className="chart-card-head">
                <h3>Topic-Level Accuracy</h3>
                <span className="chart-sub">{topicAverages.length} topics</span>
              </div>
              <div className="topic-bars-stack" role="list" aria-label="Topic accuracy breakdown">
                {topicAverages.map((item) => (
                  <div key={item.topic} className="topic-bar-row" role="listitem">
                    <div className="topic-bar-labels">
                      <span className="topic-bar-name">{item.topic}</span>
                      <span className="topic-bar-val">
                        {item.avg}% ({item.count})
                      </span>
                    </div>
                    <div className="topic-bar-track" aria-hidden="true">
                      <div
                        className={`topic-bar-fill ${
                          item.avg >= 80 ? "bar-strong" : item.avg >= 60 ? "bar-dev" : "bar-weak"
                        }`}
                        style={{ width: `${item.avg}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Quiz Attempts History Table */}
          <div className="performance-history-card">
            <h3 className="history-table-title">Quiz Assessment History</h3>
            <div className="table-responsive-wrapper">
              <table className="modern-data-table">
                <thead>
                  <tr>
                    <th>Topic</th>
                    <th>Score</th>
                    <th>Accuracy</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {[...attempts].reverse().map((att, idx) => {
                    const total = Number(att.total_questions ?? 0);
                    const correct = Number(att.correct_answers ?? 0);
                    const pct = Math.round(Number(att.score ?? 0));
                    return (
                      <tr key={idx}>
                        <td>
                          <strong>{att.topic || "Practice Quiz"}</strong>
                        </td>
                        <td>{total > 0 ? `${correct} / ${total}` : `${pct}%`}</td>
                        <td>
                          <StatusBadge
                            status={pct >= 80 ? "mastered" : pct >= 60 ? "developing" : "needs_focus"}
                            label={`${pct}%`}
                            size="sm"
                          />
                        </td>
                        <td className="table-date-cell">{att.date || "Recorded"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
