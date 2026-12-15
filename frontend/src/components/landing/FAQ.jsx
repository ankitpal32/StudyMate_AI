import { useState } from "react";

export default function FAQ() {
  const [openIdx, setOpenIdx] = useState(0);

  const faqItems = [
    {
      question: "What is StudyMate AI?",
      answer:
        "StudyMate AI is a focused study workspace that lets students upload their course materials and use AI to ask questions, create structured summaries, generate practice MCQs, review flashcards, track quiz accuracy, and organize a 7-day revision plan.",
    },
    {
      question: "How does it use my study materials?",
      answer:
        "When you upload notes, StudyMate extracts readable text, breaks it into logical chunks, generates vector embeddings using Sentence Transformers, and stores them in ChromaDB. When you ask a question or generate a summary, relevant chunks are retrieved to ground the answer in your actual notes.",
    },
    {
      question: "Which document formats are supported?",
      answer:
        "The application supports PDF (.pdf), Microsoft Word (.docx), plain text (.txt), and Markdown (.md) files up to 10 MB each. Scanned, image-only PDFs without an embedded OCR text layer are not supported.",
    },
    {
      question: "Can I generate quizzes and summaries?",
      answer:
        "Yes. You can generate 5-question active recall quizzes with multiple-choice options, difficulty levels, and verified explanations. You can also generate high-yield revision summaries complete with key concept takeaways and formal definition lists.",
    },
    {
      question: "Are AI-generated answers always accurate?",
      answer:
        "No AI system is infallible. While StudyMate grounds responses directly in your uploaded notes and provides exact citations and page references, answers can occasionally contain errors. Students should always cross-reference cited pages when preparing for exams.",
    },
    {
      question: "What happens if an AI request fails?",
      answer:
        "If the Google Gemini API is temporarily busy or rate-limited (HTTP 429), the application uses bounded retries and displays a clear error notification. If offline or unconfigured, the system gracefully falls back to local sample study datasets so you can continue testing features.",
    },
  ];

  const toggle = (idx) => {
    setOpenIdx(openIdx === idx ? -1 : idx);
  };

  return (
    <section id="faq" className="faq-section">
      <div className="section-container">
        <div className="section-header-center">
          <span className="eyebrow">COMMON QUESTIONS</span>
          <h2 className="section-title">Frequently asked questions.</h2>
          <p className="section-subtitle">
            Verified answers about document processing, grounded answers, and study tools.
          </p>
        </div>

        <div className="faq-accordion">
          {faqItems.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={idx}
                className={`faq-item ${isOpen ? "faq-item-open" : ""}`}
              >
                <button
                  type="button"
                  className="faq-question-btn"
                  onClick={() => toggle(idx)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-answer-${idx}`}
                  id={`faq-question-${idx}`}
                >
                  <span className="faq-question-text">{faq.question}</span>
                  <span className="faq-toggle-icon" aria-hidden="true">
                    {isOpen ? "−" : "+"}
                  </span>
                </button>

                {isOpen && (
                  <div
                    className="faq-answer-panel"
                    id={`faq-answer-${idx}`}
                    role="region"
                    aria-labelledby={`faq-question-${idx}`}
                  >
                    <p>{faq.answer}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
