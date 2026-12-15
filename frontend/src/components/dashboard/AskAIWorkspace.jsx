import { useState, useRef, useEffect } from "react";
import PageHeader from "../ui/PageHeader";
import EmptyState from "../ui/EmptyState";
import SourceCitation from "../ui/SourceCitation";
import {
  IconMessageSquare,
  IconSend,
  IconCopy,
  IconCheck,
  IconRotateCcw,
  IconAlertTriangle,
} from "../ui/Icons";

const SUGGESTED_QUESTIONS = [
  "Summarize the main concepts in this material",
  "What are the key definitions I should memorize?",
  "Explain the most important rules or examples",
];

export default function AskAIWorkspace({
  documents = [],
  selectedDocument,
  onSelectDocument,
  onAsk,
  loading,
  onToast,
}) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendQuestion = async (overrideText) => {
    const text = (overrideText ?? input).trim();
    if (!text || loading) return;

    setLastFailedPrompt(null);
    if (!overrideText) setInput("");

    const historyPayload = messages
      .filter((m) => !m.isError)
      .map((m) => ({ role: m.role, content: m.content }));

    const userMsg = { role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const result = await onAsk(text, historyPayload);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: result.answer,
          sources: result.sources || [],
          isFallback: result.isFallback,
        },
      ]);
    } catch (err) {
      setLastFailedPrompt(text);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: err?.message || "Failed to get an answer from StudyMate AI.",
          isError: true,
        },
      ]);
    }
  };

  const handleCopy = (text, idx) => {
    navigator.clipboard?.writeText(text);
    setCopiedIdx(idx);
    onToast?.("Answer copied to clipboard", "success");
    setTimeout(() => setCopiedIdx(null), 1800);
  };

  return (
    <div className="workspace-page-card chat-workspace-card">
      <PageHeader
        eyebrow="GROUNDED ASSISTANT"
        icon={IconMessageSquare}
        title="Ask AI"
        subtitle="Ask multi-turn questions grounded in your uploaded study materials with source citations."
        actions={
          <div className="workspace-header-controls">
            <label className="sr-only" htmlFor="ask-doc-select">
              Select target document
            </label>
            <select
              id="ask-doc-select"
              className="doc-scope-select"
              value={selectedDocument?.document_id || ""}
              onChange={(e) => {
                const doc = documents.find((d) => d.document_id === e.target.value) || null;
                onSelectDocument(doc);
              }}
            >
              <option value="">All Documents ({documents.length})</option>
              {documents.map((doc) => (
                <option key={doc.document_id} value={doc.document_id}>
                  {doc.filename}
                </option>
              ))}
            </select>

            {messages.length > 0 && (
              <button
                type="button"
                className="btn-secondary-action"
                onClick={() => {
                  setMessages([]);
                  setLastFailedPrompt(null);
                }}
              >
                <IconRotateCcw size={14} />
                <span>Clear Chat</span>
              </button>
            )}
          </div>
        }
      />

      {/* Conversation Feed */}
      <div className="chat-thread-area" role="log" aria-live="polite" aria-label="Conversation history">
        {messages.length === 0 && !loading ? (
          <div className="chat-empty-wrap">
            <EmptyState
              icon={IconMessageSquare}
              title="Ask anything from your study material"
              description={
                selectedDocument
                  ? `Currently scoped to "${selectedDocument.filename}".`
                  : "Query across all uploaded documents or pick a specific file above."
              }
            />
            <div className="quick-chips-row centered-chips">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  className="prompt-chip"
                  onClick={() => sendQuestion(q)}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="chat-messages-stack">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`chat-bubble-row ${msg.role === "user" ? "is-user" : "is-assistant"}`}
              >
                <div className={`chat-bubble ${msg.isError ? "is-error" : ""}`}>
                  <div className="chat-bubble-meta">
                    <span className="chat-role-label">
                      {msg.role === "user" ? "You" : "StudyMate AI"}
                    </span>
                    {msg.role === "assistant" && !msg.isError && (
                      <button
                        type="button"
                        className="btn-copy-inline"
                        onClick={() => handleCopy(msg.content, idx)}
                        aria-label="Copy answer"
                      >
                        {copiedIdx === idx ? <IconCheck size={13} /> : <IconCopy size={13} />}
                        <span>{copiedIdx === idx ? "Copied" : "Copy"}</span>
                      </button>
                    )}
                  </div>

                  {msg.isError ? (
                    <div className="chat-error-content">
                      <IconAlertTriangle size={15} />
                      <span>{msg.content}</span>
                      {lastFailedPrompt && idx === messages.length - 1 && (
                        <button
                          type="button"
                          className="btn-retry-inline"
                          onClick={() => sendQuestion(lastFailedPrompt)}
                        >
                          Retry
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="chat-bubble-text">{msg.content}</div>
                  )}

                  {Array.isArray(msg.sources) && msg.sources.length > 0 && (
                    <div className="chat-citations-block">
                      <span className="citations-mini-title">Sources</span>
                      <div className="citations-grid">
                        {msg.sources.map((src, sIdx) => (
                          <SourceCitation key={sIdx} source={src} index={sIdx} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="chat-bubble-row is-assistant">
                <div className="chat-bubble chat-loading-bubble" aria-busy="true">
                  <div className="qa-loading-skeleton">
                    <div className="skeleton-line medium" />
                    <div className="skeleton-line full" />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Chat Composer */}
      <form
        className="chat-composer-bar"
        onSubmit={(e) => {
          e.preventDefault();
          sendQuestion();
        }}
      >
        <input
          type="text"
          className="qa-input-text"
          placeholder="Ask a question about your notes..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
          aria-label="Ask a question"
        />
        <button
          type="submit"
          className="btn-send-question"
          disabled={loading || !input.trim()}
        >
          <IconSend size={15} />
          <span>{loading ? "Thinking..." : "Send"}</span>
        </button>
      </form>
    </div>
  );
}
