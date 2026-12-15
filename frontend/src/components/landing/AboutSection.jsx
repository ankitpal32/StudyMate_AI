import { IconCheck, IconFileText, IconSparkles, IconInfo } from "../ui/Icons";

export default function AboutSection() {
  const trustPillars = [
    {
      title: "Grounded Retrieval",
      tag: "RAG PIPELINE",
      desc: "Answers are synthesized strictly from chunks retrieved from your uploaded study documents using ChromaDB and Sentence Transformers.",
      icon: IconSparkles,
    },
    {
      title: "Inspectable Citations",
      tag: "PAGE REFERENCES",
      desc: "Every answer cites exact filenames and page numbers where available so you can trace every explanation directly back to your notes.",
      icon: IconFileText,
    },
    {
      title: "Honest Limitations",
      tag: "VERIFICATION FIRST",
      desc: "AI responses can still contain inaccuracies or omissions. We encourage students to cross-reference citations for critical exam prep.",
      icon: IconInfo,
    },
    {
      title: "Reliable Architecture",
      tag: "SERVICE RESILIENCE",
      desc: "The system uses bounded exponential backoff on temporary API rate limits and provides graceful offline demo datasets when unconfigured.",
      icon: IconCheck,
    },
  ];

  return (
    <section id="about" className="about-section">
      <div className="section-container">
        <div className="section-header-center">
          <span className="eyebrow">TRUST & TRANSPARENCY</span>
          <h2 className="section-title">Honest, reliable educational technology.</h2>
          <p className="section-subtitle">
            We believe AI should empower students with clear, verifiable information rather than ungrounded claims or black-box answers.
          </p>
        </div>

        <div className="about-pillars-grid">
          {trustPillars.map((b, idx) => {
            const PillarIcon = b.icon;
            return (
              <div key={idx} className="about-pillar-card">
                <div className="pillar-header-row">
                  <span className="pillar-tag">{b.tag}</span>
                  <div className="pillar-icon-wrap" aria-hidden="true">
                    <PillarIcon size={16} />
                  </div>
                </div>
                <h3 className="about-pillar-title">{b.title}</h3>
                <p className="about-pillar-desc">{b.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
