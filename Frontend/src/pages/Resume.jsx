
import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UploadCloud,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  ArrowRight,
  ShieldCheck,
  Brain
} from "lucide-react";
import { interviewAPI, getErrorMessage } from "../services/api";
import "./Resume.css";

const TOPICS = [
  "Software Engineering",
  "Python",
  "Data Structures",
  "DBMS",
  "JavaScript",
  "React",
  "FastAPI",
  "MongoDB"
];

const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export default function Resume() {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const requestLock = useRef(false);

  const [file, setFile] = useState(null);
  const [resumeText, setResumeText] = useState("");
  const [skills, setSkills] = useState([]);
  const [topic, setTopic] = useState("Software Engineering");
  const [difficulty, setDifficulty] = useState("medium");
  const [count, setCount] = useState(5);
  const [adaptive, setAdaptive] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  async function uploadResume(selectedFile) {
    if (!selectedFile || requestLock.current) return;

    setError("");

    if (!selectedFile.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a PDF file.");
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError("PDF size must not exceed 5 MB.");
      return;
    }

    requestLock.current = true;
    setUploading(true);
    setFile(null);
    setResumeText("");
    setSkills([]);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const token = localStorage.getItem("access_token");

      const response = await fetch(
        `${API_URL}/interviews/resume/extract`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`
          },
          body: formData,
          signal: AbortSignal.timeout(30000)
        }
      );

      if (response.status === 401) {
        localStorage.removeItem("access_token");
        window.location.replace("/login");
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Resume extraction failed."
        );
      }

      setFile(selectedFile);
      setResumeText(data.resume_text || "");
      setSkills(data.detected_skills || []);

    } catch (err) {
      setError(
        err.name === "TimeoutError"
          ? "Resume processing timed out. Please try again."
          : err.message || "Unable to process resume."
      );
    } finally {
      setUploading(false);
      requestLock.current = false;

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  function removeResume() {
    setFile(null);
    setResumeText("");
    setSkills([]);
    setError("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  async function startInterview() {
    if (requestLock.current) return;

    if (resumeText.trim().length < 30) {
      setError("Please provide at least 30 characters of resume text.");
      return;
    }

    requestLock.current = true;
    setGenerating(true);
    setError("");

    try {
      const response = await interviewAPI.generate({
        title: `${topic} Resume Interview`,
        topic,
        difficulty,
        number_of_questions: Number(count),
        adaptive,
        resume_text: resumeText.trim()
      });

      const id = response.data.interview_id;

      if (!id) {
        throw new Error("Interview ID was not returned.");
      }

      navigate(`/interview/${id}`);

    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setGenerating(false);
      requestLock.current = false;
    }
  }

  const busy = uploading || generating;

  return (
    <main className="resume-page">

      <header className="resume-header">
        <span className="resume-tag">
          <Sparkles size={15} /> PERSONALIZED PREPARATION
        </span>

        <h1>Resume-Based Interview</h1>

        <p>
          Turn your skills, projects and experience into
          personalized technical interview questions.
        </p>
      </header>

      {error && (
        <div className="resume-error" role="alert">
          <AlertCircle size={20} />
          <span>{error}</span>
          <button
            aria-label="Dismiss error"
            onClick={() => setError("")}
          >
            <X size={18} />
          </button>
        </div>
      )}

      <div className="resume-grid">

        <section className="resume-card">

          <h2>
            <FileText size={21} /> Your Resume
          </h2>

          <p className="resume-muted">
            Upload your PDF or paste your resume manually.
          </p>

          <input
            ref={inputRef}
            type="file"
            accept=".pdf,application/pdf"
            hidden
            disabled={busy}
            onChange={(e) =>
              uploadResume(e.target.files?.[0])
            }
          />

          {!file ? (
            <button
              type="button"
              disabled={busy}
              className={`resume-dropzone ${
                dragging ? "dragging" : ""
              }`}
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                if (!busy) setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);

                if (!busy) {
                  uploadResume(e.dataTransfer.files?.[0]);
                }
              }}
            >
              {uploading ? (
                <Loader2
                  size={40}
                  className="resume-spin"
                />
              ) : (
                <UploadCloud size={40} />
              )}

              <strong>
                {uploading
                  ? "Extracting your resume..."
                  : "Click to upload or drag and drop"}
              </strong>

              <span>PDF only · Maximum 5 MB · 20 pages</span>
            </button>
          ) : (
            <div className="resume-file">
              <CheckCircle2 size={24} />

              <div>
                <strong>{file.name}</strong>
                <small>
                  {(file.size / 1024).toFixed(1)} KB
                  · Extraction successful
                </small>
              </div>

              <button
                disabled={busy}
                aria-label="Remove resume"
                onClick={removeResume}
              >
                <X size={20} />
              </button>
            </div>
          )}

          <label htmlFor="resume-text">
            Resume text
          </label>

          <textarea
            id="resume-text"
            value={resumeText}
            disabled={busy}
            maxLength={20000}
            placeholder="Paste your education, technical skills, projects and experience here..."
            onChange={(e) => {
              setResumeText(e.target.value);
              setSkills([]);
            }}
          />

          <div className="resume-character-count">
            {resumeText.length.toLocaleString()} / 20,000 characters
          </div>

          {skills.length > 0 && (
            <div className="resume-skills">
              <h3>Detected Technical Skills</h3>

              <div className="resume-skill-list">
                {skills.map((skill) => (
                  <span key={skill}>
                    <CheckCircle2 size={14} />
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

        </section>

        <section className="resume-card resume-settings">

          <h2>
            <Brain size={21} /> Interview Configuration
          </h2>

          <p className="resume-muted">
            Customize your interview experience.
          </p>

          <label htmlFor="resume-topic">Interview topic</label>

          <select
            id="resume-topic"
            value={topic}
            disabled={busy}
            onChange={(e) => setTopic(e.target.value)}
          >
            {TOPICS.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <label>Difficulty level</label>

          <div className="resume-options">
            {["easy", "medium", "hard"].map((level) => (
              <button
                key={level}
                disabled={busy}
                aria-pressed={difficulty === level}
                className={
                  difficulty === level ? "selected" : ""
                }
                onClick={() => setDifficulty(level)}
              >
                {level}
              </button>
            ))}
          </div>

          <label>Number of questions</label>

          <div className="resume-options">
            {[3, 5, 7, 10].map((number) => (
              <button
                key={number}
                disabled={busy}
                aria-pressed={count === number}
                className={
                  count === number ? "selected" : ""
                }
                onClick={() => setCount(number)}
              >
                {number}
              </button>
            ))}
          </div>

          <label className="resume-adaptive">
            <div>
              <strong>Adaptive difficulty</strong>
              <small>
                Adjust questions based on verified AI evaluations.
              </small>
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
            className="resume-start"
            disabled={busy || resumeText.trim().length < 30}
            onClick={startInterview}
          >
            {generating ? (
              <>
                <Loader2 size={19} className="resume-spin" />
                Generating Interview...
              </>
            ) : (
              <>
                <Sparkles size={19} />
                Start Personalized Interview
                <ArrowRight size={18} />
              </>
            )}
          </button>

          <div className="resume-privacy">
            <ShieldCheck size={21} />
            <p>
              Your PDF is not permanently stored by the
              extraction endpoint. Resume text may be sent
              to the configured AI provider when generating
              questions. Avoid including sensitive information.
            </p>
          </div>

        </section>
      </div>
    </main>
  );
}
