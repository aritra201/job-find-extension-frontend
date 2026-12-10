import {
  computeApplyProfileSections,
  jobProfileCompletionFraction,
} from "./applyProfileCompletion";

export { jobProfileCompletionFraction, computeApplyProfileSections };

export function isApplyProfileReady(profile) {
  if (!profile) return false;
  return Boolean(
    String(profile.current_designation || "").trim() ||
      String(profile.current_company || "").trim() ||
      profile.total_experience_months != null,
  );
}

function hasParsedResume(resumes) {
  return resumes.some((r) => r.status === "parsed");
}

function hasProcessingResume(resumes) {
  return resumes.some((r) => r.status === "processing");
}

/**
 * @param {{ resumes: object[], profile: object|null, hasAi: boolean }} input
 * @returns {{ percent: number, items: object[], gate: string|null, ready: boolean }}
 */
export function computeOnboardingReadiness({ resumes, profile, hasAi }) {
  const list = Array.isArray(resumes) ? resumes : [];
  const uploaded = list.length > 0;
  const parsed = hasParsedResume(list);
  const processing = hasProcessingResume(list) && !parsed;
  const applyProfileSections = computeApplyProfileSections(profile);
  const profileFraction = jobProfileCompletionFraction(profile);
  const profileReady = isApplyProfileReady(profile);
  const profileSectionsComplete = applyProfileSections.every((s) => s.fraction >= 1);

  const weights = {
    resume: 25,
    parse: 25,
    applyProfile: 25,
    ai: 25,
  };

  let percent = 0;
  if (uploaded) percent += weights.resume;
  if (parsed) percent += weights.parse;
  else if (processing) percent += weights.parse * 0.4;
  percent += weights.applyProfile * profileFraction;
  if (hasAi) percent += weights.ai;

  percent = Math.min(100, Math.round(percent));

  /** @type {Array<{ id: string, label: string, hint: string, to: string, status: 'complete'|'in_progress'|'pending', stepPercent: number }>} */
  const items = [
    {
      id: "resume",
      label: "Upload resume",
      hint: uploaded ? "At least one resume on file" : "Add a PDF or DOCX to get started",
      to: "/app/resumes",
      status: uploaded ? "complete" : "pending",
      stepPercent: uploaded ? weights.resume : 0,
    },
    {
      id: "parse",
      label: "Parse resume",
      hint: parsed
        ? "Structured resume data is ready"
        : processing
          ? "Extraction in progress…"
          : "Run AI parse so matching and autofill work",
      to: "/app/resumes",
      status: parsed ? "complete" : processing ? "in_progress" : uploaded ? "pending" : "pending",
      stepPercent: parsed ? weights.parse : processing ? Math.round(weights.parse * 0.4) : 0,
    },
    {
      id: "apply_profile",
      label: "Job profile",
      hint: profileSectionsComplete
        ? "All Job Profile sections filled"
        : profileReady
          ? "Minimum set for search — finish remaining sections for autofill"
          : "Complete sections on the Job Profile page",
      to: "/app/apply-profile",
      status: profileSectionsComplete
        ? "complete"
        : profileFraction > 0
          ? "in_progress"
          : "pending",
      stepPercent: Math.round(weights.applyProfile * profileFraction),
      profilePercent: Math.round(profileFraction * 100),
      sections: applyProfileSections.map((section) => ({
        id: section.id,
        label: section.label,
        percent: section.percent,
        points: Math.round((weights.applyProfile / applyProfileSections.length) * section.fraction),
        status:
          section.fraction >= 1
            ? "complete"
            : section.fraction > 0
              ? "in_progress"
              : "pending",
      })),
    },
    {
      id: "ai",
      label: "AI API key",
      hint: hasAi ? "Active key configured" : "Required for parse, analysis, and find jobs",
      to: "/app/api-keys",
      status: hasAi ? "complete" : "pending",
      stepPercent: hasAi ? weights.ai : 0,
    },
  ];

  let gate = null;
  if (!uploaded) gate = "no_resume";
  else if (processing) gate = "processing";
  else if (!parsed) gate = "no_parse";
  else if (!profileReady) gate = "no_apply_profile";
  else if (!hasAi) gate = "no_ai";

  return {
    percent,
    items,
    applyProfileSections,
    gate,
    ready: gate === null,
  };
}