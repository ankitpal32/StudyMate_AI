import { useState } from "react";

export default function FAQ() {
  const [openIdx, setOpenIdx] = useState(0);

  const faqItems = [
    {
      question: "What is StudyMate AI?",
      answer:
        "StudyMate AI is an AI-powered learning assistant designed to help students learn directly from their own study materials using Retrieval-Augmented Generation (RAG).",
    },
    {
      question: "What can I use StudyMate for?",
      answer:
        "You can ask questions about your course materials, generate structured revision summaries, practice MCQs with explanations, review flashcards, identify weak topics, and create personalized revision schedules.",
    },
    {
      question: "Can I practice MCQs?",
      answer:
        "Yes. You can generate practice multiple-choice questions grounded in your study material, complete with 4 options, the correct answer, difficulty ratings, and explanations.",
    },
    {
      question: "Can I generate flashcards?",
      answer:
        "Yes. StudyMate creates revision flashcards focused on core concepts, definitions, and formulas so you can test active recall quickly.",
    },
    {
      question: "Can StudyMate identify weak topics?",
      answer:
        "Yes. Based on your practice quiz performance, StudyMate analyzes your scores and categorizes topics into Strong, Developing, and Needs Practice.",
    },
    {
      question: "Does StudyMate require an account?",
      answer:
        "No account or sign up is required. StudyMate is designed to let you get started immediately in a clean, focused study workspace.",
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
            Find answers to common questions about using StudyMate AI.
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
                  <span className="faq-toggle-icon" aria-hidden="true">{isOpen ? "−" : "+"}</span>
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
