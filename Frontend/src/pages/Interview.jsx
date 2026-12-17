import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import {
  BrainCircuit,
  Settings2,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Clock,
  Mic,
  MicOff,
  CheckCircle2,
  Target,
  Trophy,
  FileText,
  LoaderCircle,
  BookOpen,
  BarChart3,
  AlertCircle,
  Code2,
  Layers,
  Database,
  Monitor,
} from "lucide-react";

import toast from "react-hot-toast";
import {
  interviewAPI,
  getErrorMessage,
} from "../services/api";

import "./Interview.css";

const topics = [
  "Software Engineering",
  "Python",
  "Data Structures and Algorithms",
  "DBMS",
  "JavaScript",
  "React",
  "FastAPI",
  "MongoDB",
];

const difficulties = [
  {
    value: "easy",
    label: "Beginner",
    description: "Fundamental concepts",
  },
  {
    value: "medium",
    label: "Intermediate",
    description: "Practical understanding",
  },
  {
    value: "hard",
    label: "Advanced",
    description: "Complex technical concepts",
  },
];

function formatTime(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remaining = seconds % 60;

  return [
    hours,
    minutes,
    remaining,
  ].map((value) => String(value).padStart(2, "0"))
    .join(":");
}

function formatScore(value) {
  return value === null || value === undefined
    ? "—"
    : `${Number(value).toFixed(1)}/10`;
}

function EvaluationMode({ mode }) {
  return (
    <span className={`iv-mode ${
      mode === "gemini" ? "iv-ai-mode" : ""
    }`}>
      {mode === "gemini"
        ? "Gemini AI evaluation"
        : mode === "offline_heuristic"
          ? "Offline practice estimate"
          : "Unverified or mixed evaluation"}
    </span>
  );
}

export default function Interview() {
  const { id } = useParams();
  const { pathname } = useLocation();
  return <InterviewWorkspace key={pathname} routeId={id} />;
}

