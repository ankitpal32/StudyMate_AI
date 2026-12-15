# quiz.py
try:
    from app.services.performance import save_performance
except ImportError:
    from performance import save_performance

def calculate_quiz_score(questions, answers):
    """
    questions = list of MCQ dictionaries
    answers = list containing student's selected answers
    """

    correct = 0

    for i, question in enumerate(questions):

        if answers[i] == question["correct_answer"]:
            correct += 1

    total = len(questions)

    wrong = total - correct

    percentage = (
        (correct / total) * 100
        if total > 0
        else 0
    )

    return {
        "total_questions": total,
        "correct_answers": correct,
        "wrong_answers": wrong,
        "score": round(percentage, 2)
    }


# ============================================================
# TEST
# ============================================================

if __name__ == "__main__":

    questions = [
        {
            "question": "Which symbol starts a PHP variable?",
            "correct_answer": "$"
        },
        {
            "question": "Is PHP loosely typed?",
            "correct_answer": "Yes"
        },
        {
            "question": "Which function is used to inspect variable type?",
            "correct_answer": "var_dump()"
        }
    ]

    student_answers = [
        "$",
        "Yes",
        "var_dump()"
    ]

    result = calculate_quiz_score(
        questions,
        student_answers
    )
    
    save_performance(
    "PHP Variables",
    result
)

    print("\n==============================")
    print("Quiz Result")
    print("==============================")

    print(
        f"Total Questions: "
        f"{result['total_questions']}"
    )

    print(
        f"Correct Answers: "
        f"{result['correct_answers']}"
    )

    print(
        f"Wrong Answers: "
        f"{result['wrong_answers']}"
    )

    print(
        f"Score: "
        f"{result['score']}%"
    )