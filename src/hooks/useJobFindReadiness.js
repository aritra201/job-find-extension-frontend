import { useCallback, useEffect, useState } from "react";
import { getApplyProfile } from "../api/applyProfileApi";
import { getResumes } from "../api/resumeApi";
import { getUserAiConfig } from "../api/userAiConfigApi";

function hasParsedResume(resumes) {
  return resumes.some((r) => r.status === "parsed");
}

function hasProcessingResume(resumes) {
  return resumes.some((r) => r.status === "processing");
}

function pickResumeForExtract(resumes) {
  return (
    resumes.find((r) => r.status === "uploaded" || r.status === "failed") ||
    resumes.find((r) => r.status !== "parsed") ||
    resumes[0] ||
    null
  );
}

export function isApplyProfileReady(profile) {
  if (!profile) return false;
  return Boolean(
    String(profile.current_designation || "").trim() ||
      String(profile.current_company || "").trim() ||
      profile.total_experience_months != null,
  );
}

/**
 * Gate order for Find Your Jobs (extension-like flow, dashboard-only).
 * @returns {{ loading: boolean, gate: string|null, resumeForExtract: object|null, refresh: Function }}
 */
export function useJobFindReadiness() {
  const [loading, setLoading] = useState(true);
  const [gate, setGate] = useState(null);
  const [resumeForExtract, setResumeForExtract] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [resumeRes, aiRes, profileRes] = await Promise.all([
        getResumes(),
        getUserAiConfig().catch(() => ({ data: { has_api_key: false } })),
        getApplyProfile().catch(() => ({ data: null })),
      ]);

      const resumes = resumeRes.data || [];
      const hasAi = Boolean(aiRes.data?.has_api_key);
      const profile = profileRes.data ?? null;

      if (!resumes.length) {
        setGate("no_resume");
        setResumeForExtract(null);
        return;
      }

      if (hasProcessingResume(resumes) && !hasParsedResume(resumes)) {
        setGate("processing");
        setResumeForExtract(null);
        return;
      }

      if (!hasParsedResume(resumes)) {
        setGate("no_parse");
        setResumeForExtract(pickResumeForExtract(resumes));
        return;
      }

      if (!isApplyProfileReady(profile)) {
        setGate("no_apply_profile");
        setResumeForExtract(null);
        return;
      }

      if (!hasAi) {
        setGate("no_ai");
        setResumeForExtract(null);
        return;
      }

      setGate(null);
      setResumeForExtract(null);
    } catch {
      setGate("error");
      setResumeForExtract(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { loading, gate, resumeForExtract, refresh };
}