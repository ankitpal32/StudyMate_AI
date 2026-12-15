import { useState, useRef, useMemo } from "react";
import { uploadDocument, deleteDocument } from "../../services/api";
import ConfirmationDialog from "../ui/ConfirmationDialog";
import StatusBadge from "../ui/StatusBadge";
import {
  IconUploadCloud,
  IconFileText,
  IconTrash,
  IconCheck,
  IconX,
  IconRotateCcw,
  IconSearch,
  IconArrowRight,
  IconAlertTriangle,
} from "../ui/Icons";

const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".txt", ".md"];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return "0 B";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}

export default function DocumentUploadSection({
  documents = [],
  selectedDocument = null,
  onSelectDocument,
  onStartStudying,
  onRefreshDocuments,
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadQueue, setUploadQueue] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [bannerNotice, setBannerNotice] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const fileInputRef = useRef(null);

  // Filtered and sorted documents list
  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? documents.filter(
          (doc) =>
            doc.filename.toLowerCase().includes(q) ||
            (doc.file_type && doc.file_type.toLowerCase().includes(q))
        )
      : [...documents];

    list.sort((a, b) => {
      if (sortBy === "name") return (a.filename || "").localeCompare(b.filename || "");
      if (sortBy === "size") return Number(b.file_size || 0) - Number(a.file_size || 0);
      return (b.uploaded_at || "").localeCompare(a.uploaded_at || "");
    });
    return list;
  }, [documents, searchQuery, sortBy]);

  // Validate incoming files
  const validateFile = (file) => {
    const ext = "." + file.name.split(".").pop().toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return `Unsupported format '${ext}'. Only PDF, DOCX, TXT, and MD are supported.`;
    }
    if (file.size > MAX_FILE_SIZE) {
      return `File exceeds maximum allowed size of 10 MB (${formatBytes(file.size)}).`;
    }
    if (file.size === 0) {
      return "The uploaded file is empty (0 bytes).";
    }
    return null;
  };

  // Add files with duplicate submission prevention
  const handleFilesAdded = (rawFiles) => {
    if (!rawFiles || rawFiles.length === 0) return;

    const activeNames = new Set(
      uploadQueue
        .filter((q) => q.status === "uploading" || q.status === "queued")
        .map((q) => q.name.toLowerCase())
    );

    const newItems = [];
    let duplicateSkipped = 0;

    for (const file of Array.from(rawFiles)) {
      if (activeNames.has(file.name.toLowerCase())) {
        duplicateSkipped++;
        continue;
      }
      activeNames.add(file.name.toLowerCase());
      const error = validateFile(file);
      newItems.push({
        id: Math.random().toString(36).substring(2, 9),
        file,
        name: file.name,
        size: formatBytes(file.size),
        ext: file.name.split(".").pop().toUpperCase(),
        status: error ? "error" : "queued",
        errorMessage: error,
      });
    }

    if (duplicateSkipped > 0) {
      setBannerNotice({
        type: "warning",
        text: `${duplicateSkipped} file(s) skipped: already in upload queue or currently processing.`,
      });
    }

    if (newItems.length > 0) {
      setUploadQueue((prev) => [...prev, ...newItems]);
    }
  };

  // Drag and drop handlers
  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer && e.dataTransfer.files) {
      handleFilesAdded(e.dataTransfer.files);
    }
  };

  // Start uploading all queued items
  const handleStartUpload = async () => {
    const pendingItems = uploadQueue.filter((item) => item.status === "queued");
    if (pendingItems.length === 0) return;

    setIsProcessing(true);
    let successCount = 0;
    let failCount = 0;

    for (const item of pendingItems) {
      setUploadQueue((prev) =>
        prev.map((q) => (q.id === item.id ? { ...q, status: "uploading", errorMessage: null } : q))
      );

      const res = await uploadDocument(item.file);

      if (res.success) {
        successCount++;
        setUploadQueue((prev) =>
          prev.map((q) =>
            q.id === item.id
              ? { ...q, status: "success", document: res.document }
              : q
          )
        );
      } else {
        failCount++;
        setUploadQueue((prev) =>
          prev.map((q) =>
            q.id === item.id
              ? { ...q, status: "error", errorMessage: res.error }
              : q
          )
        );
      }
    }

    setIsProcessing(false);
    if (onRefreshDocuments) onRefreshDocuments();

    if (successCount > 0 && failCount === 0) {
      setBannerNotice({
        type: "success",
        text: `Successfully uploaded and indexed ${successCount} document${successCount > 1 ? "s" : ""}.`,
      });
    } else if (successCount > 0 && failCount > 0) {
      setBannerNotice({
        type: "warning",
        text: `Indexed ${successCount} document(s), but ${failCount} failed. Please review error details below.`,
      });
    } else if (failCount > 0) {
      setBannerNotice({
        type: "error",
        text: `Failed to upload ${failCount} document(s). Please verify file content and format.`,
      });
    }
  };

  // Retry a failed upload item
  const handleRetryItem = async (item) => {
    if (isProcessing) return;

    setUploadQueue((prev) =>
      prev.map((q) => (q.id === item.id ? { ...q, status: "uploading", errorMessage: null } : q))
    );

    const res = await uploadDocument(item.file);

    if (res.success) {
      setUploadQueue((prev) =>
        prev.map((q) =>
          q.id === item.id
            ? { ...q, status: "success", document: res.document }
            : q
        )
      );
      if (onRefreshDocuments) onRefreshDocuments();
      setBannerNotice({
        type: "success",
        text: `Successfully uploaded and indexed "${item.name}".`,
      });
    } else {
      setUploadQueue((prev) =>
        prev.map((q) =>
          q.id === item.id
            ? { ...q, status: "error", errorMessage: res.error }
            : q
        )
      );
      setBannerNotice({
        type: "error",
        text: `Retry failed for "${item.name}": ${res.error}`,
      });
    }
  };

  const handleRemoveQueueItem = (id) => {
    setUploadQueue((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearFinishedQueue = () => {
    setUploadQueue((prev) =>
      prev.filter((item) => item.status === "queued" || item.status === "uploading")
    );
  };

  // Execute deletion after modal confirmation
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const docId = deleteTarget.document_id;
    const filename = deleteTarget.filename;
    setDeleteTarget(null);

    setDeletingId(docId);
    const res = await deleteDocument(docId);
    setDeletingId(null);

    if (res.success) {
      if (selectedDocument && selectedDocument.document_id === docId) {
        onSelectDocument(null);
      }
      if (onRefreshDocuments) onRefreshDocuments();
      setBannerNotice({
        type: "success",
        text: `Document "${filename}" and its vector records were removed.`,
      });
    } else {
      setBannerNotice({
        type: "error",
        text: res.error || "Failed to delete document.",
      });
    }
  };

  const hasQueuedItems = uploadQueue.some((item) => item.status === "queued");

  return (
    <div className="doc-upload-workspace">
      {/* Accessible Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete study document"
        message={`Are you sure you want to remove "${deleteTarget?.filename}"? This will permanently delete the file and remove its vector embeddings from ChromaDB.`}
        confirmLabel="Delete Document"
        cancelLabel="Keep File"
        isDestructive={true}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Top Banner Notice */}
      {bannerNotice && (
        <div className={`doc-banner-alert ${bannerNotice.type}`}>
          <span className="doc-banner-icon" aria-hidden="true">
            {bannerNotice.type === "success" ? (
              <IconCheck size={16} />
            ) : bannerNotice.type === "warning" ? (
              <IconAlertTriangle size={16} />
            ) : (
              <IconX size={16} />
            )}
          </span>
          <span className="doc-banner-text">{bannerNotice.text}</span>
          <button
            type="button"
            className="doc-banner-close"
            onClick={() => setBannerNotice(null)}
            aria-label="Dismiss alert"
          >
            <IconX size={14} />
          </button>
        </div>
      )}

      {/* Selected Document Highlight Card */}
      {selectedDocument ? (
        <div className="selected-doc-highlight-card">
          <div className="selected-doc-content">
            <div className="selected-doc-badge">
              <span className="badge-pulse" />
              <span>ACTIVE STUDY SCOPE</span>
            </div>
            <div className="selected-doc-info">
              <div className="selected-doc-icon-wrap" aria-hidden="true">
                <IconFileText size={20} />
              </div>
              <div className="selected-doc-text-meta">
                <strong className="selected-doc-title">{selectedDocument.filename}</strong>
                <span className="selected-doc-meta">
                  .{selectedDocument.file_type || "txt"} • {selectedDocument.chunks_count || 1} indexed chunks
                </span>
              </div>
            </div>
          </div>
          <div className="selected-doc-actions">
            <button
              type="button"
              className="btn-start-studying"
              onClick={() => onStartStudying && onStartStudying(selectedDocument)}
            >
              <span>Start Studying</span>
              <IconArrowRight size={14} />
            </button>
            <button
              type="button"
              className="btn-clear-selection"
              onClick={() => onSelectDocument(null)}
              title="Deselect to study from all uploaded documents"
            >
              Clear Scope
            </button>
          </div>
        </div>
      ) : (
        <div className="study-scope-global-bar">
          <div className="scope-indicator-row">
            <span className="scope-dot" />
            <span>Active Study Scope: <strong>All Uploaded Materials</strong></span>
          </div>
          <span className="scope-hint">Select a specific document below to restrict questions and summaries.</span>
        </div>
      )}

      {/* Main Upload Dropzone Card */}
      <div className="main-upload-card">
        <div className="main-upload-header">
          <div className="main-upload-icon-wrapper" aria-hidden="true">
            <IconUploadCloud size={24} />
          </div>
          <h2 className="main-upload-title">Your study space, ready when you are.</h2>
          <p className="main-upload-subtitle">
            Upload your notes or textbooks and turn them into a more useful way to learn.
          </p>
        </div>

        {/* Drag-and-Drop Dropzone */}
        <div
          className={`doc-dropzone ${isDragging ? "active-drag" : ""}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          role="region"
          aria-label="Drag and drop file upload zone"
        >
          <div className="doc-dropzone-inner">
            <div className="doc-drop-illustration" aria-hidden="true">
              <IconUploadCloud size={36} />
            </div>
            <p className="doc-drop-prompt">
              Drag and drop your study files here, or click below to browse
            </p>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.docx,.txt,.md"
              className="doc-hidden-input"
              onChange={(e) => {
                handleFilesAdded(e.target.files);
                e.target.value = "";
              }}
            />

            <button
              type="button"
              className="btn-choose-files"
              onClick={() => fileInputRef.current?.click()}
            >
              Choose Files
            </button>

            <div className="upload-requirements-bar">
              <span className="req-label">Supported formats:</span>
              <span className="req-formats">PDF, DOCX, TXT, MD</span>
              <span className="req-divider">•</span>
              <span className="req-limit">Up to 10 MB each</span>
              <span className="req-divider">•</span>
              <span className="req-multi">Batch upload supported</span>
            </div>
          </div>
        </div>

        {/* Upload Queue Section */}
        {uploadQueue.length > 0 && (
          <div className="doc-queue-section">
            <div className="doc-queue-header">
              <div className="queue-title-row">
                <h4 className="queue-title">Upload Queue</h4>
                <span className="queue-count-pill">{uploadQueue.length} files</span>
              </div>
              <div className="queue-action-buttons">
                {hasQueuedItems && (
                  <button
                    type="button"
                    className="btn-process-queue"
                    onClick={handleStartUpload}
                    disabled={isProcessing}
                  >
                    {isProcessing ? "Processing & Embedding..." : "Upload & Index All"}
                  </button>
                )}
                {!isProcessing && uploadQueue.some((i) => i.status === "success" || i.status === "error") && (
                  <button
                    type="button"
                    className="btn-clear-queue"
                    onClick={handleClearFinishedQueue}
                  >
                    Clear Finished
                  </button>
                )}
              </div>
            </div>

            <div className="doc-queue-list">
              {uploadQueue.map((item) => (
                <div key={item.id} className={`queue-item-card status-${item.status}`}>
                  <div className="queue-item-info">
                    <span className="queue-file-ext-badge">{item.ext}</span>
                    <div className="queue-file-meta">
                      <strong className="queue-filename" title={item.name}>
                        {item.name}
                      </strong>
                      <span className="queue-filesize">{item.size}</span>
                    </div>
                  </div>

                  <div className="queue-item-status-col">
                    {item.status === "queued" && (
                      <StatusBadge status="neutral" label="Ready to upload" size="sm" />
                    )}

                    {item.status === "uploading" && (
                      <StatusBadge status="processing" label="Ingesting & Embedding..." size="sm" />
                    )}

                    {item.status === "success" && (
                      <StatusBadge
                        status="success"
                        label={`Indexed (${item.document?.chunks_count || 1} chunks)`}
                        size="sm"
                      />
                    )}

                    {item.status === "error" && (
                      <div className="doc-error-details">
                        <StatusBadge status="error" label="Failed" size="sm" />
                        <span className="doc-error-msg" title={item.errorMessage}>
                          {item.errorMessage}
                        </span>
                        <button
                          type="button"
                          className="btn-retry-upload"
                          onClick={() => handleRetryItem(item)}
                          disabled={isProcessing}
                          title="Retry uploading this file"
                        >
                          <IconRotateCcw size={13} />
                          <span>Retry</span>
                        </button>
                      </div>
                    )}

                    {item.status !== "uploading" && (
                      <button
                        type="button"
                        className="btn-queue-remove"
                        onClick={() => handleRemoveQueueItem(item.id)}
                        title="Remove from queue"
                        aria-label="Remove item"
                      >
                        <IconX size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Uploaded Materials Table Section */}
      <div className="your-study-materials-card">
        <div className="materials-header">
          <div>
            <h3 className="materials-title">Your Study Materials</h3>
            <p className="materials-subtitle">
              Documents indexed in ChromaDB and ready for retrieval.
            </p>
          </div>
          <div className="materials-header-controls">
            {documents.length > 0 && (
              <>
                <div className="materials-search-box">
                  <IconSearch size={14} className="search-icon" />
                  <input
                    type="text"
                    placeholder="Search materials..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="materials-search-input"
                    aria-label="Search study materials"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      className="btn-clear-search"
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear search"
                    >
                      <IconX size={12} />
                    </button>
                  )}
                </div>
                <select
                  aria-label="Sort documents"
                  className="doc-scope-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="newest">Newest first</option>
                  <option value="name">Name (A–Z)</option>
                  <option value="size">Largest size</option>
                </select>
              </>
            )}
            <span className="materials-count-badge">
              {documents.length} {documents.length === 1 ? "Document" : "Documents"}
            </span>
          </div>
        </div>

        {documents.length === 0 ? (
          <div className="materials-empty-state">
            <div className="empty-state-icon-box" aria-hidden="true">
              <IconFileText size={32} />
            </div>
            <h4 className="empty-state-title">Your study space is empty for now.</h4>
            <p className="empty-state-desc">
              Upload your first document to get started.
            </p>
            <button
              type="button"
              className="btn-primary-action empty-state-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              Upload Document
            </button>
          </div>
        ) : filteredDocuments.length === 0 ? (
          <div className="materials-empty-state">
            <h4 className="empty-state-title">No matching documents found.</h4>
            <p className="empty-state-desc">Try clearing your search query.</p>
            <button
              type="button"
              className="btn-secondary-action empty-state-btn"
              onClick={() => setSearchQuery("")}
            >
              Clear Search
            </button>
          </div>
        ) : (
          <div className="materials-table-wrapper">
            <table className="materials-table">
              <thead>
                <tr>
                  <th>Document</th>
                  <th>Format</th>
                  <th>Size</th>
                  <th>Processing Status</th>
                  <th>Added</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredDocuments.map((doc) => {
                  const isSelected = selectedDocument?.document_id === doc.document_id;
                  const isDeleting = deletingId === doc.document_id;

                  return (
                    <tr
                      key={doc.document_id}
                      className={`materials-row ${isSelected ? "selected-row" : ""}`}
                    >
                      <td className="col-filename">
                        <div className="doc-ident-group">
                          <span className={`doc-tag-badge tag-${doc.file_type || "txt"}`}>
                            {(doc.file_type || "DOC").toUpperCase()}
                          </span>
                          <div className="doc-name-group">
                            <strong className="doc-name-text" title={doc.filename}>
                              {doc.filename}
                            </strong>
                            <span className="doc-uuid-text">{doc.document_id}</span>
                          </div>
                        </div>
                      </td>
                      <td className="col-format">
                        <span className="format-text">.{doc.file_type}</span>
                      </td>
                      <td className="col-size">
                        {doc.file_size_formatted || formatBytes(doc.file_size)}
                      </td>
                      <td className="col-status">
                        <StatusBadge
                          status="indexed"
                          label={`Indexed (${doc.chunks_count || 1} chunks)`}
                          size="sm"
                        />
                      </td>
                      <td className="col-date">
                        {doc.uploaded_at || "Recently"}
                      </td>
                      <td className="col-actions" style={{ textAlign: "right" }}>
                        <div className="materials-actions-cell">
                          {isSelected ? (
                            <button
                              type="button"
                              className="btn-material-active"
                              onClick={() => onSelectDocument(null)}
                              title="Currently selected for study. Click to clear."
                            >
                              <IconCheck size={13} />
                              <span>Selected</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn-material-select"
                              onClick={() => onSelectDocument(doc)}
                              title="Set as target document for study"
                            >
                              Select
                            </button>
                          )}

                          <button
                            type="button"
                            className="btn-material-study"
                            onClick={() => onStartStudying && onStartStudying(doc)}
                            title="Start asking questions about this document"
                          >
                            Study →
                          </button>

                          <button
                            type="button"
                            className="btn-material-delete"
                            onClick={() => setDeleteTarget(doc)}
                            disabled={isDeleting}
                            title="Delete document and remove its embeddings"
                            aria-label={`Delete ${doc.filename}`}
                          >
                            <IconTrash size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
