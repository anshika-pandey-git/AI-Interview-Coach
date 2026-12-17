
import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

import {
  Activity,
  Target,
  Trophy,
  CircleCheck,
  Clock,
  BrainCircuit,
  ArrowUpRight,
  Plus,
  RefreshCw,
  TrendingUp,
  Sparkles,
  AlertCircle,
  LoaderCircle,
  FileText,
  ChevronRight,
  History,
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

import { useAuth } from "../context/AuthContext";
import {
  interviewAPI,
  getErrorMessage,
} from "../services/api";

import "./Dashboard.css";

function formatScore(score) {
  if (score === null || score === undefined) {
    return "—";
  }

  const value = Number(score);

  return Number.isFinite(value)
    ? `${value.toFixed(1)}/10`
    : "—";
}

function formatDate(date) {
  if (!date) return "Not completed";

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? "Unavailable"
    : parsed.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color,
  index,
}) {
  return (
    <motion.div
      className="performance-stat"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
    >
      <div className="stat-top">
        <div className={`stat-icon ${color}`}>
          <Icon size={22} />
        </div>

        <ArrowUpRight
          size={17}
          className="stat-decoration"
        />
      </div>

      <p className="stat-label">{title}</p>

      <h2>{value}</h2>

      <p className="stat-description">
        {description}
      </p>
    </motion.div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [analytics, setAnalytics] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async (signal) => {
    setLoading(true);
    setError("");

    try {
      const [analyticsResponse, historyResponse] =
        await Promise.all([
          interviewAPI.getAnalytics(),
          interviewAPI.getHistory(),
        ]);

      if (signal?.aborted) return;

      setAnalytics(analyticsResponse.data);

      setHistory(
        Array.isArray(historyResponse.data)
          ? historyResponse.data
          : []
      );
    } catch (err) {
      if (!signal?.aborted) {
        setError(getErrorMessage(err));
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    loadDashboard(controller.signal);

    return () => controller.abort();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="dashboard-loading">
        <LoaderCircle
          size={35}
          className="dashboard-spinner"
        />
        <h3>Loading your workspace</h3>
        <p>Fetching your interview performance...</p>
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="dashboard-error">
        <AlertCircle size={38} />

        <h2>Unable to load dashboard</h2>

        <p>{error || "Analytics unavailable."}</p>

        <button
          className="dashboard-primary-button"
          onClick={() => loadDashboard()}
        >
          <RefreshCw size={17} />
          Try again
        </button>
      </div>
    );
  }

  const total = analytics.total_interviews ?? 0;
  const completed = analytics.completed_interviews ?? 0;
  const inProgress = analytics.in_progress_interviews ?? 0;
  const completionRate = analytics.completion_rate ?? 0;

  const firstName =
    user?.name?.trim().split(/\s+/)[0] || "Candidate";

  const chartData = [
    ...(analytics.progress || []),
  ]
    .sort(
      (a, b) =>
        new Date(a.date) - new Date(b.date)
    )
    .map((item, index) => ({
      session: `Session ${index + 1}`,
      title: item.title,
      date: formatDate(item.date),
      ai: item.ai_score ?? null,
      offline: item.offline_score ?? null,
    }));

  const activityData = [
    {
      name: "Completed",
      value: completed,
      color: "#8b5cf6",
    },
    {
      name: "In progress",
      value: inProgress,
      color: "#38bdf8",
    },
  ].filter((item) => item.value > 0);

  const strengths = analytics.top_strengths || [];

  const improvements =
    analytics.improvement_areas || [];

  const recentHistory = [...history]
    .sort((a, b) => {
      const aDate = new Date(
        a.completed_at || a.created_at || 0
      ).getTime();

      const bDate = new Date(
        b.completed_at || b.created_at || 0
      ).getTime();

      return bDate - aDate;
    })
    .slice(0, 5);

  const stats = [
    {
      title: "Total interviews",
      value: total,
      description: "All practice sessions",
      icon: Activity,
      color: "purple",
    },
    {
      title: "Completed",
      value: completed,
      description: `${inProgress} sessions in progress`,
      icon: CircleCheck,
      color: "green",
    },
    {
      title: "AI average score",
      value: formatScore(analytics.average_score),
      description: "AI-evaluated sessions only",
      icon: Trophy,
      color: "blue",
    },
    {
      title: "Completion rate",
      value: `${Number(completionRate).toFixed(1)}%`,
      description: "Completed practice sessions",
      icon: Target,
      color: "orange",
    },
  ];

  return (
    <div className="performance-dashboard">

      <motion.section
        className="dashboard-welcome"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <div>
          <div className="welcome-eyebrow">
            <Sparkles size={16} />
            YOUR CAREER WORKSPACE
          </div>

          <h1>
            Welcome back, {firstName}!
          </h1>

          <p>
            Track your progress, sharpen your skills
            and prepare for your next opportunity.
          </p>
        </div>

        <div className="welcome-actions">
          <button
            className="dashboard-secondary-button"
            onClick={() => loadDashboard()}
            aria-label="Refresh dashboard"
          >
            <RefreshCw size={18} />
          </button>

          <button
            className="dashboard-primary-button"
            onClick={() => navigate("/interview")}
          >
            <Plus size={19} />
            New interview
          </button>
        </div>
      </motion.section>

      <section className="performance-stats">
        {stats.map((stat, index) => (
          <StatCard
            key={stat.title}
            {...stat}
            index={index}
          />
        ))}
      </section>

      <section className="evaluation-banner">
        <div className="evaluation-banner-icon">
          <BrainCircuit size={25} />
        </div>

        <div>
          <h3>Offline practice performance</h3>

          <p>
            Offline scores estimate response relevance
            and detail, not verified technical accuracy.
          </p>
        </div>

        <div className="offline-score">
          {formatScore(analytics.offline_average_score)}
        </div>
      </section>

      <section className="dashboard-chart-grid">

        <div className="performance-panel">
          <div className="panel-heading">
            <div>
              <h2>
                <TrendingUp size={20} />
                Performance trend
              </h2>

              <p>
                Track your evaluated interview sessions
              </p>
            </div>
          </div>

          {chartData.some(
            (item) =>
              item.ai !== null ||
              item.offline !== null
          ) ? (
            <div className="performance-chart">
              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <AreaChart
                  data={chartData}
                  margin={{
                    top: 10,
                    right: 15,
                    left: -20,
                    bottom: 5,
                  }}
                >
                  <defs>
                    <linearGradient
                      id="aiGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#8b5cf6"
                        stopOpacity={0.35}
                      />
                      <stop
                        offset="95%"
                        stopColor="#8b5cf6"
                        stopOpacity={0}
                      />
                    </linearGradient>

                    <linearGradient
                      id="offlineGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#38bdf8"
                        stopOpacity={0.25}
                      />
                      <stop
                        offset="95%"
                        stopColor="#38bdf8"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#293249"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="session"
                    stroke="#8491ad"
                    tick={{ fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    domain={[0, 10]}
                    stroke="#8491ad"
                    tick={{ fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip
                    contentStyle={{
                      background: "#171e32",
                      border: "1px solid #344057",
                      borderRadius: "10px",
                      color: "#f8fafc",
                    }}
                    labelFormatter={(label, items) => {
                      const point = items?.[0]?.payload;

                      return point
                        ? `${point.title} · ${point.date}`
                        : label;
                    }}
                    formatter={(value, name) => [
                      formatScore(value),
                      name,
                    ]}
                  />

                  <Legend />

                  <Area
                    type="monotone"
                    dataKey="ai"
                    name="AI evaluation"
                    stroke="#a78bfa"
                    strokeWidth={3}
                    fill="url(#aiGradient)"
                    dot={{ r: 4 }}
                    connectNulls={false}
                  />

                  <Area
                    type="monotone"
                    dataKey="offline"
                    name="Offline practice"
                    stroke="#38bdf8"
                    strokeWidth={3}
                    fill="url(#offlineGradient)"
                    dot={{ r: 4 }}
                    connectNulls={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="dashboard-empty">
              <TrendingUp size={36} />
              <h3>No evaluated sessions yet</h3>
              <p>
                Complete an interview to track your
                performance.
              </p>
            </div>
          )}
        </div>

        <div className="performance-panel">
          <div className="panel-heading">
            <div>
              <h2>
                <Activity size={20} />
                Interview activity
              </h2>

              <p>Your session distribution</p>
            </div>
          </div>

          {activityData.length > 0 ? (
            <>
              <div className="activity-chart">
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <PieChart>
                    <Pie
                      data={activityData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius="65%"
                      outerRadius="90%"
                      paddingAngle={
                        activityData.length > 1 ? 4 : 0
                      }
                      stroke="none"
                    >
                      {activityData.map((item) => (
                        <Cell
                          key={item.name}
                          fill={item.color}
                        />
                      ))}
                    </Pie>

                    <Tooltip
                      contentStyle={{
                        background: "#171e32",
                        border: "1px solid #344057",
                        borderRadius: "10px",
                      }}
                      itemStyle={{ color: "#f8fafc" }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="activity-chart-center">
                  <strong>{total}</strong>
                  <span>Interviews</span>
                </div>
              </div>

              <div className="activity-legend">
                {activityData.map((item) => (
                  <div key={item.name}>
                    <span
                      className="legend-dot"
                      style={{
                        background: item.color,
                      }}
                    />

                    <span>{item.name}</span>

                    <strong>{item.value}</strong>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="dashboard-empty">
              <Activity size={36} />
              <h3>No interview activity</h3>
              <p>Start your first practice session.</p>
            </div>
          )}
        </div>
      </section>

      <section className="dashboard-insight-grid">

        <div className="performance-panel">
          <div className="panel-heading">
            <div>
              <h2 className="strength-heading">
                <CircleCheck size={21} />
                Your strengths
              </h2>

              <p>Positive feedback from your sessions</p>
            </div>
          </div>

          {strengths.length ? (
            <div className="insight-list">
              {strengths.map((item, index) => (
                <div
                  className="insight-item strength-item"
                  key={index}
                >
                  <CircleCheck size={18} />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-insight">
              Complete an evaluated interview to
              discover your strengths.
            </p>
          )}
        </div>

        <div className="performance-panel">
          <div className="panel-heading">
            <div>
              <h2 className="improvement-heading">
                <Target size={21} />
                Improvement areas
              </h2>

              <p>Focus areas for your next practice</p>
            </div>
          </div>

          {improvements.length ? (
            <div className="insight-list">
              {improvements.map((item, index) => (
                <div
                  className="insight-item improvement-item"
                  key={index}
                >
                  <Target size={18} />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-insight">
              Your improvement recommendations will
              appear after evaluation.
            </p>
          )}
        </div>
      </section>

      <section className="performance-panel">
        <div className="panel-heading history-heading">
          <div>
            <h2>
              <History size={21} />
              Recent interviews
            </h2>

            <p>Your latest practice sessions</p>
          </div>
        </div>

        {recentHistory.length ? (
          <div className="dashboard-table-wrapper">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Interview</th>
                  <th>Status</th>
                  <th>AI score</th>
                  <th>Completed on</th>
                </tr>
              </thead>

              <tbody>
                {recentHistory.map((item, index) => (
                  <tr
                    key={
                      item.interview_id ||
                      item._id ||
                      index
                    }
                  >
                    <td>
                      <div className="interview-table-title">
                        <div className="interview-table-icon">
                          <FileText size={18} />
                        </div>

                        <span>
                          {item.title || "Interview"}
                        </span>
                      </div>
                    </td>

                    <td>
                      <span
                        className={`interview-status ${
                          item.status === "completed"
                            ? "status-completed"
                            : "status-progress"
                        }`}
                      >
                        {item.status === "completed"
                          ? "Completed"
                          : "In progress"}
                      </span>
                    </td>

                    <td>
                      {formatScore(
                        item.result?.ai_average_score ??
                        item.ai_average_score
                      )}
                    </td>

                    <td>
                      {formatDate(item.completed_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="dashboard-empty">
            <Clock size={36} />

            <h3>No previous interviews</h3>

            <p>
              Your completed and ongoing interviews
              will appear here.
            </p>

            <button
              className="dashboard-primary-button"
              onClick={() => navigate("/interview")}
            >
              Start your first interview
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
