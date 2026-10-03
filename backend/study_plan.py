import os
import time
from typing import List

import chromadb
from dotenv import load_dotenv
from sentence_transformers import SentenceTransformer

from google import genai
from google.genai import types
from google.genai.errors import ServerError, ClientError

from pydantic import BaseModel

from weak_topics import analyze_performance


# ============================================================
# 1. LOAD ENVIRONMENT
# ============================================================

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if not GEMINI_API_KEY:
    raise ValueError(
        "GEMINI_API_KEY is missing.\n"
        "Add GEMINI_API_KEY=your_key to your .env file."
    )


# ============================================================
# 2. CONFIGURATION
# ============================================================

MODEL_NAME = "gemini-3.8-flash"

DAYS = 7

RESULTS_PER_TOPIC = 4


# ============================================================
# 3. STUDY PLAN MODELS
# ============================================================

class StudyDay(BaseModel):
    day: int
    topic: str
    tasks: List[str]
    goal: str


class StudyPlan(BaseModel):
    title: str
    overview: str
    weak_topics: List[str]
    days: List[StudyDay]


# ============================================================
# 4. GEMINI CLIENT
# ============================================================

gemini_client = genai.Client(
    api_key=GEMINI_API_KEY
)


# ============================================================
# 5. LOAD EMBEDDING MODEL
# ============================================================

print("Loading embedding model...")

embedding_model = SentenceTransformer(
    "sentence-transformers/all-MiniLM-L6-v2"
)

print("Embedding model loaded.")


# ============================================================
# 6. CONNECT TO CHROMADB
# ============================================================

chroma_client = chromadb.PersistentClient(
    path="./chroma_db"
)

collection = chroma_client.get_or_create_collection(
    name="study_material"
)


# ============================================================
# 7. GET WEAK TOPICS
# ============================================================

def get_weak_topics():

    analysis = analyze_performance()

    weak_topics = analysis.get(
        "weak_topics",
        []
    )

    return weak_topics


# ============================================================
# 8. RETRIEVE STUDY MATERIAL
# ============================================================

def retrieve_study_material(
    weak_topics,
    results_per_topic=RESULTS_PER_TOPIC
):

    all_context = ""

    for item in weak_topics:

        topic = item["topic"]

        print(
            f"\nRetrieving material for: {topic}"
        )

        embedding = embedding_model.encode(
            [topic]
        ).tolist()

        try:

            results = collection.query(
                query_embeddings=embedding,
                n_results=results_per_topic
            )

        except Exception as error:

            print(
                f"\nCould not retrieve material "
                f"for {topic}: {error}"
            )

            continue

        documents = results.get(
            "documents",
            [[]]
        )[0]

        metadatas = results.get(
            "metadatas",
            [[]]
        )[0]

        if not documents:

            print(
                f"No study material found for {topic}."
            )

            continue

        all_context += (
            f"\n\n===== TOPIC: {topic} =====\n"
        )

        for i, document in enumerate(documents):

            page = "Unknown"

            if i < len(metadatas):

                page = metadatas[i].get(
                    "page",
                    "Unknown"
                )

            all_context += f"""
[Page {page}]
{document}
"""

    return all_context


# ============================================================
# 9. GENERATE STUDY PLAN WITH GEMINI
# ============================================================

