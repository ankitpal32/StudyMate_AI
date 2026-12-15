import logging
import os
from typing import List, Literal, Optional

import chromadb
from dotenv import load_dotenv
from sentence_transformers import SentenceTransformer
from pydantic import BaseModel

try:
    from app.services.ai_providers import ai_manager, ProviderError
except ImportError:
    from ai_providers import ai_manager, ProviderError


logger = logging.getLogger(__name__)


# ============================================================
# 1. STRUCTURED RESPONSE MODELS
# ============================================================

class StudySummary(BaseModel):
    summary: str
    key_concepts: List[str]
    important_definitions: List[str]
    revision_points: List[str]


class MCQ(BaseModel):
    question: str
    options: List[str]
    correct_answer: str
    explanation: str
    difficulty: Literal["Easy", "Medium", "Hard"]


class MCQSet(BaseModel):
    questions: List[MCQ]


class Flashcard(BaseModel):
    question: str
    answer: str
    difficulty: Literal["Easy", "Medium", "Hard"]


class FlashcardSet(BaseModel):
    flashcards: List[Flashcard]


# ============================================================
# 2. LOAD EMBEDDING MODEL & CHROMADB
# ============================================================

logger.info("Loading embedding model...")

embedding_model = SentenceTransformer(
    "sentence-transformers/all-MiniLM-L6-v2"
)

logger.info("Embedding model loaded.")

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
load_dotenv(os.path.join(BASE_DIR, ".env"))
load_dotenv()
_raw_chroma = os.getenv("CHROMA_PERSIST_DIRECTORY", "").strip()
CHROMA_PATH = (
    os.path.abspath(os.path.join(BASE_DIR, _raw_chroma))
    if _raw_chroma and not os.path.isabs(_raw_chroma)
    else (_raw_chroma or os.path.join(BASE_DIR, "storage", "chroma_db"))
)

chroma_client = chromadb.PersistentClient(
    path=CHROMA_PATH
)

collection = chroma_client.get_or_create_collection(
    name="study_material"
)


# ============================================================
# 6. SEARCH DOCUMENTS
# ============================================================

def search_documents(question, number_of_results=3, document_id=None):
    total_count = collection.count()
    if total_count == 0:
        return {"documents": [[]], "metadatas": [[]], "distances": [[]]}

    question_embedding = embedding_model.encode(
        [question]
    ).tolist()

    query_params = {
        "query_embeddings": question_embedding,
        "n_results": min(number_of_results, total_count)
    }
    if document_id:
        query_params["where"] = {"document_id": document_id}

    try:
        results = collection.query(**query_params)
        return results
    except Exception as exc:
        logger.warning("ChromaDB query failed: %s", exc)
        return {"documents": [[]], "metadatas": [[]], "distances": [[]]}


# ============================================================
# 7. BUILD CONTEXT
# ============================================================

def build_context(results):

    docs_list = results.get("documents", [])
    metas_list = results.get("metadatas", [])

    documents = docs_list[0] if len(docs_list) > 0 else []
    metadatas = metas_list[0] if len(metas_list) > 0 else []

    context = ""
    sources = []

    for i, document in enumerate(documents):

        meta = metadatas[i] if i < len(metadatas) and metadatas[i] else {}
        page = meta.get("page")
        filename = meta.get("filename")
        source_loc = meta.get("source_location") or (f"Page {page}" if page else f"Source {i + 1}")
        header_title = f"{filename} - {source_loc}" if filename else source_loc

        context += f"""
[{header_title}]
{document}
"""

        sources.append({
            "source": i + 1,
            "page": page if page is not None else 1,
            "source_location": source_loc,
            "filename": filename or "",
            "document_id": meta.get("document_id", ""),
            "text": document
        })

    return context, sources


# ============================================================
# 8. REMOVE DUPLICATE SOURCE PAGES
# ============================================================

def remove_duplicate_sources(sources):

    unique_sources = []
    seen = set()

    for source in sources:

        key = (
            source.get("document_id") or source.get("filename", ""),
            source.get("page"),
            source.get("source_location")
        )

        if key not in seen:

            unique_sources.append(source)
            seen.add(key)

    return unique_sources


