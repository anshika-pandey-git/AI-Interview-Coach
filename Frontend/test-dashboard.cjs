const { chromium } = require("playwright");
const assert = require("node:assert/strict");

const API = "http://127.0.0.1:8000";
const APP = "http://localhost:4173";

const email = `dashboard_${Date.now()}@example.com`;
const password = "DashboardTest123!";

let token;

async function request(path, method = "GET", body) {
    const response = await fetch(`${API}${path}`, {
        method,
        headers: {
            "Content-Type": "application/json",
            ...(token ? {
                Authorization: `Bearer ${token}`
            } : {})
        },
        ...(body ? {
            body: JSON.stringify(body)
        } : {}),
        signal: AbortSignal.timeout(90000)
    });

    const data = await response.json();

    assert(
        response.ok,
        `${path}: ${JSON.stringify(data)}`
    );

    return data;
}

async function main() {

    await request("/auth/register", "POST", {
        name: "Dashboard Test",
        email,
        password
    });

    const login = await request("/auth/login", "POST", {
        email,
        password
    });

    token = login.access_token;

    assert(token);

    console.log("PASS: Test account authenticated");

    const created = await request("/interviews/", "POST", {
        title: "Dashboard Performance Test",
        topic: "Python",
        difficulty: "easy",
        adaptive: false,
        questions: [
            {
                question: "What is Python?"
            },
            {
                question: "What is a Python list?"
            }
        ]
    });

    const id = created.interview_id ||
               created._id ||
               created.id ||
               created.interview?._id;

    assert(id, "Interview ID missing");

    console.log("PASS: Test interview created");

    const answers = [
        "Python is a high-level interpreted programming language with dynamic typing.",
        "A Python list is an ordered mutable collection that supports indexing and slicing."
    ];

    for (let i = 0; i < answers.length; i++) {

        await request(
            `/interviews/${id}/answer`,
            "POST",
            {
                question_index: i,
                answer: answers[i]
            }
        );

        await request(
            `/interviews/${id}/evaluate/${i}`,
            "POST"
        );

        console.log(`PASS: Question ${i + 1} evaluated`);
    }

    await request(`/interviews/${id}/result`, "POST");
    await request(`/interviews/${id}/complete`, "POST");

    console.log("PASS: Interview completed");

    const analytics = await request("/interviews/analytics");

    assert.equal(analytics.total_interviews, 1);
    assert.equal(analytics.completed_interviews, 1);

    console.log("PASS: Analytics counts correct");
    console.log("Analytics:", JSON.stringify(analytics));

    const browser = await chromium.launch({
        headless: true
    });

    try {

        const page = await browser.newPage({
            viewport: {
                width: 1440,
                height: 1000
            }
        });

        const errors = [];

        page.on("pageerror", error => {
            errors.push(error.message);
        });

        await page.addInitScript(value => {
            localStorage.setItem("access_token", value);
        }, token);

        await page.goto(`${APP}/dashboard`);

        await page.getByText(
            "Dashboard Performance Test",
            { exact: false }
        ).first().waitFor({
            state: "visible",
            timeout: 30000
        });

        console.log("PASS: Completed interview displayed");

        await page.locator(".recharts-surface").first().waitFor({
            state: "visible",
            timeout: 15000
        });

        const chartCount = await page.locator(
            ".recharts-surface"
        ).count();

        assert(chartCount >= 2, "Expected two charts");

        console.log("PASS: Performance and activity charts rendered");
        console.log("Chart count:", chartCount);

        await page.screenshot({
            path: "dashboard-populated-test.png",
            fullPage: true
        });

        await page.reload();

        await page.getByText(
            "Dashboard Performance Test",
            { exact: false }
        ).first().waitFor({
            state: "visible",
            timeout: 30000
        });

        await page.locator(".recharts-surface").first().waitFor({
            state: "visible",
            timeout: 15000
        });

        console.log("PASS: Dashboard data survives refresh");

        assert.deepEqual(errors, []);

        console.log("PASS: No browser runtime errors");

    } finally {
        await browser.close();
    }

    console.log("ALL 10 DASHBOARD TESTS PASSED");
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
