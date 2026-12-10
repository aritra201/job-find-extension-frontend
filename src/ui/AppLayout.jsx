import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { HIREREACH_LOGO_URL } from "../constants/branding";
import { useAuth } from "../state/useAuth";
import { ResumeParseSyncProvider } from "../state/ResumeParseSyncContext";
import { ResumeUploadPromptModal } from "./ResumeUploadPromptModal";
import { ThemeToggle } from "./ThemeToggle.jsx";
import { scrollAppToTop } from "../utils/scrollAppToTop";

const navItems = [
  { to: "/app/dashboard", label: "Dashboard" },
  { to: "/app/resumes", label: "Resumes" },
  { to: "/app/find-jobs", label: "Find Your Jobs" },
  { to: "/app/jobs", label: "Saved Jobs" },
  { to: "/app/jobs/applied", label: "Applied Jobs" },
  { to: "/app/apply-profile", label: "Job Profile" },
  { to: "/app/api-keys", label: "API Key Config" },
  { to: "/app/profile", label: "My Profile" },
];

function MobileMenuIcon({ open }) {
  return (
    <span aria-hidden className={`mobile-menu-icon${open ? " is-open" : ""}`}>
      <span />
      <span />
      <span />
    </span>
  );
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    setMobileNavOpen(false);
    scrollAppToTop();
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileNavOpen) return undefined;
    function onKeyDown(event) {
      if (event.key === "Escape") {
        setMobileNavOpen(false);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileNavOpen]);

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
            {/* <p className="eyebrow">HireReach</p> */}
          </div>
          <h1 className="app-title">Find the right job. Reach the right person.</h1>
          <p className="topbar-subtitle">
            Track opportunities, stay organized, and move faster with focused outreach.
          </p>
        </div>
        <div className="topbar-actions">
          <button
            aria-controls="app-sidebar-nav"
            aria-expanded={mobileNavOpen}
            aria-label={mobileNavOpen ? "Close navigation menu" : "Open navigation menu"}
            className="mobile-menu-btn"
            onClick={() => setMobileNavOpen((open) => !open)}
            type="button"
          >
            <MobileMenuIcon open={mobileNavOpen} />
            <span className="mobile-menu-btn-text">Menu</span>
          </button>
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

      <button
        aria-hidden={!mobileNavOpen}
        aria-label="Close navigation menu"
        className={`mobile-nav-backdrop${mobileNavOpen ? " is-open" : ""}`}
        onClick={() => setMobileNavOpen(false)}
        tabIndex={mobileNavOpen ? 0 : -1}
        type="button"
      />

      <div className="app-grid">
        <aside
          className={`sidebar glass-side-panel${mobileNavOpen ? " is-open" : ""}`}
          id="app-sidebar-nav"
        >
          <div className="sidebar-mobile-header">
            <p className="eyebrow">Navigation</p>
            <button
              aria-label="Close navigation menu"
              className="mobile-menu-close"
              onClick={() => setMobileNavOpen(false)}
              type="button"
            >
              ×
            </button>
          </div>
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
                onClick={() => setMobileNavOpen(false)}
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
