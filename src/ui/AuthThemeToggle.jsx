import { useLocation } from "react-router-dom";
import { ThemeToggle } from "./ThemeToggle.jsx";

/** Fixed theme control on login/signup and other public routes (hidden under /app). */
export function AuthThemeToggle() {
  const { pathname } = useLocation();
  if (pathname.startsWith("/app")) return null;
  return <ThemeToggle className="theme-toggle-auth-fixed" />;
}