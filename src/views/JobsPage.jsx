import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { reanalyzeJob } from "../api/jobAnalysisApi";
import { getAppliedJobs, getJobs, retryJobStructure, updateJobApplication } from "../api/jobsApi";
import {
  isJobMatchPipelineBusy,
  isJobScorePipelineBusy,
  isJobStructuringBusy,
} from "../utils/jobMatch";
import { JOB_SOURCE_PLATFORMS } from "../constants/enums";
import { JobPreviewEye } from "../ui/JobPreviewEye";
import { JobStatusPill } from "../ui/JobStatusPill";
import { formatDateTimeTableIST, formatJobSourceLabel } from "../utils/format";
import { useActiveJobScraping } from "../hooks/useActiveJobScraping";
import { JobAnalysisActivityBanner } from "../ui/JobAnalysisActivityBanner";
import { JobScrapingActivityBanner } from "../ui/JobScrapingActivityBanner";
import { JobsMatchCell } from "../ui/JobsMatchCell";
import {
  canRunJobStructure,
  jobStructureUserMessage,
  jobLifecycleStatus,
  structureJobButtonLabel,
} from "../utils/jobStructureUserMessage";
import {
  isJobAnalysisRetryable,
  jobAnalysisUserMessage,
  retryAnalysisButtonLabel,
} from "../utils/jobAnalysisUserMessage";
import { JOBS_LIST_RETURN_TO_KEY, jobsListReturnPath } from "../utils/jobsListNavigation";
import { scrollAppToTop } from "../utils/scrollAppToTop";

