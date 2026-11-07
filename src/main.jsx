import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { ToastContainer } from "react-toastify";
import App from "./App.jsx";
import { GOOGLE_CLIENT_ID } from "./config/google";
import { AuthProvider } from "./state/AuthContext.jsx";
import "react-toastify/dist/ReactToastify.css";
import "./index.css";

const googleId = GOOGLE_CLIENT_ID?.trim();

const appTree = (
  <BrowserRouter>
    <AuthProvider>
      <App />
      <ToastContainer
        autoClose={2500}
        newestOnTop
        pauseOnFocusLoss={false}
        position="top-right"
      />
    </AuthProvider>
  </BrowserRouter>
);

createRoot(document.getElementById("root")).render(
  googleId ? (
    <GoogleOAuthProvider clientId={googleId}>{appTree}</GoogleOAuthProvider>
  ) : (
    appTree
  ),
);
