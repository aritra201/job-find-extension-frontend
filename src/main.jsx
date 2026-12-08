import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import App from "./App.jsx";
import { GOOGLE_CLIENT_ID } from "./config/google";
import { AuthProvider } from "./state/AuthContext.jsx";
import { ThemeProvider } from "./state/ThemeContext.jsx";
import { AuthThemeToggle } from "./ui/AuthThemeToggle.jsx";
import { ThemedToastContainer } from "./ui/ThemedToastContainer.jsx";
import "react-toastify/dist/ReactToastify.css";
import "./index.css";

const googleId = GOOGLE_CLIENT_ID?.trim();

const appTree = (
  <ThemeProvider>
    <BrowserRouter>
      <AuthProvider>
        <AuthThemeToggle />
        <App />
        <ThemedToastContainer />
      </AuthProvider>
    </BrowserRouter>
  </ThemeProvider>
);

createRoot(document.getElementById("root")).render(
  googleId ? (
    <GoogleOAuthProvider clientId={googleId}>{appTree}</GoogleOAuthProvider>
  ) : (
    appTree
  ),
);