function InterviewWorkspace({ routeId }) {
  const navigate = useNavigate();

  const [stage, setStage] = useState(routeId ? "recovering" : "setup");
  const [topic, setTopic] = useState("Python");
  const [difficulty, setDifficulty] = useState("medium");
  const [count, setCount] = useState(5);
  const [adaptive, setAdaptive] = useState(true);
  const [resumeText, setResumeText] = useState("");

  const [interviewId, setInterviewId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [questionSource, setQuestionSource] = useState("");
  const [detectedSkills, setDetectedSkills] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [drafts, setDrafts] = useState({});
  const [elapsed, setElapsed] = useState(0);
  const [startedAt, setStartedAt] = useState(null);

  const [busy, setBusy] = useState(false);
  const [busyMessage, setBusyMessage] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);
  const requestLock = useRef(false);

  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  useEffect(() => {
    if (!routeId) return;
    let cancelled = false;
    async function recover() {
      try {
        const response = await interviewAPI.getById(routeId);
        if (cancelled) return;
        const data = response.data.interview || response.data;
        if (!Array.isArray(data.questions) || !data.questions.length) {
          throw new Error("Saved interview questions are unavailable.");
        }
        setInterviewId(routeId);
        setQuestions(data.questions);
        setTopic(data.topic || data.title || "General");
        setDifficulty(data.difficulty || "medium");
        setCount(data.questions.length);
        setAdaptive(Boolean(data.adaptive));
        setQuestionSource(data.question_source || "");
        setDetectedSkills(Array.isArray(data.detected_skills) ? data.detected_skills : []);
        const first = data.questions.findIndex(q => q.evaluation == null);
        setCurrentIndex(first === -1 ? 0 : first);
        if (data.status === "completed") {
          if (!data.result) throw new Error("This completed interview has no saved report.");
          setResult(data.result);
          setStage("report");
        } else if (data.status === "in_progress") {
          setStartedAt(Date.now());
          setStage("live");
        } else {
          throw new Error("This interview has an unsupported status.");
        }
      } catch (err) {
        if (cancelled) return;
        setError(err.response || err.request ? getErrorMessage(err) : err.message);
        setStage("recovery-error");
      }
    }
    recover();
    return () => { cancelled = true; };
  }, [routeId]);

  const currentQuestion = questions[currentIndex];

  const answer =
    drafts[currentIndex] ??
    currentQuestion?.answer ??
    "";

  const evaluatedCount = questions.filter(
    (question) => question.evaluation != null
  ).length;

  const progress = questions.length
    ? Math.round(
        (evaluatedCount / questions.length) * 100
      )
    : 0;

  useEffect(() => {
    if (stage !== "live" || !startedAt) return;

    const timer = window.setInterval(() => {
      setElapsed(
        Math.floor((Date.now() - startedAt) / 1000)
      );
    }, 1000);

    return () => window.clearInterval(timer);
  }, [stage, startedAt]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  function startLoading(message) {
    if (requestLock.current) return false;

    requestLock.current = true;
    setBusy(true);
    setBusyMessage(message);
    setError("");

    return true;
  }

  function stopLoading() {
    requestLock.current = false;
    setBusy(false);
    setBusyMessage("");
  }

  function handleError(err) {
    const message = getErrorMessage(err);

    setError(message);
    toast.error(message);
  }

  function updateAnswer(value) {
    setDrafts((previous) => ({
      ...previous,
      [currentIndex]: value,
    }));
  }

  function stopVoice() {
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    setListening(false);
  }

  function changeQuestion(index) {
    if (busy) return;

    stopVoice();
    setError("");
    setCurrentIndex(index);
  }

  async function startInterview(event) {
    event.preventDefault();

    if (!startLoading("Preparing your interview...")) {
      return;
    }

    try {
      const response = await interviewAPI.generate({
        title: `${topic} Interview`,
        topic,
        difficulty,
        number_of_questions: count,
        adaptive,
        resume_text: resumeText.trim() || null,
      });

      const data = response.data;

      if (
        !data.interview_id ||
        !Array.isArray(data.questions) ||
        !data.questions.length
      ) {
        throw new Error("Invalid interview response.");
      }

      setInterviewId(data.interview_id);
      setQuestions(data.questions);
      setQuestionSource(data.question_source || "");
      setDetectedSkills(data.detected_skills || []);

      setCurrentIndex(0);
      setDrafts({});
      setResult(null);
      setElapsed(0);
      setStartedAt(Date.now());
      setStage("live");

      toast.success("Interview started!");
      navigate(`/interview/${data.interview_id}`, { replace: true });
    } catch (err) {
      handleError(err);
    } finally {
      stopLoading();
    }
  }

  async function refreshInterview() {
    const response =
      await interviewAPI.getById(interviewId);

    const data =
      response.data.interview || response.data;

    if (!Array.isArray(data.questions)) {
      throw new Error("Interview questions unavailable.");
    }

    setQuestions(data.questions);

    return data;
  }

  async function submitAndEvaluate() {
    if (!answer.trim()) {
      toast.error("Please enter your answer.");
      return;
    }

    if (currentQuestion?.evaluation) {
      return;
    }

    if (!startLoading("Saving and evaluating answer...")) {
      return;
    }

    stopVoice();

    try {
      await interviewAPI.submitAnswer(
        interviewId,
        {
          question_index: currentIndex,
          answer: answer.trim(),
        }
      );

      setBusyMessage("Evaluating your response...");

      await interviewAPI.evaluateAnswer(
        interviewId,
        currentIndex
      );

      await refreshInterview();

      setDrafts((previous) => {
        const updated = { ...previous };
        delete updated[currentIndex];
        return updated;
      });

      toast.success("Answer evaluated successfully!");
    } catch (err) {
      // Recover server state if an operation
      // succeeded before a later request failed.
      try {
        await refreshInterview();
      } catch {
        // Preserve the original error.
      }

      handleError(err);
    } finally {
      stopLoading();
    }
  }

  async function finishInterview() {
    if (evaluatedCount !== questions.length) {
      toast.error("Evaluate all answers before finishing.");
      return;
    }

    if (!startLoading("Generating performance report...")) {
      return;
    }

    stopVoice();

    try {
      const response =
        await interviewAPI.generateResult(interviewId);

      if (!response.data.result) {
        throw new Error("Performance report unavailable.");
      }

      setBusyMessage("Completing interview...");

      await interviewAPI.complete(interviewId);

      setResult(response.data.result);
      setStage("report");

      toast.success("Interview completed!");
      navigate(`/report/${interviewId}`, { replace: true });
    } catch (err) {
      // Check whether completion already succeeded.
      try {
        const saved = await refreshInterview();

        if (
          saved.status === "completed" &&
          saved.result
        ) {
          setResult(saved.result);
          setStage("report");
          navigate(`/report/${interviewId}`, { replace: true });
          return;
        }
      } catch {
        // Preserve the original error.
      }

      handleError(err);
    } finally {
      stopLoading();
    }
  }

  function toggleVoice() {
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }

    if (!SpeechRecognition) {
      toast.error(
        "Speech recognition is not supported in this browser."
      );
      return;
    }

    if (busy || currentQuestion?.evaluation) return;

    const recognition = new SpeechRecognition();

    recognition.lang = "en-IN";
    recognition.continuous = true;
    recognition.interimResults = false;

    const index = currentIndex;
    const existingAnswer = answer;

    recognition.onresult = (event) => {
      let transcript = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {
        if (event.results[i].isFinal) {
          transcript += event.results[i][0].transcript + " ";
        }
      }

      if (transcript.trim()) {
        setDrafts((previous) => ({
          ...previous,
          [index]: (
            (previous[index] ?? existingAnswer) +
            " " +
            transcript.trim()
          ).trim().slice(0, 20000),
        }));
      }
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognition.onerror = (event) => {
      setListening(false);

      if (event.error !== "aborted") {
        toast.error(
          `Voice input error: ${event.error}`
        );
      }
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
      toast.error("Unable to start microphone.");
    }
  }

  function resetInterview() {
    stopVoice();
    setStage("setup");
    setQuestions([]);
    setInterviewId(null);
    setCurrentIndex(0);
    setDrafts({});
    setResult(null);
    setError("");
    setElapsed(0);
    setStartedAt(null);
    navigate("/interview");
  }

  return (
    <div className="iv-page">

      {error && (
        <div className="iv-error">
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      {stage === "recovering" && (
        <section className="iv-panel">
          <h2><LoaderCircle className="iv-spinner" size={22} /> Loading saved interview...</h2>
        </section>
      )}
      {stage === "recovery-error" && (
        <section className="iv-panel">
          <h2>Unable to open saved interview</h2>
          <button className="iv-secondary" onClick={() => navigate("/history")}>
            <ArrowLeft size={18} /> Back to history
          </button>
        </section>
      )}

      {/* STAGE 1: INTERVIEW CONFIGURATION */}

      {stage === "setup" && (
        <>
          <div className="iv-heading">
            <span className="iv-eyebrow">
              <Sparkles size={16} />
              PERSONALIZED INTERVIEW PRACTICE
            </span>

            <h1>Start a new interview</h1>

            <p>
              Customize your interview experience
              and prepare for your next opportunity.
            </p>
          </div>

          <form
            className="iv-setup-grid"
            onSubmit={startInterview}
          >
            <section className="iv-panel">
              <h2>
                <Settings2 size={22} />
                Interview configuration
              </h2>

              <label className="iv-label">
                Interview topic
              </label>

              <select
                className="iv-input"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                disabled={busy}
              >
                {topics.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>

              <label className="iv-label">
                Difficulty level
              </label>

              <div className="iv-difficulty-grid">
                {difficulties.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    disabled={busy}
                    aria-pressed={difficulty === item.value}
                    className={`iv-option ${
                      difficulty === item.value
                        ? "iv-selected"
                        : ""
                    }`}
                    onClick={() =>
                      setDifficulty(item.value)
                    }
                  >
                    <strong>{item.label}</strong>
                    <small>{item.description}</small>
                  </button>
                ))}
              </div>

              <label className="iv-label">
                Number of questions
              </label>

              <div className="iv-count-grid">
                {[3, 5, 7, 10].map((number) => (
                  <button
                    type="button"
                    key={number}
                    disabled={busy}
                    aria-pressed={count === number}
                    className={`iv-option ${
                      count === number
                        ? "iv-selected"
                        : ""
                    }`}
                    onClick={() => setCount(number)}
                  >
                    {number}
                  </button>
                ))}
              </div>

              <label className="iv-adaptive">
                <BrainCircuit size={26} />

                <div>
                  <strong>Adaptive difficulty</strong>
                  <p>
                    Adjust question difficulty based
                    on performance when live AI is available.
                  </p>
                </div>

                <input
                  type="checkbox"
                  checked={adaptive}
                  disabled={busy}
                  onChange={(e) =>
                    setAdaptive(e.target.checked)
                  }
                />
              </label>

              <button
                className="iv-primary iv-full"
                type="submit"
                disabled={busy}
              >
                {busy ? (
                  <>
                    <LoaderCircle
                      className="iv-spinner"
                      size={20}
                    />
                    {busyMessage}
                  </>
                ) : (
                  <>
                    <Sparkles size={20} />
                    Start interview
                    <ArrowRight size={19} />
                  </>
                )}
              </button>
            </section>

            <div className="iv-side-column">
              <section className="iv-panel">
                <h2>
                  <FileText size={22} />
                  Resume-based practice
                </h2>

                <p className="iv-muted">
                  Optional: paste your resume text to
                  personalize questions around your
                  projects and technical skills.
                </p>

                <textarea
                  className="iv-input iv-resume"
                  value={resumeText}
                  disabled={busy}
                  maxLength={20000}
                  onChange={(e) =>
                    setResumeText(e.target.value)
                  }
                  placeholder="Paste your skills, projects, education and experience..."
                />

                <div className="iv-character-count">
                  {resumeText.length}/20000 characters
                </div>

                <p className="iv-muted">
                  Remove personal contact details
                  before submitting your resume.
                </p>
              </section>

              <section className="iv-panel">
                <h2>
                  <Target size={21} />
                  Session overview
                </h2>

                <div className="iv-overview-row">
                  <Code2 size={19} />
                  <span>Topic</span>
                  <strong>{topic}</strong>
                </div>

                <div className="iv-overview-row">
                  <Layers size={19} />
                  <span>Difficulty</span>
                  <strong>{difficulty}</strong>
                </div>

                <div className="iv-overview-row">
                  <Database size={19} />
                  <span>Questions</span>
                  <strong>{count}</strong>
                </div>

                <div className="iv-overview-row">
                  <Monitor size={19} />
                  <span>Format</span>
                  <strong>Text / Voice</strong>
                </div>
              </section>
            </div>
          </form>
        </>
      )}

      {/* STAGE 2: LIVE INTERVIEW */}

      {stage === "live" && currentQuestion && (
        <>
          <div className="iv-live-header">
            <div className="iv-heading">
              <span className="iv-eyebrow">
                <span className="iv-live-dot" />
                INTERVIEW IN PROGRESS
              </span>

              <h1>{topic} Interview</h1>

              <p>
                {difficulty} difficulty ·
                {" "}{questions.length} questions
              </p>
            </div>

            <div className="iv-timer">
              <Clock size={21} />
              <span title="Time since opening this session">{formatTime(elapsed)} · This visit</span>
            </div>
          </div>

          <section className="iv-panel iv-progress-panel">
            <div className="iv-progress-label">
              <span>Interview progress</span>

              <strong>
                {evaluatedCount}/{questions.length}
                {" "}evaluated · {progress}%
              </strong>
            </div>

            <div
              className="iv-progress-track"
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Interview progress"
            >
              <div style={{ width: `${progress}%` }} />
            </div>
          </section>

          <div className="iv-live-grid">
            <div className="iv-side-column">
              <section className="iv-panel">
                <div className="iv-question-header">
                  <span className="iv-question-badge">
                    QUESTION {currentIndex + 1}
                  </span>

                  <span className="iv-difficulty-badge">
                    {currentQuestion.difficulty || difficulty}
                  </span>
                </div>

                <h2 className="iv-question-text">
                  {currentQuestion.question}
                </h2>

                <label
                  className="iv-label"
                  htmlFor="interview-answer"
                >
                  Your answer
                </label>

                <textarea
                  id="interview-answer"
                  className="iv-input iv-answer"
                  value={answer}
                  maxLength={20000}
                  disabled={
                    busy ||
                    !!currentQuestion.evaluation
                  }
                  onChange={(e) =>
                    updateAnswer(e.target.value)
                  }
                  placeholder="Explain your understanding, provide examples and discuss relevant trade-offs..."
                />

                <div className="iv-character-count">
                  {answer.trim()
                    ? answer.trim().split(/\s+/).length
                    : 0} words · {answer.length}/20000 characters
                </div>

                {!currentQuestion.evaluation && (
                  <div className="iv-answer-actions">
                    <button
                      type="button"
                      className={`iv-secondary ${
                        listening ? "iv-recording" : ""
                      }`}
                      onClick={toggleVoice}
                      disabled={busy || !SpeechRecognition}
                    >
                      {listening
                        ? <MicOff size={19} />
                        : <Mic size={19} />}

                      {listening
                        ? "Stop recording"
                        : "Voice input"}
                    </button>

                    <button
                      className="iv-primary"
                      onClick={submitAndEvaluate}
                      disabled={busy || !answer.trim()}
                    >
                      {busy ? (
                        <>
                          <LoaderCircle
                            className="iv-spinner"
                            size={19}
                          />
                          {busyMessage}
                        </>
                      ) : (
                        <>
                          Submit & evaluate
                          <ArrowRight size={19} />
                        </>
                      )}
                    </button>
                  </div>
                )}

                {!SpeechRecognition && (
                  <p className="iv-muted">
                    Voice input is unavailable in this browser.
                    You can still type your answer.
                  </p>
                )}
              </section>

              {currentQuestion.evaluation && (
                <section className="iv-panel">
                  <div className="iv-feedback-heading">
                    <h2>
                      <CheckCircle2 size={23} />
                      Answer feedback
                    </h2>

                    <EvaluationMode
                      mode={
                        currentQuestion.evaluation
                          .evaluation_mode
                      }
                    />
                  </div>

                  <div className="iv-feedback-score">
                    {formatScore(
                      currentQuestion.evaluation.score
                    )}
                  </div>

                  <p className="iv-feedback-text">
                    {currentQuestion.evaluation.feedback}
                  </p>

                  <div className="iv-feedback-grid">
                    <div>
                      <h3 className="iv-green">
                        Strengths
                      </h3>

                      {(currentQuestion.evaluation.strengths || [])
                        .map((item, index) => (
                          <p key={index}>✓ {item}</p>
                        ))}
                    </div>

                    <div>
                      <h3 className="iv-orange">
                        Improvements
                      </h3>

                      {(currentQuestion.evaluation.improvements || [])
                        .map((item, index) => (
                          <p key={index}>• {item}</p>
                        ))}
                    </div>
                  </div>

                  {currentQuestion.evaluation.model_answer && (
                    <div className="iv-model-answer">
                      <h3>Suggested answer</h3>

                      <p>
                        {currentQuestion.evaluation.model_answer}
                      </p>
                    </div>
                  )}

                  {currentQuestion.evaluation.evaluation_mode !==
                    "gemini" && (
                    <p className="iv-notice">
                      This score is an offline practice
                      estimate, not verified technical accuracy.
                    </p>
                  )}
                </section>
              )}

              <div className="iv-navigation">
                <button
                  className="iv-secondary"
                  disabled={busy || currentIndex === 0}
                  onClick={() =>
                    changeQuestion(currentIndex - 1)
                  }
                >
                  <ArrowLeft size={18} />
                  Previous
                </button>

                {currentIndex < questions.length - 1 && (
                  <button
                    className="iv-primary"
                    disabled={busy}
                    onClick={() =>
                      changeQuestion(currentIndex + 1)
                    }
                  >
                    Next question
                    <ArrowRight size={18} />
                  </button>
                )}

                {currentIndex === questions.length - 1 && (
                  <button
                    className="iv-primary"
                    disabled={
                      busy ||
                      evaluatedCount !== questions.length
                    }
                    onClick={finishInterview}
                  >
                    Finish interview
                    <Trophy size={18} />
                  </button>
                )}
              </div>
            </div>

            <aside className="iv-side-column">
              <section className="iv-panel">
                <h2>Question navigator</h2>

                <div className="iv-question-grid">
                  {questions.map((question, index) => (
                    <button
                      key={index}
                      disabled={busy}
                      aria-label={`Question ${index + 1}`}
                      aria-current={
                        currentIndex === index
                          ? "step"
                          : undefined
                      }
                      className={`iv-question-number ${
                        question.evaluation
                          ? "iv-question-done"
                          : ""
                      } ${
                        currentIndex === index
                          ? "iv-question-active"
                          : ""
                      }`}
                      onClick={() => changeQuestion(index)}
                    >
                      {question.evaluation
                        ? <CheckCircle2 size={20} />
                        : index + 1}
                    </button>
                  ))}
                </div>

                <p className="iv-muted">
                  {evaluatedCount} completed,
                  {" "}{questions.length - evaluatedCount} remaining
                </p>

                <button
                  className="iv-primary iv-full"
                  disabled={
                    busy ||
                    evaluatedCount !== questions.length
                  }
                  onClick={finishInterview}
                >
                  <Trophy size={18} />
                  {busy ? busyMessage : "Finish interview"}
                </button>
              </section>

              {detectedSkills.length > 0 && (
                <section className="iv-panel">
                  <h2>
                    <FileText size={20} />
                    Detected skills
                  </h2>

                  <div className="iv-skills">
                    {detectedSkills.map((skill) => (
                      <span key={skill}>{skill}</span>
                    ))}
                  </div>
                </section>
              )}

              <section className="iv-panel">
                <h2>
                  <BrainCircuit size={22} />
                  Interview coach
                </h2>

                <div className="iv-tips">
                  <p>01. Explain the core concept.</p>
                  <p>02. Provide a practical example.</p>
                  <p>03. Discuss relevant trade-offs.</p>
                  <p>04. Keep your answer structured.</p>
                </div>

                <div className="iv-notice">
                  Question source: {
                    questionSource.replaceAll("_", " ") ||
                    "Unavailable"
                  }
                </div>
              </section>
            </aside>
          </div>
        </>
      )}

      {/* STAGE 3: PERFORMANCE REPORT */}

      {stage === "report" && result && (
        <>
          <section className="iv-report-hero">
            <div className="iv-trophy">
              <Trophy size={43} />
            </div>

            <span className="iv-eyebrow">
              INTERVIEW COMPLETED
            </span>

            <h1>Performance report</h1>

            <p>
              You have completed your {topic} interview.
              Review your feedback and keep improving.
            </p>

            <EvaluationMode
              mode={result.evaluation_mode}
            />
          </section>

          <section className="iv-report-stats">
            <div className="iv-panel">
              <BarChart3 size={25} />
              <p>AI average score</p>
              <h2>{formatScore(result.ai_average_score)}</h2>
            </div>

            <div className="iv-panel">
              <Target size={25} />
              <p>Offline practice score</p>
              <h2>
                {formatScore(
                  result.score_breakdown
                    ?.offline_heuristic?.average_score
                )}
              </h2>
            </div>

            <div className="iv-panel">
              <CheckCircle2 size={25} />
              <p>Questions evaluated</p>
              <h2>
                {result.evaluated_questions}/
                {result.total_questions}
              </h2>
            </div>

            <div className="iv-panel">
              <Clock size={25} />
              <p>Session duration</p>
              <h2>Not recorded</h2>
            </div>
          </section>

          {result.score_note && (
            <div className="iv-notice">
              {result.score_note}
            </div>
          )}

          <div className="iv-feedback-grid">
            <section className="iv-panel">
              <h2 className="iv-green">
                <CheckCircle2 size={22} />
                Your strengths
              </h2>

              {(result.strengths || []).map((item, index) => (
                <p className="iv-report-item" key={index}>
                  ✓ {item}
                </p>
              ))}
            </section>

            <section className="iv-panel">
              <h2 className="iv-orange">
                <Target size={22} />
                Improvement areas
              </h2>

              {(result.improvements || []).map((item, index) => (
                <p className="iv-report-item" key={index}>
                  • {item}
                </p>
              ))}
            </section>
          </div>

          <section className="iv-panel">
            <h2>
              <BookOpen size={23} />
              Personalized learning roadmap
            </h2>

            <div className="iv-roadmap">
              {(result.learning_roadmap || []).map(
                (item, index) => (
                  <div className="iv-roadmap-item" key={index}>
                    <div className="iv-day">
                      Day {item.day}
                    </div>

                    <div>
                      <h3>{item.focus}</h3>
                      <p>{item.activity}</p>

                      <span className="iv-duration">
                        <Clock size={15} />
                        {item.duration_minutes} minutes
                      </span>
                    </div>
                  </div>
                )
              )}

              {!result.learning_roadmap?.length && (
                <p className="iv-muted">
                  No learning recommendations available.
                </p>
              )}
            </div>
          </section>

          <section className="iv-panel">
            <h2>
              <FileText size={22} />
              Question-by-question review
            </h2>

            {questions.map((question, index) => (
              <details className="iv-review" key={index}>
                <summary>
                  <span>
                    Q{index + 1}. {question.question}
                  </span>

                  <strong>
                    {formatScore(question.evaluation?.score)}
                  </strong>
                </summary>

                <h3>Your answer</h3>
                <p>{question.answer}</p>

                <h3>Evaluation</h3>

                <EvaluationMode
                  mode={question.evaluation?.evaluation_mode}
                />

                <p>{question.evaluation?.feedback}</p>

                {question.evaluation?.model_answer && (
                  <>
                    <h3>Suggested answer</h3>
                    <p>{question.evaluation.model_answer}</p>
                  </>
                )}
              </details>
            ))}
          </section>

          <div className="iv-report-actions">
            <button
              className="iv-secondary"
              onClick={() => navigate("/dashboard")}
            >
              <ArrowLeft size={18} />
              Back to dashboard
            </button>

            <button
              className="iv-primary"
              onClick={resetInterview}
            >
              <Sparkles size={18} />
              Start another interview
            </button>
          </div>
        </>
      )}
    </div>
  );
}
