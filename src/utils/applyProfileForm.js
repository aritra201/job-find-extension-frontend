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
  const num = (v) => (v === "" || v == null ? undefined : Number(v));
  const str = (v) => (v === "" || v == null ? undefined : v);
  const bool = (v) => (v === "" || v == null ? undefined : v === "true");
  return {
    current_company: str(form.current_company),
    current_designation: str(form.current_designation),
    total_experience_months: num(form.total_experience_months),
    current_ctc: num(form.current_ctc),
    current_ctc_currency: str(form.current_ctc_currency),
    expected_ctc_min: num(form.expected_ctc_min),
    expected_ctc_max: num(form.expected_ctc_max),
    expected_ctc_currency: str(form.expected_ctc_currency),
    notice_period_days: form.notice_period_label === "Negotiable" ? undefined : num(form.notice_period_days),
    notice_period_label: str(form.notice_period_label),
    current_city: str(form.current_city),
    current_state: str(form.current_state),
    current_country: str(form.current_country),
    current_pincode: str(form.current_pincode),
    preferred_locations: form.preferred_locations.length ? form.preferred_locations : [],
    willing_to_relocate: bool(form.willing_to_relocate),
    work_mode_preference: str(form.work_mode_preference),
    linkedin_url: str(form.linkedin_url),
    github_url: str(form.github_url),
    portfolio_url: str(form.portfolio_url),
    summary_note: str(form.summary_note),
  };
}