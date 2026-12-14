"use client";

import { useEffect } from "react";

/**
 * Phones: the menu is one scrolling row; bring the current page into the middle once (2026-12-14, user: "모바일 상단
 * 헤더가 좀 이상해보이는데" — pinned to the left edge, the previous item's count badge was cut in half).
 */
export default function AmOpsNavScroll() {
  useEffect(() => {
    const nav = document.querySelector<HTMLElement>("[data-ops-nav]");
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !active || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
  }, []);
  return null;
}
