import { useState } from "react";
import { changePassword, updateProfile } from "../api/authApi";
import { useCountryCodes } from "../hooks/useCountryCodes";
import { useAuth } from "../state/useAuth";
import {
  getPhoneNumberHelperText,
  getPhoneNumberMaxLength,
  sanitizePhoneNumber,
} from "../utils/phoneValidation";
import { PasswordField } from "../ui/PasswordField";

export function ProfilePage() {
  const { countryCodes, loading: countryCodeLoading, error: countryCodeError } = useCountryCodes();
  const { user, reloadUser } = useAuth();
  const [form, setForm] = useState({
    first_name: user?.first_name || "",
    last_name: user?.last_name || "",
    country_code: user?.country_code || "",
    phone_number: user?.phone_number || "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const phoneMaxLength = getPhoneNumberMaxLength(form.country_code);

  const hasPassword = Boolean(user?.has_password);
  const [pwOld, setPwOld] = useState("");
  const [pwNew, setPwNew] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [pwLoading, setPwLoading] = useState(false);
  const [pwMessage, setPwMessage] = useState("");
  const [pwError, setPwError] = useState("");

  const countryOptions = [...countryCodes];
  if (
    form.country_code &&
    !countryOptions.some((item) => item.country_code === form.country_code)
  ) {
    countryOptions.unshift({
      id: "current",
      country_name: "Current",
      country_code: form.country_code,
      iso_code: "",
    });
  }

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function updateCountryCode(value) {
    setForm((prev) => ({
      ...prev,
      country_code: value,
      phone_number: sanitizePhoneNumber(prev.phone_number, value),
    }));
  }

  function updatePhoneNumber(value) {
    updateField("phone_number", sanitizePhoneNumber(value, form.country_code));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    try {
      await updateProfile({
        first_name: form.first_name || undefined,
        last_name: form.last_name || undefined,
        country_code: form.country_code || undefined,
        phone_number: form.phone_number || undefined,
      });
      await reloadUser();
      setMessage("Profile updated successfully");
    } catch (err) {
      setError(err.message || "Profile update failed");
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    setPwLoading(true);
    setPwError("");
    setPwMessage("");
    try {
      const payload = {
        new_password: pwNew,
        confirm_password: pwConfirm,
      };
      if (hasPassword) {
        payload.old_password = pwOld;
      }
      await changePassword(payload);
      await reloadUser();
      setPwMessage(hasPassword ? "Password updated" : "Password created — you can also log in with email and password");
      setPwOld("");
      setPwNew("");
      setPwConfirm("");
    } catch (err) {
      setPwError(err.message || "Could not update password");
    } finally {
      setPwLoading(false);
    }
  }

  return (
    <section className="section-stack">
      <header className="section-head">
        <h2>Profile</h2>
        <p>Update your account details.</p>
      </header>

      <form className="card form-grid form-grid-two-col" onSubmit={handleSubmit}>
        <label>
          First name
          <input
            className="input"
            onChange={(event) => updateField("first_name", event.target.value)}
            value={form.first_name}
          />
        </label>
        <label>
          Last name
          <input
            className="input"
            onChange={(event) => updateField("last_name", event.target.value)}
            value={form.last_name}
          />
        </label>
        <label>
          Country code
          <select className="input" onChange={(event) => updateCountryCode(event.target.value)} value={form.country_code}>
            <option value="">{countryCodeLoading ? "Loading..." : "Select country code"}</option>
            {countryOptions.map((item) => (
              <option key={`${item.id}-${item.country_code}`} value={item.country_code}>
                {item.country_name} ({item.country_code})
              </option>
            ))}
          </select>
        </label>
        {countryCodeError ? <p className="error-text">{countryCodeError}</p> : null}
        <label>
          Phone number
          <input
            className="input"
            inputMode="numeric"
            maxLength={phoneMaxLength}
            onChange={(event) => updatePhoneNumber(event.target.value)}
            placeholder={form.country_code === "+91" ? "Enter 10 digit phone number" : "Enter phone number"}
            value={form.phone_number}
          />
          <span className="field-help-text">{getPhoneNumberHelperText(form.country_code)}</span>
        </label>
        {message ? <p className="success-text">{message}</p> : null}
        {error ? <p className="error-text">{error}</p> : null}
        <button className="primary-btn" disabled={loading} type="submit">
          {loading ? "Saving..." : "Save profile"}
        </button>
      </form>

      <section className="card form-grid" style={{ marginTop: "1.5rem" }}>
        <header>
          <h3 style={{ margin: "0 0 8px" }}>Password</h3>
          {!hasPassword ? (
            <p className="muted" style={{ margin: 0 }}>
              You signed in with Google. Set a password here to use email login and password reset, or use{" "}
              <strong>Forgot password</strong> from the login screen or here to set a New Password.
            </p>
          ) : (
            <p className="muted" style={{ margin: 0 }}>
              Change your account password.
            </p>
          )}
        </header>
        <form className="form-grid" onSubmit={handlePasswordSubmit}>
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
            label={hasPassword ? "New password" : "New password"}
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
          {pwError ? <p className="error-text">{pwError}</p> : null}
          {pwMessage ? <p className="success-text">{pwMessage}</p> : null}
          <button className="primary-btn" disabled={pwLoading} type="submit">
            {pwLoading ? "Saving..." : hasPassword ? "Update password" : "Set password"}
          </button>
        </form>
      </section>
    </section>
  );
}
