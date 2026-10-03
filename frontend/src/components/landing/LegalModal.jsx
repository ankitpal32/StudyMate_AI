import { useEffect } from "react";

export default function LegalModal({ type, onClose }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  if (!type) return null;

  const isPrivacy = type === "privacy";

  return (
    <div
      className="legal-modal-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div className="legal-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="legal-modal-header">
          <div>
            <span className="legal-modal-eyebrow">
              {isPrivacy ? "STUDYMATE AI PRIVACY" : "STUDYMATE AI TERMS"}
            </span>
            <h2 id="legal-modal-title" className="legal-modal-title">
              {isPrivacy ? "Privacy Policy" : "Terms & Conditions"}
            </h2>
            <p className="legal-modal-subtitle">
              Last updated: October 2026 • Student & Educational Project
            </p>
          </div>
          <button
            type="button"
            className="legal-modal-close"
            onClick={onClose}
            aria-label="Close dialog"
          >
            ✕
          </button>
        </div>

        <div className="legal-modal-body">
          {isPrivacy ? (
            <>
              <section className="legal-section">
                <h3>1. Overview & No Account Requirement</h3>
                <p>
                  StudyMate AI is designed as a focused, privacy-respecting study companion.
                  This application does <strong>not require registration, login, or user accounts</strong>.
                  We do not harvest names, email addresses, phone numbers, or passwords.
                </p>
              </section>

              <section className="legal-section">
                <h3>2. How Your Study Material Is Handled</h3>
                <p>
                  When you upload notes, syllabus documents, or ask questions:
                </p>
                <ul>
                  <li>Your content is processed solely to generate study aids (explanations, summaries, flashcards, MCQs).</li>
                  <li>We do not sell, rent, or monetize your study materials or personal data.</li>
                  <li>Material is maintained locally within your active browser session and study workspace.</li>
                </ul>
              </section>

              <section className="legal-section">
                <h3>3. Cookies & Tracking</h3>
                <p>
                  StudyMate AI does <strong>not use third-party marketing trackers, advertising cookies, or behavioral profiling tools</strong>.
                  Session preferences (such as your current study tab or practice progress) are held client-side in your browser for functionality only.
                </p>
              </section>

              <section className="legal-section">
                <h3>4. Contact & Student Project Context</h3>
                <p>
                  StudyMate AI is built for academic and study productivity. If you have questions or feedback
                  regarding data handling in this project, you may reach out through the project repository.
                </p>
              </section>
            </>
          ) : (
            <>
              <section className="legal-section">
                <h3>1. Educational Purpose</h3>
                <p>
                  StudyMate AI is provided as an AI-powered study companion to assist students in understanding
                  course materials, summarizing notes, generating practice questions, and planning revision schedules.
                </p>
              </section>

              <section className="legal-section">
                <h3>2. Academic Integrity & Verification</h3>
                <p>
                  AI-assisted answers, summaries, flashcards, and multiple-choice questions are intended as revision aids.
                  While StudyMate AI grounds its answers in provided study notes, students are encouraged to verify
                  critical concepts with their official course textbooks, lecture slides, and professors before formal examinations.
                </p>
              </section>

              <section className="legal-section">
                <h3>3. Ownership of Uploaded Materials</h3>
                <p>
                  You retain all rights to any study notes, documents, or content you submit. You are responsible
                  for ensuring that materials you upload comply with your institution’s policies and applicable copyright laws.
                </p>
              </section>

              <section className="legal-section">
                <h3>4. Availability & Terms Modification</h3>
                <p>
                  As an evolving educational software project, features may be refined to improve learning outcomes.
                  By using StudyMate AI, you acknowledge and agree to these guidelines.
                </p>
              </section>
            </>
          )}
        </div>

        <div className="legal-modal-footer">
          <button
            type="button"
            className="btn-legal-close-primary"
            onClick={onClose}
          >
            I Understand
          </button>
        </div>
      </div>
    </div>
  );
}
