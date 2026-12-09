import { useState } from "react";
import { toast } from "react-toastify";
import { changePassword } from "../api/authApi";
import { ModalLayer } from "./ModalLayer";
import { PasswordField } from "./PasswordField";

export function ProfilePasswordModal({ open, hasPassword, onClose, onUpdated }) {
  const [pwOld, setPwOld] = useState("");
  const [pwNew, setPwNew] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState("");

  if (!open) {
    return null;
  }

  function handleClose() {
    setPwOld("");
    setPwNew("");
    setPwConfirm("");
    setPwError("");
    onClose?.();
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    setPwLoading(true);
    setPwError("");
    try {
      const payload = {
        new_password: pwNew,
        confirm_password: pwConfirm,
      };
      if (hasPassword) {
        payload.old_password = pwOld;
      }
      await changePassword(payload);
      await onUpdated?.();
      const successText = hasPassword
        ? "Password updated"
        : "Password created — you can also log in with email and password";
      toast.success(successText);
      handleClose();
    } catch (err) {
      const message = err.message || "Could not update password";
      setPwError(message);
      toast.error(message);
    } finally {
      setPwLoading(false);
    }
  }

  const title = hasPassword ? "Change password" : "Set password";

  return (
    <ModalLayer backdropClassName="modal-backdrop resume-upload-modal-backdrop">
      <div
        aria-labelledby="profile-password-modal-title"
        aria-modal="true"
        className="modal-card-solid profile-password-modal"
        role="dialog"
      >
        <div className="resume-upload-modal-header">
          <h3 id="profile-password-modal-title">{title}</h3>
          <button aria-label="Close" className="resume-upload-modal-close" onClick={handleClose} type="button">
            ×
          </button>
        </div>
        {!hasPassword ? (
          <p className="muted profile-password-modal-copy">
            You signed in with Google. Set a password to use email login and password reset.
          </p>
        ) : (
          <p className="muted profile-password-modal-copy">Enter your current password, then choose a new one.</p>
        )}
        <form className="form-grid profile-password-modal-form" onSubmit={handlePasswordSubmit}>
          {hasPassword ? (
            <PasswordField
              autoComplete="current-password"
              label="Current password"
              onChange={setPwOld}
              required
              value={pwOld}
            />
          ) : null}
          <PasswordField
            autoComplete="new-password"
            label="New password"
            minLength={6}
            onChange={setPwNew}
            required
            value={pwNew}
          />
          <PasswordField
            autoComplete="new-password"
            label="Confirm password"
            minLength={6}
            onChange={setPwConfirm}
            required
            value={pwConfirm}
          />
          {pwError ? (
            <p className="auth-inline-alert auth-inline-alert--error" role="alert">
              {pwError}
            </p>
          ) : null}
          <div className="modal-actions resume-upload-modal-actions profile-password-modal-actions">
            <button className="ghost-btn" onClick={handleClose} type="button">
              Cancel
            </button>
            <button className="primary-btn" disabled={pwLoading} type="submit">
              {pwLoading ? "Saving..." : hasPassword ? "Update password" : "Set password"}
            </button>
          </div>
        </form>
      </div>
    </ModalLayer>
  );
}