import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Bug,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { registerUser } from "../services/api";
import { useToast } from "../context/useToast";
import "./Auth.css";

function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("tester");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const toast = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      await registerUser(name.trim(), email.trim(), password, role);
      toast.success("Account registered successfully. Please sign in.");
      navigate("/login");
    } catch (err) {
      setError(err.message || "Registration failed.");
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

          <h1>Join your engineering team on BugFlow.</h1>
          <p className="bf-auth-hero-desc">
            Create an account with your assigned engineering role to collaborate
            on bugs, sprints, releases, and root-cause verification.
          </p>

          <div className="bf-auth-highlights">
            <div className="bf-auth-highlight-item">
              <span className="bf-auth-highlight-icon">
                <ShieldCheck size={17} />
              </span>
              <div>
                <strong>Secured with bcrypt &amp; JWT</strong>
                <span>Passwords are salted and hashed cleanly on PostgreSQL</span>
              </div>
            </div>
            <div className="bf-auth-highlight-item">
              <span className="bf-auth-highlight-icon">
                <Sparkles size={17} />
              </span>
              <div>
                <strong>Instant Collaboration</strong>
                <span>Comments, attachments, history audit &amp; notifications</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bf-auth-hero-foot">
          BugFlow Platform · Role-Based Defect Tracking
        </div>
      </section>

      <section className="bf-auth-form-pane">
        <div className="bf-auth-card">
          <div className="bf-auth-mobile-brand">
            <Bug size={20} />
            <span>BugFlow</span>
          </div>

          <h2>Create account</h2>
          <p className="bf-auth-subtitle">
            Register your BugFlow user profile and select your role.
          </p>

          {error && (
            <div className="bf-alert-error" style={{ marginBottom: "16px" }} role="alert">
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="bf-auth-form">
            <div className="bf-field">
              <label className="bf-label" htmlFor="reg-name">
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                className="bf-input"
                placeholder="Abhishek Nishad"
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="bf-field">
              <label className="bf-label" htmlFor="reg-email">
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                className="bf-input"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="bf-field">
              <label className="bf-label" htmlFor="reg-role">
                Workspace Role
              </label>
              <select
                id="reg-role"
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
              <label className="bf-label" htmlFor="reg-password">
                Password
                <span style={{ fontWeight: 400, color: "var(--text-muted)" }}>
                  Min 8 chars
                </span>
              </label>
              <div className="bf-password-wrap">
                <input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  className="bf-input"
                  placeholder="Create a strong password"
                  minLength={8}
                  maxLength={72}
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
              <UserPlus size={16} />
              <span>{submitting ? "Creating account..." : "Create Account"}</span>
            </button>
          </form>

          <p className="bf-auth-switch">
            Already registered? <Link to="/login">Sign in instead</Link>
          </p>
        </div>
      </section>
    </div>
  );
}

export default Register;
