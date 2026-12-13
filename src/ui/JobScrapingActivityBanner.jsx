import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { StatusPill } from "./StatusPill";

const STREAM_LINES = [
  "Opening job search in a headless browser…",
  "Collecting listing URLs from the board…",
  "Skipping duplicates already in your dashboard…",
  "Saving new jobs — AI structuring runs next…",
];

function runTitle(run) {
  return run.run_name?.trim() || `Search run #${run.id}`;
}

function stageHint(run) {
  if (run.status === "queued") return "Waiting in queue";
  if (run.status === "running") return "Scraping in progress";
  return run.status;
}

export function JobScrapingActivityBanner({ activeRuns = [], structuringCount = 0 }) {
  const [streamIndex, setStreamIndex] = useState(0);
  const scraping = activeRuns.length > 0;

  useEffect(() => {
    if (!scraping && structuringCount === 0) return undefined;
    const timer = window.setInterval(() => {
      setStreamIndex((n) => (n + 1) % STREAM_LINES.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [scraping, structuringCount]);

  if (!scraping && structuringCount === 0) return null;

  const primary = activeRuns[0];
  const found = primary?.jobs_found ?? 0;
  const saved = primary?.jobs_saved ?? 0;
  const dupes = primary?.duplicate_count ?? 0;

  const liveSummary = scraping
    ? `Job search running. Found ${found}, saved ${saved}${dupes ? `, ${dupes} duplicates skipped` : ""}.`
    : `Structuring ${structuringCount} job${structuringCount === 1 ? "" : "s"} in the background.`;

  return (
    <article
      className="jobs-scrape-activity"
      id="jobs-scrape-activity"
      aria-labelledby="jobs-scrape-activity-title"
    >
      <div className="jobs-scrape-activity-shimmer" aria-hidden="true" />
      <div className="jobs-scrape-activity-body">
        <div className="jobs-scrape-activity-head">
          <span className="jobs-scrape-live">
            <span className="jobs-scrape-pulse-dot" aria-hidden="true" />
            Live
          </span>
          <h3 className="jobs-scrape-activity-title" id="jobs-scrape-activity-title">
            {scraping ? "Job search running in the background" : "Finishing AI structuring"}
          </h3>
          {scraping ? (
            <StatusPill value={primary.status === "queued" ? "queued" : "processing"} />
          ) : (
            <StatusPill value="processing" />
          )}
        </div>

        <p className="visually-hidden" aria-live="polite" aria-atomic="true">
          {liveSummary}
        </p>

        {scraping ? (
          <>
            <p className="jobs-scrape-run-name">{runTitle(primary)}</p>
            <p className="jobs-scrape-stream-line" key={streamIndex}>
              <span className="jobs-scrape-stream-prefix">Now</span>
              {STREAM_LINES[streamIndex]}
            </p>
            <div className="jobs-scrape-stats">
              <span>
                Found <strong>{found}</strong>
              </span>
              <span className="jobs-scrape-stat-sep" aria-hidden="true">
                ·
              </span>
              <span className="jobs-scrape-stat-saved">
                Saved <strong key={saved}>{saved}</strong>
                {saved > 0 ? (
                  <span className="jobs-scrape-saved-pulse" aria-hidden="true">
                    {" "}
                    ↑
                  </span>
                ) : null}
              </span>
              {dupes > 0 ? (
                <>
                  <span className="jobs-scrape-stat-sep" aria-hidden="true">
                    ·
                  </span>
                  <span className="muted">{dupes} duplicates skipped</span>
                </>
              ) : null}
            </div>
            {activeRuns.length > 1 ? (
              <p className="muted jobs-scrape-more-runs">+{activeRuns.length - 1} more search run(s) active</p>
            ) : null}
          </>
        ) : (
          <p className="jobs-scrape-stream-line">
            <span className="jobs-scrape-stream-prefix">Now</span>
            Structuring {structuringCount} job{structuringCount === 1 ? "" : "s"} with your active API key…
          </p>
        )}

        <div className="jobs-scrape-progress">
          <div className="jobs-scrape-progress-fill" />
        </div>

        <p className="muted jobs-scrape-foot">
          {scraping ? (
            <>
              New rows appear in the list below as they are saved.{" "}
              <Link to="/app/find-jobs">Find Your Jobs</Link>
              <> · {stageHint(primary)}</>
            </>
          ) : (
            <>
              When structuring completes, embedding and match scoring start automatically. New
              rows appear in the list below.
            </>
          )}
        </p>
      </div>
    </article>
  );
}