import time
from threading import Event
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import patch
from app.core import ai

release = Event()
started = [Event(), Event()]

def slow_worker(prompt):
    started[int(prompt)].set()
    release.wait(timeout=15)
    return {"success": True}

with patch.object(ai, "USE_MOCK_AI", False), \
     patch.object(ai, "GEMINI_API_KEY", "test-key"), \
     patch.object(ai, "AI_DEADLINE_SECONDS", 2), \
     patch.object(ai, "_request_ai_worker", slow_worker):

    with ThreadPoolExecutor(max_workers=2) as pool:
        try:
            first = pool.submit(ai.request_ai, "0")
            second = pool.submit(ai.request_ai, "1")

            assert started[0].wait(5)
            assert started[1].wait(5)

            print("PASS: Two AI workers started")

            start = time.monotonic()
            result = ai.request_ai("Third request")
            elapsed = time.monotonic() - start

            assert result is None
            assert elapsed < 1

            print("PASS: Worker saturation handled")
            print("PASS: Immediate fallback for additional request")
            print("Fallback time:", round(elapsed, 3), "seconds")

            assert first.result(timeout=5) is None
            assert second.result(timeout=5) is None

            print("PASS: Both slow requests respected deadline")

        finally:
            release.set()

    deadline = time.monotonic() + 5

    while time.monotonic() < deadline:
        if ai._ai_slots.acquire(blocking=False):
            if ai._ai_slots.acquire(blocking=False):
                ai._ai_slots.release()
                ai._ai_slots.release()
                break
            ai._ai_slots.release()
        time.sleep(0.05)
    else:
        raise AssertionError("Workers did not release their slots")

    print("PASS: Worker resources released")

    with patch.object(
        ai,
        "_request_ai_worker",
        return_value={"success": True}
    ):
        result = ai.request_ai("Recovery test")
        assert result == {"success": True}

    print("PASS: AI engine recovered successfully")

print("ALL 6 WORKER SATURATION TESTS PASSED")
