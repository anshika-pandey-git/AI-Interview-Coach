
import axios from "axios";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "http://127.0.0.1:8000",

  timeout: 90000,

  headers: {
    "Content-Type": "application/json",
  },
});

// Attach JWT token automatically
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("access_token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },

  (error) => Promise.reject(error)
);

// Handle expired or invalid authentication
api.interceptors.response.use(
  (response) => response,

  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || "";

    const isAuthRequest =
      url.includes("/auth/login") ||
      url.includes("/auth/register");

    if (status === 401 && !isAuthRequest) {
      localStorage.removeItem("access_token");

      if (window.location.pathname !== "/login") {
        window.location.replace("/login");
      }
    }

    return Promise.reject(error);
  }
);

// Authentication APIs
export const authAPI = {
  register: (data) =>
    api.post("/auth/register", data),

  login: (data) =>
    api.post("/auth/login", data),

  getProfile: () =>
    api.get("/auth/me"),
};

// Interview APIs
export const interviewAPI = {
  generate: (data) =>
    api.post("/interviews/generate", data),

  getAll: () =>
    api.get("/interviews/"),

  getById: (id) =>
    api.get(`/interviews/${id}`),

  submitAnswer: (id, data) =>
    api.post(`/interviews/${id}/answer`, data),

  evaluateAnswer: (id, index) =>
    api.post(`/interviews/${id}/evaluate/${index}`),

  generateResult: (id) =>
    api.post(`/interviews/${id}/result`),

  complete: (id) =>
    api.post(`/interviews/${id}/complete`),

  getHistory: () =>
    api.get("/interviews/history"),

  getAnalytics: () =>
    api.get("/interviews/analytics"),

  deleteInterview: (id) =>
    api.delete(`/interviews/${id}`),
};

// Reusable error handler
export function getErrorMessage(error) {
  const detail = error.response?.data?.detail;

  if (typeof detail === "string") {
    return detail;
  }

  if (Array.isArray(detail)) {
    return detail
      .map((item) => item.msg)
      .join(", ");
  }

  if (error.code === "ECONNABORTED") {
    return "Request timed out. Please try again.";
  }

  if (!error.response) {
    return "Unable to connect to the server.";
  }

  return "Something went wrong. Please try again.";
}

export default api;
