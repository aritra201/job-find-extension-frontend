import { ToastContainer } from "react-toastify";
import { useTheme } from "../state/useTheme.js";

export function ThemedToastContainer() {
  const { theme } = useTheme();
  return (
    <ToastContainer
      autoClose={2500}
      newestOnTop
      pauseOnFocusLoss={false}
      position="top-right"
      theme={theme === "dark" ? "dark" : "light"}
    />
  );
}