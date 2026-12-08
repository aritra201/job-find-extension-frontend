import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { HIREREACH_LOGO_URL } from "../constants/branding";
import { useAuth } from "../state/useAuth";
import { ResumeParseSyncProvider } from "../state/ResumeParseSyncContext";
import { ResumeUploadPromptModal } from "./ResumeUploadPromptModal";
import { ThemeToggle } from "./ThemeToggle.jsx";

const navItems = [
  { to: "/app/dashboard", label: "Dashboard" },
  { to: "/app/resumes", label: "Resumes" },
  { to: "/app/find-jobs", label: "Find Your Jobs" },
  { to: "/app/jobs", label: "Jobs" },
  { to: "/app/jobs/applied", label: "Applied Jobs" },
  { to: "/app/apply-profile", label: "Apply Profile" },
  { to: "/app/profile", label: "Profile" },
  { to: "/app/api-keys", label: "API Key Config" },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <ResumeParseSyncProvider>
    <div className="app-shell">
      <header className="topbar topbar-glass">
        <div className="topbar-copy">
          <div className="brand-row">
            <img
              alt="HireReach logo"
              className="brand-logo"
              src={HIREREACH_LOGO_URL}
            />
            <p className="eyebrow">HireReach</p>
          </div>
          <h1 className="app-title">Find the right job. Reach the right person.</h1>
          <p className="topbar-subtitle">
            Track opportunities, stay organized, and move faster with focused outreach.
          </p>
        </div>
        <div className="topbar-actions">
          <ThemeToggle />
          <button
            className="ghost-btn topbar-logout-btn"
            onClick={handleLogout}
            type="button"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="app-grid">
        <aside className="sidebar glass-side-panel">
          <p className="sidebar-user">
            Signed in as <strong>{user?.email || "unknown user"}</strong>
          </p>
          <nav className="nav-links">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                className={({ isActive }) =>
                  isActive ? "nav-link nav-link-active" : "nav-link"
                }
                to={item.to}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="content-panel">
          <Outlet />
        </main>
      </div>

      <ResumeUploadPromptModal user={user} />
    </div>
    </ResumeParseSyncProvider>
  );
}
