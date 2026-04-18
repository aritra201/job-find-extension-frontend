import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getAppliedJobs, getJobs, retryJobStructure } from "../api/jobsApi";
import { JOB_SOURCE_PLATFORMS } from "../constants/enums";
import { jobDescriptionSnippet } from "../ui/OrganizedJobDescription";
import { StatusPill } from "../ui/StatusPill";
import { formatDateTimeIST, formatJobSourceLabel } from "../utils/format";

const PAGE_LIMIT = 10;
const JOB_STATUS_POLL_MS = 2800;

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
    [page, query, sourcePlatform, isAppliedMode]
  );

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  useEffect(() => {
    const needsPoll = jobs.some((j) => j.status === "processing");
    if (!needsPoll) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      loadJobs({ silent: true });
    }, JOB_STATUS_POLL_MS);
    return () => window.clearInterval(timer);
  }, [jobs, loadJobs]);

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
                    <th>Status</th>
                    {!isAppliedMode ? <th>Applied</th> : null}
                    <th>{isAppliedMode ? "Applied At" : "Captured"}</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {jobs.map((job, index) => (
                    <tr key={job.id}>
                      <td>{meta.total - (meta.page - 1) * meta.limit - index}</td>
                      <td>{job.title}</td>
                      <td>{job.company_name}</td>
                      <td className="cell-preview">{jobDescriptionSnippet(job)}</td>
                      <td>{formatJobSourceLabel(job.source_platform)}</td>
                      <td>
                        <StatusPill value={job.status} />
                      </td>
                      {!isAppliedMode ? (
                        <td>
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
                      <td className="inline-actions">
                        {job.status === "failed" || job.status === "captured" ? (
                          <button
                            className="text-btn manual-process-btn"
                            type="button"
                            disabled={retryBusyId === job.id || loading}
                            onClick={() => handleManualProcess(job.id)}
                          >
                            {retryBusyId === job.id ? "Queueing…" : "Manual process"}
                          </button>
                        ) : null}
                        <Link
                          className="text-btn action-open-btn"
                          to={`/app/jobs/${job.id}`}
                        >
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
