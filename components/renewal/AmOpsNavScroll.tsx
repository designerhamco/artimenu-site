"use client";

import { useEffect } from "react";

/** Phones: the side menu is one scrolling row; bring the current page into view once. */
export default function AmOpsNavScroll() {
  useEffect(() => {
    const nav = document.querySelector<HTMLElement>("[data-ops-nav]");
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !active || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollLeft = active.offsetLeft - 16;
  }, []);
  return null;
}
