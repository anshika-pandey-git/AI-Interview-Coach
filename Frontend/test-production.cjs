const { chromium } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
    const api = "http://127.0.0.1:8000";
    const frontend = "http://localhost:4173";

    const email = `production_${Date.now()}@example.com`;
    const password = "ProductionTest@123";

    const registration = await fetch(`${api}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name: "Production Test",
            email,
            password
        })
    });

    assert.ok(registration.ok);
    console.log("PASS: Test account created");

    const browser = await chromium.launch({ headless: true });

    try {
        const page = await browser.newPage({
            viewport: { width: 1440, height: 900 }
        });

        const errors = [];

        page.on("pageerror", error => {
            errors.push(error.message);
        });

        await page.goto(`${frontend}/login`);

        await page.locator('input[type="email"]').fill(email);
        await page.locator('input[type="password"]').fill(password);
        await page.locator('button[type="submit"]').click();

        await page.waitForURL("**/dashboard", {
            timeout: 30000
        });

        console.log("PASS: Production frontend login");

        const routes = [
            ["/dashboard", /welcome back/i],
            ["/interview", /interview/i],
            ["/resume", /resume/i],
            ["/history", /history/i],
            ["/roadmap", /roadmap/i]
        ];

        for (const [route, heading] of routes) {
            await page.goto(frontend + route);

            await page.getByRole("heading", {
                name: heading
            }).first().waitFor({
                state: "visible",
                timeout: 30000
            });

            assert.equal(
                new URL(page.url()).pathname,
                route
            );

            console.log(`PASS: Production ${route} page`);
        }

        await page.goto(`${frontend}/dashboard`);
        await page.reload();

        await page.getByRole("heading", {
            name: /welcome back/i
        }).first().waitFor({
            state: "visible",
            timeout: 30000
        });

        assert.equal(
            new URL(page.url()).pathname,
            "/dashboard"
        );

        console.log("PASS: Dashboard refresh recovery");

        assert.deepEqual(errors, []);
        console.log("PASS: No uncaught browser errors");

        console.log("================================");
        console.log("ALL 9 PRODUCTION CHECKS PASSED");
        console.log("================================");

    } finally {
        await browser.close();
    }

})().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
