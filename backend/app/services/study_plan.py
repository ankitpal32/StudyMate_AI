import logging
from typing import List

from pydantic import BaseModel

try:
    from app.services.weak_topics import analyze_performance
    from app.services.ai_providers import ai_manager, ProviderError
    from app.services.rag import (
        embedding_model,
        collection,
    )
except ImportError:
    from weak_topics import analyze_performance
    from ai_providers import ai_manager, ProviderError
    from rag import (
        embedding_model,
        collection,
    )

logger = logging.getLogger(__name__)


# ============================================================
# 1. CONFIGURATION
# ============================================================

DAYS = 7

RESULTS_PER_TOPIC = 4


# ============================================================
# 2. STUDY PLAN MODELS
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
# 7. GET WEAK TOPICS
# ============================================================

def get_weak_topics():

    analysis = analyze_performance()

    weak_topics = analysis.get("weak_topics", [])
    if not weak_topics:
        # Fall back to developing topics if no topic is strictly < 60%
        weak_topics = analysis.get("developing_topics", [])

    return weak_topics


# ============================================================
# 8. RETRIEVE STUDY MATERIAL
# ============================================================

def retrieve_study_material(
    weak_topics,
    results_per_topic=RESULTS_PER_TOPIC
):

    total_count = collection.count()
    if total_count == 0:
        return ""

    all_context = ""

    for item in weak_topics:

        topic = item["topic"]

        logger.info("Retrieving material for: %s", topic)

        embedding = embedding_model.encode(
            [topic]
        ).tolist()

        try:

            results = collection.query(
                query_embeddings=embedding,
                n_results=min(results_per_topic, total_count)
            )

        except Exception as error:

            logger.warning("Could not retrieve material for %s: %s", topic, error)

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
        logger.info("Generating personalized study plan via AI provider manager...")
        return ai_manager.generate_study_plan(prompt, schema_model=StudyPlan, has_document_context=True).data
    except ProviderError as err:
        logger.error("Study plan generation failed: %s", err.message)
        return None
    except Exception as error:
        logger.error("Unexpected error while generating the study plan: %s", error)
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