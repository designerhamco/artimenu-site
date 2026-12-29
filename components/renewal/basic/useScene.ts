"use client";

import { useEffect, useRef, useState } from "react";
import type { SceneStep } from "@/lib/basic-page";

/** Runs `tick` only while the element is on screen, the tab is open and motion is welcome. */
export function useOnScreen<T extends HTMLElement>(start: (element: T) => () => void) {
  const ref = useRef<T>(null);
  const startRef = useRef(start);
  useEffect(() => { startRef.current = start; });
  useEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let stop: (() => void) | null = null, seen = false;
    const sync = () => {
      const run = seen && !document.hidden;
      if (run && !stop) stop = startRef.current(element);
      else if (!run && stop) { stop(); stop = null; }
    };
    const observer = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; sync(); }, { threshold: .2 });
    observer.observe(element);
    document.addEventListener("visibilitychange", sync);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", sync); stop?.(); };
  }, []);
  return ref;
}

/** Plays the steps of one drawing over and over. It rests on the last step before it starts. */
export function useScene(steps: readonly SceneStep[]) {
  const [index, setIndex] = useState(steps.length - 1);
  const ref = useOnScreen<HTMLElement>(() => {
    let timer = 0, now = 0;
    const next = () => { setIndex(now); timer = window.setTimeout(() => { now = (now + 1) % steps.length; next(); }, steps[now].ms); };
    next();
    return () => window.clearTimeout(timer);
  });
  return { ref, step: steps[index] };
}
