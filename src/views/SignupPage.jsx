import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { signupStart } from "../api/authApi";
import { GoogleAuthButtons } from "../components/GoogleAuthButtons";
import { HIREREACH_LOGO_URL } from "../constants/branding";
import { useAuth } from "../state/useAuth";
import { PasswordField } from "../ui/PasswordField";

export function SignupPage() {
  const navigate = useNavigate();
  const { completeSessionFromAuthPayload } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await signupStart({ email: email.trim(), password });
      if (response?.data?.dev_otp != null) {
        toast.info(`Dev OTP: ${response.data.dev_otp}`, { autoClose: 8000 });
      }
      toast.success(response.message || "Check your email for a verification code.");
      navigate("/signup/verify", {
        replace: false,
        state: { email: email.trim(), password },
      });
    } catch (err) {
      setError(err.message || "Signup failed");
      toast.error(err.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <section className="auth-card auth-card-elevated">
        <div className="auth-brand-row">
          <img alt="HireReach logo" className="auth-brand-logo" src={HIREREACH_LOGO_URL} />
          {/* <p className="eyebrow">HireReach</p> */}
        </div>
        <p className="eyebrow">Create account</p>
        <h1>Sign up with email</h1>
        <p className="muted">We’ll email you a 4-digit code to verify, then you’re in.</p>

        <GoogleAuthButtons
          intent="signup"
          onError={(err) => {
            setError(err.message);
            toast.error(err.message);
          }}
          onSuccess={(data) => {
            completeSessionFromAuthPayload(data);
            toast.success("Signed in with Google");
            navigate("/app/dashboard", { replace: true });
          }}
        />

        <p className="auth-divider">or continue with email</p>

        <form className="form-grid" onSubmit={handleSubmit}>
          <label>
            Email
            <input
              autoComplete="email"
              className="input"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>
          <PasswordField
            autoComplete="new-password"
            label="Password"
            minLength={6}
            onChange={setPassword}
            required
            value={password}
          />
          {error ? <p className="error-text">{error}</p> : null}
          <button className="primary-btn" disabled={loading} type="submit">
            {loading ? "Sending code..." : "Send verification code"}
          </button>
        </form>
        <div className="auth-links">
          <Link className="ghost-btn auth-link-pill" to="/login">
            Login
          </Link>
          <Link className="ghost-btn auth-link-pill" to="/forgot-password">
            Forgot password
          </Link>
        </div>
      </section>
    </div>
  );
}
