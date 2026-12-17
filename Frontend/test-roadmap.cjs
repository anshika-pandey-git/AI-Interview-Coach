
const { chromium } = require("@playwright/test");
const assert = require("node:assert/strict");

const BASE_URL = "http://127.0.0.1:8000";
const FRONTEND_URL = "http://localhost:5173";

async function main() {

  const browser = await chromium.launch({
    headless: true
  });

  const context = await browser.newContext();

  const page = await context.newPage();

  let passed = 0;
  let token = "";

  function pass(message) {
    passed++;
    console.log("PASS:", message);
  }

  async function api(method, endpoint, data) {

    const response = await context.request.fetch(
      `${BASE_URL}${endpoint}`,
      {
        method,
        headers: token
          ? { Authorization: `Bearer ${token}` }
          : {},
        ...(data !== undefined ? { data } : {}),
        timeout: 90000
      }
    );

    const text = await response.text();

    assert.ok(
      response.ok(),
      `${method} ${endpoint}: ${text}`
    );

    return text ? JSON.parse(text) : {};
  }

  try {

    // TEST ACCOUNT

    const email = `roadmaptest${Date.now()}@example.com`;
    const password = "InterviewTest@123";

    await api("POST", "/auth/register", {
      name: "Roadmap Test User",
      email,
      password
    });

    pass("Test account created");

    const login = await api("POST", "/auth/login", {
      email,
      password
    });

    token = login.access_token;

    assert.ok(token);

    pass("Backend authentication");

    // FRONTEND LOGIN

    await page.goto(`${FRONTEND_URL}/login`);

    await page.locator('input[type="email"]').fill(email);

    await page.locator('input[type="password"]').fill(password);

    await page.getByRole("button", {
      name: /^sign in$/i
    }).click();

    await page.waitForURL("**/dashboard");

    pass("Frontend login");

    // EMPTY ROADMAP STATE

    await page.goto(`${FRONTEND_URL}/roadmap`);

    await page.getByRole("heading", {
      name: "No learning roadmap available yet"
    }).waitFor();

    pass("Empty roadmap state");

    // CREATE COMPLETED INTERVIEW

    const interview = await api(
      "POST",
      "/interviews/generate",
      {
        title: "Roadmap Python Test",
        topic: "Python",
        difficulty: "medium",
        number_of_questions: 3,
        adaptive: false
      }
    );

    const id = interview.interview_id;

    assert.ok(id);

    pass("Interview generated");

    // SUBMIT AND EVALUATE ANSWERS

    for (let i = 0; i < 3; i++) {

      await api(
        "POST",
        `/interviews/${id}/answer`,
        {
          question_index: i,
          answer: "Python is a programming language."
        }
      );

      await api(
        "POST",
        `/interviews/${id}/evaluate/${i}`
      );
    }

    pass("Interview answers evaluated");

    // GENERATE RESULT

    await api(
      "POST",
      `/interviews/${id}/result`
    );

    await api(
      "POST",
      `/interviews/${id}/complete`
    );

    const saved = await api(
      "GET",
      `/interviews/${id}`
    );

    const record = saved.interview || saved;

    assert.ok(
      Array.isArray(record.result?.learning_roadmap)
    );

    assert.ok(
      record.result.learning_roadmap.length > 0
    );

    pass("Backend learning roadmap generated");

    // OPEN ROADMAP PAGE

    await page.goto(`${FRONTEND_URL}/roadmap`);

    await page.getByRole("heading", {
      name: "Your Learning Roadmap",
      exact: true
    }).waitFor();

    await page.getByRole("heading", {
      name: "Your Day-Wise Study Plan"
    }).waitFor();

    pass("Learning roadmap displayed");

    // VERIFY STUDY TASKS

    const tasks = page.locator(".roadmap-task");

    const taskCount = await tasks.count();

    assert.equal(
      taskCount,
      record.result.learning_roadmap.length
    );

    pass("Day-wise study tasks displayed");

    // VERIFY INITIAL PROGRESS

    const progress = page.getByRole("progressbar", {
      name: "Learning progress"
    });

    assert.equal(
      await progress.getAttribute("aria-valuenow"),
      "0"
    );

    pass("Initial progress is zero");

    // COMPLETE FIRST TASK

    await page.getByRole("button", {
      name: "Mark task 1 complete",
      exact: true
    }).click();

    const expectedProgress = String(
      Math.round(100 / taskCount)
    );

    assert.equal(
      await progress.getAttribute("aria-valuenow"),
      expectedProgress
    );

    pass("Task completion updates progress");

    // VERIFY REFRESH RECOVERY

    await page.reload();

    await page.getByRole("heading", {
      name: "Your Day-Wise Study Plan"
    }).waitFor();

    assert.equal(
      await progress.getAttribute("aria-valuenow"),
      expectedProgress
    );

    pass("Progress recovered after browser refresh");

    // COMPLETE ALL TASKS

    for (let i = 0; i < taskCount; i++) {

      const button = page.getByRole("button", {
        name: `Mark task ${i + 1} complete`,
        exact: true
      });

      if (await button.count()) {
        await button.click();
      }
    }

    assert.equal(
      await progress.getAttribute("aria-valuenow"),
      "100"
    );

    pass("All tasks completed successfully");

    await page.getByText(
      "You have completed your learning plan!",
      { exact: true }
    ).waitFor();

    pass("Completion message displayed");

    // MARK TASK INCOMPLETE

    await page.getByRole("button", {
      name: "Mark task 1 incomplete",
      exact: true
    }).click();

    assert.equal(
      await progress.getAttribute("aria-valuenow"),
      String(
        Math.round(
          ((taskCount - 1) / taskCount) * 100
        )
      )
    );

    pass("Completed task can be marked incomplete");

    // RESET PROGRESS

    await page.getByRole("button", {
      name: "Reset Progress",
      exact: true
    }).click();

    assert.equal(
      await progress.getAttribute("aria-valuenow"),
      "0"
    );

    pass("Progress reset successfully");

    // VERIFY RESET PERSISTENCE

    await page.reload();

    await page.getByRole("heading", {
      name: "Your Day-Wise Study Plan"
    }).waitFor();

    assert.equal(
      await progress.getAttribute("aria-valuenow"),
      "0"
    );

    pass("Reset progress persists after refresh");

    console.log("\n================================");
    console.log(`ALL ${passed} ROADMAP CHECKS PASSED`);
    console.log("================================");

  } catch (error) {

    console.error("\nTEST FAILED:", error);

    await page.screenshot({
      path: "roadmap-test-error.png",
      fullPage: true
    });

    process.exitCode = 1;

  } finally {

    await browser.close();

  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
