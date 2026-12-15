import logging
import os
import uuid
from datetime import datetime
from typing import List, Optional

from fastapi import FastAPI, UploadFile, File, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.services.ai_providers import ai_manager, ProviderError
from app.services.rag import (
    ask_studymate,
    summarize_topic,
    generate_mcq_quiz,
    generate_flashcard_set,
    collection,
    embedding_model
)

from app.services.performance import get_all_performance, save_performance
from app.services.weak_topics import analyze_performance
from app.services.study_plan import create_personalized_plan
from app.services.document_processor import (
    process_and_chunk_document,
    MAX_FILE_SIZE_BYTES
)
from app.services.document_manager import (
    add_document_record,
    compute_content_hash,
    find_document_by_hash,
    load_documents_metadata,
    get_document_by_id,
    delete_document_record,
    index_chunks_into_vector_store,
    delete_chunks_from_vector_store,
    format_file_size
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# FastAPI app

app = FastAPI(
    title="StudyMate AI API",
    description="AI-powered learning assistant",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request models

class ChatMessage(BaseModel):
    role: str
    content: str


class AskRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=2000)
    history: List[ChatMessage] = []
    document_id: Optional[str] = None


class SummaryRequest(BaseModel):
    topic: str = Field(..., min_length=1, max_length=300)
    document_id: Optional[str] = None


class MCQRequest(BaseModel):
    topic: str = Field(..., min_length=1, max_length=300)
    number_of_questions: int = Field(default=5, ge=1, le=20)
    document_id: Optional[str] = None


class FlashcardRequest(BaseModel):
    topic: str = Field(..., min_length=1, max_length=300)
    number_of_cards: int = Field(default=5, ge=1, le=20)
    document_id: Optional[str] = None


class StudyPlanRequest(BaseModel):
    days: int = Field(default=7, ge=1, le=30)


class QuizSubmissionRequest(BaseModel):
    topic: str = Field(..., min_length=1, max_length=200)
    total_questions: int = Field(..., ge=1, le=100)
    correct_answers: int = Field(..., ge=0, le=100)
    document_id: Optional[str] = None


class ProviderSelectRequest(BaseModel):
    provider: str = Field(..., min_length=1, max_length=50)


class ConsentRequest(BaseModel):
    allow_external_document_context: bool


# Root endpoint

@app.get("/")
def root():

    return {
        "message": "StudyMate AI API is running",
        "status": "success"
    }


# Health check

@app.get("/health")
def health_check():

    return {
        "status": "healthy"
    }


# AI Provider Status & Selection

@app.get("/ai/providers")
def get_ai_providers(check_health: bool = False):
    return ai_manager.get_usage_status(check_health=check_health)


@app.post("/ai/provider")
def select_ai_provider(request: ProviderSelectRequest):
    try:
        selected = ai_manager.set_selected_provider(request.provider)
    except (ValueError, ProviderError) as err:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(err)
        )
    return {
        "status": "success",
        "selected_mode": selected,
        "report": ai_manager.get_usage_status(check_health=False),
    }


@app.post("/ai/consent")
def set_ai_consent(request: ConsentRequest):
    allowed = ai_manager.set_external_consent(request.allow_external_document_context)
    return {
        "status": "success",
        "external_consent_granted": allowed,
        "report": ai_manager.get_usage_status(check_health=False),
    }


# Document Management Endpoints

