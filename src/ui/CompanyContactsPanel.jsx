import { useCallback, useEffect, useState } from "react";
import {
  listCompanyContacts,
  selectCompanyContact,
} from "../api/companyContactsApi";
import { formatDateTimeIST } from "../utils/format";

/**
 * Saved company contacts linked to this job (from extension capture with job id).
 */
export function CompanyContactsPanel({ jobId }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    if (!jobId) return;
    setLoading(true);
    setError("");
    try {
      const res = await listCompanyContacts({ job_id: jobId });
      setRows(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.message || "Could not load company contacts");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleToggle(contact) {
    setBusyId(contact.id);
    try {
      await selectCompanyContact(contact.id, !contact.selected_for_outreach);
      await load();
    } catch (err) {
      setError(err.message || "Update failed");
    } finally {
      setBusyId(null);
    }
  }

  if (!jobId) return null;

  return (
    <article className="card job-detail-description-card">
      <header className="section-head" style={{ marginBottom: "0.75rem" }}>
        <h3>Saved company contacts</h3>
        <p className="muted" style={{ margin: 0 }}>
          Captured from company or LinkedIn company pages with the extension (linked to this job).
        </p>
      </header>
      {error ? <p className="error-text">{error}</p> : null}
      {loading ? <p className="muted">Loading…</p> : null}
      {!loading && rows.length === 0 ? (
        <p className="muted">
          None linked to this job yet. On a company site, use the extension’s{" "}
          <strong>Capture company page</strong> and enter this job id ({jobId}) before saving.
        </p>
      ) : null}
      {!loading && rows.length > 0 ? (
        <ul className="contact-list" style={{ marginTop: "0.5rem" }}>
          {rows.map((c) => (
            <li className="contact-card" key={c.id}>
              <div className="contact-card-name">
                {c.full_name || <span className="muted">Unknown name</span>}
                {c.title ? <span className="contact-role">{c.title}</span> : null}
              </div>
              {c.email ? (
                <a className="contact-link" href={`mailto:${c.email}`} rel="noreferrer">
                  ✉ {c.email}
                </a>
              ) : null}
              {c.linkedin_profile_url ? (
                <a
                  className="contact-link"
                  href={c.linkedin_profile_url}
                  rel="noreferrer"
                  target="_blank"
                >
                  LinkedIn
                </a>
              ) : null}
              <p className="muted contact-hint" style={{ fontSize: "0.85rem" }}>
                {c.company?.name ? `${c.company.name} · ` : ""}
                {formatDateTimeIST(c.created_at || c.createdAt)}
              </p>
              <button
                className="ghost-btn"
                disabled={busyId === c.id}
                onClick={() => void handleToggle(c)}
                style={{ marginTop: "0.35rem" }}
                type="button"
              >
                {c.selected_for_outreach ? "Unmark for outreach" : "Mark for outreach"}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}
