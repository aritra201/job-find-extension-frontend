import { useEffect, useRef, useState } from "react";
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
import { FindJobsInProgressModal } from "../ui/FindJobsInProgressModal";
import { AiKeyInvalidModal, AiKeySetupModal } from "../ui/AiKeyModals";
import { StatusPill } from "../ui/StatusPill";
import { LinkedInExperienceLevelFilter } from "../ui/LinkedInExperienceLevelFilter";

const PLATFORMS = [
  { id: "linkedin", label: "LinkedIn" },
  { id: "indeed", label: "Indeed" },
  { id: "naukri", label: "Naukri" },
];

const MAX_JOBS_MIN = 1;
const MAX_JOBS_MAX = 30;
const MAX_JOBS_DEFAULT = 10;

const EXP_YEARS_MIN = 0;
const EXP_YEARS_MAX = 100;

/** Digits only; strips leading zeros. `null` = ignore change. Zero allowed only when min is 0. */
function sanitizeIntegerTyping(raw, { allowEmpty, min, max }) {
  const text = String(raw ?? "");
  if (text === "") return allowEmpty ? "" : null;
  if (!/^\d+$/.test(text)) return null;
  const normalized = text.replace(/^0+/, "") || "0";
  if (normalized === "0") return min <= 0 ? "0" : null;
  const n = parseInt(normalized, 10);
  if (Number.isNaN(n)) return null;
  if (n < min) return null;
  if (n > max) return String(max);
  return String(n);
}

function normalizeMaxJobsInput(raw) {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) return String(MAX_JOBS_DEFAULT);
  const n = parseInt(trimmed.replace(/^0+/, "") || "0", 10);
  if (Number.isNaN(n) || n < MAX_JOBS_MIN) return String(MAX_JOBS_DEFAULT);
  return String(Math.min(MAX_JOBS_MAX, Math.max(MAX_JOBS_MIN, n)));
}

function normalizeOptionalExpYears(raw) {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) return "";
  const n = parseInt(trimmed.replace(/^0+/, "") || "0", 10);
  if (Number.isNaN(n) || n < EXP_YEARS_MIN) return "";
  return String(Math.min(EXP_YEARS_MAX, Math.max(EXP_YEARS_MIN, n)));
}

/** Default «Date posted» when switching boards (Naukri ≠ LinkedIn). */
const DATE_POSTED_DEFAULT_BY_PLATFORM = {
  linkedin: "24h",
  indeed: "24h",
  naukri: "any",
};

/** Matches naukri.com search bar experience dropdown (single value, not a range). */
const NAUKRI_EXPERIENCE_OPTIONS = [
  { value: "", label: "Any experience" },
  { value: "0", label: "Fresher" },
  ...Array.from({ length: 15 }, (_, i) => {
    const y = i + 1;
    return { value: String(y), label: y === 1 ? "1 year" : `${y} years` };
  }),
  { value: "20", label: "20 years" },
  { value: "25", label: "25 years" },
  { value: "30", label: "30 years" },
];

function datePostedOptions(platformId) {
  const anyLabel = platformId === "indeed" ? "All dates" : "Any time";
  const lastWideLabel = platformId === "indeed" ? "Last 14 days" : "Last 30 days";
  return [
    { value: "any", label: anyLabel },
    { value: "24h", label: "Last 24 hours" },
    { value: "3d", label: "Last 3 days" },
    { value: "7d", label: "Last 7 days" },
    { value: "30d", label: lastWideLabel },
  ];
}

