import {
  IconMessageSquare,
  IconFileText,
  IconTarget,
  IconLayers,
  IconTrendingUp,
  IconCalendar,
  IconArrowRight,
} from "../ui/Icons";

export default function FeaturesSection({ onOpenPage }) {
  const featuresList = [
    {
      id: "Ask AI",
      num: "01",
      category: "GROUNDED Q&A",
      title: "AI Document Assistant",
      description:
        "Ask multi-turn questions scoped to a specific document or your entire library, with verified page and section citations.",
      icon: IconMessageSquare,
    },
    {
      id: "Summary",
      num: "02",
      category: "SYNTHESIS",
      title: "Smart Summaries",
      description:
        "Distill dense chapters into an executive overview, key concepts, terminology definitions, and exam revision points.",
      icon: IconFileText,
    },
    {
      id: "MCQs",
      num: "03",
      category: "ACTIVE RECALL",
      title: "MCQ Generation",
      description:
        "Generate multiple-choice practice quizzes grounded in your notes with difficulty tags and answer explanations.",
      icon: IconTarget,
    },
    {
      id: "Flashcards",
      num: "04",
      category: "SPACED REVIEW",
      title: "Interactive Flashcards",
      description:
        "Flip through keyboard-accessible revision cards, track deck progress, and mark concepts as mastered.",
      icon: IconLayers,
    },
    {
      id: "Performance",
      num: "05",
      category: "ANALYTICS",
      title: "Performance Tracking",
      description:
        "Save quiz attempts automatically, inspect score trends, and pinpoint strong, developing, and weak topics.",
      icon: IconTrendingUp,
    },
    {
      id: "Study Plan",
      num: "06",
      category: "PLANNING",
      title: "Personalized Study Plans",
      description:
        "Turn your weak-topic diagnostics and indexed course material into a structured, day-by-day revision schedule.",
      icon: IconCalendar,
    },
  ];

  return (
    <section id="features" className="features-section">
      <div className="section-container">
        <div className="section-header-center">
          <span className="eyebrow">CAPABILITIES</span>
          <h2 className="section-title">Everything you need to master your notes.</h2>
          <p className="section-subtitle">
            Six focused tools built on one RAG pipeline—connected directly to your uploaded study materials.
          </p>
        </div>

        <div className="features-clean-grid">
          {featuresList.map((item) => {
            const ItemIcon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className="feature-clean-card"
                onClick={() => onOpenPage && onOpenPage(item.id)}
              >
                <div className="feature-card-top">
                  <div className="feature-icon-box" aria-hidden="true">
                    <ItemIcon size={18} />
                  </div>
                  <span className="feature-num-badge">{item.num}</span>
                </div>

                <div className="feature-card-body">
                  <span className="feature-category-tag">{item.category}</span>
                  <h3 className="feature-card-title">{item.title}</h3>
                  <p className="feature-card-desc">{item.description}</p>
                </div>

                <div className="feature-card-footer">
                  <span className="feature-open-link">
                    Open tool <IconArrowRight size={13} />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
