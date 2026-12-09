import { useEffect, useState } from "react";

const SHOW_AFTER_PX = 280;

function IconChevronUp() {
  return (
    <svg aria-hidden className="scroll-top-icon" viewBox="0 0 24 24">
      <path
        d="M12 19V5M12 5l-6 6M12 5l6 6"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.25"
      />
    </svg>
  );
}

export function ScrollToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let ticking = false;

    function readScrollY() {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      setVisible(y > SHOW_AFTER_PX);
      ticking = false;
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(readScrollY);
    }

    readScrollY();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function scrollToTop() {
    const prefersReduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  }

  return (
    <button
      aria-label="Scroll to top"
      className={`scroll-top-fab${visible ? " is-visible" : ""}`}
      onClick={scrollToTop}
      title="Back to top"
      type="button"
    >
      <IconChevronUp />
    </button>
  );
}