/** Which Find Jobs filters apply per board (matches backend scrapers). */
const PLATFORM_UI = {
  linkedin: {
    experience: true,
    workMode: true,
    employmentType: true,
    datePosted: true,
    worldwideLocation: true,
    experienceLinkedInLevelPicker: true,
    filterTitle: "LinkedIn filters",
    filterHint:
      "Optional filters match LinkedIn’s search: experience level, workplace, employment type, and how recently jobs were posted.",
    experienceHelp:
      "Same checkboxes as LinkedIn’s Experience level filter (f_E). Pick none for any level, or select one or more (e.g. Entry-level + Associate).",
    rolePlaceholder: "e.g. Node.js Backend Developer",
  },
  indeed: {
    experience: false,
    workMode: true,
    employmentType: false,
    datePosted: true,
    worldwideLocation: true,
    filterTitle: "Indeed filters",
    filterHint:
      "Date posted matches Indeed’s «Date posted» chip (fromage). Remote matches the «Remote» chip. Experience is not used on Indeed.",
    rolePlaceholder: "e.g. Nodejs Developer",
    workModeNote: "Remote uses Indeed’s remote filter; hybrid and on-site rely on location keywords.",
  },
  naukri: {
    experience: true,
    experienceNaukriDropdown: true,
    workMode: true,
    employmentType: false,
    datePosted: true,
    worldwideLocation: false,
    filterTitle: "Naukri filters",
    filterHint:
      "Naukri is India-only. Experience uses one dropdown like naukri.com (e.g. 2 years → roles around 2 yrs experience). «Date posted» maps to jobAge.",
    experienceHelp:
      "Same as Naukri’s search bar: one experience level, not a min–max range. Leave as Any to skip.",
    rolePlaceholder: "e.g. Nodejs Developer",
  },
};

function isRunInFlight(status) {
  return status === "queued" || status === "running";
}

function FindJobsFilterField({ label, help, reserveHelpSpace = false, className = "", children }) {
  const rootClass = ["find-jobs-filter-field", className].filter(Boolean).join(" ");
  return (
    <div className={rootClass}>
      <label>
        {label}
        {children}
      </label>
      {help ? <span className="field-help-text">{help}</span> : null}
      {reserveHelpSpace && !help ? (
        <span aria-hidden="true" className="field-help-text field-help-text--reserve">
          {"\u00a0"}
        </span>
      ) : null}
    </div>
  );
}

