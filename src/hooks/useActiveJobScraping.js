import { useCallback, useEffect, useRef, useState } from "react";
import { getJobScrapingRuns } from "../api/jobScrapingApi";

const ACTIVE_STATUSES = new Set(["queued", "running"]);
const POLL_ACTIVE_MS = 2500;
const POLL_IDLE_MS = 12000;

/**
 * Polls scraping runs for the current user. Calls `onActiveTick` while any run is queued/running.
 */
export function useActiveJobScraping({ enabled = true, onActiveTick } = {}) {
  const [activeRuns, setActiveRuns] = useState([]);
  const [runs, setRuns] = useState([]);
  const onActiveTickRef = useRef(onActiveTick);
  onActiveTickRef.current = onActiveTick;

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
      return undefined;
    }

    let cancelled = false;
    let timer = null;

    async function tick() {
      const { active } = await refresh();
      if (cancelled) return;
      if (active.length > 0) {
        await onActiveTickRef.current?.(active);
      }
      const delay = active.length > 0 ? POLL_ACTIVE_MS : POLL_IDLE_MS;
      timer = window.setTimeout(tick, delay);
    }

    void tick();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [enabled, refresh]);

  return {
    runs,
    activeRuns,
    isScrapingActive: activeRuns.length > 0,
    refresh,
  };
}