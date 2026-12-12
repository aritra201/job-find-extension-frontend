import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getJobById, retryJobStructure, updateJobApplication } from "../api/jobsApi";
import { JobAnalysisPanel } from "../ui/JobAnalysisPanel";
import { OutreachPanel } from "../ui/OutreachPanel";
import { OrganizedJobDescription } from "../ui/OrganizedJobDescription";
import { JobStatusPill } from "../ui/JobStatusPill";
import { formatDateTimeIST, formatJobSourceLabel } from "../utils/format";
import { isJobScorePipelineBusy } from "../utils/jobMatch";

const JOB_STATUS_POLL_MS = 2800;

function canStructureJob(job) {
  if (!job) return false;
  if (job.parsed_job || job.status === "processing") return false;
  return job.status === "failed" || job.status === "captured";
}

function formatValue(value) {
  if (value === null || value === undefined || value === "") return "N/A";
  return String(value);
}

export function JobDetailPage() {
  const { id } = useParams();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [applyBusy, setApplyBusy] = useState(false);
  const [applyMessage, setApplyMessage] = useState("");
  const [structureBusy, setStructureBusy] = useState(false);

  const reloadJob = useCallback(async () => {
    if (!id) return;
    try {
      const response = await getJobById(id);
      setJob(response.data);
    } catch {
      /* keep existing job on refresh failure */
    }
  }, [id]);

  useEffect(() => {
    async function loadJob() {
      setLoading(true);
      setError("");
      try {
        const response = await getJobById(id);
        setJob(response.data);
      } catch (err) {
        setError(err.message || "Could not load job detail");
      } finally {
        setLoading(false);
      }
    }
    loadJob();
  }, [id]);

  useEffect(() => {
    const structuring = job?.status === "processing";
    const matching = isJobScorePipelineBusy(job);
    if (!structuring && !matching) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      reloadJob();
    }, matching ? 1600 : JOB_STATUS_POLL_MS);
    return () => window.clearInterval(timer);
  }, [job?.status, job?.analysis_status, reloadJob]);

  if (loading) {
    return <p>Loading job detail...</p>;
  }

  if (!job) {
    return (
      <section className="section-stack">
        <p className="error-text">{error || "Job not found"}</p>
        <Link
          className="button-link"
          to="/app/jobs"
        >
          Back to jobs
        </Link>
      </section>
    );
  }

  async function handleStructureJob() {
    if (!job?.id || structureBusy || !canStructureJob(job)) return;
    setStructureBusy(true);
    setError("");
    try {
      await retryJobStructure(job.id);
      setJob((prev) =>
        prev
          ? {
              ...prev,
              status: "processing",
              error_message: null,
              analysis_status: "queued",
              analysis_fit_score: null,
              fit_score: null,
            }
          : prev,
      );
      await reloadJob();
    } catch (err) {
      setError(err.message || "Could not queue job structuring");
    } finally {
      setStructureBusy(false);
    }
  }

  async function handleApplicationToggle() {
    if (!job?.id || applyBusy) return;
    setApplyBusy(true);
    setApplyMessage("");
    setError("");
    try {
      const response = await updateJobApplication(job.id, {
        is_applied: !job.is_applied,
      });
      setJob(response.data);
      setApplyMessage(
        response.data?.is_applied
          ? "Job marked as applied."
          : "Job removed from applied jobs."
      );
    } catch (err) {
      setError(err.message || "Could not update application status");
    } finally {
      setApplyBusy(false);
    }
  }

  return (
    <section className="section-stack">
      <header className="section-head">
        <h2>Job detail</h2>
        <p>Full captured job payload and lifecycle details (IST time format).</p>
        <div className="inline-actions">
          <button
            className={job.is_applied ? "ghost-btn" : "primary-btn"}
            type="button"
            onClick={handleApplicationToggle}
            disabled={applyBusy}
          >
            {applyBusy
              ? "Saving..."
              : job.is_applied
                ? "Remove from applied"
                : "Mark as applied"}
          </button>
          {job.is_applied ? (
            <Link className="text-btn" to="/app/jobs/applied">
              View applied jobs
            </Link>
          ) : null}
        </div>
        {applyMessage ? <p className="success-text">{applyMessage}</p> : null}
      </header>
      <article className="card detail-grid detail-grid-structured">
        <p>
          <strong>Title:</strong> {job.title}
        </p>
        {/* <p>
          <strong>User ID:</strong> {formatValue(job.user_id)}
        </p> */}
        <p>
          <strong>Company:</strong> {job.company_name}
        </p>
        <p>
          <strong>Location:</strong> {formatValue(job.location)}
        </p>
        <p>
          <strong>Work mode:</strong> {formatValue(job.work_mode)}
        </p>
        <p>
          <strong>Work time:</strong> {formatValue(job.work_time)}
        </p>
        <p>
          <strong>Salary:</strong> {formatValue(job.salary)}
        </p>
        <p>
          <strong>Employment type:</strong> {formatValue(job.employment_type)}
        </p>
        <p>
          <strong>Experience level:</strong> {formatValue(job.experience_level)}
        </p>
        <p>
          <strong>Source platform:</strong> {formatJobSourceLabel(job.source_platform)}
        </p>
        <p className="job-detail-source-row">
          <strong>Source URL:</strong>{" "}
          {job.source_url ? (
            <a
              className="posting-link-btn"
              href={job.source_url}
              rel="noreferrer"
              target="_blank"
            >
              Open posting
            </a>
          ) : (
            "N/A"
          )}
        </p>
        <p>
          <strong>Status:</strong> <JobStatusPill job={job} />
        </p>
        <p>
          <strong>Applied:</strong> {job.is_applied ? "Yes" : "No"}
        </p>
        <p>
          <strong>Scraped at (IST):</strong>{" "}
          {formatDateTimeIST(job.createdAt || job.created_at)}
        </p>
        <p>
          <strong>Applied at (IST):</strong> {formatValue(formatDateTimeIST(job.applied_date))}
        </p>
        <div>
          <strong>Skills:</strong>
          <p>{job.skills?.length ? job.skills.join(", ") : "None"}</p>
        </div>
      </article>

      <article className="card job-detail-description-card">
        <div className="job-detail-description-head">
          <h3 className="job-detail-description-title">Description</h3>
          <div className="job-detail-description-actions">
            {canStructureJob(job) ? (
              <button
                className="primary-btn jobs-table-structure-btn"
                disabled={structureBusy}
                onClick={handleStructureJob}
                type="button"
              >
                {structureBusy ? "Queueing…" : "Structure job desc"}
              </button>
            ) : null}
            {job.status === "processing" && !job.parsed_job ? (
              <span className="muted job-detail-structuring-hint">Structuring in progress…</span>
            ) : null}
          </div>
        </div>
        <OrganizedJobDescription job={job} />
      </article>

      <JobAnalysisPanel
        job={job}
        jobId={job.id}
        jobStatus={job.status}
        onJobUpdated={reloadJob}
      />

      <OutreachPanel jobId={job.id} analysisStatus={job.analysis_status ?? ""} />

      <article className="card detail-grid detail-grid-json">
        <details>
          <summary>Structured JSON (parsed_job)</summary>
          <pre className="code-block">
            {JSON.stringify(job.parsed_job, null, 2)}
          </pre>
        </details>
        <details>
          <summary>Raw payload JSON</summary>
          <pre className="code-block">{JSON.stringify(job.raw_payload, null, 2)}</pre>
        </details>
        <details>
          <summary>Extracted metadata JSON</summary>
          <pre className="code-block">{JSON.stringify(job.extracted_metadata, null, 2)}</pre>
        </details>
      </article>
      {error ? <p className="error-text">{error}</p> : null}
      <Link
        className="button-link"
        to="/app/jobs"
      >
        Back to jobs
      </Link>
    </section>
  );
}
