"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";

const KEY = "artimenu:ops-wide";
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => { listeners.delete(listener); window.removeEventListener("storage", listener); };
}
function readWide() {
  try { return window.localStorage.getItem(KEY) === "1"; } catch { return false; }
}

/**
 * 크게 보기 (canvas OpsCounterFit 03): folds the store-operations top bar so the board gets the whole screen; the sub
 * tabs and the room · stage row stay. Remembered in this browser, Esc or 원래대로 brings the top bar back.
 */
/** `className` adds a screen's own class (테이블 배치 draws it with a light line, canvas TablesE). */
export function AmOpsWideToggle({ className }: { className?: string } = {}) {
  const ref = useRef<HTMLButtonElement>(null);
  const wide = useSyncExternalStore(subscribe, readWide, () => false);
  useEffect(() => {
    const shell = ref.current?.closest(".am-ops-shell");
    if (!shell) return;
    shell.toggleAttribute("data-wide", wide);
    return () => shell.removeAttribute("data-wide");
  }, [wide]);
  const change = useCallback((next: boolean) => {
    try { window.localStorage.setItem(KEY, next ? "1" : "0"); } catch { /* storage off */ }
    listeners.forEach(listener => listener());
  }, []);
  useEffect(() => {
    if (!wide) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (document.querySelector("[role='dialog']")) return;
      change(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [wide, change]);
  return (
    <button ref={ref} type="button" className={className ? `am-btn am-ops-wide ${className}` : "am-btn am-ops-wide"} aria-pressed={wide} onClick={() => change(!wide)}>
      {wide ? (
        <svg width="16" height="16" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M18 7H22V9H16V3H18V7ZM8 9H2V7H6V3H8V9ZM18 17V21H16V15H22V17H18ZM8 15V21H6V17H2V15H8Z" /></svg>
      ) : (
        <svg width="16" height="16" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M16 3H21V8H19V5H16V3ZM3 3H8V5H5V8H3V3ZM19 16H21V21H16V19H19V16ZM3 16H5V19H8V21H3V16Z" /></svg>
      )}
      {wide ? "원래대로" : "크게 보기"}
    </button>
  );
}