function FindJobsRunMeta({ run }) {
  const saved = run.jobs_saved ?? 0;
  const found = run.jobs_found ?? 0;
  const duplicates = run.duplicate_count ?? 0;

  if (isRunInFlight(run.status)) {
    const hasCounts = saved > 0 || found > 0;
    return (
      <p className="find-jobs-run-meta find-jobs-run-meta--active" role="status">
        <span aria-hidden="true" className="find-jobs-run-active-indicator">
          <span className="find-jobs-run-active-dot" />
          <span className="find-jobs-run-active-dot" />
          <span className="find-jobs-run-active-dot" />
        </span>
        <span className="find-jobs-run-active-text">
          {hasCounts
            ? `Saving jobs — ${saved} saved · ${found} found so far`
            : "Searching boards and saving jobs — counts update shortly"}
        </span>
      </p>
    );
  }

  return (
    <p className="muted find-jobs-run-meta">
      Saved {saved} / found {found}
      {duplicates ? ` · ${duplicates} duplicates` : ""}
    </p>
  );
}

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
  const [naukriExperience, setNaukriExperience] = useState("");
  const [linkedInExpLevels, setLinkedInExpLevels] = useState([]);
  const [workMode, setWorkMode] = useState("any");
  const [employmentType, setEmploymentType] = useState("any");
  const [datePosted, setDatePosted] = useState("24h");
  const [maxJobs, setMaxJobs] = useState(String(MAX_JOBS_DEFAULT));
  const [findLoading, setFindLoading] = useState(false);
  const [findMessage, setFindMessage] = useState("");
  const [findError, setFindError] = useState("");
  const [runs, setRuns] = useState([]);
  const [runsLoading, setRunsLoading] = useState(false);
  const [aiSetupOpen, setAiSetupOpen] = useState(false);
  const [aiInvalidOpen, setAiInvalidOpen] = useState(false);
  const [aiInvalidMessage, setAiInvalidMessage] = useState("");
  const [findProgressModalOpen, setFindProgressModalOpen] = useState(false);
  const [findProgressRunId, setFindProgressRunId] = useState(null);

  const trimmedCountry = country.trim();
  const matchedCountry = trimmedCountry
    ? countries.find((c) => c.name.toLowerCase() === trimmedCountry.toLowerCase())
    : undefined;
  const normalizedCountry = matchedCountry?.name ?? trimmedCountry;
  const hasExactCountryMatch = Boolean(matchedCountry);
  const isIndiaCountry = normalizedCountry === "India";
  const isNaukri = platform === "naukri";
  const platformUi = PLATFORM_UI[platform] ?? PLATFORM_UI.linkedin;
  const canSearch = !readiness.loading && readiness.gate === null;

  function selectPlatform(id) {
    setPlatform(id);
    setDatePosted(DATE_POSTED_DEFAULT_BY_PLATFORM[id] ?? "any");
    if (id !== "linkedin") {
      setEmploymentType("any");
    }
    if (id === "naukri") {
      setCountry((prev) => (prev.trim() ? prev : "India"));
    }
    if (id === "linkedin") {
      setNaukriExperience("");
      setExpMin("");
      setExpMax("");
    } else {
      setLinkedInExpLevels([]);
    }
    if (id !== "naukri") {
      setNaukriExperience("");
    }
  }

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
    if ((!isNaukri && normalizedCountry !== "India") || !canSearch) return undefined;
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
  }, [isNaukri, normalizedCountry, canSearch]);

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
  const wasScrapingRef = useRef(false);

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
    }, 1800);
    return () => window.clearInterval(timer);
  }, [canSearch, hasActiveScrape]);

  useEffect(() => {
    if (!canSearch) return;
    if (hasActiveScrape) {
      wasScrapingRef.current = true;
      return;
    }
    if (!wasScrapingRef.current) return;
    wasScrapingRef.current = false;

    void (async () => {
      try {
        const res = await getJobScrapingRuns();
        const list = res.data?.slice(0, 8) ?? res.data ?? [];
        setRuns(list);
        const latest = list[0];
        const saved = latest?.jobs_saved ?? 0;
        if (saved > 0) {
          toast.success(
            <>
              Job search finished — {saved} new job{saved === 1 ? "" : "s"} saved.{" "}
              <Link to="/app/jobs">View jobs</Link>
            </>,
            { autoClose: 7000 },
          );
        } else {
          toast.info("Job search finished.", { autoClose: 5000 });
        }
      } catch {
        await loadRuns();
      }
    })();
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

  function handleMaxJobsChange(event) {
    const next = sanitizeIntegerTyping(event.target.value, {
      allowEmpty: true,
      min: MAX_JOBS_MIN,
      max: MAX_JOBS_MAX,
    });
    if (next === null) return;
    setMaxJobs(next);
  }

  function handleMaxJobsBlur() {
    setMaxJobs((prev) => normalizeMaxJobsInput(prev));
  }

  function handleExpMinChange(event) {
    const next = sanitizeIntegerTyping(event.target.value, {
      allowEmpty: true,
      min: EXP_YEARS_MIN,
      max: EXP_YEARS_MAX,
    });
    if (next === null) return;
    setExpMin(next);
  }

  function handleExpMaxChange(event) {
    const next = sanitizeIntegerTyping(event.target.value, {
      allowEmpty: true,
      min: EXP_YEARS_MIN,
      max: EXP_YEARS_MAX,
    });
    if (next === null) return;
    setExpMax(next);
  }

  function handleExpMinBlur() {
    setExpMin((prev) => normalizeOptionalExpYears(prev));
  }

  function handleExpMaxBlur() {
    setExpMax((prev) => normalizeOptionalExpYears(prev));
  }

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

    const normExpMin = normalizeOptionalExpYears(expMin);
    const normExpMax = normalizeOptionalExpYears(expMax);
    if (
      !isNaukri &&
      platformUi.experience &&
      !platformUi.experienceLinkedInLevelPicker &&
      normExpMin !== "" &&
      normExpMax !== "" &&
      Number(normExpMin) > Number(normExpMax)
    ) {
      setFindError("Experience minimum cannot be greater than maximum.");
      return;
    }

    setFindLoading(true);
    setFindMessage("");
    setFindError("");
    try {
      const countryForSearch = isNaukri
        ? "India"
        : normalizedCountry || undefined;
      const naukriExpYears =
        isNaukri && naukriExperience !== "" ? parseInt(naukriExperience, 10) : null;

      const linkedInStyleMin =
        !isNaukri &&
        platformUi.experience &&
        !platformUi.experienceLinkedInLevelPicker &&
        normExpMin !== ""
          ? parseInt(normExpMin, 10)
          : undefined;
      const linkedInStyleMax =
        !isNaukri &&
        platformUi.experience &&
        !platformUi.experienceLinkedInLevelPicker &&
        normExpMax !== ""
          ? parseInt(normExpMax, 10)
          : undefined;
      const linkedInLevels =
        platform === "linkedin" && linkedInExpLevels.length
          ? linkedInExpLevels.map((c) => parseInt(c, 10)).filter((n) => !Number.isNaN(n))
          : undefined;

      const res = await startJobScrapingSearch({
        role: role.trim(),
        location: location.trim() || undefined,
        country: countryForSearch,
        experience_min_years:
          naukriExpYears != null && !Number.isNaN(naukriExpYears)
            ? naukriExpYears
            : linkedInStyleMin,
        experience_max_years:
          naukriExpYears != null && !Number.isNaN(naukriExpYears)
            ? naukriExpYears
            : linkedInStyleMax,
        linkedin_experience_levels: linkedInLevels?.length ? linkedInLevels : undefined,
        work_mode:
          platformUi.workMode && workMode !== "any" ? workMode : undefined,
        employment_type:
          platformUi.employmentType && employmentType !== "any"
            ? employmentType
            : undefined,
        date_posted:
          platformUi.datePosted && datePosted !== "any" ? datePosted : undefined,
        sources: [platform],
        result_limit: Number(normalizeMaxJobsInput(maxJobs)),
        run_name: `${role.trim()} — ${platform} — ${countryForSearch || "any"}`,
      });
      const runId = res.data?.id ?? "?";
      setFindProgressRunId(runId);
      setFindProgressModalOpen(true);
      setFindMessage(
        `Search queued. New jobs will appear under Jobs in a few minutes. Job structuring uses your active API key.`,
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
        <p className="error-text">Could not verify setup. Try again or open Resumes / Job Profile.</p>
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
                    onClick={() => selectPlatform(p.id)}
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
                  placeholder={platformUi.rolePlaceholder}
                  required
                  type="text"
                  value={role}
                />
              </label>
            </div>
          </div>

          <div className="apply-profile-section find-jobs-section">
            <h4 className="apply-profile-section-title">
              {isNaukri ? "Location (India)" : "Location"}
            </h4>
            <div className="form-grid form-grid-two-col">
              {platformUi.worldwideLocation ? (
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
                    <span className="field-help-text">
                      Pick a suggested country or clear for worldwide search.
                    </span>
                  ) : null}
                </label>
              ) : (
                <div>
                  <span className="find-exp-group-label">Country</span>
                  <p className="field-help-text" style={{ marginTop: "0.35rem" }}>
                    Naukri searches use <strong>India</strong> only.
                  </p>
                </div>
              )}

              <label>
                City / state{" "}
                {isNaukri || isIndiaCountry ? "(India list)" : "(optional)"}
                {isNaukri || isIndiaCountry ? (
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
            <h4 className="apply-profile-section-title">{platformUi.filterTitle}</h4>
            {platformUi.filterHint ? (
              <p className="field-help-text find-jobs-filter-hint">{platformUi.filterHint}</p>
            ) : null}
            <div className="form-grid form-grid-two-col find-jobs-filters-grid">
              {platformUi.experience && platformUi.experienceNaukriDropdown ? (
                <FindJobsFilterField help={platformUi.experienceHelp} label="Experience">
                  <select
                    className="input"
                    disabled={findLoading || !canSearch}
                    onChange={(e) => setNaukriExperience(e.target.value)}
                    value={naukriExperience}
                  >
                    {NAUKRI_EXPERIENCE_OPTIONS.map((opt) => (
                      <option key={opt.value || "any"} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </FindJobsFilterField>
              ) : null}
              {platformUi.experience && platformUi.experienceLinkedInLevelPicker ? (
                <FindJobsFilterField help={platformUi.experienceHelp} label="Experience level">
                  <LinkedInExperienceLevelFilter
                    disabled={findLoading || !canSearch}
                    onChange={setLinkedInExpLevels}
                    value={linkedInExpLevels}
                  />
                </FindJobsFilterField>
              ) : null}
              {platformUi.experience &&
              !platformUi.experienceNaukriDropdown &&
              !platformUi.experienceLinkedInLevelPicker ? (
                <FindJobsFilterField
                  className="find-jobs-filter-field--experience-range"
                  help={platformUi.experienceHelp}
                  label="Experience (years)"
                >
                  <div className="find-exp-row">
                    <input
                      aria-label="Minimum years"
                      className="input"
                      disabled={findLoading || !canSearch}
                      inputMode="numeric"
                      maxLength={3}
                      onBlur={handleExpMinBlur}
                      onChange={handleExpMinChange}
                      placeholder="Min"
                      type="text"
                      value={expMin}
                    />
                    <span className="find-exp-sep muted">to</span>
                    <input
                      aria-label="Maximum years"
                      className="input"
                      disabled={findLoading || !canSearch}
                      inputMode="numeric"
                      maxLength={3}
                      onBlur={handleExpMaxBlur}
                      onChange={handleExpMaxChange}
                      placeholder="Max"
                      type="text"
                      value={expMax}
                    />
                  </div>
                </FindJobsFilterField>
              ) : null}

              {platformUi.workMode ? (
                <FindJobsFilterField
                  help={platformUi.workModeNote}
                  label="Work mode"
                  reserveHelpSpace={Boolean(platformUi.experienceHelp && !platformUi.workModeNote)}
                >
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
                </FindJobsFilterField>
              ) : null}

              {platformUi.employmentType ? (
                <FindJobsFilterField label="Employment type">
                  <select
                    className="input"
                    disabled={findLoading || !canSearch}
                    onChange={(e) => setEmploymentType(e.target.value)}
                    value={employmentType}
                  >
                    <option value="any">Any</option>
                    <option value="full-time">Full-time</option>
                    <option value="part-time">Part-time</option>
                    <option value="contract">Contract</option>
                    <option value="temporary">Temporary</option>
                    <option value="internship">Internship</option>
                    <option value="volunteer">Volunteer</option>
                  </select>
                </FindJobsFilterField>
              ) : null}

              {platformUi.datePosted ? (
                <FindJobsFilterField label="Date posted" reserveHelpSpace={Boolean(platformUi.workModeNote)}>
                  <select
                    className="input"
                    disabled={findLoading || !canSearch}
                    onChange={(e) => setDatePosted(e.target.value)}
                    value={datePosted}
                  >
                    {datePostedOptions(platform).map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </FindJobsFilterField>
              ) : null}

              <FindJobsFilterField className="find-jobs-filter-field--max-jobs" label="Max jobs (1–30)">
                <input
                  aria-valuemax={MAX_JOBS_MAX}
                  aria-valuemin={MAX_JOBS_MIN}
                  className="input"
                  disabled={findLoading || !canSearch}
                  inputMode="numeric"
                  maxLength={2}
                  onBlur={handleMaxJobsBlur}
                  onChange={handleMaxJobsChange}
                  type="text"
                  value={maxJobs}
                />
              </FindJobsFilterField>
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
            <div className="find-jobs-runs-scroll">
              <ul className="find-jobs-runs-list">
                {runs.map((run) => (
                  <li
                    key={run.id}
                    className={`find-jobs-run-item${isRunInFlight(run.status) ? " find-jobs-run-item--active" : ""}`}
                  >
                    <div className="find-jobs-run-item-head">
                      <strong className="find-jobs-run-name">{run.run_name || `Run #${run.id}`}</strong>
                      <StatusPill value={run.status} />
                    </div>
                    <FindJobsRunMeta run={run} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </article>
      ) : null}

      <FindJobsInProgressModal
        onClose={() => setFindProgressModalOpen(false)}
        open={findProgressModalOpen}
        runId={findProgressRunId}
      />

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