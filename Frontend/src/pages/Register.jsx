
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BrainCircuit,
  UserRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  Sparkles,
  Target,
  TrendingUp,
  FileText,
} from "lucide-react";

import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";
import "./Auth.css";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (password.length < 8) {
      toast.error("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await register(name, email, password);
      toast.success("Account created successfully!");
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
            Start your preparation journey
          </div>

          <h1>
            Your next opportunity
            <br />
            <span>starts here.</span>
          </h1>

          <p>
            Transform your interview preparation into a
            structured, personalized learning experience.
          </p>

          <div className="auth-feature">
            <Target />
            Practice role-specific interviews
          </div>

          <div className="auth-feature">
            <FileText />
            Resume-based interview preparation
          </div>

          <div className="auth-feature">
            <TrendingUp />
            Track your performance and improvement
          </div>
        </div>

        <div className="auth-footer">
          Build skills. Unlock opportunities.
        </div>
      </section>

      <section className="auth-form-section">
        <div className="auth-form-card">
          <div className="auth-form-icon">
            <UserRound size={28} />
          </div>

          <h2>Create your account</h2>

          <p className="auth-subtitle">
            Start preparing for your next interview.
          </p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="name">Full name</label>

            <div className="auth-input">
              <UserRound size={19} />
              <input
                id="name"
                type="text"
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
              />
            </div>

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
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                minLength={8}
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

            <label htmlFor="confirmPassword">
              Confirm password
            </label>

            <div className="auth-input">
              <LockKeyhole size={19} />
              <input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>

            <button
              className="auth-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <LoaderCircle className="auth-spinner" size={20} />
                  Creating account...
                </>
              ) : (
                <>
                  Create account
                  <ArrowRight size={20} />
                </>
              )}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account?{" "}
            <Link to="/login">Sign in</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
