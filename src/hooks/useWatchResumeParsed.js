import { useEffect, useState } from "react";
import { getResumeById } from "../api/resumeApi";

const POLL_MS = 2800;

/**
 * Poll until resume reaches parsed or failed (or unmount).
 */
export function useWatchResumeParsed(resumeId) {
  const [status, setStatus] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  useEffect(() => {
    if (!resumeId) {
      setStatus(null);
      setErrorMessage(null);
      return undefined;
    }
    let cancelled = false;
    let timer = null;

    async function tick() {
      try {
        const res = await getResumeById(resumeId);
        const st = res.data?.status;
        if (cancelled) return;
        if (st === "parsed") {
          setStatus("parsed");
          setErrorMessage(null);
          return;
        }
        if (st === "failed") {
          setStatus("failed");
          setErrorMessage(res.data?.error_message ?? null);
          return;
        }
        setStatus("processing");
        setErrorMessage(null);
        timer = window.setTimeout(tick, POLL_MS);
      } catch {
        if (!cancelled) {
          setStatus("failed");
          setErrorMessage(null);
        }
      }
    }

    tick();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [resumeId]);

  return { status, errorMessage };
}