# ============================================================
# 9. GEMINI RETRY HELPER
# ============================================================

def wait_and_retry(attempt):

    wait_time = 5 * (2 ** attempt)

    print(
        f"Retrying in {wait_time} seconds..."
    )

    time.sleep(wait_time)


# ============================================================
# 10. GENERATE STUDY ANSWER
# ============================================================

def generate_answer(question, context, history):

    conversation = ""

    for message in history:

        conversation += f"""
{message["role"]}: {message["content"]}
"""

    prompt = f"""
You are StudyMate AI, a helpful study assistant.

Answer the student's question using the provided
study material and conversation history.

Rules:

- Prefer the uploaded study material.
- Do not invent information.
- Do not invent sources or page numbers.
- Use conversation history to understand follow-up questions.
- If the study material does not contain enough information,
  clearly say so.
- Do not use outside knowledge to fill missing information.
- Explain things simply for a student.

Previous Conversation:
{conversation}

Current Student Question:
{question}

Retrieved Study Material:
{context}
"""

    try:
        return ai_manager.generate_response(prompt, has_document_context=True).data
    except ProviderError as err:
        logger.error("generate_answer failed across providers: %s", err.message)
        raise


# ============================================================
# 11. GENERATE STRUCTURED SUMMARY
# ============================================================

def generate_summary(context):

    prompt = f"""
You are StudyMate AI.

Create a study summary using ONLY the provided study material.

Rules:

- Do not add outside information.
- Do not invent facts.
- Keep the summary useful for exam preparation.
- Extract important concepts from the material.
- Include only definitions supported by the material.
- Include concise revision points.

Study Material:

{context}
"""

    try:
        return ai_manager.generate_summary(prompt, schema_model=StudySummary, has_document_context=True).data
    except ProviderError as err:
        logger.error("generate_summary failed: %s", err.message)
        return None


# ============================================================
# 12. SUMMARIZE A TOPIC
# ============================================================

def summarize_topic(topic, document_id: Optional[str] = None):

    results = search_documents(
        topic,
        number_of_results=8,
        document_id=document_id
    )

    context, retrieved_sources = build_context(
        results
    )

    sources = remove_duplicate_sources(
        retrieved_sources
    )

    if not context.strip():
        return {
            "topic": topic,
            "summary": None,
            "sources": [],
            "message": "No relevant content was found in the selected study material for this topic."
        }

    summary = generate_summary(
        context
    )

    if summary is None:
        return {
            "topic": topic,
            "summary": None,
            "sources": sources,
            "error": "Gemini AI service is currently unavailable or quota-exhausted. Please try again shortly."
        }

    return {
        "topic": topic,
        "summary": summary,
        "sources": sources
    }


# ============================================================
# 13. GENERATE MCQs
# ============================================================

def generate_mcqs(context, number_of_questions=5):

    prompt = f"""
You are StudyMate AI, an educational quiz generator.

Create exactly {number_of_questions} multiple-choice
questions using ONLY the provided study material.

Rules:

- Every question must be answerable from the provided material.
- Do not use outside knowledge.
- Do not invent facts.
- Each question must have exactly 4 options.
- Only one option should be correct.
- The correct answer must exactly match one option.
- Give a short explanation for the correct answer.
- Difficulty must be exactly one of:
  Easy, Medium, Hard.
- Avoid duplicate questions.
- Questions should be useful for exam preparation.
- Do not ask questions about information that is not present
  in the provided study material.

Study Material:

{context}
"""

    try:
        return ai_manager.generate_mcqs(prompt, schema_model=MCQSet, has_document_context=True).data
    except ProviderError as err:
        logger.error("generate_mcqs failed: %s", err.message)
        return None


# ============================================================
# 14. GENERATE MCQ QUIZ
# ============================================================

