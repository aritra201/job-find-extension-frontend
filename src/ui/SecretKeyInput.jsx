import { useState } from "react";

function IconEye({ hidden }) {
  if (hidden) {
    return (
      <svg aria-hidden className="ai-key-icon-svg" viewBox="0 0 24 24">
        <path
          d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
        />
        <path d="M1 1l22 22" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      </svg>
    );
  }
  return (
    <svg aria-hidden className="ai-key-icon-svg" viewBox="0 0 24 24">
      <path
        d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <circle cx="12" cy="12" fill="none" r="3" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

/** Password-style API key field with eye toggle (Add / Edit key modals). */
export function SecretKeyInput({
  value,
  onChange,
  placeholder,
  required = false,
  autoComplete = "off",
  id,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="password-wrap secret-key-wrap">
      <input
        autoComplete={autoComplete}
        className="input password-input secret-key-input"
        id={id}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        type={visible ? "text" : "password"}
        value={value}
      />
      <button
        aria-label={visible ? "Hide API key" : "Show API key"}
        aria-pressed={visible}
        className="secret-key-toggle-btn"
        onClick={() => setVisible((v) => !v)}
        type="button"
      >
        <IconEye hidden={visible} />
      </button>
    </div>
  );
}