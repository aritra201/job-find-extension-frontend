import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { resetPassword } from "../api/authApi";
import { HIREREACH_LOGO_URL } from "../constants/branding";
import { PasswordField } from "../ui/PasswordField";

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get("token") || "");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      toast.error("Passwords do not match");
      setLoading(false);
      return;
    }
    try {
      const response = await resetPassword({
        token,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      toast.success(response.message || "Password reset successful");
      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1200);
    } catch (err) {
      setError(err.message || "Reset failed");
      toast.error(err.message || "Reset failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <section className="auth-card auth-card-elevated">
        <div className="auth-brand-row">
          <img alt="HireReach logo" className="auth-brand-logo" src={HIREREACH_LOGO_URL} />
          <p className="eyebrow">HireReach</p>
        </div>
        <p className="eyebrow">Reset password</p>
        <h1>Set a new password</h1>
        <p className="muted">Paste the token from your email and choose a new password.</p>
        <form
          className="form-grid"
          onSubmit={handleSubmit}
        >
          <label>
            Reset token
            <input
              autoComplete="off"
              className="input auth-token-input"
              onChange={(event) => setToken(event.target.value)}
              required
              spellCheck={false}
              value={token}
            />
          </label>
          <PasswordField
            autoComplete="new-password"
            label="New password"
            minLength={6}
            onChange={setNewPassword}
            required
            value={newPassword}
          />
          <PasswordField
            autoComplete="new-password"
            label="Confirm password"
            minLength={6}
            onChange={setConfirmPassword}
            required
            value={confirmPassword}
          />
          {error ? (
            <p className="auth-inline-alert auth-inline-alert--error" role="alert">
              {error}
            </p>
          ) : null}
          <button
            className="primary-btn"
            disabled={loading}
            type="submit"
          >
            {loading ? "Resetting..." : "Reset password"}
          </button>
        </form>
        <div className="auth-links auth-links-verify">
          <Link className="ghost-btn auth-link-pill" to="/forgot-password">
            Request new link
          </Link>
          <Link className="ghost-btn auth-link-pill" to="/login">
            Back to login
          </Link>
        </div>
      </section>
    </div>
  );
}