def generate_study_plan(
    weak_topics,
    study_material,
    number_of_days=DAYS
):

    topic_names = [
        item["topic"]
        for item in weak_topics
    ]

    prompt = f"""
You are StudyMate AI, a personalized study planner.

Create a realistic {number_of_days}-day study plan.

Use ONLY:

1. The student's weak topics.
2. Their performance scores.
3. The retrieved study material.

Weak Topics:

{weak_topics}

Retrieved Study Material:

{study_material}

Rules:

- Focus primarily on weak topics.
- Start with the weakest topics.
- Do not invent topics.
- Do not add unsupported study content.
- Keep the plan realistic for a student.
- Include learning.
- Include revision.
- Include practice.
- Include MCQ practice.
- Include review of mistakes.
- Include a final revision or assessment.
- Each day must contain practical tasks.
- Return exactly {number_of_days} days.

The weak topic names are:

{topic_names}
"""

    try:

        print(
            "\nGenerating personalized study plan..."
        )

        response = gemini_client.models.generate_content(
            model=MODEL_NAME,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=StudyPlan
            )
        )

        # ----------------------------------------------------
        # Structured response
        # ----------------------------------------------------

        if getattr(
            response,
            "parsed",
            None
        ) is not None:

            return response.parsed

        # ----------------------------------------------------
        # Fallback JSON parsing
        # ----------------------------------------------------

        if response.text:

            return StudyPlan.model_validate_json(
                response.text
            )

        print(
            "\nGemini returned an empty response."
        )

        return None

    # ========================================================
    # QUOTA ERROR
    # ========================================================

    except ClientError as error:

        error_text = str(error)

        if (
            "429" in error_text
            or "RESOURCE_EXHAUSTED" in error_text
            or "quota" in error_text.lower()
        ):

            print(
                "\n======================================"
            )

            print(
                "Gemini API quota has been exhausted."
            )

            print(
                "======================================"
            )

            print(
                "\nYour RAG and ChromaDB are working."
            )

            print(
                "The failure happened while asking "
                "Gemini to create the study plan."
            )

            print(
                "\nDo NOT keep retrying right now."
            )

            print(
                "Your Gemini error contains the "
                "quota reset time."
            )

            return None

        print(
            f"\nGemini API error:\n{error}"
        )

        return None

    # ========================================================
    # TEMPORARY SERVER ERROR
    # ========================================================

    except ServerError as error:

        print(
            "\nGemini server temporarily unavailable."
        )

        print(
            f"Error: {error}"
        )

        print(
            "\nYou can try again later."
        )

        return None

    # ========================================================
    # OTHER ERROR
    # ========================================================

    except Exception as error:

        print(
            "\nUnexpected error while generating "
            "the study plan:"
        )

        print(error)

        return None


# ============================================================
# 10. CREATE PERSONALIZED PLAN
# ============================================================

def create_personalized_plan(
    number_of_days=DAYS
):

    # --------------------------------------------------------
    # Get weak topics
    # --------------------------------------------------------

    weak_topics = get_weak_topics()

    if not weak_topics:

        print(
            "\nNo weak topics found."
        )

        return None

    # --------------------------------------------------------
    # Display weak topics
    # --------------------------------------------------------

    print("\nWeak Topics:")

    for topic in weak_topics:

        print(
            f"- {topic['topic']}: "
            f"{topic['average_score']}%"
        )

    # --------------------------------------------------------
    # Retrieve PDF material
    # --------------------------------------------------------

    study_material = retrieve_study_material(
        weak_topics
    )

    if not study_material.strip():

        print(
            "\nNo study material was found "
            "for the weak topics."
        )

        return None

    # --------------------------------------------------------
    # Generate plan
    # --------------------------------------------------------

    plan = generate_study_plan(
        weak_topics,
        study_material,
        number_of_days
    )

    return plan


# ============================================================
# 11. PRINT STUDY PLAN
# ============================================================

def print_study_plan(plan):

    print("\n==============================")
    print("StudyMate AI - Study Plan")
    print("==============================")

    if plan is None:

        print(
            "\nNo study plan was generated."
        )

        return

    print(
        f"\nTitle:\n{plan.title}"
    )

    print(
        f"\nOverview:\n{plan.overview}"
    )

    print("\nWeak Topics:")

    for topic in plan.weak_topics:

        print(
            f"- {topic}"
        )

    for day in plan.days:

        print(
            "\n------------------------------"
        )

        print(
            f"Day {day.day}: "
            f"{day.topic}"
        )

        print("\nTasks:")

        for task in day.tasks:

            print(
                f"- {task}"
            )

        print(
            f"\nGoal:\n{day.goal}"
        )


# ============================================================
# 12. MAIN TEST
# ============================================================

if __name__ == "__main__":

    print(
        "\n=============================="
    )

    print(
        "StudyMate AI - Personalized Plan"
    )

    print(
        "=============================="
    )

    plan = create_personalized_plan(
        number_of_days=7
    )

    print_study_plan(
        plan
    )