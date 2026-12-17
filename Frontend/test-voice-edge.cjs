const { chromium, expect } = require("@playwright/test");
const assert = require("node:assert/strict");

const FRONTEND = "http://localhost:5173";
const BACKEND = "http://127.0.0.1:8000";

let passed = 0;

function pass(message) {
    passed++;
    console.log("PASS: " + message);
}

async function main() {
    const browser = await chromium.launch({
        headless: true
    });

    const context = await browser.newContext();
    const page = await context.newPage();

    try {
        const email = `voice_edge_${Date.now()}@example.com`;
        const password = "VoiceEdgeTest123!";

        const registration = await context.request.post(
            `${BACKEND}/auth/register`,
            {
                data: {
                    name: "Voice Edge Test",
                    email,
                    password
                }
            }
        );

        assert.ok(registration.ok());
        pass("Test account registered");

        const login = await context.request.post(
            `${BACKEND}/auth/login`,
            {
                data: { email, password }
            }
        );

        assert.ok(login.ok());

        const { access_token: token } = await login.json();

        assert.ok(token);
        pass("Authentication successful");

        const headers = {
            Authorization: `Bearer ${token}`
        };

        const created = await context.request.post(
            `${BACKEND}/interviews/`,
            {
                headers,
                data: {
                    title: "Voice Edge Case Test",
                    topic: "Python",
                    difficulty: "easy",
                    adaptive: false,
                    questions: [
                        { question: "What is Python?" },
                        { question: "What is a list?" },
                        { question: "What is a tuple?" }
                    ]
                }
            }
        );

        assert.ok(created.ok());

        const data = await created.json();

        const id =
            data.interview_id ||
            data._id ||
            data.id ||
            data.interview?._id;

        assert.ok(id);
        pass("Test interview created");

        // TEST GROUP 1: Unsupported browser

        await page.addInitScript(() => {
            window.SpeechRecognition = undefined;
            window.webkitSpeechRecognition = undefined;
        });

        await page.goto(FRONTEND);

        await page.evaluate(token => {
            localStorage.setItem("access_token", token);
        }, token);

        await page.goto(`${FRONTEND}/interview/${id}`);

        const answer = page.locator("#interview-answer");

        await answer.waitFor({
            timeout: 30000
        });

        await expect(
            page.getByText(
                /Voice input is unavailable in this browser/
            )
        ).toBeVisible();

        pass("Unsupported browser warning displayed");

        await expect(
            page.getByRole("button", {
                name: "Voice input",
                exact: true
            })
        ).toBeDisabled();

        pass("Microphone disabled in unsupported browser");

        await answer.fill("Typed answer without microphone.");

        assert.equal(
            await answer.inputValue(),
            "Typed answer without microphone."
        );

        pass("Typed answers work without speech recognition");

        // TEST GROUP 2: Question switching

        const supportedContext = await browser.newContext();

        await supportedContext.addInitScript(() => {
            window.voiceTest = {
                instance: null,
                starts: 0,
                stops: 0,
                aborts: 0
            };

            class MockSpeechRecognition {
                constructor() {
                    window.voiceTest.instance = this;
                }

                start() {
                    window.voiceTest.starts++;
                    this.onstart?.();
                }

                stop() {
                    window.voiceTest.stops++;
                    this.onend?.();
                }

                abort() {
                    window.voiceTest.aborts++;
                    this.onend?.();
                }

                emitTranscript(text) {
                    const result = [{ transcript: text }];
                    result.isFinal = true;

                    this.onresult?.({
                        resultIndex: 0,
                        results: [result]
                    });
                }
            }

            window.SpeechRecognition = MockSpeechRecognition;
            window.webkitSpeechRecognition = MockSpeechRecognition;
        });

        const supportedPage = await supportedContext.newPage();

        await supportedPage.goto(FRONTEND);

        await supportedPage.evaluate(token => {
            localStorage.setItem("access_token", token);
        }, token);

        await supportedPage.goto(
            `${FRONTEND}/interview/${id}`
        );

        const supportedAnswer =
            supportedPage.locator("#interview-answer");

        await supportedAnswer.waitFor({
            timeout: 30000
        });

        const mic = supportedPage.locator("button").filter({
            has: supportedPage.locator(
                "svg.lucide-mic, svg.lucide-mic-off"
            )
        }).first();

        await mic.click();

        await supportedPage.waitForFunction(
            () => window.voiceTest.starts === 1
        );

        pass("Recording started on first question");

        await supportedPage.evaluate(() => {
            window.voiceTest.instance.emitTranscript(
                "Python is a programming language."
            );
        });

        await expect(supportedAnswer).toHaveValue(
            /Python is a programming language/
        );

        const firstAnswer =
            await supportedAnswer.inputValue();

        pass("First question transcription captured");

        await supportedPage.getByRole("button", {
            name: /next question/i
        }).click();

        await supportedPage.waitForFunction(
            () => window.voiceTest.aborts >= 1
        );

        pass("Recording aborted when switching questions");

        await expect(
            supportedPage.locator(".iv-question-badge")
        ).toHaveText(/QUESTION 2/i);

        await expect(supportedAnswer).toHaveValue("");

        pass("Second question has an independent answer");

        await expect(mic).toHaveText(/Voice input/i);

        pass("Microphone returns to idle state");

        await mic.click();

        await supportedPage.waitForFunction(
            () => window.voiceTest.starts === 2
        );

        pass("Recording restarted on second question");

        await supportedPage.evaluate(() => {
            window.voiceTest.instance.emitTranscript(
                "A list is a mutable collection."
            );
        });

        await expect(supportedAnswer).toHaveValue(
            /A list is a mutable collection/
        );

        const secondAnswer =
            await supportedAnswer.inputValue();

        pass("Second question transcription captured");

        await supportedPage.getByRole("button", {
            name: "Previous",
            exact: true
        }).click();

        await expect(supportedAnswer).toHaveValue(firstAnswer);

        pass("First question answer preserved");

        await supportedPage.getByRole("button", {
            name: /next question/i
        }).click();

        await expect(supportedAnswer).toHaveValue(secondAnswer);

        pass("Second question answer preserved");

        // TEST GROUP 3: Navigation cleanup

        await mic.click();

        await supportedPage.waitForFunction(
            () => window.voiceTest.starts === 3
        );

        const previousAborts = await supportedPage.evaluate(
            () => window.voiceTest.aborts
        );

        await supportedPage.getByRole("link", {
            name: "Dashboard",
            exact: true
        }).click();

        await supportedPage.waitForURL("**/dashboard");

        await supportedPage.waitForFunction(
            previous => window.voiceTest.aborts > previous,
            previousAborts
        );

        pass("Recording aborted when leaving interview page");

        await supportedContext.close();

        console.log("\n====================================");
        console.log(`ALL ${passed} VOICE EDGE-CASE TESTS PASSED`);
        console.log("====================================");

    } catch (error) {
        console.error(error);
        process.exitCode = 1;
    } finally {
        await browser.close();
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
