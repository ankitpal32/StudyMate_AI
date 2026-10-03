import os
import time
from typing import List, Literal

import chromadb
from dotenv import load_dotenv
from sentence_transformers import SentenceTransformer
from google import genai
from google.genai.errors import ServerError, ClientError
from google.genai import types
from pydantic import BaseModel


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
# 2. LOAD ENVIRONMENT
# ============================================================

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if not GEMINI_API_KEY:
    raise ValueError(
        "GEMINI_API_KEY is missing. "
        "Add GEMINI_API_KEY=your_key to your .env file."
    )


# ============================================================
# 3. LOAD EMBEDDING MODEL
# ============================================================

print("Loading embedding model...")

embedding_model = SentenceTransformer(
    "sentence-transformers/all-MiniLM-L6-v2"
)

print("Embedding model loaded.")


# ============================================================
# 4. CONNECT TO CHROMADB
# ============================================================

chroma_client = chromadb.PersistentClient(
    path="./chroma_db"
)

collection = chroma_client.get_or_create_collection(
    name="study_material"
)


# ============================================================
# 5. CONNECT TO GEMINI
# ============================================================

gemini_client = genai.Client(
    api_key=GEMINI_API_KEY
)


# ============================================================
# 6. SEARCH DOCUMENTS
# ============================================================

def search_documents(question, number_of_results=3):

    question_embedding = embedding_model.encode(
        [question]
    ).tolist()

    results = collection.query(
        query_embeddings=question_embedding,
        n_results=number_of_results
    )

    return results


# ============================================================
# 7. BUILD CONTEXT
# ============================================================

def build_context(results):

    documents = results["documents"][0]
    metadatas = results["metadatas"][0]

    context = ""
    sources = []

    for i, document in enumerate(documents):

        page = metadatas[i]["page"]

        context += f"""
[Source {i + 1} | Page {page}]
{document}
"""

        sources.append({
            "source": i + 1,
            "page": page,
            "text": document
        })

    return context, sources


# ============================================================
# 8. REMOVE DUPLICATE SOURCE PAGES
# ============================================================

def remove_duplicate_sources(sources):

    unique_sources = []
    seen_pages = set()

    for source in sources:

        page = source["page"]

        if page not in seen_pages:

            unique_sources.append(source)
            seen_pages.add(page)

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

    max_retries = 5

    for attempt in range(max_retries):

        try:

            print(
                f"\nGenerating answer "
                f"(attempt {attempt + 1}/{max_retries})..."
            )

            response = gemini_client.models.generate_content(
                model="gemini-3.8-flash",
                contents=prompt
            )

            return response.text

        except ClientError as error:

            error_text = str(error)

            if (
                "429" in error_text
                or "RESOURCE_EXHAUSTED" in error_text
            ):

                print(
                    "\nGemini API quota has been exhausted."
                )

                return (
                    "Gemini API quota has been exhausted. "
                    "Please try again after the quota resets."
                )

            raise

        except ServerError:

            print(
                "\nGemini temporarily unavailable (503)."
            )

            if attempt == max_retries - 1:

                return (
                    "Gemini is temporarily unavailable right now. "
                    "Please try again later."
                )

            wait_and_retry(attempt)

    return "Unable to generate an answer."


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

    max_retries = 5

    for attempt in range(max_retries):

        try:

            print(
                f"\nGenerating summary "
                f"(attempt {attempt + 1}/{max_retries})..."
            )

            response = gemini_client.models.generate_content(
                model="gemini-3.8-flash",
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=StudySummary
                )
            )

            if getattr(response, "parsed", None) is not None:
                return response.parsed

            return StudySummary.model_validate_json(
                response.text
            )

        except ClientError as error:

            error_text = str(error)

            if (
                "429" in error_text
                or "RESOURCE_EXHAUSTED" in error_text
            ):

                print(
                    "\nGemini API quota has been exhausted."
                )

                return None

            raise

        except ServerError:

            print(
                "\nGemini temporarily unavailable (503)."
            )

            if attempt == max_retries - 1:
                return None

            wait_and_retry(attempt)

    return None


# ============================================================
# 12. SUMMARIZE A TOPIC
# ============================================================

def summarize_topic(topic):

    results = search_documents(
        topic,
        number_of_results=8
    )

    context, retrieved_sources = build_context(
        results
    )

    sources = remove_duplicate_sources(
        retrieved_sources
    )

    summary = generate_summary(
        context
    )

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

    max_retries = 5

    for attempt in range(max_retries):

        try:

            print(
                f"\nGenerating MCQs "
                f"(attempt {attempt + 1}/{max_retries})..."
            )

            response = gemini_client.models.generate_content(
                model="gemini-3.8-flash",
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=MCQSet
                )
            )

            if getattr(response, "parsed", None) is not None:
                return response.parsed

            return MCQSet.model_validate_json(
                response.text
            )

        except ClientError as error:

            error_text = str(error)

            if (
                "429" in error_text
                or "RESOURCE_EXHAUSTED" in error_text
            ):

                print(
                    "\nGemini API quota has been exhausted."
                )

                return None

            raise

        except ServerError:

            print(
                "\nGemini temporarily unavailable (503)."
            )

            if attempt == max_retries - 1:
                return None

            wait_and_retry(attempt)

    return None


# ============================================================
# 14. GENERATE MCQ QUIZ
# ============================================================

def generate_mcq_quiz(
    topic,
    number_of_questions=5
):

    results = search_documents(
        topic,
        number_of_results=8
    )

    context, retrieved_sources = build_context(
        results
    )

    sources = remove_duplicate_sources(
        retrieved_sources
    )

    mcqs = generate_mcqs(
        context,
        number_of_questions
    )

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

    max_retries = 5

    for attempt in range(max_retries):

        try:

            print(
                f"\nGenerating flashcards "
                f"(attempt {attempt + 1}/{max_retries})..."
            )

            response = gemini_client.models.generate_content(
                model="gemini-3.8-flash",
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=FlashcardSet
                )
            )

            if getattr(response, "parsed", None) is not None:
                return response.parsed

            return FlashcardSet.model_validate_json(
                response.text
            )

        except ClientError as error:

            error_text = str(error)

            if (
                "429" in error_text
                or "RESOURCE_EXHAUSTED" in error_text
            ):

                print(
                    "\nGemini API quota has been exhausted."
                )

                return None

            raise

        except ServerError:

            print(
                "\nGemini temporarily unavailable (503)."
            )

            if attempt == max_retries - 1:
                return None

            wait_and_retry(attempt)

    return None


# ============================================================
# 16. GENERATE FLASHCARD SET
# ============================================================

def generate_flashcard_set(
    topic,
    number_of_flashcards=8
):

    results = search_documents(
        topic,
        number_of_results=8
    )

    context, retrieved_sources = build_context(
        results
    )

    sources = remove_duplicate_sources(
        retrieved_sources
    )

    flashcards = generate_flashcards(
        context,
        number_of_flashcards
    )

    return {
        "topic": topic,
        "flashcards": flashcards,
        "sources": sources
    }


# ============================================================
# 17. MAIN STUDYMATE RAG FUNCTION
# ============================================================

def ask_studymate(question, history):

    results = search_documents(
        question,
        number_of_results=3
    )

    context, retrieved_sources = build_context(
        results
    )

    sources = remove_duplicate_sources(
        retrieved_sources
    )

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