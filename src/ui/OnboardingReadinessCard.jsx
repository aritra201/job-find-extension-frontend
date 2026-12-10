import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useOnboardingReadiness } from "../hooks/useOnboardingReadiness";

const RING_R = 52;
const RING_C = 2 * Math.PI * RING_R;

function ProgressRing({ percent }) {
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = RING_C - (clamped / 100) * RING_C;

  return (
    <div
      aria-label="Profile readiness"
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={clamped}
      className="onboarding-ring"
      role="progressbar"
    >
      <svg className="onboarding-ring-svg" viewBox="0 0 120 120">
        <circle className="onboarding-ring-track" cx="60" cy="60" r={RING_R} />
        <circle
          className="onboarding-ring-fill"
          cx="60"
          cy="60"
          r={RING_R}
          strokeDasharray={RING_C}
          strokeDashoffset={offset}
          transform="rotate(-90 60 60)"
        />
      </svg>
      <span className="onboarding-ring-label">{clamped}%</span>
    </div>
  );
}

function StepIcon({ status }) {
  if (status === "complete") {
    return (
      <span aria-hidden className="onboarding-step-icon onboarding-step-icon-done">
        ✓
      </span>
    );
  }
  /* Server-side work in flight (e.g. resume parsing). */
  if (status === "in_progress") {
    return (
      <span
        aria-hidden
        className="onboarding-step-icon onboarding-step-icon-progress"
        title="In progress"
      />
    );
  }
  /* User-filled but not 100% — not a network load. */
  if (status === "partial") {
    return (
      <span
        aria-hidden
        className="onboarding-step-icon onboarding-step-icon-partial"
        title="Partially complete"
      />
    );
  }
  return <span aria-hidden className="onboarding-step-icon onboarding-step-icon-pending" />;
}

function JobProfileAccordionStep({ item }) {
  const [open, setOpen] = useState(false);

  return (
    <li className="onboarding-steps-item">
      <div className={`onboarding-step onboarding-step-accordion onboarding-step-${item.status}`}>
        <StepIcon status={item.status} />
        <div className="onboarding-step-body">
          <button
            aria-controls={`job-profile-sections-${item.id}`}
            aria-expanded={open}
            className="onboarding-accordion-trigger onboarding-accordion-trigger-block"
            onClick={() => setOpen((value) => !value)}
            type="button"
          >
            <span className="onboarding-step-title">{item.label}</span>
            <span
              aria-hidden
              className={`onboarding-accordion-chevron${open ? " is-open" : ""}`}
            />
          </button>
          <span className="onboarding-step-hint muted">{item.hint}</span>
        </div>
        <span
          className="onboarding-step-pct muted"
          title={
            item.profilePercent != null
              ? `${item.profilePercent}% of Job Profile sections · ${item.stepPercent}% of overall setup`
              : undefined
          }
        >
          {item.stepPercent}%
        </span>
      </div>

      <div
        className={`onboarding-accordion-panel${open ? " is-open" : ""}`}
        hidden={!open}
        id={`job-profile-sections-${item.id}`}
      >
        {item.sections?.length ? (
          <ul className="onboarding-profile-sections">
            {item.sections.map((section) => (
              <li key={section.id}>
                <Link className="onboarding-profile-section-row" to={item.to}>
                  <span className="onboarding-profile-section-name">{section.label}</span>
                  <span className="onboarding-profile-section-track" aria-hidden>
                    <span
                      className="onboarding-profile-section-fill"
                      style={{ width: `${section.percent}%` }}
                    />
                  </span>
                  <span className="onboarding-profile-section-pct">{section.percent}%</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </li>
  );
}

export function OnboardingReadinessCard() {
  const { loading, error, percent, items, ready, refresh } = useOnboardingReadiness();

  const stepItems = useMemo(() => items, [items]);

  return (
    <article className="onboarding-card kpi-card">
      <div className="onboarding-card-inner">
        <div className="onboarding-ring-wrap">
          {loading ? (
            <p className="muted onboarding-ring-loading">…</p>
          ) : (
            <ProgressRing percent={percent} />
          )}
          <p className="onboarding-ring-caption muted">Profile ready</p>
        </div>

        <div className="onboarding-copy">
          <p className="eyebrow">Setup checklist</p>
          <h3>{ready && !loading ? "You’re ready to find jobs" : "Complete your profile"}</h3>
          <p className="onboarding-lead muted">
            {ready && !loading
              ? "Resume, job profile, and AI key are in place. Start a search or keep saving jobs."
              : "Finish these steps to unlock Find Your Jobs, parsing, and smarter matching."}
          </p>

          {error ? <p className="error-text">{error}</p> : null}

          <ul className="onboarding-steps">
            {stepItems.map((item) =>
              item.id === "apply_profile" && item.sections?.length ? (
                <JobProfileAccordionStep item={item} key={item.id} />
              ) : (
                <li className="onboarding-steps-item" key={item.id}>
                  <Link className={`onboarding-step onboarding-step-${item.status}`} to={item.to}>
                    <StepIcon status={item.status} />
                    <span className="onboarding-step-body">
                      <span className="onboarding-step-title">{item.label}</span>
                      <span className="onboarding-step-hint muted">{item.hint}</span>
                    </span>
                    <span className="onboarding-step-pct muted">{item.stepPercent}%</span>
                  </Link>
                </li>
              ),
            )}
          </ul>

          <div className="onboarding-actions">
            {ready && !loading ? (
              <Link className="button-link" to="/app/find-jobs">
                Find your jobs
              </Link>
            ) : null}
            <button className="ghost-btn" disabled={loading} onClick={() => refresh()} type="button">
              Refresh status
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}