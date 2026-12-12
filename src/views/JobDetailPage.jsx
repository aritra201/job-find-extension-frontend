import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { Link, useLocation, useParams } from "react-router-dom";
import { reanalyzeJob } from "../api/jobAnalysisApi";
import { getJobById, retryJobStructure, updateJobApplication } from "../api/jobsApi";
import { JobAnalysisPanel } from "../ui/JobAnalysisPanel";
import {
  jobDescriptionCardTitle,
  OrganizedJobDescription,
} from "../ui/OrganizedJobDescription";
import { JobStatusPill } from "../ui/JobStatusPill";
import { formatDateTimeIST, formatJobSourceLabel } from "../utils/format";
import { isJobScorePipelineBusy } from "../utils/jobMatch";
import { resolveJobsListReturnTo } from "../utils/jobsListNavigation";
import {
  isJobAnalysisRetryable,
  jobAnalysisUserMessage,
  retryAnalysisButtonLabel,
} from "../utils/jobAnalysisUserMessage";
import {
  canRunJobStructure,
  jobStructureUserMessage,
  jobLifecycleStatus,
  structureJobButtonLabel,
} from "../utils/jobStructureUserMessage";

const JOB_STATUS_POLL_MS = 2800;

function formatValue(value) {
  if (value === null || value === undefined || value === "") return "N/A";
  return String(value);
}

export function JobDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const backToJobsList = resolveJobsListReturnTo(location);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [applyBusy, setApplyBusy] = useState(false);
  const [applyMessage, setApplyMessage] = useState("");
  const [structureBusy, setStructureBusy] = useState(false);
  const [analysisRetryBusy, setAnalysisRetryBusy] = useState(false);
  const structureWatchRef = useRef(false);
  const prevAnalysisStatusRef = useRef(null);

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

  useEffect(() => {
    if (!job || !structureWatchRef.current) return;
    if (jobLifecycleStatus(job) === "failed") {
      structureWatchRef.current = false;
      toast.error(jobStructureUserMessage(job.error_message, job.title), {
        autoClose: 7000,
      });
    } else if (jobLifecycleStatus(job) === "ready_for_analysis" && job.parsed_job) {
      structureWatchRef.current = false;
    }
  }, [job]);

  useEffect(() => {
    if (!job) return;
    const cur =
      typeof job.analysis_status === "string" ? job.analysis_status : null;
    const prev = prevAnalysisStatusRef.current;
    if ((prev === "queued" || prev === "processing") && cur === "failed") {
      toast.error(
        jobAnalysisUserMessage(job.analysis_error_message, job.title),
        { autoClose: 8000 },
      );
    }
    prevAnalysisStatusRef.current = cur;
  }, [job]);

  if (loading) {
    return <p>Loading job detail...</p>;
  }

  if (!job) {
    return (
      <section className="section-stack">
        <p className="error-text">{error || "Job not found"}</p>
        <Link className="button-link" to={backToJobsList}>
          Back to jobs
        </Link>
      </section>
    );
  }

  async function handleStructureJob() {
    if (!job?.id || structureBusy || !canRunJobStructure(job)) return;
    setStructureBusy(true);
    setError("");
    try {
      await retryJobStructure(job.id);
      structureWatchRef.current = true;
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
      const message = err.message || "Could not queue job structuring";
      setError(message);
      toast.error(message, { autoClose: 6000 });
    } finally {
      setStructureBusy(false);
    }
  }

  async function handleRetryAnalysis() {
    if (!job?.id || analysisRetryBusy || !isJobAnalysisRetryable(job)) return;
    setAnalysisRetryBusy(true);
    setError("");
    try {
      await reanalyzeJob(job.id);
      setJob((prev) =>
        prev
          ? {
              ...prev,
              analysis_status: "queued",
              analysis_error_message: null,
              analysis_fit_score: null,
              fit_score: null,
            }
          : prev,
      );
      await reloadJob();
    } catch (err) {
      const message = err.message || "Could not retry resume match";
      setError(message);
      toast.error(message, { autoClose: 6000 });
    } finally {
      setAnalysisRetryBusy(false);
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
          <h3 className="job-detail-description-title">{jobDescriptionCardTitle(job)}</h3>
          <div className="job-detail-description-actions">
            {canRunJobStructure(job) ? (
              <button
                className="primary-btn jobs-table-structure-btn"
                disabled={structureBusy}
                onClick={handleStructureJob}
                type="button"
              >
                {structureJobButtonLabel(job, { busy: structureBusy })}
              </button>
            ) : null}
            {isJobAnalysisRetryable(job) ? (
              <button
                className="primary-btn jobs-table-analysis-retry-btn"
                disabled={analysisRetryBusy}
                onClick={handleRetryAnalysis}
                type="button"
              >
                {retryAnalysisButtonLabel({ busy: analysisRetryBusy })}
              </button>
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
        onStructureQueued={() => {
          structureWatchRef.current = true;
        }}
      />

      {error ? <p className="error-text">{error}</p> : null}
      <Link className="button-link" to={backToJobsList}>
        Back to jobs
      </Link>
    </section>
  );
}
