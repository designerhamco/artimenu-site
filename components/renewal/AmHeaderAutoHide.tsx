"use client";

import { useEffect } from "react";

const ATTRIBUTE = "data-am-header-hidden";
const PC_QUERY = "(min-width: 1024px)";
/** Scroll distance (px) that has to build up in one direction before the header changes state. */
const THRESHOLD = 8;

/**
 * Menu editor only, PC (>=1024px): the site header slides away while scrolling down and comes back when scrolling up
 * (2026-12-04). The store bar and sticky cards follow `--site-header-height`, which the CSS sets to 0 while hidden.
 */
export default function AmHeaderAutoHide() {
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia(PC_QUERY);
    let lastY = window.scrollY;
    let travel = 0;
    let frame = 0;

    const setHidden = (hidden: boolean) => {
      if (root.hasAttribute(ATTRIBUTE) === hidden) return;
      if (hidden) root.setAttribute(ATTRIBUTE, "");
      else root.removeAttribute(ATTRIBUTE);
      window.dispatchEvent(new Event("am-header-toggle"));
    };

    const update = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      const delta = y - lastY;
      lastY = y;
      if (!media.matches || y <= 0) {
        travel = 0;
        setHidden(false);
        return;
      }
      if (delta === 0) return;
      travel = Math.sign(delta) === Math.sign(travel) ? travel + delta : delta;
      if (travel > THRESHOLD) setHidden(true);
      else if (travel < -THRESHOLD) setHidden(false);
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    const onMedia = () => {
      if (!media.matches) setHidden(false);
    };

    // Keyboard users reaching the header always see it.
    const header = document.querySelector<HTMLElement>("[data-site-header]");
    const onFocus = () => setHidden(false);

    window.addEventListener("scroll", onScroll, { passive: true });
    media.addEventListener("change", onMedia);
    header?.addEventListener("focusin", onFocus);
    return () => {
      window.removeEventListener("scroll", onScroll);
      header?.removeEventListener("focusin", onFocus);
      media.removeEventListener("change", onMedia);
      if (frame) window.cancelAnimationFrame(frame);
      root.removeAttribute(ATTRIBUTE);
    };
  }, []);
  return null;
}
