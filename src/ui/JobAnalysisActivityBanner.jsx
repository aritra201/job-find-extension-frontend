import { useEffect, useState } from "react";

const STREAM_LINES = [
  "Loading your parsed resume…",
  "Comparing skills to the job description…",
  "Scoring role fit and experience overlap…",
  "Building strengths, gaps, and recommendation…",
];

export function JobAnalysisActivityBanner({ analyzingJobs = [] }) {
  const [streamIndex, setStreamIndex] = useState(0);
  const count = analyzingJobs.length;

  useEffect(() => {
    if (count === 0) return undefined;
    const timer = window.setInterval(() => {
      setStreamIndex((n) => (n + 1) % STREAM_LINES.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [count]);

  if (count === 0) return null;

  const primary = analyzingJobs[0];

  return (
    <article className="jobs-scrape-activity jobs-analysis-activity" role="status" aria-live="polite">
      <div className="jobs-scrape-activity-shimmer" aria-hidden="true" />
      <div className="jobs-scrape-activity-body">
        <div className="jobs-scrape-activity-head">
          <span className="jobs-scrape-live">
            <span className="jobs-scrape-pulse-dot" aria-hidden="true" />
            Live
          </span>
          <h3 className="jobs-scrape-activity-title">Resume match analysis running</h3>
        </div>
        <p className="jobs-analysis-run-name">
          {primary?.title || `Job #${primary?.id}`}
          {count > 1 ? ` · +${count - 1} more` : ""}
        </p>
        <p className="jobs-scrape-stream-line" key={streamIndex}>
          <span className="jobs-scrape-stream-prefix">Now</span>
          {STREAM_LINES[streamIndex]}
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