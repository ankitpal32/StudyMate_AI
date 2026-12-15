import json
import os
import uuid
from datetime import datetime


# ============================================================
# PERFORMANCE FILE
# ============================================================

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PERFORMANCE_FILE = os.path.join(BASE_DIR, "storage", "performance.json")


# ============================================================
# LOAD PERFORMANCE
# ============================================================

def load_performance():

    if not os.path.exists(PERFORMANCE_FILE):
        return []

    try:

        with open(
            PERFORMANCE_FILE,
            "r",
            encoding="utf-8"
        ) as file:

            return json.load(file)

    except (json.JSONDecodeError, OSError):

        return []


# ============================================================
# SAVE PERFORMANCE
# ============================================================

def save_performance(
    topic,
    quiz_result,
    document_id=None
):

    performance_data = load_performance()

    record = {
        "quiz_id": f"quiz_{uuid.uuid4().hex[:12]}",
        "document_id": document_id,
        "topic": topic,
        "total_questions": quiz_result["total_questions"],
        "correct_answers": quiz_result["correct_answers"],
        "wrong_answers": quiz_result["wrong_answers"],
        "score": quiz_result["score"],
        "date": datetime.now().strftime(
            "%Y-%m-%d %H:%M:%S"
        )
    }

    performance_data.append(record)

    with open(
        PERFORMANCE_FILE,
        "w",
        encoding="utf-8"
    ) as file:

        json.dump(
            performance_data,
            file,
            indent=4
        )

    return record


# ============================================================
# GET ALL PERFORMANCE
# ============================================================

def get_all_performance():

    return load_performance()


# ============================================================
# PRINT PERFORMANCE
# ============================================================
def print_performance():

    records = load_performance()

    print("\n==============================")
    print("StudyMate AI - Performance")
    print("==============================")

    if not records:
        print("\nNo quiz attempts found.")
        return

    for index, record in enumerate(records, start=1):

        print(f"\nAttempt {index}")

        print(
            f"Topic: {record.get('topic', 'Unknown')}"
        )

        print(
            f"Score: {record.get('score', 0)}%"
        )

        print(
            f"Correct: "
            f"{record.get('correct_answers', 0)}"
        )

        print(
            f"Wrong: "
            f"{record.get('wrong_answers', 0)}"
        )

        print(
            f"Date: "
            f"{record.get('date', 'Unknown')}"
        )

# ============================================================
# TEST
# ============================================================

if __name__ == "__main__":

    test_result = {
        "total_questions": 5,
        "correct_answers": 4,
        "wrong_answers": 1,
        "score": 80.0
    }

    saved = save_performance(
        "PHP Variables",
        test_result
    )

    print("\nSaved Performance:")

    print(saved)

    print_performance()