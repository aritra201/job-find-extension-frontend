function hasText(value) {
  return Boolean(String(value ?? "").trim());
}

function hasNumber(value) {
  if (value === null || value === undefined || value === "") return false;
  const n = Number(value);
  return Number.isFinite(n);
}

export function computeApplyProfileSections(profile) {
  const p = profile ?? {};

  const sections = [
    {
      id: "current_role",
      label: "Current role",
      fraction: (() => {
        const parts = [
          hasText(p.current_company),
          hasText(p.current_designation),
          hasNumber(p.total_experience_months),
        ];
        return parts.filter(Boolean).length / parts.length;
      })(),
    },
    {
      id: "compensation",
      label: "Compensation (CTC)",
      fraction: (() => {
        const parts = [
          hasNumber(p.current_ctc),
          hasNumber(p.expected_ctc_min),
          hasNumber(p.expected_ctc_max),
        ];
        return parts.filter(Boolean).length / parts.length;
      })(),
    },
    {
      id: "notice",
      label: "Availability & notice period",
      fraction: (() => {
        const label = hasText(p.notice_period_label);
        const days =
          hasNumber(p.notice_period_days) ||
          String(p.notice_period_label ?? "")
            .trim()
            .toLowerCase() === "negotiable";
        return [label, days].filter(Boolean).length / 2;
      })(),
    },
    {
      id: "location",
      label: "Current location",
      fraction: (() => {
        const parts = [
          hasText(p.current_city),
          hasText(p.current_state),
          hasText(p.current_country),
          hasText(p.current_pincode),
          Array.isArray(p.preferred_locations) && p.preferred_locations.length > 0,
        ];
        return parts.filter(Boolean).length / parts.length;
      })(),
    },
    {
      id: "work_preference",
      label: "Work preference",
      fraction: (() => {
        // "Any" is a valid work-mode choice; require explicit relocate yes/no.
        const mode = hasText(p.work_mode_preference);
        const relocate = typeof p.willing_to_relocate === "boolean";
        return [mode, relocate].filter(Boolean).length / 2;
      })(),
    },
    {
      id: "online_profiles",
      label: "Online profiles",
      fraction: (() => {
        const parts = [
          hasText(p.linkedin_url),
          hasText(p.github_url),
          hasText(p.portfolio_url),
        ];
        return parts.filter(Boolean).length / parts.length;
      })(),
    },
    {
      id: "summary",
      label: "Additional notes for autofill",
      fraction: hasText(p.summary_note) ? 1 : 0,
    },
  ];

  return sections.map((section) => ({
    ...section,
    percent: Math.round(section.fraction * 100),
  }));
}

/** 0–1 average completion across Job Profile sections. */
export function jobProfileCompletionFraction(profile) {
  const sections = computeApplyProfileSections(profile);
  if (!sections.length) return 0;
  const sum = sections.reduce((n, s) => n + s.fraction, 0);
  return sum / sections.length;
}