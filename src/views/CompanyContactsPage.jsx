import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  listCompanyContacts,
  selectCompanyContact,
} from "../api/companyContactsApi";
import { formatDateTimeIST } from "../utils/format";

export function CompanyContactsPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toggleBusyId, setToggleBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await listCompanyContacts({ limit: 150 });
      setRows(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.message || "Could not load company contacts");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleToggle(contact) {
    setToggleBusyId(contact.id);
    setError("");
    try {
      await selectCompanyContact(contact.id, !contact.selected_for_outreach);
      await load();
    } catch (err) {
      setError(err.message || "Could not update contact");
    } finally {
      setToggleBusyId(null);
    }
  }

  return (
    <section className="section-stack">
      <header className="section-head">
        <h2>Company contacts</h2>
        <p>
          People captured from company sites or LinkedIn company pages via the extension.
          Use <strong>Mark for outreach</strong> to flag who you want to reference when
          drafting messages on a job.
        </p>
      </header>

      <article className="card jobs-table-card">
        <div className="jobs-controls">
          <button className="text-btn" disabled={loading} onClick={() => void load()} type="button">
            Refresh
          </button>
          <p className="muted" style={{ margin: 0, flex: 1 }}>
            Tip: open a team or careers page, run <strong>Capture company page</strong> in the
            HireReach extension, optionally link a saved job id.
          </p>
        </div>

        {error ? <p className="error-text">{error}</p> : null}
        {loading ? <p>Loading…</p> : null}
        {!loading && rows.length === 0 ? (
          <p>No company contacts yet. Capture a page with the browser extension.</p>
        ) : null}
        {!loading && rows.length > 0 ? (
          <div className="table-wrap">
            <table className="table table-jobs">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Name</th>
                  <th>Title</th>
                  <th>Email</th>
                  <th>LinkedIn</th>
                  <th>Job</th>
                  <th>Source</th>
                  <th>Saved (IST)</th>
                  <th>Outreach</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td>{c.company?.name ?? "—"}</td>
                    <td>{c.full_name || "—"}</td>
                    <td>{c.title || "—"}</td>
                    <td>{c.email || "—"}</td>
                    <td>
                      {c.linkedin_profile_url ? (
                        <a href={c.linkedin_profile_url} rel="noreferrer" target="_blank">
                          Profile
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      {c.job_id ? (
                        <Link className="text-btn" to={`/app/jobs/${c.job_id}`}>
                          #{c.job_id}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>{c.source}</td>
                    <td>{formatDateTimeIST(c.created_at || c.createdAt)}</td>
                    <td className="inline-actions">
                      <button
                        className="text-btn"
                        disabled={toggleBusyId === c.id}
                        onClick={() => void handleToggle(c)}
                        type="button"
                      >
                        {c.selected_for_outreach ? "Unmark" : "Mark for outreach"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </article>
    </section>
  );
}
