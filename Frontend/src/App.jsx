import { lazy, Suspense } from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import Login from "./pages/login.jsx";
import Register from "./pages/Register.jsx";

const Dashboard = lazy(() => import("./pages/dashboard.jsx"));
const Interview = lazy(() => import("./pages/Interview.jsx"));
const History = lazy(() => import("./pages/History.jsx"));
const Resume = lazy(() => import("./pages/Resume.jsx"));
const Roadmap = lazy(() => import("./pages/Roadmap.jsx"));

import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";
import { useAuth } from "./context/AuthContext";

function PageLoader() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: "50vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#94a3b8",
        fontSize: "16px"
      }}
    >
      Loading your workspace...
    </div>
  );
}

function HomeRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return <PageLoader />;
  }

  return (
    <Navigate
      to={user ? "/dashboard" : "/login"}
      replace
    />
  );
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <PageLoader />;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>

          <Route
            path="/"
            element={<HomeRedirect />}
          />

          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />

          <Route
            path="/register"
            element={
              <PublicRoute>
                <Register />
              </PublicRoute>
            }
          />

          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >

            <Route
              path="/dashboard"
              element={<Dashboard />}
            />

            <Route
              path="/interview"
              element={<Interview />}
            />

            <Route
              path="/interview/:id"
              element={<Interview />}
            />

            <Route
              path="/report/:id"
              element={<Interview />}
            />

            <Route
              path="/history"
              element={<History />}
            />

            <Route
              path="/resume"
              element={<Resume />}
            />

            <Route
              path="/roadmap"
              element={<Roadmap />}
            />

          </Route>

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />

        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}