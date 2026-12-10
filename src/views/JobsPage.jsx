import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { analyzeJob } from "../api/jobAnalysisApi";
import { getAppliedJobs, getJobs, retryJobStructure, updateJobApplication } from "../api/jobsApi";
import { JOB_SOURCE_PLATFORMS } from "../constants/enums";
import { JobPreviewEye } from "../ui/JobPreviewEye";
import { StatusPill } from "../ui/StatusPill";
import { formatDateTimeIST, formatJobSourceLabel } from "../utils/format";
import { useActiveJobScraping } from "../hooks/useActiveJobScraping";
import { JobAnalysisActivityBanner } from "../ui/JobAnalysisActivityBanner";
import { JobScrapingActivityBanner } from "../ui/JobScrapingActivityBanner";
import { JobsMatchCell } from "../ui/JobsMatchCell";
import { scrollAppToTop } from "../utils/scrollAppToTop";

const PAGE_LIMIT = 10;
const JOB_STATUS_POLL_MS = 2800;
const ANALYSIS_BLOCKED_JOB_STATUSES = new Set(["captured", "processing", "failed"]);

export function JobsPage({ listMode = "all" }) {
  const isAppliedMode = listMode === "applied";
  const [searchParams, setSearchParams] = useSearchParams();
  const initialPage = Math.max(1, Number(searchParams.get("page")) || 1);
  const initialQuery = searchParams.get("q") || "";
  const initialSourcePlatform = searchParams.get("source_platform") || "";

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [query, setQuery] = useState(initialQuery);
  const [sourcePlatform, setSourcePlatform] = useState(initialSourcePlatform);
  const [page, setPage] = useState(initialPage);
  const [meta, setMeta] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    total_pages: 1,
  });
  const [retryBusyId, setRetryBusyId] = useState(null);
  const [applyBusyId, setApplyBusyId] = useState(null);
  const [analyzeBusyId, setAnalyzeBusyId] = useState(null);
  const [streamHighlightIds, setStreamHighlightIds] = useState(() => new Set());

  const knownJobIdsRef = useRef(null);
  const scrapingActiveRef = useRef(false);
  const settleFlashRef = useRef(false);
  const prevActiveRunsRef = useRef(0);

  const markNewJobRows = useCallback((items) => {
    const shouldFlash = scrapingActiveRef.current || settleFlashRef.current;
    let known = knownJobIdsRef.current;
    if (known === null) {
      knownJobIdsRef.current = new Set(items.map((j) => j.id));
      return;
    }
    if (!shouldFlash) return;

    const added = [];
    for (const j of items) {
      if (!known.has(j.id)) added.push(j.id);
      known.add(j.id);
    }
    if (!added.length) return;

    setStreamHighlightIds((prev) => {
      const next = new Set(prev);
      for (const id of added) next.add(id);
      return next;
    });
    for (const id of added) {
      window.setTimeout(() => {
        setStreamHighlightIds((prev) => {
          if (!prev.has(id)) return prev;
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }, 4500);
    }
  }, []);

  const loadJobs = useCallback(
    async ({ silent } = {}) => {
      if (!silent) {
        setLoading(true);
      }
      setError("");
      try {
        const response = await (isAppliedMode ? getAppliedJobs : getJobs)({
          page,
          limit: PAGE_LIMIT,
          q: query,
          source_platform: sourcePlatform,
        });
        const payload = response.data;

        if (Array.isArray(payload)) {
          if (silent && !isAppliedMode) markNewJobRows(payload);
          setJobs(payload);
          setMeta({
            page: 1,
            limit: payload.length || PAGE_LIMIT,
            total: payload.length,
            total_pages: 1,
          });
          return;
        }

        const items = Array.isArray(payload?.items) ? payload.items : [];
        if (silent && !isAppliedMode) markNewJobRows(items);
        setJobs(items);
        setMeta({
          page: Number(payload?.page || page),
          limit: Number(payload?.limit || PAGE_LIMIT),
          total: Number(payload?.total || 0),
          total_pages: Math.max(1, Number(payload?.total_pages || 1)),
        });
      } catch (err) {
        setError(err.message || "Could not load jobs");
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [page, query, sourcePlatform, isAppliedMode, markNewJobRows]
  );

  const onScrapeTick = useCallback(async () => {
    await loadJobs({ silent: true });
  }, [loadJobs]);

  const onScrapeSettled = useCallback(
    async (runs) => {
      settleFlashRef.current = true;
      await loadJobs({ silent: true });
      settleFlashRef.current = false;
      const latest = runs?.[0];
      const saved = latest?.jobs_saved ?? 0;
      if (saved > 0) {
        toast.success(
          `Job search finished — ${saved} new job${saved === 1 ? "" : "s"} saved to your list.`,
          { autoClose: 6000 },
        );
      }
    },
    [loadJobs],
  );

  const { activeRuns } = useActiveJobScraping({
    enabled: !isAppliedMode,
    onActiveTick: onScrapeTick,
    onScrapeSettled,
  });

  useEffect(() => {
    scrapingActiveRef.current = activeRuns.length > 0;
    if (activeRuns.length > 0 && prevActiveRunsRef.current === 0) {
      knownJobIdsRef.current = new Set(jobs.map((j) => j.id));
      if (!query && !sourcePlatform && page !== 1) {
        setPage(1);
      }
      scrollAppToTop();
    }
    prevActiveRunsRef.current = activeRuns.length;
  }, [activeRuns.length, jobs, query, sourcePlatform, page]);

  useEffect(() => {
    knownJobIdsRef.current = null;
  }, [page, query, sourcePlatform, isAppliedMode]);

  const structuringCount = jobs.filter((job) => job.status === "processing").length;
  const analyzingJobs = jobs.filter(
    (job) => job.analysis_status === "queued" || job.analysis_status === "processing",
  );
  const analysisRunningCount = analyzingJobs.length;

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  useEffect(() => {
    const needsStructuring = jobs.some((j) => j.status === "processing");
    const needsAnalysis = analysisRunningCount > 0 || analyzeBusyId != null;
    if (!needsStructuring && !needsAnalysis) {
      return undefined;
    }
    const pollMs = needsAnalysis ? 1600 : JOB_STATUS_POLL_MS;
    const timer = window.setInterval(() => {
      loadJobs({ silent: true });
    }, pollMs);
    return () => window.clearInterval(timer);
  }, [jobs, loadJobs, analysisRunningCount, analyzeBusyId]);

  useEffect(() => {
    const nextParams = {};

    if (page > 1) {
      nextParams.page = String(page);
    }
    if (query) {
      nextParams.q = query;
    }
    if (sourcePlatform) {
      nextParams.source_platform = sourcePlatform;
    }

    setSearchParams(nextParams, { replace: true });
  }, [page, query, sourcePlatform, setSearchParams]);

  function onSearchSubmit(event) {
    event.preventDefault();
    const nextQuery = searchInput.trim();
    if (nextQuery === query) return;
    setPage(1);
    setQuery(nextQuery);
  }

  function onPlatformChange(event) {
    setPage(1);
    setSourcePlatform(event.target.value);
  }

  function clearFilters() {
    setSearchInput("");
    setQuery("");
    setSourcePlatform("");
    setPage(1);
  }

  async function handleManualProcess(jobId) {
    setRetryBusyId(jobId);
    setError("");
    try {
      await retryJobStructure(jobId);
      await loadJobs();
    } catch (err) {
      setError(err.message || "Could not re-queue job processing");
    } finally {
      setRetryBusyId(null);
    }
  }

  function canStructureJob(job) {
    if (job.parsed_job || job.status === "processing") return false;
    return job.status === "failed" || job.status === "captured";
  }

  function canRunAnalysis(job) {
    return !ANALYSIS_BLOCKED_JOB_STATUSES.has(job.status);
  }

  function isAnalysisBusy(job) {
    if (analyzeBusyId === job.id) return true;
    return job.analysis_status === "queued" || job.analysis_status === "processing";
  }

  function isAnalysisCompleted(job) {
    return job.analysis_status === "completed";
  }

  function isAnalysisButtonDisabled(job) {
    if (analyzeBusyId === job.id || loading) return true;
    if (isAnalysisBusy(job) || isAnalysisCompleted(job)) return true;
    return false;
  }

  function analysisButtonLabel(job) {
    if (analyzeBusyId === job.id) return "Queueing…";
    if (isAnalysisBusy(job)) return "Analysis running…";
    if (isAnalysisCompleted(job)) return "Analyzed";
    return "Run analysis";
  }

  async function handleRunAnalysis(jobId) {
    setAnalyzeBusyId(jobId);
    setError("");
    setJobs((prev) =>
      prev.map((row) =>
        row.id === jobId
          ? { ...row, analysis_status: "queued", analysis_fit_score: null }
          : row,
      ),
    );
    try {
      const response = await analyzeJob(jobId);
      const status = response.data?.status ?? "queued";
      setJobs((prev) =>
        prev.map((row) =>
          row.id === jobId ? { ...row, analysis_status: status, analysis_fit_score: null } : row,
        ),
      );
      await loadJobs({ silent: true });
    } catch (err) {
      setJobs((prev) =>
        prev.map((row) =>
          row.id === jobId ? { ...row, analysis_status: null, analysis_fit_score: null } : row,
        ),
      );
      setError(err.message || "Could not start analysis");
    } finally {
      setAnalyzeBusyId(null);
    }
  }

  function mergeApplicationPatch(job, patch) {
    const nextApplied = Boolean(
      patch?.is_applied !== undefined ? patch.is_applied : !job.is_applied,
    );
    return {
      ...job,
      is_applied: nextApplied,
      applied_date: nextApplied
        ? patch?.applied_date ?? patch?.appliedDate ?? job.applied_date ?? new Date().toISOString()
        : null,
    };
  }

  async function handleApplicationToggle(job) {
    if (applyBusyId === job.id) return;
    const nextApplied = !job.is_applied;
    setApplyBusyId(job.id);
    setError("");
    try {
      const response = await updateJobApplication(job.id, { is_applied: nextApplied });
      const patched = mergeApplicationPatch(job, response.data);
      if (isAppliedMode && !patched.is_applied) {
        setJobs((prev) => prev.filter((row) => row.id !== job.id));
      } else {
        setJobs((prev) => prev.map((row) => (row.id === job.id ? patched : row)));
      }
      await loadJobs({ silent: true });
    } catch (err) {
      setError(err.message || "Could not update application status");
    } finally {
      setApplyBusyId(null);
    }
  }

  const canGoPrev = meta.page > 1;
  const canGoNext = meta.page < meta.total_pages;

  return (
    <section className="section-stack">
      <header className="section-head">
        <h2>{isAppliedMode ? "Applied Jobs" : "Saved Jobs"}</h2>
        <p>
          {isAppliedMode
            ? "Review the jobs you have already applied to."
            : "Track captured jobs and update lifecycle states."}
        </p>
      </header>

      {!isAppliedMode ? (
        <JobScrapingActivityBanner activeRuns={activeRuns} structuringCount={structuringCount} />
      ) : null}

      <JobAnalysisActivityBanner analyzingJobs={analyzingJobs} />

      <article className="card jobs-table-card">
        <h3>{isAppliedMode ? "Applied job list" : "Job list"}</h3>
        <form className="jobs-controls" onSubmit={onSearchSubmit}>
          <input
            className="input jobs-search-input"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by title or company"
          />
          <select
            className="input jobs-filter-select"
            value={sourcePlatform}
            onChange={onPlatformChange}
          >
            <option value="">All platforms</option>
            {JOB_SOURCE_PLATFORMS.map((platform) => (
              <option key={platform} value={platform}>
                {formatJobSourceLabel(platform)}
              </option>
            ))}
          </select>
          <button className="text-btn" type="submit">
            Search
          </button>
          <button className="text-btn" type="button" onClick={clearFilters}>
            Clear
          </button>
        </form>

        {error ? <p className="error-text">{error}</p> : null}
        {loading ? <p>Loading jobs...</p> : null}
        {!loading && jobs.length === 0 ? (
          <p>{isAppliedMode ? "No applied jobs yet." : "No saved jobs yet."}</p>
        ) : null}
        {!loading && jobs.length > 0 ? (
          <>
            <div className="table-wrap">
              <table className="table table-jobs">
                <thead>
                  <tr>
                    <th>SL.No</th>
                    <th>Title</th>
                    <th>Company</th>
                    <th>Preview</th>
                    <th>Source</th>
                    <th className="jobs-th-posting">Posting</th>
                    <th>Match</th>
                    <th>Status</th>
                    {!isAppliedMode ? <th>Applied</th> : null}
                    <th>{isAppliedMode ? "Applied At" : "Captured"}</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {jobs.map((job, index) => (
                    <tr
                      className={[
                        job.is_applied ? "jobs-row-applied" : "",
                        isAnalysisBusy(job) ? "jobs-row-analysis-active" : "",
                        streamHighlightIds.has(job.id) ? "jobs-row-just-saved" : "",
                      ]
                        .filter(Boolean)
                        .join(" ") || undefined}
                      key={job.id}
                    >
                      <td>{(meta.page - 1) * meta.limit + index + 1}</td>
                      <td>{job.title}</td>
                      <td>{job.company_name}</td>
                      <td className="jobs-preview-cell" data-label="Preview">
                        <JobPreviewEye job={job} />
                      </td>
                      <td>{formatJobSourceLabel(job.source_platform)}</td>
                      <td className="jobs-col-posting" data-label="Posting">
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
                          <span className="muted">N/A</span>
                        )}
                      </td>
                      <td className="jobs-col-match" data-label="Match">
                        <JobsMatchCell busy={isAnalysisBusy(job)} job={job} />
                      </td>
                      <td>
                        <StatusPill value={job.status} />
                      </td>
                      {!isAppliedMode ? (
                        <td data-label="Applied">
                          <span
                            className={
                              job.is_applied
                                ? "applied-flag applied-flag-active"
                                : "applied-flag"
                            }
                          >
                            {job.is_applied ? "Applied" : "Not applied"}
                          </span>
                        </td>
                      ) : null}
                      <td>
                        {formatDateTimeIST(
                          isAppliedMode
                            ? job.applied_date
                            : job.createdAt || job.created_at
                        )}
                      </td>
                      <td className="jobs-table-actions" data-label="Actions">
                        <button
                          className={
                            job.is_applied
                              ? "ghost-btn jobs-table-apply-btn jobs-table-apply-btn--applied"
                              : "primary-btn jobs-table-apply-btn jobs-table-apply-btn--mark"
                          }
                          disabled={applyBusyId === job.id || loading}
                          onClick={() => handleApplicationToggle(job)}
                          type="button"
                        >
                          {applyBusyId === job.id
                            ? "Saving…"
                            : job.is_applied
                              ? "Unmark applied"
                              : "Mark as applied"}
                        </button>
                        {!isAppliedMode && canStructureJob(job) ? (
                          <button
                            className="primary-btn jobs-table-structure-btn"
                            disabled={retryBusyId === job.id || loading}
                            onClick={() => handleManualProcess(job.id)}
                            type="button"
                          >
                            {retryBusyId === job.id ? "Queueing…" : "Structure job desc"}
                          </button>
                        ) : null}
                        {!isAppliedMode && canRunAnalysis(job) ? (
                          <button
                            className={`primary-btn jobs-table-analysis-btn${
                              isAnalysisBusy(job) ? " jobs-table-analysis-btn--live" : ""
                            }`}
                            disabled={isAnalysisButtonDisabled(job)}
                            onClick={() => handleRunAnalysis(job.id)}
                            type="button"
                          >
                            {analysisButtonLabel(job)}
                          </button>
                        ) : null}
                        <Link className="text-btn action-open-btn" to={`/app/jobs/${job.id}`}>
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="jobs-pagination">
              <p className="muted">
                Showing page {meta.page} of {meta.total_pages} ({meta.total} jobs)
              </p>
              <div className="inline-actions">
                <button
                  className="text-btn"
                  type="button"
                  disabled={!canGoPrev || loading}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                >
                  Previous
                </button>
                <button
                  className="text-btn"
                  type="button"
                  disabled={!canGoNext || loading}
                  onClick={() =>
                    setPage((prev) => Math.min(meta.total_pages, prev + 1))
                  }
                >
                  Next
                </button>
              </div>
            </div>
          </>
        ) : null}
      </article>
    </section>
  );
}
