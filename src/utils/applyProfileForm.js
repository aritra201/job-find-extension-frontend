export const APPLY_PROFILE_EMPTY = {
  current_company: "",
  current_designation: "",
  total_experience_months: "",
  current_ctc: "",
  current_ctc_currency: "INR",
  expected_ctc_min: "",
  expected_ctc_max: "",
  expected_ctc_currency: "INR",
  notice_period_days: "",
  notice_period_label: "",
  current_city: "",
  current_state: "",
  current_country: "",
  current_pincode: "",
  preferred_locations: [],
  preferred_location_input: "",
  willing_to_relocate: "",
  work_mode_preference: "any",
  linkedin_url: "",
  github_url: "",
  portfolio_url: "",
  summary_note: "",
};

export function applyProfileToForm(data) {
  if (!data) return { ...APPLY_PROFILE_EMPTY, preferred_locations: [] };
  return {
    current_company: data.current_company ?? "",
    current_designation: data.current_designation ?? "",
    total_experience_months:
      data.total_experience_months != null ? String(data.total_experience_months) : "",
    current_ctc: data.current_ctc != null ? String(data.current_ctc) : "",
    current_ctc_currency: data.current_ctc_currency ?? "INR",
    expected_ctc_min: data.expected_ctc_min != null ? String(data.expected_ctc_min) : "",
    expected_ctc_max: data.expected_ctc_max != null ? String(data.expected_ctc_max) : "",
    expected_ctc_currency: data.expected_ctc_currency ?? "INR",
    notice_period_days: data.notice_period_days != null ? String(data.notice_period_days) : "",
    notice_period_label: data.notice_period_label ?? "",
    current_city: data.current_city ?? "",
    current_state: data.current_state ?? "",
    current_country: data.current_country ?? "",
    current_pincode: data.current_pincode ?? "",
    preferred_locations: Array.isArray(data.preferred_locations) ? data.preferred_locations : [],
    preferred_location_input: "",
    willing_to_relocate: data.willing_to_relocate == null ? "" : String(data.willing_to_relocate),
    work_mode_preference: data.work_mode_preference ?? "any",
    linkedin_url: data.linkedin_url ?? "",
    github_url: data.github_url ?? "",
    portfolio_url: data.portfolio_url ?? "",
    summary_note: data.summary_note ?? "",
  };
}

export function applyProfileToPayload(form) {
  const numOrNull = (v) => {
    if (v === "" || v == null) return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };
  const strOrNull = (v) => {
    if (v === "" || v == null) return null;
    const t = String(v).trim();
    return t || null;
  };
  const boolOrNull = (v) => {
    if (v === "" || v == null) return null;
    if (v === true || v === "true") return true;
    if (v === false || v === "false") return false;
    return null;
  };

  return {
    current_company: strOrNull(form.current_company),
    current_designation: strOrNull(form.current_designation),
    total_experience_months: numOrNull(form.total_experience_months),
    current_ctc: numOrNull(form.current_ctc),
    current_ctc_currency: strOrNull(form.current_ctc_currency) ?? "INR",
    expected_ctc_min: numOrNull(form.expected_ctc_min),
    expected_ctc_max: numOrNull(form.expected_ctc_max),
    expected_ctc_currency: strOrNull(form.expected_ctc_currency) ?? "INR",
    notice_period_days:
      form.notice_period_label === "Negotiable" ? null : numOrNull(form.notice_period_days),
    notice_period_label: strOrNull(form.notice_period_label),
    current_city: strOrNull(form.current_city),
    current_state: strOrNull(form.current_state),
    current_country: strOrNull(form.current_country),
    current_pincode: strOrNull(form.current_pincode),
    preferred_locations: Array.isArray(form.preferred_locations) ? form.preferred_locations : [],
    willing_to_relocate: boolOrNull(form.willing_to_relocate),
    work_mode_preference: strOrNull(form.work_mode_preference) ?? "any",
    linkedin_url: strOrNull(form.linkedin_url),
    github_url: strOrNull(form.github_url),
    portfolio_url: strOrNull(form.portfolio_url),
    summary_note: strOrNull(form.summary_note),
  };
}