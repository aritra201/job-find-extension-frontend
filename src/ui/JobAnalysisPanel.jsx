import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { getJobAnalysis, reanalyzeJob } from "../api/jobAnalysisApi";
import { retryJobStructure } from "../api/jobsApi";
import { JobAnalysisStatusPill } from "./JobAnalysisStatusPill";
import { formatDateTimeIST } from "../utils/format";
import {
  isJobScorePipelineBusy,
  jobFitScore,
  jobMatchColumnLabel,
} from "../utils/jobMatch";
import {
  isJobAnalysisRetryable,
  retryAnalysisButtonLabel,
} from "../utils/jobAnalysisUserMessage";
import {
  canRunJobStructure,
  isStructureDescRetry,
  structureJobButtonLabel,
} from "../utils/jobStructureUserMessage";

const POLL_MS = 2800;

/**
 * @param {object} props
 * @param {number} props.jobId
 * @param {string} props.jobStatus
 * @param {Record<string, unknown>} [props.job] jobs API row (fit score + analysis_status)
 * @param {() => Promise<void>} [props.onJobUpdated] refresh parent job while match runs
 * @param {() => void} [props.onStructureQueued] parent watches for async structure failure toast
 */
export function JobAnalysisPanel({ jobId, jobStatus, job, onJobUpdated, onStructureQueued }) {
  const [analysis, setAnalysis] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [retryStructureBusy, setRetryStructureBusy] = useState(false);
  const [retryStructureError, setRetryStructureError] = useState("");
  const [retryAnalysisBusy, setRetryAnalysisBusy] = useState(false);
  const [retryAnalysisError, setRetryAnalysisError] = useState("");
  const prevStatusRef = useRef(null);

  const analysisStatus =
    typeof job?.analysis_status === "string"
      ? job.analysis_status
      : (analysis?.status ?? "");

  const loadAnalysis = useCallback(async () => {
    setLoadError("");
    try {
      const response = await getJobAnalysis(jobId);
      setAnalysis(response.data ?? null);
    } catch (err) {
      setLoadError(err.message || "Could not load job analysis");
      setAnalysis(null);
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    setLoading(true);
    loadAnalysis();
  }, [loadAnalysis]);

  const pipelineBusy = isJobScorePipelineBusy(job);

  useEffect(() => {
    const st = analysisStatus || analysis?.status;
    const shouldPoll =
      pipelineBusy || st === "queued" || st === "processing";
    if (!shouldPoll) {
      if (
        st === "completed" &&
        prevStatusRef.current &&
        prevStatusRef.current !== "completed"
      ) {
        onJobUpdated?.();
        loadAnalysis();
      }
      prevStatusRef.current = st ?? null;
      return undefined;
    }
    prevStatusRef.current = st;
    const id = window.setInterval(() => {
      onJobUpdated?.();
      loadAnalysis();
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [analysisStatus, analysis?.status, pipelineBusy, loadAnalysis, onJobUpdated]);

  async function handleRetryAnalysis() {
    setRetryAnalysisError("");
    setRetryAnalysisBusy(true);
    try {
      await reanalyzeJob(jobId);
      await onJobUpdated?.();
      await loadAnalysis();
    } catch (err) {
      const message = err.message || "Could not retry resume match";
      setRetryAnalysisError(message);
      toast.error(message, { autoClose: 6000 });
    } finally {
      setRetryAnalysisBusy(false);
    }
  }

  async function handleManualProcessJob() {
    setRetryStructureError("");
    setRetryStructureBusy(true);
    try {
      await retryJobStructure(jobId);
      onStructureQueued?.();
      await onJobUpdated?.();
      await loadAnalysis();
    } catch (err) {
      const message = err.message || "Could not re-queue structuring";
      setRetryStructureError(message);
      toast.error(message, { autoClose: 6000 });
    } finally {
      setRetryStructureBusy(false);
    }
  }

  const fitScore = jobFitScore(job) ?? jobFitScore(analysis) ?? null;

  const statusForPill = pipelineBusy && jobStatus === "processing"
    ? "processing"
    : analysisStatus || analysis?.status;
  const queueLabel = jobMatchColumnLabel(job);

  return (
    <article className="card job-analysis-card">
      <div className="job-analysis-head">
        <h3>Resume match</h3>
        <p className="muted">
          Fit score uses vector similarity between your resume and this job (0–100), after
          structuring and embedding finish.
        </p>
      </div>

      {loadError ? <p className="error-text">{loadError}</p> : null}
      {loading && !job ? <p className="muted">Loading analysis…</p> : null}

      {!loading && !analysis && !jobFitScore(job) && !pipelineBusy ? (
        <p className="muted">Match score will appear once structuring and embedding finish.</p>
      ) : null}

      {statusForPill || fitScore !== null ? (
        <div className="job-analysis-meta">
          {statusForPill || pipelineBusy ? (
            <p>
              <strong>Match status:</strong>{" "}
              {pipelineBusy && fitScore === null ? (
                <span className="status-pill status-processing">
                  {queueLabel ?? "Processing"}
                </span>
              ) : (
                <JobAnalysisStatusPill value={statusForPill} />
              )}
            </p>
          ) : null}
          {fitScore !== null ? (
            <p>
              <strong>Fit score:</strong>{" "}
              <span className="fit-score-value">{fitScore}</span>
              <span className="muted"> / 100</span>
            </p>
          ) : null}
          {pipelineBusy && queueLabel ? (
            <p className="jobs-match-stream small-meta">
              <span aria-hidden className="jobs-match-pulse" />
              {queueLabel}
            </p>
          ) : null}
          {analysis ? (
            <p className="muted small-meta">
              Updated {formatDateTimeIST(analysis.updated_at || analysis.updatedAt)}
            </p>
          ) : null}
          {(analysis?.status === "failed" || job?.analysis_status === "failed") &&
          (analysis?.error_message || job?.analysis_error_message) ? (
            <p className="error-text">
              {analysis?.error_message || job?.analysis_error_message}
            </p>
          ) : null}
        </div>
      ) : null}

      {canRunJobStructure(job ?? { status: jobStatus }) &&
      isStructureDescRetry(job ?? { status: jobStatus }) ? (
        <div className="job-analysis-retry">
          <p className="muted small-meta">
            Structuring failed. Re-queue processing after fixing API keys or network issues.
          </p>
          <button
            className="primary-btn"
            type="button"
            disabled={retryStructureBusy}
            onClick={handleManualProcessJob}
          >
            {structureJobButtonLabel(job ?? { status: jobStatus }, {
              busy: retryStructureBusy,
            })}
          </button>
          {retryStructureError ? (
            <p className="error-text">{retryStructureError}</p>
          ) : null}
        </div>
      ) : null}

      {isJobAnalysisRetryable(job) ? (
        <div className="job-analysis-retry">
          <p className="muted small-meta">
            Resume match failed after retries. Fix API keys or quota, then retry.
          </p>
          <button
            className="primary-btn jobs-table-analysis-retry-btn"
            type="button"
            disabled={retryAnalysisBusy}
            onClick={handleRetryAnalysis}
          >
            {retryAnalysisButtonLabel({ busy: retryAnalysisBusy })}
          </button>
          {retryAnalysisError ? (
            <p className="error-text">{retryAnalysisError}</p>
          ) : null}
        </div>
      ) : null}

    </article>
  );
}