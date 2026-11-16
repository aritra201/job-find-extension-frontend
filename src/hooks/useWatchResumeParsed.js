import { useEffect, useState } from "react";
import { getResumeById } from "../api/resumeApi";

const POLL_MS = 2800;

/**
 * Poll until resume reaches parsed or failed (or unmount).
 */
export function useWatchResumeParsed(resumeId) {
  const [status, setStatus] = useState(null);

  useEffect(() => {
    if (!resumeId) {
      setStatus(null);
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
          return;
        }
        if (st === "failed") {
          setStatus("failed");
          return;
        }
        setStatus("processing");
        timer = window.setTimeout(tick, POLL_MS);
      } catch {
        if (!cancelled) setStatus("failed");
      }
    }

    tick();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [resumeId]);

  return status;
}