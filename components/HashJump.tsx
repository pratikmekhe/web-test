"use client";

import { useEffect } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let firstVisit = true;

// Opening "/#faq" from another page or a shared link: the pinned story makes the page longer while the browser is
// still scrolling, so it would stop in the wrong place. Jump again once the page has its final height.
export default function HashJump() {
  useEffect(() => {
    // Reload and back button: the browser puts the visitor back where they were.
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const restored = firstVisit && nav !== undefined && nav.type !== "navigate";
    firstVisit = false;
    const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    if (!target || restored) return;

    const jump = () => target.scrollIntoView({ behavior: "instant" });
    const frame = requestAnimationFrame(jump);
    const timer = window.setTimeout(stop, 2000);
    const byVisitor = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    ScrollTrigger.addEventListener("refresh", jump);
    byVisitor.forEach((e) => window.addEventListener(e, stop, { passive: true }));

    // Never move the page once the visitor has started moving it.
    function stop() {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      ScrollTrigger.removeEventListener("refresh", jump);
      byVisitor.forEach((e) => window.removeEventListener(e, stop));
    }
    return stop;
  }, []);
  return null;
}
