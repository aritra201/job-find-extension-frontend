import { useCallback, useEffect, useState } from "react";
import { getApplyProfile } from "../api/applyProfileApi";
import { getResumes } from "../api/resumeApi";
import { getUserAiConfig } from "../api/userAiConfigApi";
import { computeOnboardingReadiness } from "../utils/onboardingReadiness";

export function useOnboardingReadiness() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [snapshot, setSnapshot] = useState({
    percent: 0,
    items: [],
    applyProfileSections: [],
    gate: null,
    ready: false,
  });

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [resumeRes, aiRes, profileRes] = await Promise.all([
        getResumes(),
        getUserAiConfig().catch(() => ({ data: { has_api_key: false } })),
        getApplyProfile().catch(() => ({ data: null })),
      ]);

      const next = computeOnboardingReadiness({
        resumes: resumeRes.data || [],
        profile: profileRes.data ?? null,
        hasAi: Boolean(aiRes.data?.has_api_key),
      });
      setSnapshot(next);
    } catch (err) {
      setError(err.message || "Could not load setup status");
      setSnapshot({
        percent: 0,
        items: [],
        applyProfileSections: [],
        gate: "error",
        ready: false,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { loading, error, refresh, ...snapshot };
}