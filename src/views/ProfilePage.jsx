import { useState } from "react";
import { updateProfile } from "../api/authApi";
import { useCountryCodes } from "../hooks/useCountryCodes";
import { useAuth } from "../state/useAuth";
import { ProfilePasswordModal } from "../ui/ProfilePasswordModal";
import {
  getPhoneNumberHelperText,
  getPhoneNumberMaxLength,
  sanitizePhoneNumber,
} from "../utils/phoneValidation";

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
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const hasCountryCode = Boolean(String(form.country_code || "").trim());
  const phoneMaxLength = getPhoneNumberMaxLength(form.country_code);

  const hasPassword = Boolean(user?.has_password);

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
      phone_number: value ? sanitizePhoneNumber(prev.phone_number, value) : "",
    }));
  }

  function updatePhoneNumber(value) {
    if (!String(form.country_code || "").trim()) {
      return;
    }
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

  return (
    <section className="section-stack">
      <header className="section-head">
        <h2>My Profile</h2>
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
            disabled={!hasCountryCode}
            inputMode="numeric"
            maxLength={phoneMaxLength}
            onChange={(event) => updatePhoneNumber(event.target.value)}
            placeholder={
              hasCountryCode
                ? form.country_code === "+91"
                  ? "Enter 10 digit phone number"
                  : "Enter phone number"
                : "Select a country code first"
            }
            value={form.phone_number}
          />
          <span className="field-help-text">{getPhoneNumberHelperText(form.country_code)}</span>
        </label>
        {message ? <p className="success-text">{message}</p> : null}
        {error ? <p className="error-text">{error}</p> : null}
        <button className="primary-btn" disabled={loading} type="submit">
          {loading ? "Saving..." : "Save profile"}
        </button>

        <div className="profile-password-row">
          <div className="profile-password-row-copy">
            <strong className="profile-password-row-title">Password</strong>
            <p className="muted profile-password-row-hint">
              {hasPassword
                ? "Update your sign-in password."
                : "Add a password for email login (optional if you use Google)."}
            </p>
          </div>
          <button
            className="ghost-btn profile-password-open-btn"
            onClick={() => setPasswordModalOpen(true)}
            type="button"
          >
            {hasPassword ? "Change password" : "Set password"}
          </button>
        </div>
      </form>

      <ProfilePasswordModal
        hasPassword={hasPassword}
        onClose={() => setPasswordModalOpen(false)}
        onUpdated={reloadUser}
        open={passwordModalOpen}
      />
    </section>
  );
}