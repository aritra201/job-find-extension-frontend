import { isJobScorePipelineBusy, jobFitScore, jobMatchColumnLabel } from "../utils/jobMatch";

export function JobsMatchCell({ job }) {
  const busy = isJobScorePipelineBusy(job);
  const score = jobFitScore(job);
  const queueLabel = jobMatchColumnLabel(job);

  let content;
  if (busy && queueLabel) {
    content = (
      <span className="jobs-match-stream">
        <span aria-hidden className="jobs-match-pulse" />
        {queueLabel}
      </span>
    );
  } else if (job.analysis_status === "failed") {
    content = <span className="error-text jobs-fit-failed">Failed</span>;
  } else if (score != null) {
    content = (
      <>
        <span className="jobs-fit-score">{score}</span>
        <span className="muted jobs-fit-scale"> / 100</span>
      </>
    );
  } else {
    content = <span className="muted">—</span>;
  }

  return <div className="jobs-match-cell-inner">{content}</div>;
}