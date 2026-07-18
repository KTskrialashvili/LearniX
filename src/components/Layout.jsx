import {
  BookOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Sun,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState(
    () =>
      localStorage.getItem("learnix_theme") ||
      (window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"),
  );
  const navigate = useNavigate();
  const close = () => setOpen(false);
  const signOut = () => {
    logout();
    close();
    navigate("/");
  };
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("learnix_theme", theme);
  }, [theme]);

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="container nav-wrap">
          <Link className="brand" to="/" onClick={close}>
            <span className="brand-mark">
              <BookOpen size={20} />
            </span>
            Learni<span>X</span>
          </Link>
          <button
            className="menu-button"
            onClick={() => setOpen(!open)}
            aria-label="Toggle navigation"
          >
            {open ? <X /> : <Menu />}
          </button>
          <nav className={open ? "nav-links open" : "nav-links"}>
            {user?.role !== "tutor" && (
              <NavLink to="/tutors" onClick={close}>
                <Search size={17} />
                Find tutors
              </NavLink>
            )}
            <button
              className="theme-toggle"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
              title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            >
              {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
              <span>{theme === "light" ? "Dark" : "Light"}</span>
            </button>
            {user ? (
              <>
                <NavLink to="/dashboard" onClick={close}>
                  <LayoutDashboard size={17} />
                  Dashboard
                </NavLink>
                <span className="nav-user">Hi, {user.name.split(" ")[0]}</span>
                <button className="nav-logout" onClick={signOut}>
                  <LogOut size={16} />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" onClick={close}>
                  Log in
                </NavLink>
                <Link
                  className="button button-small"
                  to="/register"
                  onClick={close}
                >
                  Join LearniX
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="container footer-grid">
          <div>
            <Link className="brand brand-light" to="/">
              <span className="brand-mark">
                <BookOpen size={20} />
              </span>
              Learni<span>X</span>
            </Link>
            <p>Learning gets easier when the right person is beside you.</p>
          </div>
          <div>
            <strong>Explore</strong>
            {user?.role !== "tutor" && <Link to="/tutors">Find a tutor</Link>}
            {!user && <Link to="/register">Become a tutor</Link>}
            {user?.role === "tutor" && (
              <Link to="/dashboard">Tutor dashboard</Link>
            )}
          </div>
          <div>
            <strong>Project</strong>
            <span>University demonstration</span>
            <span>Supabase PostgreSQL</span>
          </div>
        </div>
        <div className="container footer-bottom">
          © 2026 LearniX · Built for learning
        </div>
      </footer>
    </div>
  );
}
