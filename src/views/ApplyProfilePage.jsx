import { useEffect, useState } from "react";
import { getApplyProfile, upsertApplyProfile } from "../api/applyProfileApi";
import { HIREREACH_EXTENSION_DOWNLOAD_URL } from "../constants/extension";
import { applyProfileToForm, applyProfileToPayload, APPLY_PROFILE_EMPTY } from "../utils/applyProfileForm";
import { ApplyProfileResumeSyncModal } from "../ui/ApplyProfileResumeSyncModal";

const WORK_MODES = [
  { value: "any", label: "Any" },
  { value: "remote", label: "Remote" },
  { value: "hybrid", label: "Hybrid" },
  { value: "onsite", label: "On-site" },
];

const NOTICE_PERIOD_PRESETS = [
  { label: "Immediate", days: 0 },
  { label: "15 Days", days: 15 },
  { label: "30 Days", days: 30 },
  { label: "45 Days", days: 45 },
  { label: "60 Days", days: 60 },
  { label: "90 Days", days: 90 },
  { label: "Negotiable", days: null },
];

const CURRENCY_OPTIONS = ["INR", "USD", "EUR", "GBP", "AED", "SGD", "AUD"];

const EMPTY = { ...APPLY_PROFILE_EMPTY, preferred_locations: [] };
const toForm = applyProfileToForm;
const toPayload = applyProfileToPayload;

function experienceLabel(months) {
  if (!months && months !== 0) return "";
  const y = Math.floor(months / 12);
  const m = months % 12;
  if (y === 0) return `${m} month${m !== 1 ? "s" : ""}`;
  if (m === 0) return `${y} year${y !== 1 ? "s" : ""}`;
  return `${y} yr ${m} mo`;
}

