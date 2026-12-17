
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  Target,
  Clock,
  CheckCircle2,
  Circle,
  CalendarDays,
  TrendingUp,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  Loader2,
  GraduationCap
} from "lucide-react";

import { interviewAPI, getErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./Roadmap.css";

export default function Roadmap() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [interviews, setInterviews] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [result, setResult] = useState(null);
  const [completed, setCompleted] = useState([]);
  const [loading, setLoading] = useState(true);
  const [planLoading, setPlanLoading] = useState(false);
  const [error, setError] = useState("");

  const storageKey = `roadmap_progress_${user?.email}_${selectedId}`;

  // LOAD COMPLETED INTERVIEWS

  async function loadHistory() {
    setLoading(true);
    setError("");

    try {
      const response = await interviewAPI.getHistory();
      const data = response.data;

      const records = Array.isArray(data)
        ? data
        : Array.isArray(data.history)
        ? data.history
        : Array.isArray(data.interviews)
        ? data.interviews
        : data.interview_id
        ? [data]
        : [];

      const finished = records
        .filter(
          (item) =>
            item.status === "completed" &&
            item.interview_id
        )
        .sort(
          (a, b) =>
            (Date.parse(b.completed_at || b.created_at) || 0) -
            (Date.parse(a.completed_at || a.created_at) || 0)
        );

      setInterviews(finished);

      setSelectedId((previous) =>
        finished.some(
          (item) => item.interview_id === previous
        )
          ? previous
          : finished[0]?.interview_id || ""
      );

    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  // LOAD PERSONALIZED ROADMAP

  useEffect(() => {
    let cancelled = false;

    async function loadRoadmap() {
      setResult(null);
      setCompleted([]);
      setError("");

      if (!selectedId) {
        setPlanLoading(false);
        return;
      }

      setPlanLoading(true);

      try {
        const response = await interviewAPI.getById(selectedId);

        const interview =
          response.data.interview || response.data;

        if (cancelled) return;

        setResult(interview.result || null);

        try {
          const saved = JSON.parse(
            localStorage.getItem(storageKey) || "[]"
          );

          setCompleted(
            Array.isArray(saved) ? saved : []
          );
        } catch {
          setCompleted([]);
        }

      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (!cancelled) {
          setPlanLoading(false);
        }
      }
    }

    loadRoadmap();

    return () => {
      cancelled = true;
    };

  }, [selectedId, storageKey]);

  const roadmap = Array.isArray(result?.learning_roadmap)
    ? result.learning_roadmap
    : [];

  const improvements = Array.isArray(result?.improvements)
    ? result.improvements
    : [];

  const strengths = Array.isArray(result?.strengths)
    ? result.strengths
    : [];

  const totalMinutes = roadmap.reduce(
    (sum, task) =>
      sum + (Number(task.duration_minutes) || 0),
    0
  );

  const completedCount = roadmap.filter(
    (_, index) => completed.includes(index)
  ).length;

  const progress = roadmap.length
    ? Math.round((completedCount / roadmap.length) * 100)
    : 0;

  // UPDATE TASK PROGRESS

  function toggleTask(index) {
    const updated = completed.includes(index)
      ? completed.filter((item) => item !== index)
      : [...completed, index];

    setCompleted(updated);

    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify(updated)
      );
    } catch {
      setError(
        "Progress could not be saved on this device."
      );
    }
  }

  function resetProgress() {
    setCompleted([]);

    try {
      localStorage.removeItem(storageKey);
    } catch {
      setError("Unable to reset saved progress.");
    }
  }

  if (loading) {
    return (
      <div className="roadmap-loading">
        <Loader2 className="roadmap-spin" size={32} />
        <p>Loading your learning roadmap...</p>
      </div>
    );
  }

  return (
    <main className="roadmap-page">

      <header className="roadmap-header">
        <div>
          <span className="roadmap-tag">
            <GraduationCap size={17} />
            PERSONALIZED LEARNING
          </span>

          <h1>Your Learning Roadmap</h1>

          <p>
            Turn interview feedback into a structured
            preparation plan.
          </p>
        </div>

        <button
          className="roadmap-secondary"
          onClick={loadHistory}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </header>

      {error && (
        <div className="roadmap-error" role="alert">
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {interviews.length === 0 ? (

        <section className="roadmap-empty">
          <BookOpen size={52} />

          <h2>No learning roadmap available yet</h2>

          <p>
            Complete an interview to receive a personalized
            study plan based on your performance.
          </p>

          <button
            className="roadmap-primary"
            onClick={() => navigate("/interview")}
          >
            Start an Interview
            <ArrowRight size={18} />
          </button>
        </section>

      ) : (

        <>

          <section className="roadmap-selector">

            <label htmlFor="roadmap-interview">
              Select a completed interview
            </label>

            <select
              id="roadmap-interview"
              value={selectedId}
              onChange={(e) =>
                setSelectedId(e.target.value)
              }
            >
              {interviews.map((interview) => (
                <option
                  key={interview.interview_id}
                  value={interview.interview_id}
                >
                  {interview.title}
                </option>
              ))}
            </select>

          </section>

          {planLoading ? (

            <div className="roadmap-loading">
              <Loader2
                size={32}
                className="roadmap-spin"
              />
              <p>Loading your study plan...</p>
            </div>

          ) : roadmap.length === 0 ? (

            <section className="roadmap-empty">
              <BookOpen size={48} />

              <h2>No study tasks available</h2>

              <p>
                This interview does not contain a saved
                learning roadmap. Complete a new interview
                to generate one.
              </p>

              <button
                className="roadmap-primary"
                onClick={() => navigate("/interview")}
              >
                Start New Interview
              </button>
            </section>

          ) : (

            <>

              {/* STATISTICS */}

              <div className="roadmap-stats">

                <article className="roadmap-stat">
                  <CalendarDays size={23} />
                  <span>Study Tasks</span>
                  <strong>{roadmap.length}</strong>
                </article>

                <article className="roadmap-stat">
                  <Clock size={23} />
                  <span>Estimated Study Time</span>
                  <strong>{totalMinutes} min</strong>
                </article>

                <article className="roadmap-stat">
                  <CheckCircle2 size={23} />
                  <span>Tasks Completed</span>
                  <strong>
                    {completedCount}/{roadmap.length}
                  </strong>
                </article>

                <article className="roadmap-stat">
                  <TrendingUp size={23} />
                  <span>Overall Progress</span>
                  <strong>{progress}%</strong>
                </article>

              </div>

              {/* PROGRESS BAR */}

              <section className="roadmap-card">

                <div className="roadmap-progress-header">
                  <h2>Learning Progress</h2>

                  <button
                    className="roadmap-secondary"
                    onClick={resetProgress}
                  >
                    Reset Progress
                  </button>
                </div>

                <div
                  className="roadmap-progress-track"
                  role="progressbar"
                  aria-label="Learning progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress}
                >
                  <div
                    className="roadmap-progress-fill"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <p className="roadmap-muted">
                  {completedCount} of {roadmap.length} tasks
                  completed. Progress is saved on this browser.
                </p>

                {progress === 100 && (
                  <div className="roadmap-success">
                    <CheckCircle2 size={20} />
                    You have completed your learning plan!
                  </div>
                )}

              </section>

              {/* EVALUATION MODE */}

              {result?.evaluation_mode !== "gemini" && (
                <div className="roadmap-notice">
                  <AlertCircle size={20} />

                  <span>
                    This plan may include offline practice
                    feedback. Offline scores do not verify
                    technical correctness.
                  </span>
                </div>
              )}

              {/* STRENGTHS AND IMPROVEMENTS */}

              <div className="roadmap-feedback-grid">

                <section className="roadmap-card">

                  <h2>
                    <Target size={21} />
                    Areas to Improve
                  </h2>

                  {improvements.length ? (
                    improvements.map((item, index) => (
                      <div
                        className="roadmap-feedback"
                        key={index}
                      >
                        <AlertCircle size={17} />
                        <span>{item}</span>
                      </div>
                    ))
                  ) : (
                    <p className="roadmap-muted">
                      No specific improvements recorded.
                    </p>
                  )}

                </section>

                <section className="roadmap-card">

                  <h2>
                    <CheckCircle2 size={21} />
                    Your Strengths
                  </h2>

                  {strengths.length ? (
                    strengths.map((item, index) => (
                      <div
                        className="roadmap-feedback strength"
                        key={index}
                      >
                        <CheckCircle2 size={17} />
                        <span>{item}</span>
                      </div>
                    ))
                  ) : (
                    <p className="roadmap-muted">
                      No specific strengths recorded.
                    </p>
                  )}

                </section>

              </div>

              {/* DAY-WISE STUDY PLAN */}

              <section className="roadmap-card">

                <h2>
                  <BookOpen size={22} />
                  Your Day-Wise Study Plan
                </h2>

                <div className="roadmap-timeline">

                  {roadmap.map((task, index) => {

                    const done = completed.includes(index);

                    return (
                      <article
                        key={index}
                        className={`roadmap-task ${
                          done ? "done" : ""
                        }`}
                      >

                        <div className="roadmap-day">
                          Day {task.day || index + 1}
                        </div>

                        <div className="roadmap-task-content">

                          <h3>
                            {task.focus || "Practice interview skills"}
                          </h3>

                          <p>{task.activity}</p>

                          <span className="roadmap-duration">
                            <Clock size={15} />
                            {task.duration_minutes || 0} minutes
                          </span>

                        </div>

                        <button
                          className="roadmap-task-button"
                          aria-label={
                            `Mark task ${index + 1} ${
                              done ? "incomplete" : "complete"
                            }`
                          }
                          aria-pressed={done}
                          onClick={() => toggleTask(index)}
                        >
                          {done ? (
                            <CheckCircle2 size={25} />
                          ) : (
                            <Circle size={25} />
                          )}

                          {done ? "Completed" : "Mark Complete"}

                        </button>

                      </article>
                    );
                  })}

                </div>

              </section>

              <section className="roadmap-next">

                <div>
                  <h2>Ready to test your improvement?</h2>

                  <p>
                    Take another interview after completing
                    your learning activities.
                  </p>
                </div>

                <button
                  className="roadmap-primary"
                  onClick={() => navigate("/interview")}
                >
                  Start New Interview
                  <ArrowRight size={18} />
                </button>

              </section>

            </>

          )}

        </>

      )}

    </main>
  );
}
