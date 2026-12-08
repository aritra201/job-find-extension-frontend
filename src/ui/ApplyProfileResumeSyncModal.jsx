import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import {
  suggestApplyProfileFromLatestResume,
  suggestApplyProfileFromResume,
  upsertApplyProfile,
} from "../api/applyProfileApi";
import { applyProfileToForm, applyProfileToPayload } from "../utils/applyProfileForm";
import { ModalLayer } from "./ModalLayer";

/**
 * @param {object} props
 * @param {number} [props.resumeId]
 * @param {"prompt"|"preview"} [props.initialStep]
 */
export function ApplyProfileResumeSyncModal({
  resumeId,
  initialStep = "prompt",
  onClose,
  onSaved,
}) {
  const [step, setStep] = useState(initialStep);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [meta, setMeta] = useState(null);
  const [preview, setPreview] = useState([]);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (step !== "preview") return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = resumeId
          ? await suggestApplyProfileFromResume(resumeId)
          : await suggestApplyProfileFromLatestResume();
        if (cancelled) return;
        const data = res.data;
        setMeta({ file_name: data.file_name, resume_id: data.resume_id });
        setPreview(data.preview ?? []);
        setForm(applyProfileToForm(data.merged));
      } catch (err) {
        if (!cancelled) setError(err.message || "Could not load mapping");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [step, resumeId]);

  function setField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSave() {
    setSaving(true);
    setError("");
    try {
      await upsertApplyProfile(applyProfileToPayload(form));
      toast.success("Apply profile updated from resume data");
      onSaved?.();
      onClose?.();
    } catch (err) {
      setError(err.message || "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalLayer backdropClassName="modal-backdrop resume-upload-modal-backdrop">
      <div
        aria-labelledby="apply-profile-sync-title"
        aria-modal="true"
        className="modal-card resume-upload-modal-card apply-profile-sync-modal apply-profile-sync-modal-shell"
        role="dialog"
      >
        {step === "prompt" ? (
          <>
            <header className="apply-profile-sync-modal-header">
              <div className="resume-upload-modal-header">
                <h3 id="apply-profile-sync-title">Save extract to Apply Profile?</h3>
                <button aria-label="Close" className="resume-upload-modal-close" onClick={onClose} type="button">
                  ×
                </button>
              </div>
              <p className="muted apply-profile-sync-intro">
                Resume extraction is complete. Map structured fields (role, company, location, links, summary)
                into your <strong>Apply Profile</strong> to help job search and autofill. You can review and edit
                before saving.
              </p>
            </header>
            <div className="apply-profile-sync-modal-scroll">
              <div className="modal-actions resume-upload-modal-actions">
                <button className="ghost-btn" onClick={onClose} type="button">
                  Skip for now
                </button>
                <button className="primary-btn" onClick={() => setStep("preview")} type="button">
                  Preview &amp; save
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <header className="apply-profile-sync-modal-header">
              <div className="resume-upload-modal-header">
                <h3 id="apply-profile-sync-title">Mapped fields preview</h3>
                <button aria-label="Close" className="resume-upload-modal-close" onClick={onClose} type="button">
                  ×
                </button>
              </div>
              {meta ? (
                <p className="muted apply-profile-sync-source">
                  From <strong>{meta.file_name}</strong> — empty profile fields are filled from extract; edit
                  anything below.
                </p>
              ) : null}
            </header>
            <div className="apply-profile-sync-modal-scroll">
            {loading ? <p className="muted">Loading mapping…</p> : null}
            {error ? <p className="error-text">{error}</p> : null}
            {!loading && preview.length ? (
              <div className="table-wrap apply-profile-mapping-wrap">
              <table className="table apply-profile-mapping-table">
                <thead>
                  <tr>
                    <th>Apply profile field</th>
                    <th>Value from resume</th>
                    <th>Source</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.map((row) => (
                    <tr key={row.field}>
                      <td>{row.label}</td>
                      <td>{row.value}</td>
                      <td className="muted">{row.source}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            ) : null}
            {form ? (
              <form
                className="form-grid apply-profile-sync-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSave();
                }}
              >
                <label>
                  Current company
                  <input
                    className="input"
                    onChange={(e) => setField("current_company", e.target.value)}
                    value={form.current_company}
                  />
                </label>
                <label>
                  Current designation
                  <input
                    className="input"
                    onChange={(e) => setField("current_designation", e.target.value)}
                    value={form.current_designation}
                  />
                </label>
                <label>
                  Total experience (months)
                  <input
                    className="input"
                    inputMode="numeric"
                    onChange={(e) => setField("total_experience_months", e.target.value)}
                    type="number"
                    value={form.total_experience_months}
                  />
                </label>
                <label>
                  City
                  <input className="input" onChange={(e) => setField("current_city", e.target.value)} value={form.current_city} />
                </label>
                <label>
                  State
                  <input className="input" onChange={(e) => setField("current_state", e.target.value)} value={form.current_state} />
                </label>
                <label>
                  Country
                  <input
                    className="input"
                    onChange={(e) => setField("current_country", e.target.value)}
                    value={form.current_country}
                  />
                </label>
                <label>
                  LinkedIn URL
                  <input
                    className="input"
                    onChange={(e) => setField("linkedin_url", e.target.value)}
                    value={form.linkedin_url}
                  />
                </label>
                <label>
                  GitHub URL
                  <input className="input" onChange={(e) => setField("github_url", e.target.value)} value={form.github_url} />
                </label>
                <label>
                  Portfolio URL
                  <input
                    className="input"
                    onChange={(e) => setField("portfolio_url", e.target.value)}
                    value={form.portfolio_url}
                  />
                </label>
                <label>
                  Summary note
                  <textarea
                    className="input"
                    onChange={(e) => setField("summary_note", e.target.value)}
                    rows={4}
                    value={form.summary_note}
                  />
                </label>
                <div className="modal-actions resume-upload-modal-actions">
                  <button className="ghost-btn" onClick={onClose} type="button">
                    Cancel
                  </button>
                  <button className="primary-btn" disabled={saving} type="submit">
                    {saving ? "Saving…" : "Save to Apply Profile"}
                  </button>
                </div>
              </form>
            ) : null}
            </div>
          </>
        )}
      </div>
    </ModalLayer>
  );
}