import { jobLifecycleStatus } from "./jobStructureUserMessage";

/** Show Retry Analysis when structuring finished but match pipeline failed. */
export function isJobAnalysisRetryable(job) {
  if (!job) return false;
  if (jobLifecycleStatus(job) !== "ready_for_analysis") return false;
  return job.analysis_status === "failed";
}

export function retryAnalysisButtonLabel(options = {}) {
  if (options.busy) {
    return options.busyLabel || "Queueing…";
  }
  return "Retry Analysis";
}

/** Toast copy when match/analysis fails. */
export function jobAnalysisUserMessage(raw, jobTitle) {
  const msg = typeof raw === "string" ? raw.trim() : "";
  const lower = msg.toLowerCase();
  const title =
    typeof jobTitle === "string" && jobTitle.trim()
      ? jobTitle.trim()
      : "This job";

  if (!msg) {
    return `${title}: resume match failed. Tap Retry Analysis or check API Key Config.`;
  }

  if (
    lower.includes("per day") ||
    lower.includes("daily") ||
    (lower.includes("quota") && lower.includes("embed"))
  ) {
    return `${title}: daily embedding quota exceeded. Try again tomorrow or use another API key.`;
  }

  if (lower.includes("429") || lower.includes("rate limit") || lower.includes("quota")) {
    return `${title}: match failed (rate limit). Wait or switch API key, then Retry Analysis.`;
  }

  if (lower.includes("api key")) {
    return `${title}: API key issue for embeddings. Update API Key Config, then Retry Analysis.`;
  }

  if (msg.length > 200 || lower.includes("googlegenerativeai") || lower.includes("embed")) {
    return `${title}: resume match failed. Use Retry Analysis after checking your API key.`;
  }

  return `${title}: ${msg}`;
}