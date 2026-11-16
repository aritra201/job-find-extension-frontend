import { useEffect, useState } from "react";

const MATCH_STREAM = [
  "Queued…",
  "Matching resume…",
  "Scoring fit…",
];

export function JobsMatchCell({ job, busy }) {
  const [line, setLine] = useState(0);

  useEffect(() => {
    if (!busy) return undefined;
    const timer = window.setInterval(() => {
      setLine((n) => (n + 1) % MATCH_STREAM.length);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [busy]);

  if (job.analysis_status === "completed" && job.analysis_fit_score != null) {
    return (
      <>
        <span className="jobs-fit-score">{job.analysis_fit_score}</span>
        <span className="muted jobs-fit-scale"> / 100</span>
      </>
    );
  }

  if (busy) {
    return (
      <span className="jobs-match-stream" key={line}>
        <span aria-hidden className="jobs-match-pulse" />
        {MATCH_STREAM[line]}
      </span>
    );
  }

  if (job.analysis_status === "failed") {
    return <span className="error-text jobs-fit-failed">Failed</span>;
  }

  return <span className="muted">—</span>;
}