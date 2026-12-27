import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  BarChart3,
  Bug,
  Eye,
  EyeOff,
  LogIn,
  ShieldCheck,
  Sparkles,
  Timer,
} from "lucide-react";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import "./Auth.css";

const DEMO_ACCOUNTS = [
  { label: "Tester", role: "tester", email: "user@bugflow.com" },
  { label: "Developer", role: "developer", email: "dev@bugflow.com" },
  { label: "PM", role: "project_manager", email: "pm@bugflow.com" },
  { label: "Admin", role: "admin", email: "admin@bugflow.com" },
];

function Login() {
  const [role, setRole] = useState("tester");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { login, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const applyDemo = (preset) => {
    setRole(preset.role);
    setEmail(preset.email);
    setPassword("BugFlow@123");
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const data = await login(email.trim(), password);
      if (data.user.role !== role) {
        logout();
        setError(
          `Account belongs to "${data.user.role}". Switch "Login As" to match your account role.`
        );
        return;
      }
      toast.success(`Signed in as ${data.user.name}`);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Invalid email or password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bf-auth-shell">
      <section className="bf-auth-hero">
        <div className="bf-auth-grid-overlay" />
        <div className="bf-auth-hero-inner">
          <div className="bf-auth-brand">
            <span className="bf-auth-brand-icon">
              <Bug size={20} strokeWidth={2.4} />
            </span>
            <span>BugFlow</span>
          </div>

          <h1>Track every defect from triage to verified release.</h1>
          <p className="bf-auth-hero-desc">
            A centralized issue tracking workspace with role-based access
            control, sprint &amp; release linking, automated notifications, and
            AI-assisted root-cause triage.
          </p>

          <div className="bf-auth-highlights">
            <div className="bf-auth-highlight-item">
              <span className="bf-auth-highlight-icon">
                <ShieldCheck size={17} />
              </span>
              <div>
                <strong>Role-Based Access Control</strong>
                <span>Distinct capabilities for Admin, PM, Developer &amp; Tester</span>
              </div>
            </div>
            <div className="bf-auth-highlight-item">
              <span className="bf-auth-highlight-icon">
                <Sparkles size={17} />
              </span>
              <div>
                <strong>Hybrid AI Bug Triage</strong>
                <span>Severity prediction &amp; similarity lookup against past fixes</span>
              </div>
            </div>
            <div className="bf-auth-highlight-item">
              <span className="bf-auth-highlight-icon">
                <Timer size={17} />
              </span>
              <div>
                <strong>Agile Sprints &amp; Releases</strong>
                <span>Kanban workflow tracking and release readiness counts</span>
              </div>
            </div>
            <div className="bf-auth-highlight-item">
              <span className="bf-auth-highlight-icon">
                <BarChart3 size={17} />
              </span>
              <div>
                <strong>Live Analytics &amp; CSV Export</strong>
                <span>Resolution rates, severity charts, and trend reporting</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bf-auth-hero-foot">
          BugFlow Platform · FastAPI + PostgreSQL 18 + React 19
        </div>
      </section>

      <section className="bf-auth-form-pane">
        <div className="bf-auth-card">
          <div className="bf-auth-mobile-brand">
            <Bug size={20} />
            <span>BugFlow</span>
          </div>

          <h2>Welcome back</h2>
          <p className="bf-auth-subtitle">
            Sign in with your account and verified workspace role.
          </p>

          <div className="bf-demo-box">
            <p className="bf-demo-title">Quick Demo Presets (RBAC Switcher)</p>
            <div className="bf-demo-chips">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.role}
                  type="button"
                  onClick={() => applyDemo(acc)}
                  className={`bf-demo-chip ${
                    role === acc.role && email === acc.email ? "active" : ""
                  }`}
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="bf-alert-error" style={{ marginBottom: "16px" }} role="alert">
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="bf-auth-form">
            <div className="bf-field">
              <label className="bf-label" htmlFor="login-role">
                Login As (Role)
              </label>
              <select
                id="login-role"
                className="bf-select"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="tester">User / Tester</option>
                <option value="developer">Developer</option>
                <option value="project_manager">Project Manager</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <div className="bf-field">
              <label className="bf-label" htmlFor="login-email">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                className="bf-input"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="bf-field">
              <label className="bf-label" htmlFor="login-password">
                Password
              </label>
              <div className="bf-password-wrap">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  className="bf-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="bf-eye-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="bf-btn bf-btn-primary bf-auth-submit"
              disabled={submitting}
            >
              <LogIn size={16} />
              <span>{submitting ? "Signing in..." : "Sign In"}</span>
            </button>
          </form>

          <p className="bf-auth-switch">
            Need a new workspace account? <Link to="/register">Create account</Link>
          </p>
        </div>
      </section>
    </div>
  );
}

export default Login;