const PAGE_LIMIT = 10;
const JOB_STATUS_POLL_MS = 2800;
export function JobsPage({ listMode = "all" }) {
  const isAppliedMode = listMode === "applied";
  const location = useLocation();
  const jobsListReturnTo = jobsListReturnPath(location);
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
  const [analysisRetryBusyId, setAnalysisRetryBusyId] = useState(null);
  const [applyBusyId, setApplyBusyId] = useState(null);
  const [streamHighlightIds, setStreamHighlightIds] = useState(() => new Set());

  const knownJobIdsRef = useRef(null);
  const scrapingActiveRef = useRef(false);
  const settleFlashRef = useRef(false);
  const prevActiveRunsRef = useRef(0);
  /** Job ids where the user clicked Structure — toast when row becomes failed. */
  const structureWatchRef = useRef(new Set());
  const prevAnalysisStatusRef = useRef(new Map());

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

  const structuringCount = jobs.filter((job) => isJobStructuringBusy(job)).length;
  const matchPipelineJobs = jobs.filter((job) => isJobMatchPipelineBusy(job));
  const matchPipelineCount = matchPipelineJobs.length;
  const anyPipelineBusy = structuringCount > 0 || matchPipelineCount > 0;

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  useEffect(() => {
    for (const job of jobs) {
      const prev = prevAnalysisStatusRef.current.get(job.id);
      const cur =
        typeof job.analysis_status === "string" ? job.analysis_status : null;
      if ((prev === "queued" || prev === "processing") && cur === "failed") {
        toast.error(
          jobAnalysisUserMessage(job.analysis_error_message, job.title),
          { autoClose: 8000 },
        );
      }
      if (cur) {
        prevAnalysisStatusRef.current.set(job.id, cur);
      }
    }
  }, [jobs]);

  useEffect(() => {
    const watch = structureWatchRef.current;
    if (!watch.size) return;

    for (const job of jobs) {
      if (!watch.has(job.id)) continue;
      if (jobLifecycleStatus(job) === "failed") {
        watch.delete(job.id);
        toast.error(jobStructureUserMessage(job.error_message, job.title), {
          autoClose: 7000,
        });
      } else if (jobLifecycleStatus(job) === "ready_for_analysis" && job.parsed_job) {
        watch.delete(job.id);
      }
    }
  }, [jobs]);

  useEffect(() => {
    if (!anyPipelineBusy) {
      return undefined;
    }
    const pollMs = matchPipelineCount > 0 ? 1600 : JOB_STATUS_POLL_MS;
    const timer = window.setInterval(() => {
      loadJobs({ silent: true });
    }, pollMs);
    return () => window.clearInterval(timer);
  }, [jobs, loadJobs, anyPipelineBusy, matchPipelineCount]);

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
    setJobs((prev) =>
      prev.map((row) =>
        row.id === jobId
          ? {
              ...row,
              status: "processing",
              analysis_status: "queued",
              analysis_fit_score: null,
              fit_score: null,
            }
          : row,
      ),
    );
    try {
      await retryJobStructure(jobId);
      structureWatchRef.current.add(jobId);
      await loadJobs();
    } catch (err) {
      const message = err.message || "Could not queue structuring";
      setError(message);
      toast.error(message, { autoClose: 6000 });
    } finally {
      setRetryBusyId(null);
    }
  }

  async function handleRetryAnalysis(jobId) {
    setAnalysisRetryBusyId(jobId);
    setError("");
    setJobs((prev) =>
      prev.map((row) =>
        row.id === jobId
          ? {
              ...row,
              analysis_status: "queued",
              analysis_error_message: null,
              analysis_fit_score: null,
              fit_score: null,
            }
          : row,
      ),
    );
    try {
      await reanalyzeJob(jobId);
      await loadJobs();
    } catch (err) {
      const message = err.message || "Could not retry resume match";
      setError(message);
      toast.error(message, { autoClose: 6000 });
    } finally {
      setAnalysisRetryBusyId(null);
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

      <JobAnalysisActivityBanner analyzingJobs={matchPipelineJobs} />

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
                    <th className="jobs-th-sl">SL.No</th>
                    <th className="jobs-th-title">Title</th>
                    <th className="jobs-th-company">Company</th>
                    <th className="jobs-th-preview">View</th>
                    <th className="jobs-th-source">Source</th>
                    <th className="jobs-th-posting">Posting</th>
                    <th className="jobs-th-match">Match</th>
                    <th className="jobs-th-status">Status</th>
                    {!isAppliedMode ? <th className="jobs-th-applied">Applied</th> : null}
                    <th className="jobs-th-captured">
                      {isAppliedMode ? "Applied At" : "Captured"}
                    </th>
                    <th className="jobs-th-actions">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {jobs.map((job, index) => (
                    <tr
                      className={[
                        job.is_applied ? "jobs-row-applied" : "",
                        isJobScorePipelineBusy(job) ? "jobs-row-analysis-active" : "",
                        streamHighlightIds.has(job.id) ? "jobs-row-just-saved" : "",
                      ]
                        .filter(Boolean)
                        .join(" ") || undefined}
                      key={job.id}
                    >
                      <td className="jobs-col-sl" data-label="SL.No">
                        {(meta.page - 1) * meta.limit + index + 1}
                      </td>
                      <td className="jobs-col-title" data-label="Title">
                        <span className="jobs-cell-clamp jobs-cell-clamp-title" title={job.title}>
                          {job.title}
                        </span>
                      </td>
                      <td className="jobs-col-company" data-label="Company">
                        <span
                          className="jobs-cell-clamp jobs-cell-clamp-company"
                          title={job.company_name}
                        >
                          {job.company_name}
                        </span>
                      </td>
                      <td className="jobs-preview-cell" data-label="Preview">
                        <JobPreviewEye job={job} />
                      </td>
                      <td className="jobs-col-source" data-label="Source">
                        {formatJobSourceLabel(job.source_platform)}
                      </td>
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
                        <JobsMatchCell job={job} />
                      </td>
                      <td className="jobs-col-status" data-label="Status">
                        <JobStatusPill job={job} />
                      </td>
                      {!isAppliedMode ? (
                        <td className="jobs-col-applied" data-label="Applied">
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
                      <td className="jobs-col-captured" data-label={isAppliedMode ? "Applied At" : "Captured"}>
                        {formatDateTimeTableIST(
                          isAppliedMode
                            ? job.applied_date
                            : job.createdAt || job.created_at,
                        )}
                      </td>
                      <td className="jobs-col-actions" data-label="Actions">
                        <div className="jobs-table-actions">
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
                          {!isAppliedMode && canRunJobStructure(job) ? (
                            <button
                              className="primary-btn jobs-table-structure-btn"
                              disabled={retryBusyId === job.id || loading}
                              onClick={() => handleManualProcess(job.id)}
                              type="button"
                            >
                              {structureJobButtonLabel(job, {
                                busy: retryBusyId === job.id,
                              })}
                            </button>
                          ) : null}
                          {!isAppliedMode && isJobAnalysisRetryable(job) ? (
                            <button
                              className="primary-btn jobs-table-analysis-retry-btn"
                              disabled={analysisRetryBusyId === job.id || loading}
                              onClick={() => handleRetryAnalysis(job.id)}
                              type="button"
                            >
                              {retryAnalysisButtonLabel({
                                busy: analysisRetryBusyId === job.id,
                              })}
                            </button>
                          ) : null}
                          <Link
                            className="text-btn action-open-btn"
                            state={{ [JOBS_LIST_RETURN_TO_KEY]: jobsListReturnTo }}
                            to={`/app/jobs/${job.id}`}
                          >
                            Open
                          </Link>
                        </div>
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
