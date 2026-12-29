"use client";

import { useEffect, type RefObject } from "react";
import { pinnedPosition } from "@/lib/home-story";

export const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Calls back with 0…steps-1 as the page scrolls through a section whose first child is pinned. */
export function usePinned(section: RefObject<HTMLElement | null>, steps: number, onMove: (position: number, pin: HTMLElement) => void) {
  useEffect(() => {
    const element = section.current, pin = element?.firstElementChild as HTMLElement | null;
    if (!element || !pin) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const box = element.getBoundingClientRect();
      onMove(pinnedPosition(box.top, box.height, pin.getBoundingClientRect().height, steps), pin);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(read); };
    const size = new ResizeObserver(schedule);
    size.observe(pin);
    read();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => { cancelAnimationFrame(frame); size.disconnect(); window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); };
  }, [section, steps, onMove]);
}

export function scrollToStep(section: HTMLElement, step: number, steps: number) {
  const box = section.getBoundingClientRect(), pin = section.firstElementChild!.getBoundingClientRect().height;
  window.scrollTo({ top: window.scrollY + box.top + (box.height - pin) * step / (steps - 1), behavior: prefersStill() ? "instant" : "smooth" });
}
