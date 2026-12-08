import { useTheme } from "../state/useTheme.js";

/**
 * @param {{ className?: string, showLabel?: boolean }} props
 */
export function ThemeToggle({ className = "", showLabel = true }) {
  const { theme, toggleTheme, isDark } = useTheme();

  return (
    <button
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className={["theme-toggle", className].filter(Boolean).join(" ")}
      onClick={toggleTheme}
      title={isDark ? "Light mode" : "Dark mode"}
      type="button"
    >
      <span className="theme-toggle-icon" aria-hidden="true">
        {isDark ? "☀" : "☾"}
      </span>
      {showLabel ? (
        <span className="theme-toggle-label">{theme === "dark" ? "Light" : "Dark"}</span>
      ) : null}
    </button>
  );
}