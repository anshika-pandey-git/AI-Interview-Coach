
const { chromium } = require("@playwright/test");
const assert = require("node:assert/strict");

const FRONTEND = "http://localhost:5173";
const BACKEND = "http://127.0.0.1:8000";

async function run() {
  const browser = await chromium.launch({
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });

  const page = await context.newPage();

  const email = `frontendtest${Date.now()}@example.com`;
  const password = "InterviewTest@123";

  let passed = 0;

  function pass(message) {
    passed++;
    console.log(`PASS: ${message}`);
  }

  async function api(path, method = "GET", body, token) {
    const response = await context.request.fetch(
      `${BACKEND}${path}`,
      {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token
            ? { Authorization: `Bearer ${token}` }
            : {}),
        },
        ...(body ? { data: body } : {}),
      }
    );

    if (!response.ok()) {
      throw new Error(
        `${method} ${path}: ${response.status()} ${await response.text()}`
      );
    }

    return response.json();
  }

  try {
    // Prepare an isolated test account.

    await api("/auth/register", "POST", {
      name: "Frontend Test User",
      email,
      password,
    });

    const login = await api("/auth/login", "POST", {
      email,
      password,
    });

    const token = login.access_token;

    assert.ok(token);

    pass("Test account created");

    // Prepare an unfinished interview.

    const ongoing = await api(
      "/interviews/generate",
      "POST",
      {
        title: "Recovery Test Python",
        topic: "Python",
        difficulty: "medium",
        number_of_questions: 3,
        adaptive: false,
      },
      token
    );

    const savedAnswer =
      "This is a saved answer for recovery testing.";

    await api(
      `/interviews/${ongoing.interview_id}/answer`,
      "POST",
      {
        question_index: 0,
        answer: savedAnswer,
      },
      token
    );

    await api(
      `/interviews/${ongoing.interview_id}/evaluate/0`,
      "POST",
      undefined,
      token
    );

    // Prepare a completed interview.

    const completed = await api(
      "/interviews/generate",
      "POST",
      {
        title: "Completed React Test",
        topic: "React",
        difficulty: "medium",
        number_of_questions: 3,
        adaptive: false,
      },
      token
    );

    for (let i = 0; i < 3; i++) {
      await api(
        `/interviews/${completed.interview_id}/answer`,
        "POST",
        {
          question_index: i,
          answer:
            "React uses reusable components, state and props to build interactive user interfaces.",
        },
        token
      );

      await api(
        `/interviews/${completed.interview_id}/evaluate/${i}`,
        "POST",
        undefined,
        token
      );
    }

    await api(
      `/interviews/${completed.interview_id}/result`,
      "POST",
      undefined,
      token
    );

    await api(
      `/interviews/${completed.interview_id}/complete`,
      "POST",
      undefined,
      token
    );

    pass("Interview test data prepared");

    // Test login through the actual frontend.

    await page.goto(`${FRONTEND}/login`);

    await page.locator('input[type="email"]').fill(email);

    await page.locator('input[type="password"]').fill(password);

    await page.getByRole("button", {
      name: /^sign in$/i,
    }).click();

    await page.waitForURL("**/dashboard");

    pass("Frontend login");

    // Test interview history.

    await page.goto(`${FRONTEND}/history`);

    await page.getByRole("heading", {
      name: "Recovery Test Python",
      exact: true,
    }).waitFor();

    await page.getByRole("heading", {
      name: "Completed React Test",
      exact: true,
    }).waitFor();

    pass("History records displayed");

    // Test search.

    const search = page.getByRole("textbox", {
      name: "Search interviews",
    });

    await search.fill("Recovery Test Python");

    assert.equal(
      await page.locator(".history-card").count(),
      1
    );

    await search.clear();

    pass("Interview search");

    // Test status filters.

    const filter = page.getByLabel("Filter by status");

    await filter.selectOption("completed");

    assert.equal(
      await page.locator(".history-card").count(),
      1
    );

    await filter.selectOption("in_progress");

    assert.equal(
      await page.locator(".history-card").count(),
      1
    );

    await filter.selectOption("all");

    pass("Interview status filtering");

    // Test unfinished interview recovery.

    await page.getByRole("button", {
      name: "Resume Interview",
      exact: true,
    }).click();

    await page.waitForURL(
      `**/interview/${ongoing.interview_id}`
    );

    await page.locator(".iv-question-text").waitFor();

    pass("Resume unfinished interview");

    // Test saved answer and feedback recovery.

    await page.getByRole("button", {
      name: "Question 1",
      exact: true,
    }).click();

    assert.equal(
      await page.locator("#interview-answer").inputValue(),
      savedAnswer
    );

    await page.getByRole("heading", {
      name: "Answer feedback",
    }).waitFor();

    pass("Saved answer and evaluation recovered");

    // Test recovery after browser refresh.

    await page.reload();

    await page.locator(".iv-question-text").waitFor();

    await page.getByRole("button", {
      name: "Question 1",
      exact: true,
    }).click();

    assert.equal(
      await page.locator("#interview-answer").inputValue(),
      savedAnswer
    );

    pass("Browser refresh recovery");

    // Test completed report reopening.

    await page.goto(`${FRONTEND}/history`);

    await page.getByRole("button", {
      name: "View Report",
      exact: true,
    }).click();

    await page.waitForURL(
      `**/report/${completed.interview_id}`
    );

    await page.getByRole("heading", {
      name: "Performance report",
      exact: true,
    }).waitFor();

    pass("Completed report reopened");

    // Test report refresh.

    await page.reload();

    await page.getByRole("heading", {
      name: "Performance report",
      exact: true,
    }).waitFor();

    pass("Completed report refresh");

    console.log("\n================================");
    console.log(`ALL ${passed} CHECKS PASSED`);
    console.log("================================");

  } catch (error) {
    console.error("\nTEST FAILED:", error.message);

    await page.screenshot({
      path: "frontend-test-error.png",
      fullPage: true,
    }).catch(() => {});

    console.log(`Checks passed before failure: ${passed}`);

    process.exitCode = 1;

  } finally {
    await browser.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
