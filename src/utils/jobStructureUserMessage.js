/** @param {Record<string, unknown> | null | undefined} job */
export function jobLifecycleStatus(job) {
  const raw = job?.status;
  return typeof raw === "string" ? raw.trim().toLowerCase() : "";
}

/** Show Structure / Retry Structure Desc (saved jobs list + job detail). */
export function canRunJobStructure(job) {
  if (!job) return false;
  if (job.parsed_job || jobLifecycleStatus(job) === "processing") return false;
  const st = jobLifecycleStatus(job);
  return st === "failed" || st === "captured";
}

/** Structuring failed (`status: failed`, no `parsed_job`) — use retry button copy. */
export function isStructureDescRetry(job) {
  if (!job || job.parsed_job) return false;
  return jobLifecycleStatus(job) === "failed";
}

/** @param {Record<string, unknown> | null | undefined} job */
export function structureJobButtonLabel(job, options = {}) {
  const busy = Boolean(options.busy);
  if (busy) {
    return options.busyLabel || "Queueing…";
  }
  return isStructureDescRetry(job) ? "Retry Structure Desc" : "Structure Desc";
}

/** Maps stored structure errors to short toast copy. */
export function jobStructureUserMessage(raw, jobTitle) {
  const msg = typeof raw === "string" ? raw.trim() : "";
  const lower = msg.toLowerCase();
  const title =
    typeof jobTitle === "string" && jobTitle.trim()
      ? jobTitle.trim()
      : "This job";

  if (!msg) {
    return `${title}: structuring failed. Try Structure again or check API Key Config.`;
  }

  if (
    lower.includes("503") ||
    lower.includes("service unavailable") ||
    lower.includes("high demand")
  ) {
    return `${title}: AI is busy (temporary). Wait a minute and tap Structure again.`;
  }

  if (lower.includes("quota") || lower.includes("429") || lower.includes("rate limit")) {
    return `${title}: AI quota or rate limit hit. Wait or use another API key, then retry.`;
  }

  if (
    lower.includes("api key") ||
    lower.includes("incorrect api key") ||
    lower.includes("invalid api key")
  ) {
    return `${title}: API key issue. Update API Key Config, then retry Structure.`;
  }

  if (
    lower.includes("404") ||
    (lower.includes("model") && lower.includes("not found"))
  ) {
    return `${title}: AI model not available. Pick another model in API Key Config.`;
  }

  if (
    msg.length > 160 ||
    lower.includes("googlegenerativeai") ||
    lower.includes("generatecontent")
  ) {
    return `${title}: structuring failed. Try again or check your model and API key.`;
  }

  return `${title}: ${msg}`;
}