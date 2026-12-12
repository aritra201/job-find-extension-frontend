export const JOBS_LIST_RETURN_TO_KEY = "jobsListReturnTo";

export function jobsListReturnPath(location) {
  if (!location?.pathname) return "/app/jobs";
  return `${location.pathname}${location.search || ""}`;
}

export function resolveJobsListReturnTo(location, fallback = "/app/jobs") {
  const fromState = location?.state?.[JOBS_LIST_RETURN_TO_KEY];
  if (typeof fromState === "string" && fromState.startsWith("/app/jobs")) {
    return fromState;
  }
  return fallback;
}