def generate_mcq_quiz(
    topic,
    number_of_questions=5,
    document_id: Optional[str] = None
):

    results = search_documents(
        topic,
        number_of_results=8,
        document_id=document_id
    )

    context, retrieved_sources = build_context(
        results
    )

    sources = remove_duplicate_sources(
        retrieved_sources
    )

    if not context.strip():
        return {
            "topic": topic,
            "mcqs": None,
            "sources": [],
            "message": "No relevant content was found in the selected study material for this topic."
        }

    mcqs = generate_mcqs(
        context,
        number_of_questions
    )

    if mcqs is None:
        return {
            "topic": topic,
            "mcqs": None,
            "sources": sources,
            "error": "Gemini AI service is currently unavailable or quota-exhausted. Please try again shortly."
        }

    return {
        "topic": topic,
        "mcqs": mcqs,
        "sources": sources
    }


# ============================================================
# 15. GENERATE FLASHCARDS
# ============================================================

def generate_flashcards(
    context,
    number_of_flashcards=8
):

    prompt = f"""
You are StudyMate AI, an educational flashcard generator.

Create exactly {number_of_flashcards} flashcards using
ONLY the provided study material.

Rules:

- Every flashcard must be answerable from the provided material.
- Do not use outside knowledge.
- Do not invent facts.
- Keep questions clear and useful for revision.
- Keep answers concise but complete.
- Avoid duplicate flashcards.
- Difficulty must be exactly one of:
  Easy, Medium, Hard.
- Focus on important concepts, definitions, rules,
  syntax, and facts found in the material.
- Do not create a flashcard from information that is
  not present in the provided material.

Study Material:

{context}
"""

    try:
        return ai_manager.generate_flashcards(prompt, schema_model=FlashcardSet, has_document_context=True).data
    except ProviderError as err:
        logger.error("generate_flashcards failed: %s", err.message)
        return None


# ============================================================
# 16. GENERATE FLASHCARD SET
# ============================================================

def generate_flashcard_set(
    topic,
    number_of_flashcards=8,
    document_id: Optional[str] = None
):

    results = search_documents(
        topic,
        number_of_results=8,
        document_id=document_id
    )

    context, retrieved_sources = build_context(
        results
    )

    sources = remove_duplicate_sources(
        retrieved_sources
    )

    if not context.strip():
        return {
            "topic": topic,
            "flashcards": None,
            "sources": [],
            "message": "No relevant content was found in the selected study material for this topic."
        }

    flashcards = generate_flashcards(
        context,
        number_of_flashcards
    )

    if flashcards is None:
        return {
            "topic": topic,
            "flashcards": None,
            "sources": sources,
            "error": "Gemini AI service is currently unavailable or quota-exhausted. Please try again shortly."
        }

    return {
        "topic": topic,
        "flashcards": flashcards,
        "sources": sources
    }


# ============================================================
# 17. MAIN STUDYMATE RAG FUNCTION
# ============================================================

def ask_studymate(question, history, document_id=None):

    results = search_documents(
        question,
        number_of_results=3,
        document_id=document_id
    )

    context, retrieved_sources = build_context(
        results
    )

    sources = remove_duplicate_sources(
        retrieved_sources
    )

    if not context.strip():
        return {
            "question": question,
            "answer": "No relevant content was found in the selected study material for this question.",
            "sources": []
        }

    answer = generate_answer(
        question,
        context,
        history
    )

    return {
        "question": question,
        "answer": answer,
        "sources": sources
    }


# ============================================================
# 18. PRINT SOURCES
# ============================================================

def print_sources(sources):

    print("\nSources:")

    for source in sources:

        print(
            f"- Page {source['page']}"
        )


# ============================================================
# 19. PRINT SUMMARY
# ============================================================

def print_summary(summary_result):

    print("\n==============================")
    print("StudyMate AI - Summary")
    print("==============================")

    print(
        f"\nTopic:\n{summary_result['topic']}"
    )

    summary = summary_result["summary"]

    if summary is None:

        print(
            "\nUnable to generate summary."
        )

        return

    print("\nSummary:")
    print(summary.summary)

    print("\nKey Concepts:")

    for item in summary.key_concepts:
        print(f"- {item}")

    print("\nImportant Definitions:")

    for item in summary.important_definitions:
        print(f"- {item}")

    print("\nRevision Points:")

    for item in summary.revision_points:
        print(f"- {item}")

    print_sources(
        summary_result["sources"]
    )


