"use client";

import { useEffect, useState } from "react";
import { hasHeroBehindHeader, isHomeHeroHeaderOverlay, isHomeServiceHeaderOverlay } from "@/lib/site-header-policy";

type HomeHeaderSurface = "default" | "dark-overlay";

export function useHomeHeaderSurface(pathname: string): HomeHeaderSurface {
  const [state, setState] = useState<{ pathname: string; surface: HomeHeaderSurface }>({
    pathname,
    surface: hasHeroBehindHeader(pathname) ? "dark-overlay" : "default",
  });
  useEffect(() => {
    if (!hasHeroBehindHeader(pathname)) {
      const reset = requestAnimationFrame(() => setState({ pathname, surface: "default" }));
      return () => cancelAnimationFrame(reset);
    }
    let scheduled = 0;
    const observed = new Set<Element>();
    const update = () => {
      scheduled = 0;
      const hero = document.querySelector<HTMLElement>("[data-hero-motion]");
      const services = document.querySelector<HTMLElement>("[data-service-stack]");
      const header = document.querySelector<HTMLElement>("[data-site-header]");
      for (const target of [hero, services]) if (target && !observed.has(target)) { resize.observe(target); observed.add(target); }
      if (hero && (services || pathname !== "/")) content.disconnect();
      const bounds = services?.getBoundingClientRect(), height = header?.offsetHeight ?? 0;
      const overlay = isHomeHeroHeaderOverlay(pathname, hero?.getBoundingClientRect().bottom ?? null, height)
        || isHomeServiceHeaderOverlay(pathname, bounds?.top ?? null, bounds?.bottom ?? null, height);
      const surface = overlay ? "dark-overlay" : "default";
      setState(current => current.pathname === pathname && current.surface === surface ? current : { pathname, surface });
    };
    const schedule = () => { if (!scheduled) scheduled = requestAnimationFrame(update); };
    const resize = new ResizeObserver(schedule);
    // Also handles streamed home sections arriving after shared navigation hydrates.
    const content = new MutationObserver(schedule);
    content.observe(document.querySelector("main") ?? document.body, { childList: true, subtree: true });
    const header = document.querySelector("[data-site-header]"); if (header) resize.observe(header);
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(scheduled); resize.disconnect(); content.disconnect();
      window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule);
    };
  }, [pathname]);
  if (!hasHeroBehindHeader(pathname)) return "default";
  return state.pathname === pathname ? state.surface : "dark-overlay";
}
