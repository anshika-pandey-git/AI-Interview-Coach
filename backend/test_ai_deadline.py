import time
from unittest.mock import patch
from app.core import ai

def slow_ai(prompt):
    time.sleep(5)
    return {"questions": ["Delayed response"]}

with patch.object(ai, "USE_MOCK_AI", False), \
     patch.object(ai, "GEMINI_API_KEY", "test-key"), \
     patch.object(ai, "AI_DEADLINE_SECONDS", 2), \
     patch.object(ai, "_request_ai_worker", slow_ai):

    start = time.monotonic()
    result = ai.request_ai("Test prompt")
    elapsed = time.monotonic() - start

    assert result is None
    assert elapsed < 3

    print("PASS: Slow AI request handled")
    print("PASS: Fallback triggered")
    print("Time taken:", round(elapsed, 2), "seconds")

print("ALL DEADLINE TESTS PASSED")
