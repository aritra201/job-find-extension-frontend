/** LinkedIn job search `f_E` codes (matches linkedin.scraper.ts). */
export const LINKEDIN_EXPERIENCE_LEVEL_OPTIONS = [
  { value: "1", label: "Internship" },
  { value: "2", label: "Entry-level" },
  { value: "3", label: "Associate" },
  { value: "4", label: "Mid-Senior" },
  { value: "5", label: "Director" },
  { value: "6", label: "Executive" },
];

export function linkedInExperienceSummary(selectedValues) {
  const selected = Array.isArray(selectedValues) ? selectedValues.filter(Boolean) : [];
  if (!selected.length) return "Any experience level";
  if (selected.length === 1) {
    const opt = LINKEDIN_EXPERIENCE_LEVEL_OPTIONS.find((o) => o.value === selected[0]);
    return opt?.label ?? "1 level selected";
  }
  return `${selected.length} levels selected`;
}