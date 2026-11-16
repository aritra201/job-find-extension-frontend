import { apiRequest } from "./http";

export function startJobScrapingSearch(payload) {
  return apiRequest("/job-scraping/search", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export function getJobScrapingRuns() {
  return apiRequest("/job-scraping/runs", { auth: true });
}