"use client";

import { useEffect } from "react";

/** Marks each home section `data-near`, so home.module.css runs its endless animations only around the screen: every running one
 * keeps its own picture layers in memory, and a fast swipe down the page piled them all up (iPhone crash, 2027-01-01). */
export default function HomeNear() {
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) (target as HTMLElement).dataset.near = String(isIntersecting);
    }, { rootMargin: "25% 0px" });
    document.querySelectorAll("[data-home-section]").forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, []);
  return null;
}