# ============================================================
# 20. PRINT MCQ QUIZ
# ============================================================

def print_mcq_quiz(mcq_result):

    print("\n==============================")
    print("StudyMate AI - MCQ Quiz")
    print("==============================")

    print(
        f"\nTopic:\n{mcq_result['topic']}"
    )

    mcq_set = mcq_result["mcqs"]

    if mcq_set is None:

        print(
            "\nUnable to generate MCQs."
        )

        return

    for index, mcq in enumerate(
        mcq_set.questions,
        start=1
    ):

        print(
            f"\nQuestion {index}:"
        )

        print(
            mcq.question
        )

        print("\nOptions:")

        for option_index, option in enumerate(
            mcq.options,
            start=1
        ):

            print(
                f"{option_index}. {option}"
            )

        print(
            f"\nCorrect Answer: "
            f"{mcq.correct_answer}"
        )

        print(
            f"Explanation: "
            f"{mcq.explanation}"
        )

        print(
            f"Difficulty: "
            f"{mcq.difficulty}"
        )

    print_sources(
        mcq_result["sources"]
    )


# ============================================================
# 21. PRINT FLASHCARDS
# ============================================================

def print_flashcards(flashcard_result):

    print("\n==============================")
    print("StudyMate AI - Flashcards")
    print("==============================")

    print(
        f"\nTopic:\n{flashcard_result['topic']}"
    )

    flashcard_set = flashcard_result["flashcards"]

    if flashcard_set is None:

        print(
            "\nUnable to generate flashcards."
        )

        return

    for index, card in enumerate(
        flashcard_set.flashcards,
        start=1
    ):

        print(
            f"\nFlashcard {index}"
        )

        print(
            "------------------------------"
        )

        print(
            f"Question:\n{card.question}"
        )

        print(
            f"\nAnswer:\n{card.answer}"
        )

        print(
            f"\nDifficulty: {card.difficulty}"
        )

    print_sources(
        flashcard_result["sources"]
    )


# ============================================================
# 22. TEST EVERYTHING
# ============================================================

if __name__ == "__main__":

    # --------------------------------------------------------
    # TEST 1: Basic RAG Question
    # --------------------------------------------------------

    history = []

    question = "What is a PHP variable?"

    result = ask_studymate(
        question,
        history
    )

    print("\n==============================")
    print("StudyMate AI")
    print("==============================")

    print("\nQuestion:")
    print(question)

    print("\nAnswer:")
    print(result["answer"])

    print_sources(
        result["sources"]
    )


    # --------------------------------------------------------
    # Save conversation
    # --------------------------------------------------------

    history.append({
        "role": "Student",
        "content": question
    })

    history.append({
        "role": "StudyMate",
        "content": result["answer"]
    })


    # --------------------------------------------------------
    # TEST 2: Follow-up Question
    # --------------------------------------------------------

    follow_up = "How do I create one?"

    follow_up_result = ask_studymate(
        follow_up,
        history
    )

    print("\n==============================")
    print("Follow-up Question")
    print("==============================")

    print("\nQuestion:")
    print(follow_up)

    print("\nAnswer:")
    print(
        follow_up_result["answer"]
    )

    print_sources(
        follow_up_result["sources"]
    )


    # --------------------------------------------------------
    # TEST 3: Summary
    # --------------------------------------------------------

    summary_result = summarize_topic(
        "PHP variables and data types"
    )

    print_summary(
        summary_result
    )


    # --------------------------------------------------------
    # TEST 4: MCQ Generator
    # --------------------------------------------------------

    mcq_result = generate_mcq_quiz(
        "PHP variables and data types",
        number_of_questions=5
    )

    print_mcq_quiz(
        mcq_result
    )


    # --------------------------------------------------------
    # TEST 5: Flashcard Generator
    # --------------------------------------------------------

    flashcard_result = generate_flashcard_set(
        "PHP variables and data types",
        number_of_flashcards=8
    )

    print_flashcards(
        flashcard_result
    )