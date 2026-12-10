/** Stable chart colors per job source (not theme-dependent). */
const SOURCE_COLOR_MAP = {
  naukri: "#f97316",
  linkedin: "#22c55e",
  indeed: "#38bdf8",
  glassdoor: "#a855f7",
  apna: "#ec4899",
  well_found: "#14b8a6",
  career_page: "#64748b",
  manual: "#94a3b8",
  unknown: "#cbd5e1",
};

const FALLBACK_PALETTE = [
  "#f97316",
  "#22c55e",
  "#38bdf8",
  "#a855f7",
  "#ec4899",
  "#14b8a6",
];

export function getJobSourceColor(platform, index = 0) {
  const key = String(platform || "unknown")
    .trim()
    .toLowerCase();
  if (SOURCE_COLOR_MAP[key]) return SOURCE_COLOR_MAP[key];
  return FALLBACK_PALETTE[index % FALLBACK_PALETTE.length];
}