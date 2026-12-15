import hashlib
import json
import logging
import os

logger = logging.getLogger(__name__)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DOCUMENTS_FILE = os.path.join(BASE_DIR, "storage", "documents.json")


def compute_content_hash(file_bytes: bytes) -> str:
    """Compute SHA-256 hash of uploaded file bytes for duplicate detection."""
    return hashlib.sha256(file_bytes).hexdigest()


def find_document_by_hash(content_hash: str):
    """Return existing document metadata if a file with the same SHA-256 hash is already indexed."""
    if not content_hash:
        return None
    docs = load_documents_metadata()
    for d in docs:
        if d.get("content_hash") == content_hash:
            return d
    return None


def format_file_size(size_bytes: int) -> str:
    """Format bytes into readable string."""
    if size_bytes < 1024:
        return f"{size_bytes} B"
    elif size_bytes < 1024 * 1024:
        return f"{size_bytes / 1024:.1f} KB"
    else:
        return f"{size_bytes / (1024 * 1024):.2f} MB"


def load_documents_metadata():
    """Load metadata of all indexed documents from persistent JSON file."""
    if not os.path.exists(DOCUMENTS_FILE):
        return []

    try:
        with open(DOCUMENTS_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
            if isinstance(data, list):
                return data
            return []
    except (json.JSONDecodeError, OSError):
        return []


def save_documents_metadata(documents):
    """Save metadata of all indexed documents to persistent JSON file."""
    os.makedirs(os.path.dirname(DOCUMENTS_FILE), exist_ok=True)
    with open(DOCUMENTS_FILE, "w", encoding="utf-8") as f:
        json.dump(documents, f, indent=4)


def add_document_record(doc_record):
    """Add a new document record and persist."""
    docs = load_documents_metadata()
    # If document_id already exists, update it, else append
    existing_idx = next((i for i, d in enumerate(docs) if d["document_id"] == doc_record["document_id"]), None)
    if existing_idx is not None:
        docs[existing_idx] = doc_record
    else:
        docs.append(doc_record)
    save_documents_metadata(docs)
    return doc_record


def get_document_by_id(document_id: str):
    """Retrieve document metadata by document_id."""
    docs = load_documents_metadata()
    for d in docs:
        if d.get("document_id") == document_id:
            return d
    return None


def delete_document_record(document_id: str):
    """Remove a document record from metadata."""
    docs = load_documents_metadata()
    initial_len = len(docs)
    filtered = [d for d in docs if d.get("document_id") != document_id]
    if len(filtered) < initial_len:
        save_documents_metadata(filtered)
        return True
    return False


def index_chunks_into_vector_store(document_id: str, filename: str, file_type: str, chunks: list, collection, embedding_model):
    """
    Encodes chunks and stores them in ChromaDB with document metadata.
    """
    texts = [c["text"] for c in chunks]
    ids = [f"{document_id}_chunk_{c['chunk_id']}" for c in chunks]
    metadatas = [
        {
            "document_id": document_id,
            "filename": filename,
            "file_type": file_type.lstrip("."),
            "page": int(c["page"]) if isinstance(c["page"], (int, float)) else 0,
            "source_location": str(c.get("source_location") or f"Page {c['page']}"),
            "chunk_id": int(c["chunk_id"])
        }
        for c in chunks
    ]

    embeddings = embedding_model.encode(texts).tolist()

    collection.add(
        ids=ids,
        documents=texts,
        embeddings=embeddings,
        metadatas=metadatas
    )

    return len(chunks)


def delete_chunks_from_vector_store(document_id: str, collection):
    """
    Deletes all vector records for a specific document_id from ChromaDB.
    """
    try:
        collection.delete(where={"document_id": document_id})
        return True
    except Exception as e:
        logger.error("ChromaDB delete error for %s: %s", document_id, e)
        return False
