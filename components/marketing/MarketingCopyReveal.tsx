"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import styles from "./MarketingCopyReveal.module.css";

/**
 * A block appears once its top rises above this share of the screen height, near the middle
 * (2026-12-18, user: "훨씬 늦게 떠야" — .78 showed blocks as soon as they entered).
 */
export const MARKETING_REVEAL_LINE = .6;
const REVEAL_MARGIN = `0px 0px -${Math.round((1 - MARKETING_REVEAL_LINE) * 100)}% 0px`;

/**
 * Appears once, rising from below, after its top passes 60% of the screen; never hides again.
 * The server and first paint show the content: only blocks still below the line after
 * hydration are hidden, so late or failed scripts never leave text invisible.
 * `group` reveals the direct children one after another (cards).
 */
export default function MarketingCopyReveal({ children, className, delay = 0, group = false }: { children: ReactNode; className?: string; delay?: number; group?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (element.getBoundingClientRect().top < window.innerHeight * MARKETING_REVEAL_LINE) return;
    element.dataset.reveal = "hidden";
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      element.dataset.reveal = "shown";
      observer.disconnect();
    }, { rootMargin: REVEAL_MARGIN });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <div ref={root} className={`${group ? styles.group : styles.reveal} ${className ?? ""}`} data-marketing-copy-reveal
    style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}>
    {children}
  </div>;
}
