"use client";

import { useEffect } from "react";

const SELECTOR = ".am-shell > .am-side, .am-shell > .am-rail-wrap";
const GAP_ABOVE_BAR = 20;

/**
 * Keeps the PC step card / rail pinned without ever sliding under the fixed save bar (2026-12-02).
 * Short cards stick at their normal top. A card taller than the space above the bar gets a smaller (negative) top,
 * so it scrolls with the page until its bottom clears the bar and then stays put — no inner scrollbar.
 */
export default function AmStickyFit() {
  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>(SELECTOR));
    if (!elements.length) return;
    const fit = () => {
      {
        const barHeight = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--menu-editor-action-bar-height")) || 0;
        for (const element of elements) {
          element.style.removeProperty("top");
          const baseTop = parseFloat(getComputedStyle(element).top) || 0;
          const room = window.innerHeight - barHeight - GAP_ABOVE_BAR - element.offsetHeight;
          if (room < baseTop) element.style.top = `${Math.round(room)}px`;
        }
      }
    };
    const resize = new ResizeObserver(fit);
    elements.forEach((element) => resize.observe(element));
    const bar = document.querySelector(".am-savebar");
    if (bar) resize.observe(bar);
    window.addEventListener("resize", fit);
    window.addEventListener("am-header-toggle", fit);
    fit();
    return () => {
      resize.disconnect();
      window.removeEventListener("resize", fit);
      window.removeEventListener("am-header-toggle", fit);
      elements.forEach((element) => element.style.removeProperty("top"));
    };
  }, []);
  return null;
}
