"use client";

import { useEffect, useRef } from "react";

/** Marks a sideways-scrolling row with `data-more` ("left", "right" or both) while something is hidden on that side, so CSS can fade only that edge. */
export function useEdgeFade<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const row = ref.current;
    if (!row) return;
    const measure = () => {
      const hidden = row.scrollWidth - row.clientWidth;
      const more = [row.scrollLeft > 1 ? "left" : "", hidden - row.scrollLeft > 1 ? "right" : ""].filter(Boolean).join(" ");
      if (hidden > 1 && more) row.dataset.more = more; else delete row.dataset.more;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    for (const child of row.children) observer.observe(child);
    row.addEventListener("scroll", measure, { passive: true });
    return () => { observer.disconnect(); row.removeEventListener("scroll", measure); };
  }, []);
  return ref;
}
