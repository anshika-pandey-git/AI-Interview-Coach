const { chromium } = require("@playwright/test");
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

        await page.addInitScript(() => {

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

                emitError(error) {
                    this.onerror?.({ error });
                    this.onend?.();
                }
            }

            window.SpeechRecognition = MockSpeechRecognition;
            window.webkitSpeechRecognition = MockSpeechRecognition;
        });

        const email = `voice_${Date.now()}@example.com`;
        const password = "VoiceTest123!";

        const registration = await context.request.post(
            `${BACKEND}/auth/register`,
            {
                data: {
                    name: "Voice Test User",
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

        const loginData = await login.json();
        const token = loginData.access_token;

        assert.ok(token);
        pass("Authentication successful");

        const headers = {
            Authorization: `Bearer ${token}`
        };

        const generated = await context.request.post(
            `${BACKEND}/interviews/generate`,
            {
                headers,
                timeout: 120000,
                data: {
                    title: "Automated Voice Test",
                    topic: "Python",
                    difficulty: "easy",
                    number_of_questions: 3,
                    adaptive: false
                }
            }
        );

        assert.ok(generated.ok());

        const data = await generated.json();

        const id =
            data.interview_id ||
            data._id ||
            data.id ||
            data.interview?._id;

        assert.ok(id);
        pass("Test interview created");

        await page.goto(FRONTEND);

        await page.evaluate(token => {
            localStorage.setItem("access_token", token);
        }, token);

        await page.goto(`${FRONTEND}/interview/${id}`);

        const answer = page.locator("#interview-answer");

        await answer.waitFor({
            state: "visible",
            timeout: 30000
        });

        pass("Interview interface loaded");

        const mic = page.locator("button").filter({
            has: page.locator(
                "svg.lucide-mic, svg.lucide-mic-off"
            )
        }).first();

        await mic.waitFor({
            state: "visible"
        });

        pass("Microphone button available");

        await mic.click();

        await page.waitForFunction(
            () => window.voiceTest.starts > 0
        );

        pass("Speech recognition started");

        await page.evaluate(() => {
            window.voiceTest.instance.emitTranscript(
                "Python is a high-level programming language."
            );
        });

        await page.waitForFunction(() =>
            document.querySelector("#interview-answer")
                ?.value.includes("high-level programming")
        );

        pass("Speech converted into answer text");

        await mic.click();

        await page.waitForFunction(() =>
            window.voiceTest.stops +
            window.voiceTest.aborts > 0
        );

        pass("Speech recognition stopped");

        await answer.fill(
            "Python supports object-oriented programming."
        );

        assert.equal(
            await answer.inputValue(),
            "Python supports object-oriented programming."
        );

        pass("Transcribed answer can be edited");

        await mic.click();

        await page.waitForFunction(
            () => window.voiceTest.starts >= 2
        );

        await page.evaluate(() => {
            window.voiceTest.instance.emitTranscript(
                "It also supports multiple programming paradigms."
            );
        });

        await page.waitForFunction(() =>
            document.querySelector("#interview-answer")
                ?.value.includes("multiple programming paradigms")
        );

        const combined = await answer.inputValue();

        assert.ok(
            combined.includes("object-oriented programming")
        );

        pass("Existing answer preserved after new transcription");

        await page.evaluate(() => {
            window.voiceTest.instance.emitError("not-allowed");
        });

        await page.waitForTimeout(500);

        assert.equal(await answer.inputValue(), combined);

        pass("Answer preserved after microphone permission error");

        const previousStarts = await page.evaluate(
            () => window.voiceTest.starts
        );

        await mic.click();

        await page.waitForFunction(
            previous => window.voiceTest.starts > previous,
            previousStarts
        );

        pass("Microphone can restart after error");

        await mic.click();

        const submit = page.getByRole("button", {
            name: /submit.*answer|evaluate.*answer|submit.*evaluate/i
        }).first();

        await submit.click();

        await page.getByRole("heading", {
            name: /answer feedback/i
        }).waitFor({
            timeout: 120000
        });

        pass("Voice answer submitted and evaluated");

        const saved = await context.request.get(
            `${BACKEND}/interviews/${id}`,
            { headers }
        );

        assert.ok(saved.ok());

        const record = await saved.json();
        const interview = record.interview || record;

        assert.ok(interview.questions[0].answer);
        assert.ok(interview.questions[0].evaluation);

        assert.ok(
            interview.questions[0].answer.includes(
                "multiple programming paradigms"
            )
        );

        pass("Voice-generated answer and evaluation saved");

        console.log("\n================================");
        console.log(`ALL ${passed} AUTOMATED VOICE TESTS PASSED`);
        console.log("================================");

    } catch (error) {

        await page.screenshot({
            path: "voice-test-error.png",
            fullPage: true
        }).catch(() => {});

        throw error;

    } finally {
        await browser.close();
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
