import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { forgotPassword } from "../api/authApi";
import { HIREREACH_LOGO_URL } from "../constants/branding";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");
    try {
      const response = await forgotPassword({ email });
      const successText =
        response.message ||
        "If this email is registered, we sent a password reset link. Check your inbox.";
      setMessage(successText);
      toast.success(successText, { autoClose: 6000 });
    } catch (err) {
      const failText = err.message || "Request failed";
      setError(failText);
      toast.error(failText);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <section className="auth-card auth-card-elevated">
        <div className="auth-brand-row">
          <img
            alt="HireReach logo"
            className="auth-brand-logo"
            src={HIREREACH_LOGO_URL}
          />
          {/* <p className="eyebrow">HireReach</p> */}
        </div>
        <p className="eyebrow">Password Recovery</p>
        <h1>Request a reset link</h1>
        <p className="muted">Enter your account email and we’ll send you a link to set a new password.</p>
        <form
          className="form-grid"
          onSubmit={handleSubmit}
        >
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
          {message ? (
            <p className="auth-inline-alert auth-inline-alert--success" role="status">
              {message}
            </p>
          ) : null}
          {error ? (
            <p className="auth-inline-alert auth-inline-alert--error" role="alert">
              {error}
            </p>
          ) : null}
          <button className="primary-btn" disabled={loading} type="submit">
            {loading ? "Sending..." : message ? "Send again" : "Send reset request"}
          </button>
        </form>
        <div className="auth-links auth-links-verify">
          <Link className="ghost-btn auth-link-pill" to="/login">
            Back to login
          </Link>
        </div>
      </section>
    </div>
  );
}


