import json
import os


# ============================================================
# 1. PERFORMANCE FILE
# ============================================================

PERFORMANCE_FILE = "performance.json"


# ============================================================
# 2. LOAD PERFORMANCE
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

            data = json.load(file)

            if not isinstance(data, list):
                return []

            return data

    except (
        json.JSONDecodeError,
        OSError
    ):

        return []


# ============================================================
# 3. CALCULATE TOPIC PERFORMANCE
# ============================================================

def calculate_topic_performance(records):

    topic_scores = {}

    for record in records:

        topic = record.get(
            "topic",
            "Unknown"
        )

        score = record.get(
            "score",
            0
        )

        try:
            score = float(score)
        except (TypeError, ValueError):
            score = 0

        if topic not in topic_scores:
            topic_scores[topic] = []

        topic_scores[topic].append(
            score
        )

    topic_performance = []

    for topic, scores in topic_scores.items():

        average_score = (
            sum(scores) / len(scores)
        )

        topic_performance.append({
            "topic": topic,
            "attempts": len(scores),
            "average_score": round(
                average_score,
                2
            )
        })

    return topic_performance


# ============================================================
# 4. CLASSIFY TOPICS
# ============================================================

def classify_topic(score):

    if score >= 80:
        return "Strong"

    elif score >= 60:
        return "Developing"

    else:
        return "Needs Practice"


# ============================================================
# 5. DETECT WEAK TOPICS
# ============================================================

def detect_weak_topics(
    topic_performance,
    threshold=60
):

    weak_topics = []

    for item in topic_performance:

        if item["average_score"] < threshold:

            weak_topics.append({
                "topic": item["topic"],
                "average_score": item["average_score"],
                "attempts": item["attempts"],
                "status": "Needs Practice"
            })

    return weak_topics


# ============================================================
# 6. COMPLETE ANALYSIS
# ============================================================

def analyze_performance():

    records = load_performance()

    if not records:

        return {
            "topics": [],
            "weak_topics": [],
            "strong_topics": [],
            "developing_topics": []
        }

    topic_performance = calculate_topic_performance(
        records
    )

    weak_topics = []
    strong_topics = []
    developing_topics = []

    for item in topic_performance:

        status = classify_topic(
            item["average_score"]
        )

        item["status"] = status

        if status == "Needs Practice":

            weak_topics.append(item)

        elif status == "Strong":

            strong_topics.append(item)

        else:

            developing_topics.append(item)

    return {
        "topics": topic_performance,
        "weak_topics": weak_topics,
        "strong_topics": strong_topics,
        "developing_topics": developing_topics
    }


# ============================================================
# 7. PRINT ANALYSIS
# ============================================================

def print_analysis():

    result = analyze_performance()

    print("\n==============================")
    print("StudyMate AI - Topic Analysis")
    print("==============================")

    if not result["topics"]:

        print(
            "\nNo quiz performance data found."
        )

        return

    print("\nAll Topics:")

    for topic in result["topics"]:

        print(
            f"- {topic['topic']}: "
            f"{topic['average_score']}% "
            f"({topic['status']})"
        )

    print("\nStrong Topics:")

    if result["strong_topics"]:

        for topic in result["strong_topics"]:

            print(
                f"- {topic['topic']} "
                f"({topic['average_score']}%)"
            )

    else:

        print("- None")

    print("\nDeveloping Topics:")

    if result["developing_topics"]:

        for topic in result["developing_topics"]:

            print(
                f"- {topic['topic']} "
                f"({topic['average_score']}%)"
            )

    else:

        print("- None")

    print("\nNeeds Practice:")

    if result["weak_topics"]:

        for topic in result["weak_topics"]:

            print(
                f"- {topic['topic']} "
                f"({topic['average_score']}%)"
            )

    else:

        print("- None")


# ============================================================
# 8. TEST
# ============================================================

if __name__ == "__main__":

    print_analysis()