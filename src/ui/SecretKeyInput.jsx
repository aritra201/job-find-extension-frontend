import { useState } from "react";
import { IconEye } from "./IconEye.jsx";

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