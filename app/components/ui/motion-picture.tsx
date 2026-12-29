"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/**
 * Moving thumbnail laid exactly over its still photo (2026-12-29: Dining page changes, Display promotion video).
 * The animated picture is loaded only while at least a quarter of it is on screen and never with reduced motion,
 * so the still photo underneath is what everybody sees first and what stays when nothing may move.
 */
export function MotionPicture({ src }: { src: string }) {
  const marker = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(false);
  useEffect(() => {
    const element = marker.current;
    if (!element) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const sync = () => setActive(visible && !reduced.matches);
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { threshold: 0.25 });
    observer.observe(element);
    reduced.addEventListener("change", sync);
    return () => { observer.disconnect(); reduced.removeEventListener("change", sync); };
  }, []);
  return <span ref={marker} aria-hidden="true" className="absolute inset-0" data-motion-picture={active ? "on" : "off"}>
    {active ? <Image src={src} alt="" fill unoptimized loading="eager" draggable={false} /> : null}
  </span>;
}
