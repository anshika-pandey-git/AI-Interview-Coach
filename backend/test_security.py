import httpx
import uuid

BASE = "http://127.0.0.1:8000"
client = httpx.Client(timeout=120)
passed = 0

def check(condition, message):
    global passed
    assert condition, f"FAILED: {message}"
    passed += 1
    print(f"PASS: {message}")

def create_user():
    email = f"security_{uuid.uuid4().hex}@example.com"
    password = "SecurityTest123!"

    response = client.post(
        f"{BASE}/auth/register",
        json={
            "name": "Security Test User",
            "email": email,
            "password": password
        }
    )

    assert response.is_success

    response = client.post(
        f"{BASE}/auth/login",
        json={
            "email": email,
            "password": password
        }
    )

    assert response.is_success

    token = response.json()["access_token"]

    return {"Authorization": f"Bearer {token}"}

try:

    user_a = create_user()
    user_b = create_user()

    check(True, "Two independent users authenticated")

    response = client.get(f"{BASE}/interviews/")
    check(response.status_code == 401,
          "Unauthenticated access blocked")

    response = client.get(
        f"{BASE}/interviews/",
        headers={"Authorization": "Bearer invalid-token"}
    )

    check(response.status_code == 401,
          "Invalid JWT rejected")

    response = client.post(
        f"{BASE}/interviews/",
        headers=user_a,
        json={
            "title": "Security Test Interview",
            "topic": "Python",
            "difficulty": "easy",
            "adaptive": False,
            "questions": [
                {"question": "What is Python?"},
                {"question": "What is a list?"},
                {"question": "What is a tuple?"}
            ]
        }
    )

    check(response.is_success,
          "Authenticated interview creation")

    data = response.json()

    interview_id = (
        data.get("interview_id")
        or data.get("_id")
        or data.get("id")
        or data.get("interview", {}).get("_id")
    )

    assert interview_id, "Interview ID missing"

    url = f"{BASE}/interviews/{interview_id}"

    response = client.get(url, headers=user_a)
    check(response.status_code == 200,
          "Owner can access interview")

    response = client.get(url, headers=user_b)
    check(response.status_code == 404,
          "Cross-user interview reading blocked")

    response = client.put(
        url,
        headers=user_b,
        json={"title": "Unauthorized modification"}
    )

    check(response.status_code == 404,
          "Cross-user modification blocked")

    response = client.delete(url, headers=user_b)
    check(response.status_code == 404,
          "Cross-user deletion blocked")

    response = client.post(
        f"{url}/answer",
        headers=user_b,
        json={
            "question_index": 0,
            "answer": "Unauthorized answer"
        }
    )

    check(response.status_code == 404,
          "Cross-user answer submission blocked")

    response = client.post(
        f"{url}/evaluate/0",
        headers=user_b
    )

    check(response.status_code == 404,
          "Cross-user evaluation blocked")

    response = client.post(
        f"{url}/result",
        headers=user_b
    )

    check(response.status_code == 404,
          "Cross-user result generation blocked")

    response = client.post(
        f"{url}/complete",
        headers=user_b
    )

    check(response.status_code == 404,
          "Cross-user completion blocked")

    response = client.get(
        f"{BASE}/interviews/invalid-id",
        headers=user_a
    )

    check(response.status_code == 400,
          "Malformed interview ID rejected")

    response = client.post(
        f"{url}/answer",
        headers=user_a,
        json={
            "question_index": -1,
            "answer": "Test"
        }
    )

    check(response.status_code == 422,
          "Negative question index rejected")

    response = client.post(
        f"{url}/answer",
        headers=user_a,
        json={
            "question_index": 0,
            "answer": ""
        }
    )

    check(response.status_code == 422,
          "Empty answer rejected")

    response = client.post(
        f"{url}/answer",
        headers=user_a,
        json={
            "question_index": 0,
            "answer": "x" * 20001
        }
    )

    check(response.status_code == 422,
          "Oversized answer rejected")

    response = client.post(
        f"{BASE}/interviews/generate",
        headers=user_a,
        json={
            "title": "Invalid interview",
            "topic": "Python",
            "difficulty": "impossible",
            "number_of_questions": 3
        }
    )

    check(response.status_code == 422,
          "Invalid difficulty rejected")

    response = client.post(
        f"{BASE}/interviews/generate",
        headers=user_a,
        json={
            "title": "Invalid interview",
            "topic": "Python",
            "difficulty": "easy",
            "number_of_questions": 100
        }
    )

    check(response.status_code == 422,
          "Excessive question count rejected")

    response = client.get(
        f"{BASE}/interviews/history",
        headers=user_b
    )

    check(response.status_code == 200,
          "Independent user history accessible")

    check(interview_id not in response.text,
          "Other user's interview excluded from history")

    response = client.get(url, headers=user_a)

    check(response.status_code == 200,
          "Interview remains intact after unauthorized requests")

    record = response.json()
    record = record.get("interview", record)

    check(record["title"] == "Security Test Interview",
          "Unauthorized modification did not change data")

    response = client.delete(url, headers=user_a)

    check(response.is_success,
          "Owner can delete own interview")

    response = client.get(url, headers=user_a)

    check(response.status_code == 404,
          "Deleted interview no longer accessible")

    print("\n================================")
    print(f"ALL {passed} SECURITY CHECKS PASSED")
    print("================================")

finally:
    client.close()
