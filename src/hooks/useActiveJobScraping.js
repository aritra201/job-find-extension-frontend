import { useCallback, useEffect, useRef, useState } from "react";
import { getJobScrapingRuns } from "../api/jobScrapingApi";

const ACTIVE_STATUSES = new Set(["queued", "running"]);
const POLL_ACTIVE_MS = 1800;

/**
 * Checks scraping runs on mount and while a run is queued/running (no endless idle polling).
 * Calls `onActiveTick` while active; `onScrapeSettled` once when all finish.
 */
export function useActiveJobScraping({
  enabled = true,
  onActiveTick,
  onScrapeSettled,
} = {}) {
  const [activeRuns, setActiveRuns] = useState([]);
  const [runs, setRuns] = useState([]);
  const onActiveTickRef = useRef(onActiveTick);
  const onScrapeSettledRef = useRef(onScrapeSettled);
  const wasActiveRef = useRef(false);

  onActiveTickRef.current = onActiveTick;
  onScrapeSettledRef.current = onScrapeSettled;

  const refresh = useCallback(async () => {
    if (!enabled) return { active: [], all: [] };
    try {
      const res = await getJobScrapingRuns();
      const all = res.data ?? [];
      const active = all.filter((r) => ACTIVE_STATUSES.has(r.status));
      setRuns(all);
      setActiveRuns(active);
      return { active, all };
    } catch {
      return { active: [], all: [] };
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      setActiveRuns([]);
      setRuns([]);
      wasActiveRef.current = false;
      return undefined;
    }

    let cancelled = false;
    let timer = null;

    async function tick() {
      const { active, all } = await refresh();
      if (cancelled) return;

      if (active.length > 0) {
        wasActiveRef.current = true;
        await onActiveTickRef.current?.(active, all);
        timer = window.setTimeout(tick, POLL_ACTIVE_MS);
        return;
      }

      if (wasActiveRef.current) {
        wasActiveRef.current = false;
        await onScrapeSettledRef.current?.(all);
      }
    }

    void tick();

    const onFocus = () => {
      void refresh();
    };
    window.addEventListener("focus", onFocus);

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [enabled, refresh]);

  return {
    runs,
    activeRuns,
    isScrapingActive: activeRuns.length > 0,
    refresh,
  };
}