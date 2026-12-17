import time
import uuid
import httpx

base = "http://127.0.0.1:8000"
email = f"deadline_{uuid.uuid4().hex[:10]}@example.com"
password = "DeadlineTest123!"

with httpx.Client(timeout=45) as client:

    registration = client.post(
        f"{base}/auth/register",
        json={
            "name": "Deadline Test",
            "email": email,
            "password": password
        }
    )
    registration.raise_for_status()
    print("PASS: Test account created")

    login = client.post(
        f"{base}/auth/login",
        json={
            "email": email,
            "password": password
        }
    )
    login.raise_for_status()

    headers = {
        "Authorization": f"Bearer {login.json()['access_token']}"
    }

    print("PASS: Authentication successful")
    print("Starting real interview generation...", flush=True)

    start = time.monotonic()

    response = client.post(
        f"{base}/interviews/generate",
        headers=headers,
        json={
            "title": "Deadline Reliability Test",
            "topic": "Python",
            "difficulty": "easy",
            "number_of_questions": 3,
            "adaptive": False
        }
    )

    elapsed = time.monotonic() - start

    response.raise_for_status()
    data = response.json()

    print("Status:", response.status_code)
    print("Time taken:", round(elapsed, 2), "seconds")
    print("Response:", data)

    assert elapsed < 30

    print("PASS: Interview generated within acceptable time")

    health = client.get(f"{base}/health")
    health.raise_for_status()

    print("PASS: Backend remains responsive")

print("ALL REAL-NETWORK RELIABILITY TESTS PASSED")
