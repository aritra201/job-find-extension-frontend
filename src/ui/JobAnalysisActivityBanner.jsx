import { jobMatchColumnLabel } from "../utils/jobMatch";

export function JobAnalysisActivityBanner({ analyzingJobs = [] }) {
  const count = analyzingJobs.length;
  if (count === 0) return null;

  const primary = analyzingJobs[0];
  const stageLine = jobMatchColumnLabel(primary) ?? "Processing match pipeline…";

  return (
    <article className="jobs-scrape-activity jobs-analysis-activity" role="status" aria-live="polite">
      <div className="jobs-scrape-activity-shimmer" aria-hidden="true" />
      <div className="jobs-scrape-activity-body">
        <div className="jobs-scrape-activity-head">
          <span className="jobs-scrape-live">
            <span className="jobs-scrape-pulse-dot" aria-hidden="true" />
            Live
          </span>
          <h3 className="jobs-scrape-activity-title">Embedding &amp; match score</h3>
        </div>
        <p className="jobs-analysis-run-name">
          {primary?.title || `Job #${primary?.id}`}
          {count > 1 ? ` · +${count - 1} more` : ""}
        </p>
        <p className="jobs-scrape-stream-line">
          <span className="jobs-scrape-stream-prefix">Now</span>
          {stageLine}
        </p>
        <p className="muted small-meta">
          Runs after structuring finishes — embed job &amp; resume vectors, then compute fit score.
        </p>
        <div className="jobs-scrape-progress">
          <div className="jobs-scrape-progress-fill" />
        </div>
        <p className="muted jobs-scrape-foot">
          The <strong>Match</strong> column updates with your fit score when each job finishes.
        </p>
      </div>
    </article>
  );
}