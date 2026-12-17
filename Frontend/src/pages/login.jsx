
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BrainCircuit,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  ShieldCheck,
  ChartNoAxesCombined,
  Sparkles,
} from "lucide-react";

import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";
import "./Auth.css";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);

    try {
      await login(email, password);
      toast.success("Welcome back!");
      navigate("/dashboard", { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-showcase">
        <Link to="/" className="auth-brand">
          <BrainCircuit size={32} />
          <span>Interview<span>AI</span></span>
        </Link>

        <div className="auth-showcase-content">
          <div className="auth-tag">
            <Sparkles size={15} />
            Your personal interview coach
          </div>

          <h1>
            Prepare smarter.
            <br />
            <span>Interview better.</span>
          </h1>

          <p>
            Build confidence, practice technical interviews
            and discover your improvement areas with
            personalized feedback.
          </p>

          <div className="auth-feature">
            <BrainCircuit />
            Personalized interview questions
          </div>

          <div className="auth-feature">
            <ChartNoAxesCombined />
            Detailed performance analytics
          </div>

          <div className="auth-feature">
            <ShieldCheck />
            Secure and private interview sessions
          </div>
        </div>

        <div className="auth-footer">
          Practice. Improve. Succeed.
        </div>
      </section>

      <section className="auth-form-section">
        <div className="auth-form-card">
          <div className="auth-form-icon">
            <BrainCircuit size={30} />
          </div>

          <h2>Welcome back</h2>

          <p className="auth-subtitle">
            Sign in to continue your interview preparation.
          </p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="email">Email address</label>

            <div className="auth-input">
              <Mail size={19} />
              <input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <label htmlFor="password">Password</label>

            <div className="auth-input">
              <LockKeyhole size={19} />

              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                className="password-toggle"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>

            <button
              className="auth-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <LoaderCircle className="auth-spinner" size={20} />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight size={20} />
                </>
              )}
            </button>
          </form>

          <p className="auth-switch">
            Don't have an account?{" "}
            <Link to="/register">Create account</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
