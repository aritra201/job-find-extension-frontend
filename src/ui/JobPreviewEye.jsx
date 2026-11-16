import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { jobDescriptionSnippet } from "./OrganizedJobDescription";

const HOVER_CLOSE_MS = 140;
const POPOVER_GAP = 8;

function EyeIcon() {
  return (
    <svg aria-hidden className="jobs-preview-eye-svg" height="20" viewBox="0 0 24 24" width="20">
      <path
        d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"
        fill="currentColor"
      />
    </svg>
  );
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function JobPreviewEye({ job }) {
  const popoverId = useId();
  const btnRef = useRef(null);
  const popoverRef = useRef(null);
  const closeTimerRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [position, setPosition] = useState(null);

  const rawSnippet = jobDescriptionSnippet(job, 520);
  const preview = rawSnippet !== "-" ? rawSnippet : "No description preview yet.";
  const visible = open || pinned;

  const updatePosition = () => {
    const btn = btnRef.current;
    const pop = popoverRef.current;
    if (!btn) return;

    const rect = btn.getBoundingClientRect();
    const width = Math.min(352, window.innerWidth - 24);
    const popHeight = pop?.offsetHeight ?? 160;
    const spaceBelow = window.innerHeight - rect.bottom - POPOVER_GAP;
    const spaceAbove = rect.top - POPOVER_GAP;
    const placeBelow = spaceBelow >= Math.min(popHeight, 120) || spaceBelow >= spaceAbove;

    let top;
    if (placeBelow) {
      top = rect.bottom + POPOVER_GAP;
    } else {
      top = rect.top - POPOVER_GAP - popHeight;
      top = Math.max(12, top);
    }

    let left = rect.left + rect.width / 2 - width / 2;
    left = clamp(left, 12, window.innerWidth - width - 12);

    setPosition({
      top,
      left,
      width,
      placement: placeBelow ? "below" : "above",
    });
  };

  useLayoutEffect(() => {
    if (!visible) {
      setPosition(null);
      return undefined;
    }
    updatePosition();
    const raf = window.requestAnimationFrame(updatePosition);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [visible, preview]);

  useEffect(() => {
    if (!pinned) return undefined;
    function onDocClick(e) {
      if (btnRef.current?.contains(e.target)) return;
      if (popoverRef.current?.contains(e.target)) return;
      setPinned(false);
      setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [pinned]);

  function cancelCloseTimer() {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }

  function scheduleClose() {
    if (pinned) return;
    cancelCloseTimer();
    closeTimerRef.current = window.setTimeout(() => setOpen(false), HOVER_CLOSE_MS);
  }

  function showHover() {
    if (pinned) return;
    cancelCloseTimer();
    setOpen(true);
  }

  function onEyeClick() {
    cancelCloseTimer();
    setPinned((prev) => {
      const next = !prev;
      setOpen(next);
      return next;
    });
  }

  const popover =
    visible && position && typeof document !== "undefined"
      ? createPortal(
          <div
            className={`jobs-preview-popover jobs-preview-popover--fixed jobs-preview-popover--${position.placement}`}
            id={popoverId}
            onMouseEnter={showHover}
            onMouseLeave={scheduleClose}
            ref={popoverRef}
            role="tooltip"
            style={{
              top: position.top,
              left: position.left,
              width: position.width,
            }}
          >
            <p className="jobs-preview-popover-title">{job?.title || "Job preview"}</p>
            <p className="jobs-preview-popover-text">{preview}</p>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <button
        ref={btnRef}
        aria-controls={popoverId}
        aria-expanded={visible}
        aria-label="Preview job description"
        className={`jobs-preview-eye-btn${visible ? " is-active" : ""}`}
        onClick={onEyeClick}
        onMouseEnter={showHover}
        onMouseLeave={scheduleClose}
        type="button"
      >
        <EyeIcon />
      </button>
      {popover}
    </>
  );
}