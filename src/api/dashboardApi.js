import { apiRequest } from "./http";

function buildJobsGraphQuery(params = {}) {
  const query = new URLSearchParams();
  if (params.days != null && params.days !== "") {
    query.set("days", String(params.days));
  }
  if (params.interval) {
    query.set("interval", String(params.interval));
  }
  const qs = query.toString();
  return qs ? `?${qs}` : "";
}

/** @param {{ days?: number, interval?: 'day' | 'week' }} [params] */
export function getSavedJobsGraph(params = {}) {
  return apiRequest(`/dashboard/graphs/saved-jobs${buildJobsGraphQuery(params)}`, {
    auth: true,
  });
}

/** @param {{ days?: number, interval?: 'day' | 'week' }} [params] */
export function getAppliedJobsGraph(params = {}) {
  return apiRequest(`/dashboard/graphs/applied-jobs${buildJobsGraphQuery(params)}`, {
    auth: true,
  });
}