
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  History as HistoryIcon,
  Search,
  CheckCircle2,
  Clock,
  FileText,
  Play,
  Trash2,
  RefreshCw,
  Plus,
  CalendarDays,
  AlertCircle,
  Loader2,
  ArrowUpRight,
} from "lucide-react";

import toast from "react-hot-toast";
import {
  interviewAPI,
  getErrorMessage,
} from "../services/api";

import "./History.css";

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatScore(value) {
  if (value === null || value === undefined) {
    return "—";
  }

  const score = Number(value);

  return Number.isFinite(score)
    ? `${score.toFixed(2)}/10`
    : "—";
}

export default function History() {
  const navigate = useNavigate();

  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function fetchHistory() {
    setLoading(true);
    setError("");

    try {
      const response = await interviewAPI.getHistory();
      const data = response.data;

      const records = Array.isArray(data)
        ? data
        : Array.isArray(data?.history)
        ? data.history
        : Array.isArray(data?.interviews)
        ? data.interviews
        : data?.interview_id
        ? [data]
        : [];

      setInterviews(records);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchHistory();
  }, []);

  async function deleteInterview() {
    if (!deleteTarget || deleting) return;

    const id = deleteTarget.interview_id;

    setDeleting(true);

    try {
      await interviewAPI.deleteInterview(id);

      setInterviews((previous) =>
        previous.filter(
          (interview) => interview.interview_id !== id
        )
      );

      toast.success("Interview deleted successfully");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  const completed = interviews.filter(
    (item) => item.status === "completed"
  ).length;

  const inProgress = interviews.filter(
    (item) => item.status === "in_progress"
  ).length;

  const filteredInterviews = interviews
    .filter((item) => {
      const text = search.trim().toLowerCase();

      const matchesSearch = [
        item.title,
        item.topic,
        item.difficulty,
      ].some((value) =>
        String(value || "").toLowerCase().includes(text)
      );

      const matchesStatus =
        statusFilter === "all" ||
        item.status === statusFilter;

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      const dateA = new Date(a.created_at || 0).getTime();
      const dateB = new Date(b.created_at || 0).getTime();

      if (sortBy === "oldest") {
        return dateA - dateB;
      }

      if (sortBy === "highest") {
        return (
          (b.ai_average_score ?? -1) -
          (a.ai_average_score ?? -1)
        );
      }

      return dateB - dateA;
    });

  return (
    <div className="history-page">
      <header className="history-header">
        <div>
          <div className="history-eyebrow">
            <HistoryIcon size={16} />
            YOUR INTERVIEW JOURNEY
          </div>

          <h1>Interview History</h1>

          <p>
            Track your progress, review feedback and
            continue your practice sessions.
          </p>
        </div>

        <button
          className="history-primary"
          onClick={() => navigate("/interview")}
        >
          <Plus size={18} />
          New Interview
        </button>
      </header>

      <div className="history-stats">
        <div className="history-stat">
          <div className="history-stat-icon purple">
            <HistoryIcon size={23} />
          </div>
          <div>
            <span>Total Interviews</span>
            <h2>{loading ? "—" : interviews.length}</h2>
          </div>
        </div>

        <div className="history-stat">
          <div className="history-stat-icon green">
            <CheckCircle2 size={23} />
          </div>
          <div>
            <span>Completed</span>
            <h2>{loading ? "—" : completed}</h2>
          </div>
        </div>

        <div className="history-stat">
          <div className="history-stat-icon orange">
            <Clock size={23} />
          </div>
          <div>
            <span>In Progress</span>
            <h2>{loading ? "—" : inProgress}</h2>
          </div>
        </div>
      </div>

      <section className="history-toolbar">
        <div className="history-search">
          <Search size={19} />

          <input
            type="text"
            placeholder="Search interviews..."
            aria-label="Search interviews"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(event.target.value)
          }
        >
          <option value="all">All Statuses</option>
          <option value="completed">Completed</option>
          <option value="in_progress">In Progress</option>
        </select>

        <select
          aria-label="Sort interviews"
          value={sortBy}
          onChange={(event) =>
            setSortBy(event.target.value)
          }
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="highest">Highest AI Score</option>
        </select>

        <button
          className="history-refresh"
          onClick={fetchHistory}
          disabled={loading}
          aria-label="Refresh history"
          title="Refresh history"
        >
          <RefreshCw
            size={19}
            className={loading ? "history-spin" : ""}
          />
        </button>
      </section>

      {loading ? (
        <div className="history-state">
          <Loader2
            size={38}
            className="history-spin"
          />
          <h3>Loading your interviews...</h3>
        </div>
      ) : error ? (
        <div className="history-state">
          <AlertCircle size={38} />
          <h3>Unable to load interviews</h3>
          <p>{error}</p>
          <button
            className="history-primary"
            onClick={fetchHistory}
          >
            Try Again
          </button>
        </div>
      ) : filteredInterviews.length === 0 ? (
        <div className="history-state">
          <HistoryIcon size={46} />

          <h3>
            {interviews.length === 0
              ? "No interviews yet"
              : "No matching interviews"}
          </h3>

          <p>
            {interviews.length === 0
              ? "Start your first interview and track your progress here."
              : "Try changing your search or filters."}
          </p>

          <button
            className="history-primary"
            onClick={() => {
              if (interviews.length === 0) {
                navigate("/interview");
              } else {
                setSearch("");
                setStatusFilter("all");
              }
            }}
          >
            {interviews.length === 0
              ? "Start Interview"
              : "Clear Filters"}
          </button>
        </div>
      ) : (
        <>
          <div className="history-count">
            Showing {filteredInterviews.length} of{" "}
            {interviews.length} interviews
          </div>

          <div className="history-grid">
            {filteredInterviews.map((item) => {
              const id = item.interview_id;
              const isCompleted =
                item.status === "completed";

              const hasAI =
                item.ai_average_score !== null &&
                item.ai_average_score !== undefined;

              const isOffline =
                item.evaluation_mode ===
                "offline_heuristic";

              return (
                <article
                  className="history-card"
                  key={id}
                >
                  <div className="history-card-top">
                    <div className="history-file-icon">
                      <FileText size={24} />
                    </div>

                    <span
                      className={`history-status ${
                        isCompleted
                          ? "completed"
                          : "ongoing"
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 size={13} />
                      ) : (
                        <Clock size={13} />
                      )}

                      {isCompleted
                        ? "Completed"
                        : "In Progress"}
                    </span>
                  </div>

                  <h3>{item.title || "Untitled Interview"}</h3>

                  <div className="history-tags">
                    <span>{item.topic || "General"}</span>

                    <span
                      className={`difficulty ${
                        item.difficulty || "medium"
                      }`}
                    >
                      {item.difficulty || "medium"}
                    </span>
                  </div>

                  <div className="history-meta">
                    <span>
                      <CalendarDays size={15} />
                      {formatDate(item.created_at)}
                    </span>

                    <span>
                      <FileText size={15} />
                      {item.total_questions ?? 0} Questions
                    </span>
                  </div>

                  <div className="history-score-panel">
                    <div>
                      <span>
                        {hasAI
                          ? "AI Performance"
                          : isOffline
                          ? "Offline Practice"
                          : "Practice Score"}
                      </span>

                      <strong>
                        {isCompleted
                          ? formatScore(
                              hasAI
                                ? item.ai_average_score
                                : item.average_score
                            )
                          : "—"}
                      </strong>
                    </div>

                    {isCompleted && (
                      <span className="history-mode">
                        {hasAI
                          ? "AI Evaluated"
                          : isOffline
                          ? "Offline Estimate"
                          : "Unverified"}
                      </span>
                    )}
                  </div>

                  <div className="history-actions">
                    <button
                      className="history-open"
                      disabled={!id}
                      onClick={() =>
                        navigate(
                          isCompleted
                            ? `/report/${id}`
                            : `/interview/${id}`
                        )
                      }
                    >
                      {isCompleted ? (
                        <>
                          View Report
                          <ArrowUpRight size={17} />
                        </>
                      ) : (
                        <>
                          <Play size={16} />
                          Resume Interview
                        </>
                      )}
                    </button>

                    <button
                      className="history-delete"
                      aria-label={`Delete ${item.title}`}
                      title="Delete interview"
                      disabled={!id}
                      onClick={() =>
                        setDeleteTarget(item)
                      }
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {deleteTarget && (
        <div
          className="history-modal-overlay"
          onClick={() => {
            if (!deleting) setDeleteTarget(null);
          }}
        >
          <div
            className="history-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-history-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="history-modal-icon">
              <Trash2 size={28} />
            </div>

            <h2 id="delete-history-title">
              Delete Interview?
            </h2>

            <p>
              Are you sure you want to delete{" "}
              <strong>{deleteTarget.title}</strong>?
              All answers, evaluations and reports for
              this session will be permanently removed.
            </p>

            <div className="history-modal-actions">
              <button
                className="history-cancel"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>

              <button
                className="history-confirm"
                disabled={deleting}
                onClick={deleteInterview}
              >
                {deleting ? "Deleting..." : "Delete Interview"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
