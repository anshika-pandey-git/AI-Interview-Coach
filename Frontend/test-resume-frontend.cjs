
const { chromium } = require("@playwright/test");
const assert = require("node:assert/strict");
const path = require("node:path");

const BASE_URL = "http://127.0.0.1:8000";
const FRONTEND_URL = "http://localhost:5173";

async function main() {
  const browser = await chromium.launch({
    headless: true
  });

  const context = await browser.newContext();
  const page = await context.newPage();

  let passed = 0;

  function pass(message) {
    passed++;
    console.log("PASS:", message);
  }

  try {
    const email = `resumetest${Date.now()}@example.com`;
    const password = "InterviewTest@123";

    const register = await context.request.post(
      `${BASE_URL}/auth/register`,
      {
        data: {
          name: "Resume Test User",
          email,
          password
        }
      }
    );

    assert.ok(register.ok(), await register.text());

    pass("Test account created");

    await page.goto(`${FRONTEND_URL}/login`);

    await page.locator('input[type="email"]').fill(email);

    await page.locator('input[type="password"]').fill(password);

    await page.getByRole("button", {
      name: /^sign in$/i
    }).click();

    await page.waitForURL("**/dashboard");

    pass("Frontend login");

    await page.goto(`${FRONTEND_URL}/resume`);

    await page.getByRole("heading", {
      name: "Resume-Based Interview",
      exact: true
    }).waitFor();

    pass("Resume page loaded");

    const fileInput = page.locator('input[type="file"]');

    await fileInput.setInputFiles({
      name: "invalid.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Invalid resume")
    });

    await page.getByRole("alert").waitFor();

    assert.match(
      await page.getByRole("alert").innerText(),
      /please select a pdf/i
    );

    pass("Invalid file rejected");

    await fileInput.setInputFiles(
      path.resolve(__dirname, "../backend/sample_resume.pdf")
    );

    await page.getByText("Extraction successful", {
      exact: false
    }).waitFor({ timeout: 30000 });

    pass("PDF uploaded successfully");

    const resumeText = await page.locator(
      "#resume-text"
    ).inputValue();

    assert.ok(resumeText.includes("Python"));
    assert.ok(resumeText.includes("FastAPI"));

    pass("Resume text extracted");

    const skills = await page.locator(
      ".resume-skill-list"
    ).innerText();

    for (const skill of [
      "Python",
      "React",
      "FastAPI",
      "MongoDB",
      "C++"
    ]) {
      assert.ok(
        skills.includes(skill),
        `Missing skill: ${skill}`
      );
    }

    pass("Technical skills detected");

    await page.getByRole("button", {
      name: "Remove resume",
      exact: true
    }).click();

    assert.equal(
      await page.locator("#resume-text").inputValue(),
      ""
    );

    pass("Resume removal");

    await page.locator("#resume-text").fill(
      "Computer Science student skilled in Python, React, FastAPI, MongoDB and C++. Developed an AI Interview Coach."
    );

    pass("Manual resume input");

    await page.locator("#resume-topic").selectOption("Python");

    await page.getByRole("button", {
      name: "medium",
      exact: true
    }).click();

    await page.getByRole("button", {
      name: "5",
      exact: true
    }).click();

    pass("Interview configuration");

    await page.getByRole("button", {
      name: "Start Personalized Interview"
    }).click();

    await page.waitForURL(
      /\/interview\/[^/]+$/,
      { timeout: 90000 }
    );

    await page.locator(".iv-question-text").waitFor({
      timeout: 30000
    });

    pass("Personalized interview generated and opened");

    await page.reload();

    await page.locator(".iv-question-text").waitFor({
      timeout: 30000
    });

    pass("Resume interview refresh recovery");

    console.log("\n================================");
    console.log(`ALL ${passed} RESUME FRONTEND CHECKS PASSED`);
    console.log("================================");

  } catch (error) {

    console.error("\nTEST FAILED:", error);

    await page.screenshot({
      path: "resume-test-error.png",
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
