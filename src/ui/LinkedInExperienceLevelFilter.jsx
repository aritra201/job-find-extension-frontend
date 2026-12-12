import { useEffect, useId, useRef, useState } from "react";
import {
  LINKEDIN_EXPERIENCE_LEVEL_OPTIONS,
  linkedInExperienceSummary,
} from "../constants/linkedinExperience";

/**
 * @param {object} props
 * @param {string[]} props.value Selected f_E codes as strings ("2", "3", …)
 * @param {(next: string[]) => void} props.onChange
 * @param {boolean} [props.disabled]
 */
export function LinkedInExperienceLevelFilter({ value, onChange, disabled = false }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const listId = useId();
  const selected = Array.isArray(value) ? value : [];

  useEffect(() => {
    if (!open) return undefined;
    function onPointerDown(event) {
      if (rootRef.current?.contains(event.target)) return;
      setOpen(false);
    }
    function onKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function toggle(code) {
    if (disabled) return;
    const has = selected.includes(code);
    const next = has
      ? selected.filter((c) => c !== code)
      : [...selected, code].sort((a, b) => Number(a) - Number(b));
    onChange(next);
  }

  function reset() {
    if (disabled) return;
    onChange([]);
    setOpen(false);
  }

  return (
    <div className="linkedin-exp-filter" ref={rootRef}>
      <button
        aria-controls={listId}
        aria-expanded={open}
        className="input linkedin-exp-filter-trigger"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        type="button"
      >
        <span className="linkedin-exp-filter-trigger-label">{linkedInExperienceSummary(selected)}</span>
        <span aria-hidden="true" className="linkedin-exp-filter-caret">
          ▾
        </span>
      </button>

      {open ? (
        <div className="linkedin-exp-filter-panel" id={listId} role="group" aria-label="Experience level">
          <ul className="linkedin-exp-filter-list">
            {LINKEDIN_EXPERIENCE_LEVEL_OPTIONS.map((opt) => {
              const checked = selected.includes(opt.value);
              return (
                <li key={opt.value}>
                  <label className="linkedin-exp-filter-option">
                    <input
                      checked={checked}
                      disabled={disabled}
                      onChange={() => toggle(opt.value)}
                      type="checkbox"
                    />
                    <span>{opt.label}</span>
                  </label>
                </li>
              );
            })}
          </ul>
          <div className="linkedin-exp-filter-actions">
            <button className="text-btn" disabled={disabled || !selected.length} onClick={reset} type="button">
              Reset
            </button>
            <button className="primary-btn linkedin-exp-filter-done" onClick={() => setOpen(false)} type="button">
              Done
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}