export function ApplyProfilePage() {
  const [form, setForm] = useState(EMPTY);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const [importOpen, setImportOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getApplyProfile()
      .then((res) => {
        if (!cancelled) setForm(toForm(res.data));
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message || "Could not load profile");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function set(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function addPreferredLocation() {
    const loc = form.preferred_location_input.trim();
    if (!loc || form.preferred_locations.includes(loc)) return;
    set("preferred_locations", [...form.preferred_locations, loc]);
    set("preferred_location_input", "");
  }

  function removePreferredLocation(loc) {
    set("preferred_locations", form.preferred_locations.filter((l) => l !== loc));
  }

  function applyNoticePreset(preset) {
    set("notice_period_label", preset.label);
    set("notice_period_days", preset.days != null ? String(preset.days) : "");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setSaveMessage("");
    setSaveError("");
    try {
      await upsertApplyProfile(toPayload(form));
      setSaveMessage("Apply profile saved. The extension autofill will now use this data.");
    } catch (err) {
      setSaveError(err.message || "Save failed");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <section className="section-stack">
        <p className="muted">Loading apply profile…</p>
      </section>
    );
  }

  const expMonths = Number(form.total_experience_months);

  return (
    <section className="section-stack">
      <header className="section-head apply-profile-head">
        <div>
          <h2>Job Apply Profile</h2>
          <p className="muted">
            This data supplements your parsed resume during extension autofill — filling CTC, location,
            notice period, and other details that are not in a typical CV.
          </p>
        </div>
        <button className="primary-btn" onClick={() => setImportOpen(true)} type="button">
          Fill from parsed resume
        </button>
      </header>

      <article className="extension-tip-banner apply-profile-extension-tip" role="note">
        <span className="extension-tip-label">Chrome extension</span>
        <div className="extension-tip-body">
          <p className="extension-tip-lead">
            Install the HireReach extension to autofill job applications with this profile plus your parsed
            resume. You can also save a single job from a posting page or run batch Find &amp; Save Jobs from the
            popup.
          </p>
          <ul className="extension-tip-notes muted">
            <li>Download the zip, extract it, then in Chrome open <strong>chrome://extensions</strong> → Developer mode → Load unpacked.</li>
            <li>
              Sign in with the same email and password as this dashboard. Already signed in here? Refresh this
              page, then open the extension — it picks up your session and logs in automatically.
            </li>
            <li>Save this Apply Profile first so autofill can fill CTC, notice period, location, and similar fields.</li>
          </ul>
          <a
            className="ghost-btn extension-tip-download"
            href={HIREREACH_EXTENSION_DOWNLOAD_URL}
            rel="noopener noreferrer"
            target="_blank"
          >
            Download extension
          </a>
        </div>
      </article>

      {loadError ? <p className="error-text">{loadError}</p> : null}

      {importOpen ? (
        <ApplyProfileResumeSyncModal
          initialStep="preview"
          onClose={() => setImportOpen(false)}
          onSaved={async () => {
            setImportOpen(false);
            const res = await getApplyProfile();
            setForm(toForm(res.data));
            setSaveMessage("Imported mapped fields from your latest parsed resume.");
          }}
        />
      ) : null}

      <form className="apply-profile-form" onSubmit={handleSubmit}>

        {/* ── Current role ──────────────────────────────────────── */}
        <div className="card apply-profile-section">
          <h3 className="apply-profile-section-title">Current role</h3>
          <div className="form-grid-two-col">
            <label>
              Current company
              <input
                className="input"
                placeholder="e.g. Infosys"
                value={form.current_company}
                onChange={(e) => set("current_company", e.target.value)}
              />
            </label>
            <label>
              Current designation
              <input
                className="input"
                placeholder="e.g. Software Engineer"
                value={form.current_designation}
                onChange={(e) => set("current_designation", e.target.value)}
              />
            </label>
            <label>
              Total experience (months)
              <div className="apply-exp-row">
                <input
                  className="input"
                  type="number"
                  min="0"
                  max="600"
                  placeholder="e.g. 30"
                  value={form.total_experience_months}
                  onChange={(e) => set("total_experience_months", e.target.value)}
                />
                {expMonths > 0 ? (
                  <span className="apply-exp-label muted">{experienceLabel(expMonths)}</span>
                ) : null}
              </div>
              <span className="apply-field-hint">30 months = 2 years 6 months</span>
            </label>
          </div>
        </div>

        {/* ── CTC ───────────────────────────────────────────────── */}
        <div className="card apply-profile-section">
          <h3 className="apply-profile-section-title">Compensation (CTC)</h3>
          <div className="form-grid-two-col">
            <label>
              Current CTC
              <div className="apply-ctc-row">
                <select
                  className="input apply-ctc-currency"
                  value={form.current_ctc_currency}
                  onChange={(e) => set("current_ctc_currency", e.target.value)}
                >
                  {CURRENCY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input
                  className="input"
                  type="number"
                  min="0"
                  placeholder="e.g. 700000"
                  value={form.current_ctc}
                  onChange={(e) => set("current_ctc", e.target.value)}
                />
              </div>
            </label>
            <div>
              <label style={{ marginBottom: "0.35rem", display: "block" }}>
                Expected CTC range
              </label>
              <div className="apply-ctc-row">
                <select
                  className="input apply-ctc-currency"
                  value={form.expected_ctc_currency}
                  onChange={(e) => set("expected_ctc_currency", e.target.value)}
                >
                  {CURRENCY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input
                  className="input"
                  type="number"
                  min="0"
                  placeholder="Min"
                  value={form.expected_ctc_min}
                  onChange={(e) => set("expected_ctc_min", e.target.value)}
                />
                <span className="muted apply-ctc-sep">–</span>
                <input
                  className="input"
                  type="number"
                  min="0"
                  placeholder="Max"
                  value={form.expected_ctc_max}
                  onChange={(e) => set("expected_ctc_max", e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ── Notice period ─────────────────────────────────────── */}
        <div className="card apply-profile-section">
          <h3 className="apply-profile-section-title">Availability &amp; notice period</h3>
          <div className="apply-notice-presets">
            {NOTICE_PERIOD_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                className={`apply-notice-preset-btn${form.notice_period_label === p.label ? " active" : ""}`}
                onClick={() => applyNoticePreset(p)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="form-grid-two-col" style={{ marginTop: "0.75rem" }}>
            <label>
              Notice period label (shown on forms)
              <input
                className="input"
                placeholder="e.g. 30 Days"
                value={form.notice_period_label}
                onChange={(e) => set("notice_period_label", e.target.value)}
              />
            </label>
            <label>
              Notice period in days (for numeric fields)
              <input
                className="input"
                type="number"
                min="0"
                max="365"
                placeholder="e.g. 30"
                value={form.notice_period_days}
                onChange={(e) => set("notice_period_days", e.target.value)}
              />
            </label>
          </div>
        </div>

        {/* ── Location ──────────────────────────────────────────── */}
        <div className="card apply-profile-section">
          <h3 className="apply-profile-section-title">Current location</h3>
          <div className="form-grid-two-col">
            <label>
              City
              <input className="input" placeholder="e.g. Kolkata" value={form.current_city} onChange={(e) => set("current_city", e.target.value)} />
            </label>
            <label>
              State
              <input className="input" placeholder="e.g. West Bengal" value={form.current_state} onChange={(e) => set("current_state", e.target.value)} />
            </label>
            <label>
              Country
              <input className="input" placeholder="e.g. India" value={form.current_country} onChange={(e) => set("current_country", e.target.value)} />
            </label>
            <label>
              Pincode
              <input className="input" placeholder="e.g. 700001" value={form.current_pincode} onChange={(e) => set("current_pincode", e.target.value)} />
            </label>
          </div>

          <div className="apply-preferred-loc-section">
            <label style={{ display: "block", marginBottom: "0.4rem" }}>
              Preferred locations (autofill multi-select fields)
            </label>
            <div className="apply-preferred-loc-tags">
              {form.preferred_locations.map((loc) => (
                <span key={loc} className="apply-loc-tag">
                  {loc}
                  <button type="button" className="apply-loc-tag-remove" onClick={() => removePreferredLocation(loc)}>×</button>
                </span>
              ))}
            </div>
            <div className="apply-preferred-loc-add-row">
              <input
                className="input"
                placeholder="Type a location and press Add"
                value={form.preferred_location_input}
                onChange={(e) => set("preferred_location_input", e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addPreferredLocation(); } }}
              />
              <button type="button" className="ghost-btn" onClick={addPreferredLocation}>Add</button>
            </div>
          </div>
        </div>

        {/* ── Work preference ───────────────────────────────────── */}
        <div className="card apply-profile-section">
          <h3 className="apply-profile-section-title">Work preference</h3>
          <div className="form-grid-two-col">
            <div>
              <label style={{ display: "block", marginBottom: "0.5rem" }}>Work mode</label>
              <div className="apply-radio-group">
                {WORK_MODES.map((m) => (
                  <label key={m.value} className="apply-radio-label">
                    <input
                      type="radio"
                      name="work_mode_preference"
                      value={m.value}
                      checked={form.work_mode_preference === m.value}
                      onChange={() => set("work_mode_preference", m.value)}
                    />
                    {m.label}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label style={{ display: "block", marginBottom: "0.5rem" }}>Willing to relocate?</label>
              <div className="apply-radio-group">
                {[{ value: "true", label: "Yes" }, { value: "false", label: "No" }].map((opt) => (
                  <label key={opt.value} className="apply-radio-label">
                    <input
                      type="radio"
                      name="willing_to_relocate"
                      value={opt.value}
                      checked={form.willing_to_relocate === opt.value}
                      onChange={() => set("willing_to_relocate", opt.value)}
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── Online profiles ───────────────────────────────────── */}
        <div className="card apply-profile-section">
          <h3 className="apply-profile-section-title">Online profiles</h3>
          <div className="form-grid-two-col">
            <label>
              LinkedIn URL
              <input className="input" type="url" placeholder="https://linkedin.com/in/yourname" value={form.linkedin_url} onChange={(e) => set("linkedin_url", e.target.value)} />
            </label>
            <label>
              GitHub URL
              <input className="input" type="url" placeholder="https://github.com/yourname" value={form.github_url} onChange={(e) => set("github_url", e.target.value)} />
            </label>
            <label>
              Portfolio / website URL
              <input className="input" type="url" placeholder="https://yoursite.com" value={form.portfolio_url} onChange={(e) => set("portfolio_url", e.target.value)} />
            </label>
          </div>
        </div>

        {/* ── Summary note ──────────────────────────────────────── */}
        <div className="card apply-profile-section">
          <h3 className="apply-profile-section-title">Additional notes for autofill</h3>
          <label>
            <span className="apply-field-hint" style={{ display: "block", marginBottom: "0.4rem" }}>
              Anything you want the AI to include when filling open-ended fields (e.g. short intro, key skills emphasis).
            </span>
            <textarea
              className="input textarea"
              rows={4}
              maxLength={3000}
              placeholder="e.g. Experienced backend developer specializing in Node.js and distributed systems..."
              value={form.summary_note}
              onChange={(e) => set("summary_note", e.target.value)}
            />
          </label>
        </div>

        {saveMessage ? <p className="success-text">{saveMessage}</p> : null}
        {saveError ? <p className="error-text">{saveError}</p> : null}

        <button className="primary-btn apply-profile-save-btn" type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save apply profile"}
        </button>
      </form>
    </section>
  );
}
