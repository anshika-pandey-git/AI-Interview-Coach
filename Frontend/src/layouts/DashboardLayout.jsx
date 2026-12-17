
import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  BrainCircuit,
  LayoutDashboard,
  Mic,
  FileText,
  History,
  BookOpen,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Sparkles,
} from "lucide-react";

import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import "./DashboardLayout.css";

const navigation = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "New Interview",
    path: "/interview",
    icon: Mic,
  },
  {
    label: "Resume Interview",
    path: "/resume",
    icon: FileText,
  },
  {
    label: "Interview History",
    path: "/history",
    icon: History,
  },
  {
    label: "Learning Roadmap",
    path: "/roadmap",
    icon: BookOpen,
  },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const userName = user?.name || "Candidate";
  const userEmail = user?.email || "";
  const initial = userName.charAt(0).toUpperCase();

  function handleLogout() {
    logout();
    toast.success("Logged out successfully");
    navigate("/login", { replace: true });
  }

  return (
    <div className="dashboard-layout">

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`dashboard-sidebar ${
          sidebarOpen ? "sidebar-open" : ""
        }`}
      >
        <div className="sidebar-brand">
          <div className="brand-icon">
            <BrainCircuit size={27} />
          </div>

          <div>
            <h2>Interview<span>AI</span></h2>
            <p>Intelligent Career Coach</p>
          </div>

          <button
            className="sidebar-close"
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={22} />
          </button>
        </div>

        <div className="sidebar-section-label">
          WORKSPACE
        </div>

        <nav className="sidebar-navigation">
          {navigation.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? "active" : ""}`
              }
              onClick={() => setSidebarOpen(false)}
            >
              <Icon size={20} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">

          <div className="sidebar-promo">
            <Sparkles size={23} />

            <h3>Level up your skills</h3>

            <p>
              Consistent practice builds interview
              confidence.
            </p>

            <button
              onClick={() => {
                setSidebarOpen(false);
                navigate("/interview");
              }}
            >
              Start practicing
            </button>
          </div>

          <button
            className="sidebar-logout"
            onClick={handleLogout}
          >
            <LogOut size={19} />
            Logout
          </button>

        </div>
      </aside>

      <div className="dashboard-main">

        <header className="dashboard-header">

          <div className="header-left">
            <button
              className="mobile-menu"
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={24} />
            </button>

            <div>
              <h3>Interview Workspace</h3>
              <p>Prepare. Practice. Progress.</p>
            </div>
          </div>

          <div className="header-right">

            <div className="profile-wrapper">

              <button
                className="profile-button"
                aria-expanded={profileOpen}
                onClick={() =>
                  setProfileOpen(!profileOpen)
                }
              >
                <div className="profile-avatar">
                  {initial}
                </div>

                <div className="profile-information">
                  <strong>{userName}</strong>
                  <span>Candidate</span>
                </div>

                <ChevronDown size={16} />
              </button>

              {profileOpen && (
                <div className="profile-dropdown">
                  <strong>{userName}</strong>
                  <p>{userEmail}</p>

                  <button onClick={handleLogout}>
                    <LogOut size={17} />
                    Sign out
                  </button>
                </div>
              )}

            </div>
          </div>
        </header>

        <main className="dashboard-content">
          <Outlet />
        </main>

        <footer className="dashboard-footer">
          InterviewAI — Your personal interview coach
        </footer>

      </div>
    </div>
  );
}
