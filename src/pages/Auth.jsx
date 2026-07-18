import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function Login() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const update = (event) =>
    setForm({ ...form, [event.target.name]: event.target.value });
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const account = await login(form);
      const setupWasSkipped = localStorage.getItem(
        `learnix_profile_setup_skipped_${account.id}`,
      );
      navigate(
        account.profileComplete || setupWasSkipped
          ? location.state?.from || "/dashboard"
          : "/profile/setup",
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  if (user) return <Navigate to="/dashboard" replace />;
  return (
    <AuthFrame
      title="Welcome back"
      subtitle="Sign in to continue your learning journey."
    >
      {error && <div className="alert error">{error}</div>}
      <form className="auth-form" onSubmit={submit}>
        <label>
          Email address
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={update}
            placeholder="you@example.com"
            required
          />
        </label>
        <label>
          Password
          <div className="password-field">
            <input
              name="password"
              type={show ? "text" : "password"}
              value={form.password}
              onChange={update}
              placeholder="Enter your password"
              required
            />
            <button
              type="button"
              onClick={() => setShow(!show)}
              aria-label="Show password"
            >
              {show ? <EyeOff /> : <Eye />}
            </button>
          </div>
        </label>
        <button className="button button-wide" disabled={busy}>
          {busy ? (
            "Signing in…"
          ) : (
            <>
              Sign in <ArrowRight size={17} />
            </>
          )}
        </button>
      </form>
      <p className="auth-switch">
        New to LearniX? <Link to="/register">Create an account</Link>
      </p>
    </AuthFrame>
  );
}

export function Register() {
  const { register, user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: params.get("role") === "tutor" ? "tutor" : "student",
  });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const update = (event) =>
    setForm({ ...form, [event.target.name]: event.target.value });
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await register(form);
      if (result.requiresEmailConfirmation) {
        setNotice(result.message);
      } else {
        navigate("/profile/setup");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  if (user) return <Navigate to="/dashboard" replace />;
  return (
    <AuthFrame
      title="Start with LearniX"
      subtitle="Create an account and make your next lesson count."
    >
      {notice && (
        <div className="alert success">
          <CheckCircle2 />
          {notice}
        </div>
      )}
      {error && <div className="alert error">{error}</div>}
      <form className="auth-form" onSubmit={submit}>
        <fieldset>
          <legend>I want to</legend>
          <div className="role-options">
            <label className={form.role === "student" ? "selected" : ""}>
              <input
                type="radio"
                name="role"
                value="student"
                checked={form.role === "student"}
                onChange={update}
              />
              <UserRound />
              <span>
                <strong>Learn</strong>
                <small>Find and book tutors</small>
              </span>
            </label>
            <label className={form.role === "tutor" ? "selected" : ""}>
              <input
                type="radio"
                name="role"
                value="tutor"
                checked={form.role === "tutor"}
                onChange={update}
              />
              <GraduationCap />
              <span>
                <strong>Teach</strong>
                <small>Create lessons</small>
              </span>
            </label>
          </div>
        </fieldset>
        <label>
          Full name
          <input
            name="name"
            value={form.name}
            onChange={update}
            placeholder="Your name"
            required
          />
        </label>
        <label>
          Email address
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={update}
            placeholder="you@example.com"
            required
          />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={update}
            minLength="6"
            placeholder="At least 6 characters"
            required
          />
        </label>
        <button className="button button-wide" disabled={busy || !!notice}>
          {busy ? (
            "Creating account…"
          ) : notice ? (
            "Confirmation already requested"
          ) : (
            <>
              Create account <ArrowRight size={17} />
            </>
          )}
        </button>
      </form>
      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthFrame>
  );
}

function AuthFrame({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <div className="auth-side">
        <div className="auth-side-content">
          <span className="brand brand-light">
            <span className="brand-mark">
              <BookOpen />
            </span>
            Learni<span>X</span>
          </span>
          <blockquote>
            “A good teacher can turn confusion into curiosity.”
          </blockquote>
          <div className="auth-benefits">
            <span>
              <CheckCircle2 />
              Verified tutor profiles
            </span>
            <span>
              <CheckCircle2 />
              Flexible lesson formats
            </span>
            <span>
              <CheckCircle2 />
              Simple request management
            </span>
          </div>
        </div>
      </div>
      <div className="auth-panel">
        <div className="auth-card">
          <Link className="mobile-auth-brand brand" to="/">
            <span className="brand-mark">
              <BookOpen />
            </span>
            Learni<span>X</span>
          </Link>
          <h1>{title}</h1>
          <p>{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
