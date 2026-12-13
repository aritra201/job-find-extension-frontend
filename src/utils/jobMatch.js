/**
 * Fit score from jobs API (`fit_score` on job row or list summary `analysis_fit_score`).
 * @param {Record<string, unknown> | null | undefined} job
 * @returns {number | null}
 */
export function jobFitScore(job) {
  if (!job) return null;
  const raw = job.fit_score ?? job.analysis_fit_score;
  return typeof raw === "number" && Number.isFinite(raw) ? raw : null;
}

/** AI intake structuring only (`status === processing`). */
export function isJobStructuringBusy(job) {
  return Boolean(job && job.status === "processing");
}

/**
 * True while embed or fit-score work is in progress (after structuring).
 * @param {Record<string, unknown> | null | undefined} job
 */
export function isJobMatchPipelineBusy(job) {
  if (!job || job.status === "processing") {
    return false;
  }

  const analysisStatus = job.analysis_status;
  if (analysisStatus === "failed") {
    return false;
  }

  // Stored match % wins over queue flags (e.g. after resume replace — scores unchanged in API).
  if (jobFitScore(job) != null) {
    return false;
  }

  if (analysisStatus === "queued" || analysisStatus === "processing") {
    return true;
  }

  if (job.parsed_job && job.status === "ready_for_analysis") {
    return true;
  }

  return false;
}

/**
 * True while structure, embed, or fit-score queue work is in progress for this row.
 * @param {Record<string, unknown> | null | undefined} job
 */
export function isJobScorePipelineBusy(job) {
  if (!job) return false;

  if (job.status === "processing") {
    return true;
  }

  const analysisStatus = job.analysis_status;
  if (analysisStatus === "failed") {
    return false;
  }

  if (jobFitScore(job) != null) {
    return false;
  }

  if (analysisStatus === "queued" || analysisStatus === "processing") {
    return true;
  }

  if (job.parsed_job && job.status === "ready_for_analysis") {
    return true;
  }

  return false;
}

/** @deprecated Use isJobScorePipelineBusy */
export function isJobMatchBusy(job) {
  return isJobScorePipelineBusy(job);
}

/**
 * Single Match-column label aligned with backend queue stages (no misleading rotation).
 * @param {Record<string, unknown> | null | undefined} job
 * @returns {string | null}
 */
export function jobMatchColumnLabel(job) {
  if (!isJobScorePipelineBusy(job)) {
    return null;
  }

  if (job.status === "processing") {
    return "Structuring…";
  }

  if (job.analysis_status === "processing") {
    return "Calculating score…";
  }

  if (job.analysis_status === "queued") {
    return "Queued for match…";
  }

  if (job.parsed_job && job.status === "ready_for_analysis") {
    return "Embedding & scoring…";
  }

  return "Processing…";
}

/** @deprecated Use jobMatchColumnLabel for Match column */
export function jobScorePipelineLine(job, _index) {
  return jobMatchColumnLabel(job) ?? "Processing…";
}

/**
 * Status column: job lifecycle only (match column shows embed/score queue detail).
 * @param {Record<string, unknown> | null | undefined} job
 * @returns {string}
 */
export function displayJobStatusForUi(job) {
  if (!job) return "default";
  const raw = typeof job.status === "string" ? job.status : "default";

  if (raw === "processing") return "processing";
  if (raw === "failed") return "failed";
  if (job.analysis_status === "failed" && raw === "ready_for_analysis") {
    return "analysis_failed";
  }
  if (job.analysis_status === "failed") return "failed";
  if (raw === "analyzed" || jobFitScore(job) != null) return "analyzed";

  if (raw === "ready_for_analysis" && job.parsed_job) {
    return "structured";
  }

  return raw;
}