@app.post("/upload")
async def upload_document(file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No filename provided."
        )

    clean_filename = os.path.basename(file.filename)

    # Read file content safely enforcing size limit
    chunks_bytes = []
    total_bytes = 0
    chunk_size = 1024 * 1024  # 1MB buffer

    while True:
        chunk = await file.read(chunk_size)
        if not chunk:
            break
        total_bytes += len(chunk)
        if total_bytes > MAX_FILE_SIZE_BYTES:
            raise HTTPException(
                status_code=status.HTTP_413_CONTENT_TOO_LARGE,
                detail=f"File exceeds maximum allowed size of 10 MB ({format_file_size(MAX_FILE_SIZE_BYTES)})."
            )
        chunks_bytes.append(chunk)

    file_bytes = b"".join(chunks_bytes)

    if len(file_bytes) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The uploaded file is empty."
        )

    # Duplicate check via SHA-256 content hash
    content_hash = compute_content_hash(file_bytes)
    existing_doc = find_document_by_hash(content_hash)
    if existing_doc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Duplicate file: '{existing_doc.get('filename')}' is already uploaded and indexed."
        )

    # Process and chunk document
    try:
        ext, chunks = process_and_chunk_document(file_bytes, clean_filename)
    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(ve)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"An error occurred while processing the document: {str(e)}"
        )

    document_id = f"doc_{uuid.uuid4().hex[:12]}"

    # Index into ChromaDB
    try:
        indexed_count = index_chunks_into_vector_store(
            document_id=document_id,
            filename=clean_filename,
            file_type=ext,
            chunks=chunks,
            collection=collection,
            embedding_model=embedding_model
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to index document chunks into vector database: {str(e)}"
        )

    # Persist metadata
    record = {
        "document_id": document_id,
        "filename": clean_filename,
        "file_type": ext.lstrip("."),
        "file_size": total_bytes,
        "file_size_formatted": format_file_size(total_bytes),
        "chunks_count": indexed_count,
        "content_hash": content_hash,
        "uploaded_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    }
    add_document_record(record)

    return {
        "status": "success",
        "message": f"Successfully indexed '{clean_filename}' into StudyMate AI.",
        "document": record
    }


@app.get("/documents")
def list_documents():
    docs = load_documents_metadata()
    return {
        "status": "success",
        "total_documents": len(docs),
        "documents": docs
    }


@app.delete("/documents/{document_id}")
def delete_document(document_id: str):
    doc = get_document_by_id(document_id)
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Document with ID '{document_id}' not found."
        )

    delete_chunks_from_vector_store(document_id, collection)
    delete_document_record(document_id)

    return {
        "status": "success",
        "message": f"Document '{doc.get('filename')}' was successfully deleted.",
        "document_id": document_id
    }


# Ask StudyMate

@app.post("/ask")
def ask(request: AskRequest):

    history = [
        {
            "role": message.role,
            "content": message.content
        }
        for message in request.history
    ]

    try:
        result = ask_studymate(
            request.question,
            history,
            document_id=request.document_id
        )
    except ProviderError as err:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=err.message
        )

    return result


# Summary

@app.post("/summary")
def summary(request: SummaryRequest):

    result = summarize_topic(
        request.topic,
        document_id=request.document_id
    )
    if result.get("error"):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=result["error"]
        )

    return result


# MCQ generation

@app.post("/mcqs")
def generate_quiz(request: MCQRequest):

    result = generate_mcq_quiz(
        request.topic,
        request.number_of_questions,
        document_id=request.document_id
    )
    if result.get("error"):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=result["error"]
        )

    return result


# Flashcards

@app.post("/flashcards")
def generate_flashcards_api(
    request: FlashcardRequest
):

    result = generate_flashcard_set(
        request.topic,
        request.number_of_cards,
        document_id=request.document_id
    )
    if result.get("error"):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=result["error"]
        )

    return result


# Performance

@app.get("/performance")
def get_performance():

    records = get_all_performance()

    return {
        "total_attempts": len(records),
        "attempts": records
    }


@app.post("/performance", status_code=status.HTTP_201_CREATED)
def submit_performance(request: QuizSubmissionRequest):
    if request.correct_answers > request.total_questions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="correct_answers cannot exceed total_questions."
        )

    wrong_answers = request.total_questions - request.correct_answers
    percentage = round((request.correct_answers / request.total_questions) * 100, 2)

    quiz_result = {
        "total_questions": request.total_questions,
        "correct_answers": request.correct_answers,
        "wrong_answers": wrong_answers,
        "score": percentage,
    }

    record = save_performance(
        request.topic.strip(),
        quiz_result,
        document_id=request.document_id
    )
    logger.info("Saved quiz performance for topic '%s': %s%%", record["topic"], record["score"])

    return {
        "status": "success",
        "record": record
    }


# Weak topics

@app.get("/weak-topics")
def get_weak_topics():

    analysis = analyze_performance()

    return {
        "weak_topics": analysis["weak_topics"],
        "developing_topics": analysis["developing_topics"],
        "strong_topics": analysis["strong_topics"]
    }


# Personalized study plan

@app.post("/study-plan")
def study_plan(request: StudyPlanRequest):

    plan = create_personalized_plan(
        number_of_days=request.days
    )

    if plan is None:
        analysis = analyze_performance()
        has_focus_topics = bool(analysis.get("weak_topics") or analysis.get("developing_topics"))
        if not has_focus_topics:
            msg = "No weak or developing topics found yet. Complete quizzes to identify areas for your study plan."
        elif collection.count() == 0:
            msg = "No study materials are indexed yet. Upload a document first to generate a grounded study plan."
        else:
            msg = "Could not generate a study plan right now. Please try again."

        return {
            "status": "failed",
            "plan": None,
            "message": msg
        }

    return {
        "status": "success",
        "plan": plan
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True, reload_dirs=["app"])