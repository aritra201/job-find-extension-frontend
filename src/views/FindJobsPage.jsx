import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { fetchCities, fetchCountries } from "../api/geoApi";
import { getApiErrorCode, getUserAiConfig } from "../api/userAiConfigApi";
import { getJobScrapingRuns, startJobScrapingSearch } from "../api/jobScrapingApi";
import { AI_KEY_ERROR_CODES } from "../constants/aiModels";
import { useJobFindReadiness } from "../hooks/useJobFindReadiness";
import { detectCountryFromTimezone } from "../utils/detectCountryFromTimezone";
import {
  FindJobsApplyProfileGateModal,
  FindJobsParseGateModal,
  FindJobsResumeGateModal,
} from "../ui/FindJobsGateModals";
import { AiKeyInvalidModal, AiKeySetupModal } from "../ui/AiKeyModals";
import { StatusPill } from "../ui/StatusPill";

const PLATFORMS = [
  { id: "linkedin", label: "LinkedIn" },
  { id: "indeed", label: "Indeed" },
  { id: "naukri", label: "Naukri" },
];

export function FindJobsPage() {
  const readiness = useJobFindReadiness();
  const [platform, setPlatform] = useState("linkedin");
  const [role, setRole] = useState("");
  const [location, setLocation] = useState("");
  const [country, setCountry] = useState("");
  const [countries, setCountries] = useState([]);
  const [cities, setCities] = useState([]);
  const [expMin, setExpMin] = useState("");
  const [expMax, setExpMax] = useState("");
  const [workMode, setWorkMode] = useState("any");
  const [datePosted, setDatePosted] = useState("24h");
  const [maxJobs, setMaxJobs] = useState("15");
  const [findLoading, setFindLoading] = useState(false);
  const [findMessage, setFindMessage] = useState("");
  const [findError, setFindError] = useState("");
  const [runs, setRuns] = useState([]);
  const [runsLoading, setRunsLoading] = useState(false);
  const [aiSetupOpen, setAiSetupOpen] = useState(false);
  const [aiInvalidOpen, setAiInvalidOpen] = useState(false);
  const [aiInvalidMessage, setAiInvalidMessage] = useState("");

  const trimmedCountry = country.trim();
  const matchedCountry = trimmedCountry
    ? countries.find((c) => c.name.toLowerCase() === trimmedCountry.toLowerCase())
    : undefined;
  const normalizedCountry = matchedCountry?.name ?? trimmedCountry;
  const hasExactCountryMatch = Boolean(matchedCountry);
  const isIndiaCountry = normalizedCountry === "India";
  const canSearch = !readiness.loading && readiness.gate === null;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetchCountries();
        const list = res.data ?? [];
        if (cancelled) return;
        setCountries(list);
        const detected = detectCountryFromTimezone();
        const match =
          list.find((c) => c.name === detected) ?? list.find((c) => c.name === "India") ?? list[0];
        if (match && !country) setCountry(match.name);
      } catch {
        /* optional */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (normalizedCountry !== "India" || !canSearch) return undefined;
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetchCities();
        if (!cancelled) setCities(res.data ?? []);
      } catch {
        if (!cancelled) setCities([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [normalizedCountry, canSearch]);

  const loadRuns = async () => {
    if (!canSearch) return;
    setRunsLoading(true);
    try {
      const res = await getJobScrapingRuns();
      setRuns(res.data?.slice(0, 8) ?? res.data ?? []);
    } catch {
      setRuns([]);
    } finally {
      setRunsLoading(false);
    }
  };

  useEffect(() => {
    if (canSearch) loadRuns();
  }, [canSearch]);

  const hasActiveScrape = runs.some((r) => r.status === "queued" || r.status === "running");

  useEffect(() => {
    if (!canSearch || !hasActiveScrape) return undefined;
    const timer = window.setInterval(() => {
      void (async () => {
        try {
          const res = await getJobScrapingRuns();
          setRuns(res.data?.slice(0, 8) ?? res.data ?? []);
        } catch {
          /* keep last snapshot */
        }
      })();
    }, 2500);
    return () => window.clearInterval(timer);
  }, [canSearch, hasActiveScrape]);

  useEffect(() => {
    if (readiness.gate === "no_ai") setAiSetupOpen(true);
  }, [readiness.gate]);

  useEffect(() => {
    if (readiness.gate !== "processing") return undefined;
    const timer = window.setInterval(() => {
      readiness.refresh();
    }, 2800);
    return () => window.clearInterval(timer);
  }, [readiness.gate, readiness.refresh]);

  async function handleFindJobs(event) {
    event.preventDefault();
    if (!role.trim() || !canSearch) return;

    try {
      const cfg = await getUserAiConfig();
      if (!cfg.data?.has_api_key) {
        setAiSetupOpen(true);
        return;
      }
    } catch (err) {
      toast.error(err.message || "Could not verify AI settings");
      return;
    }

    setFindLoading(true);
    setFindMessage("");
    setFindError("");
    try {
      const res = await startJobScrapingSearch({
        role: role.trim(),
        location: location.trim() || undefined,
        country: normalizedCountry || undefined,
        experience_min_years: expMin !== "" ? parseInt(expMin, 10) : undefined,
        experience_max_years: expMax !== "" ? parseInt(expMax, 10) : undefined,
        work_mode: workMode !== "any" ? workMode : undefined,
        date_posted: datePosted !== "any" ? datePosted : undefined,
        sources: [platform],
        result_limit: Math.min(50, Math.max(1, parseInt(maxJobs, 10) || 15)),
        run_name: `${role.trim()} — ${platform} — ${normalizedCountry || "any"}`,
      });
      const runId = res.data?.id ?? "?";
      setFindMessage(
        `Search queued (run #${runId}). New jobs will appear under Jobs in a few minutes. Job structuring uses your active API key.`,
      );
      await loadRuns();
    } catch (err) {
      const code = getApiErrorCode(err);
      if (code === AI_KEY_ERROR_CODES.NOT_CONFIGURED) {
        setAiSetupOpen(true);
        return;
      }
      if (code === AI_KEY_ERROR_CODES.INVALID) {
        setAiInvalidMessage(err.message || "Your API key was rejected.");
        setAiInvalidOpen(true);
        return;
      }
      setFindError(err.message || "Search failed");
    } finally {
      setFindLoading(false);
    }
  }

  return (
    <section className="section-stack find-jobs-page">
      <header className="section-head find-jobs-page-head">
        <div className="find-jobs-page-head-copy">
          <h2>Find Your Jobs</h2>
          <p>
            Search LinkedIn, Indeed, or Naukri and save matches to your dashboard—the same backend flow as the
            HireReach extension. Saved listings are structured with your active API key.
          </p>
        </div>
        <Link className="ghost-btn find-jobs-head-link" to="/app/jobs">
          View saved jobs
        </Link>
      </header>

      <div className="find-jobs-tip-banner" role="note">
        <span className="find-jobs-tip-label">Chrome extension</span>
        <span>
          On a single job posting? Use the extension to extract that page. This screen is for batch{" "}
          <strong>Find &amp; Save Jobs</strong>.
        </span>
      </div>

      {readiness.loading ? (
        <p className="muted">Checking resume, profile, and AI settings…</p>
      ) : null}

      {readiness.gate === "processing" ? (
        <article className="card find-jobs-gate-hint">
          <p className="muted" style={{ margin: 0 }}>
            Your resume is still being extracted. Refresh in a moment, or open{" "}
            <Link to="/app/resumes">Resumes</Link> for status.
          </p>
          <button className="ghost-btn" onClick={() => readiness.refresh()} type="button">
            Refresh
          </button>
        </article>
      ) : null}

      {readiness.gate === "error" ? (
        <p className="error-text">Could not verify setup. Try again or open Resumes / Apply Profile.</p>
      ) : null}

      <article className={`card find-jobs-search-card${canSearch ? "" : " find-jobs-search-card--locked"}`}>
        <h3>Find &amp; Save Jobs</h3>
        <p className="muted find-jobs-card-lead">
          Choose a platform, set filters, and queue a search. New jobs show up under Saved Jobs in a few minutes.
        </p>

        <form className="find-jobs-form" onSubmit={handleFindJobs}>
          <div className="apply-profile-section find-jobs-section">
            <h4 className="apply-profile-section-title">Platform &amp; role</h4>
            <div className="form-grid form-grid-two-col">
              <div className="find-platform-row find-jobs-form-full">
                {PLATFORMS.map((p) => (
                  <button
                    className={`platform-chip${platform === p.id ? " active" : ""}`}
                    disabled={findLoading || !canSearch}
                    key={p.id}
                    onClick={() => setPlatform(p.id)}
                    type="button"
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <label className="find-jobs-form-full">
                Role
                <input
                  className="input"
                  disabled={findLoading || !canSearch}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Node.js Backend Developer"
                  required
                  type="text"
                  value={role}
                />
              </label>
            </div>
          </div>

          <div className="apply-profile-section find-jobs-section">
            <h4 className="apply-profile-section-title">Location</h4>
            <div className="form-grid form-grid-two-col">
              <label>
                Country
                <input
                  autoComplete="off"
                  className="input"
                  disabled={findLoading || !canSearch}
                  list="find-jobs-countries"
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="Search list or leave blank for any country"
                  type="text"
                  value={country}
                />
                <datalist id="find-jobs-countries">
                  {countries.map((c) => (
                    <option key={c.id} value={c.name} />
                  ))}
                </datalist>
                {trimmedCountry && !hasExactCountryMatch ? (
                  <span className="field-help-text">Pick a suggested country or clear for worldwide search.</span>
                ) : null}
              </label>

              <label>
                City / state {isIndiaCountry ? "(India list)" : "(optional)"}
                {isIndiaCountry ? (
                  <>
                    <input
                      autoComplete="off"
                      className="input"
                      disabled={findLoading || !canSearch}
                      list="find-jobs-cities"
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Search list or type any city, state…"
                      type="text"
                      value={location}
                    />
                    <datalist id="find-jobs-cities">
                      {cities.map((c) => (
                        <option key={c.id} value={c.name} />
                      ))}
                    </datalist>
                  </>
                ) : (
                  <input
                    className="input"
                    disabled={findLoading || !canSearch}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="City / state (optional)"
                    type="text"
                    value={location}
                  />
                )}
              </label>
            </div>
          </div>

          <div className="apply-profile-section find-jobs-section">
            <h4 className="apply-profile-section-title">Filters</h4>
            <div className="form-grid form-grid-two-col">
              <div className="find-exp-group">
                <span className="find-exp-group-label">Experience (years)</span>
                <div className="find-exp-row">
                  <input
                    aria-label="Minimum years"
                    className="input"
                    disabled={findLoading || !canSearch}
                    max={20}
                    min={0}
                    onChange={(e) => setExpMin(e.target.value)}
                    placeholder="Min"
                    type="number"
                    value={expMin}
                  />
                  <span className="find-exp-sep muted">to</span>
                  <input
                    aria-label="Maximum years"
                    className="input"
                    disabled={findLoading || !canSearch}
                    max={20}
                    min={0}
                    onChange={(e) => setExpMax(e.target.value)}
                    placeholder="Max"
                    type="number"
                    value={expMax}
                  />
                </div>
              </div>

              <label>
                Work mode
                <select
                  className="input"
                  disabled={findLoading || !canSearch}
                  onChange={(e) => setWorkMode(e.target.value)}
                  value={workMode}
                >
                  <option value="any">Any</option>
                  <option value="remote">Remote</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="onsite">On-site</option>
                </select>
              </label>

              <label>
                Date posted
                <select
                  className="input"
                  disabled={findLoading || !canSearch}
                  onChange={(e) => setDatePosted(e.target.value)}
                  value={datePosted}
                >
                  <option value="any">Any time</option>
                  <option value="24h">Last 24 hours</option>
                  <option value="3d">Last 3 days</option>
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                </select>
              </label>

              <label>
                Max jobs (1–50)
                <input
                  className="input find-jobs-max-input"
                  disabled={findLoading || !canSearch}
                  max={50}
                  min={1}
                  onChange={(e) => setMaxJobs(e.target.value)}
                  type="number"
                  value={maxJobs}
                />
              </label>
            </div>
          </div>

          <div className="find-jobs-form-footer">
            <button
              className="primary-btn find-jobs-submit-btn"
              disabled={findLoading || !canSearch || !role.trim()}
              type="submit"
            >
              {findLoading ? "Queuing…" : "Find & Save Jobs"}
            </button>
            {findError ? <p className="error-text">{findError}</p> : null}
            {findMessage ? <p className="success-text find-jobs-success">{findMessage}</p> : null}
          </div>
        </form>
      </article>

      {canSearch ? (
        <article className="card find-jobs-runs-card">
          <div className="find-jobs-panel-head">
            <h3>Recent searches</h3>
            {!runsLoading ? (
              <span className="find-jobs-panel-count muted">
                {runs.length} {runs.length === 1 ? "run" : "runs"}
              </span>
            ) : null}
          </div>
          {runsLoading && !runs.length ? <p className="muted">Loading…</p> : null}
          {!runsLoading && !runs.length ? (
            <p className="muted">No searches yet. Run your first search above.</p>
          ) : (
            <ul className="find-jobs-runs-list">
              {runs.map((run) => (
                <li key={run.id} className="find-jobs-run-item">
                  <div className="find-jobs-run-item-head">
                    <strong className="find-jobs-run-name">{run.run_name || `Run #${run.id}`}</strong>
                    <StatusPill value={run.status} />
                  </div>
                  <p className="muted find-jobs-run-meta">
                    Saved {run.jobs_saved ?? 0} / found {run.jobs_found ?? 0}
                    {run.duplicate_count ? ` · ${run.duplicate_count} duplicates` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </article>
      ) : null}

      <FindJobsResumeGateModal
        onUploaded={() => readiness.refresh()}
        open={readiness.gate === "no_resume"}
      />
      <FindJobsParseGateModal
        onDone={() => readiness.refresh()}
        open={readiness.gate === "no_parse"}
        resume={readiness.resumeForExtract}
      />
      <FindJobsApplyProfileGateModal
        onContinue={() => readiness.refresh()}
        open={readiness.gate === "no_apply_profile"}
      />

      {aiSetupOpen ? (
        <AiKeySetupModal
          onClose={() => {
            setAiSetupOpen(false);
            readiness.refresh();
          }}
          onSaved={() => {
            setAiSetupOpen(false);
            readiness.refresh();
          }}
        />
      ) : null}
      {aiInvalidOpen ? (
        <AiKeyInvalidModal
          message={aiInvalidMessage}
          onClose={() => setAiInvalidOpen(false)}
          onEditKeys={() => {
            setAiInvalidOpen(false);
            setAiSetupOpen(true);
          }}
        />
      ) : null}
    </section>
  );
}