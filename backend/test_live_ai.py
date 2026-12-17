
import httpx
import uuid
import json

BASE_URL = "http://127.0.0.1:8000"
passed = 0


def check(condition, message):
    global passed

    if not condition:
        raise AssertionError(message)

    passed += 1
    print(f"PASS: {message}", flush=True)


with httpx.Client(timeout=120.0) as client:

    def request(method, endpoint, data=None):
        response = client.request(
            method,
            BASE_URL + endpoint,
            json=data
        )

        response.raise_for_status()
        return response.json()

    # 1. CREATE TEST ACCOUNT

    email = f"liveai{uuid.uuid4().hex[:12]}@example.com"
    password = "InterviewTest@123"

    request("POST", "/auth/register", {
        "name": "Live AI Test User",
        "email": email,
        "password": password
    })

    check(True, "Test account registered")

    # 2. AUTHENTICATION

    login = request("POST", "/auth/login", {
        "email": email,
        "password": password
    })

    token = login["access_token"]

    client.headers.update({
        "Authorization": f"Bearer {token}"
    })

    check(bool(token), "Authentication successful")

    # 3. GENERATE AI INTERVIEW

    print("\nGenerating live AI interview...", flush=True)

    interview = request(
        "POST",
        "/interviews/generate",
        {
            "title": "Live AI Adaptive Interview Test",
            "topic": "Python",
            "difficulty": "medium",
            "number_of_questions": 3,
            "adaptive": True
        }
    )

    interview_id = interview["interview_id"]

    check(bool(interview_id), "Interview created")

    def get_interview():
        response = request(
            "GET",
            f"/interviews/{interview_id}"
        )

        return response.get("interview", response)

    record = get_interview()

    questions = record["questions"]

    check(len(questions) == 3, "Three questions generated")

    check(
        len({q["question"] for q in questions}) == 3,
        "All questions are unique"
    )

    print(
        "Question source:",
        record.get("question_source"),
        flush=True
    )

    print("\nInitial questions:")

    for q in questions:
        print(q["difficulty"], "-", q["question"])

    # 4. LIVE EVALUATION AND ADAPTIVE DIFFICULTY

    for index in range(3):

        record = get_interview()
        question = record["questions"][index]

        print(f"\nEvaluating question {index + 1}...")
        print("Question:", question["question"])
        print("Difficulty:", question["difficulty"])

        request(
            "POST",
            f"/interviews/{interview_id}/answer",
            {
                "question_index": index,
                "answer": "I do not know the answer."
            }
        )

        evaluation_response = request(
            "POST",
            f"/interviews/{interview_id}/evaluate/{index}"
        )

        updated = get_interview()

        evaluation = updated["questions"][index]["evaluation"]

        print(json.dumps(evaluation, indent=2))

        check(
            evaluation.get("evaluation_mode") == "gemini",
            f"Question {index + 1}: Live Gemini evaluation"
        )

        check(
            0 <= evaluation["score"] <= 10,
            f"Question {index + 1}: Valid score"
        )

        check(
            bool(evaluation.get("model_answer")),
            f"Question {index + 1}: Model answer generated"
        )

        if index < 2:

            next_question = updated["questions"][index + 1]

            print(
                "Adaptive update:",
                evaluation_response.get("adaptive_update")
            )

            print(
                "Next difficulty:",
                next_question["difficulty"]
            )

            if evaluation["score"] < 5:

                check(
                    next_question["difficulty"] == "easy",
                    "Low score reduces or maintains easy difficulty"
                )

    # 5. GENERATE PERFORMANCE REPORT

    print("\nGenerating performance report...", flush=True)

    request(
        "POST",
        f"/interviews/{interview_id}/result"
    )

    record = get_interview()
    result = record["result"]

    check(
        result.get("evaluated_questions") == 3,
        "All questions evaluated"
    )

    check(
        result.get("ai_average_score") is not None,
        "Live AI average score calculated"
    )

    check(
        bool(result.get("learning_roadmap")),
        "Personalized learning roadmap generated"
    )

    print(json.dumps(result, indent=2))

    # 6. COMPLETE INTERVIEW

    request(
        "POST",
        f"/interviews/{interview_id}/complete"
    )

    record = get_interview()

    check(
        record["status"] == "completed",
        "Interview completed successfully"
    )

    print("\n================================")
    print(f"ALL {passed} LIVE AI CHECKS PASSED")
    print("================================")
