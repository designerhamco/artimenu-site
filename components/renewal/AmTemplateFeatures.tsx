"use client";

import "./template-detail.css";

import Image from "next/image";
import useEmblaCarousel from "embla-carousel-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from "react";

import { ChevronLeft, ChevronRight } from "@/app/components/ui/site-arrow";
import { Pause, Play } from "@/app/components/ui/site-icon";
import type { DetailSpot, TemplateDetailFeature } from "@/lib/template-detail-features";

const SIZES = "(min-width: 1200px) 900px, (min-width: 768px) 60vw, 100vw";
const FRAME_MS = 2200;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const watchCalm = (changed: () => void) => {
  const query = matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};

function PlayButton({ paused, active, onToggle }: { paused: boolean; active: boolean; onToggle: () => void }) {
  return <button type="button" className="am-detail-fplay" aria-label={paused ? "재생" : "정지"} tabIndex={active ? 0 : -1} onClick={onToggle}>
    {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
  </button>;
}

/** Muted looping clip; the first frame is its poster. */
function FeatureVideo({ feature, running }: { feature: TemplateDetailFeature; running: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (running) void video.current?.play().catch(() => undefined);
    else video.current?.pause();
  }, [running]);
  return <video ref={video} src={feature.video} poster={feature.frames[0].image} muted loop playsInline preload="none" aria-label={`${feature.title} 예시 영상`} />;
}

function spotStyle(spot: DetailSpot): CSSProperties {
  const [x, y, width, height] = spot, padX = 0.8, padY = 1.4;
  const left = Math.max(0, x - padX), top = Math.max(0, y - padY);
  return { left: `${left}%`, top: `${top}%`, width: `${Math.min(100, x + width + padX) - left}%`, height: `${Math.min(100, y + height + padY) - top}%` };
}

/** Coming closer never pushes the box off the screen: it grows from the side it is near and stops when it fills the screen. */
function zoomStyle([x, y, width, height]: DetailSpot): CSSProperties {
  const from = (start: number, size: number) => `${size >= 96 ? 50 : Math.min(100, Math.max(0, start / (100 - size) * 100))}%`;
  return { "--spot-x": from(x, width), "--spot-y": from(y, height), "--spot-fit": (94 / Math.max(width, height)).toFixed(2) } as CSSProperties;
}

/** One feature's screen. Everything starts from the plain menu, then changes, highlights or opens by itself. */
function FeatureStage({ feature, active, visible }: { feature: TemplateDetailFeature; active: boolean; visible: boolean }) {
  const { kind, frames, spot } = feature;
  const still = useSyncExternalStore(watchCalm, calm, () => false);
  const [choice, setChoice] = useState<boolean | null>(null);
  const [frame, setFrame] = useState(0);
  const [lit, setLit] = useState(false);
  const moving = kind === "video" || kind === "tap" || (kind === "frames" && frames.length > 1);
  // Paused from the start when the device asks for less motion, until the button is pressed.
  const paused = choice ?? still;
  const running = active && visible && !paused;
  // Coming to or leaving a feature puts it back to its first screen.
  const [wasActive, setWasActive] = useState(active);
  if (wasActive !== active) { setWasActive(active); setFrame(0); setLit(false); setChoice(null); }

  useEffect(() => {
    if (kind !== "spot" || !active || !visible) return;
    const timer = setTimeout(() => setLit(true), calm() ? 0 : 900);
    return () => clearTimeout(timer);
  }, [kind, active, visible]);
  useEffect(() => {
    if (!running || kind !== "frames" && kind !== "tap" || frames.length < 2) return;
    if (kind === "tap" && frame === 0) {
      const press = setTimeout(() => setLit(true), 1000), open = setTimeout(() => { setFrame(1); setLit(false); }, 2000);
      return () => { clearTimeout(press); clearTimeout(open); };
    }
    const timer = setTimeout(() => setFrame(current => (current + 1) % frames.length), kind === "tap" ? 2600 : FRAME_MS);
    return () => clearTimeout(timer);
  }, [running, kind, frame, frames.length]);

  if (kind === "monitors") return <div className="am-detail-ftvs">{frames.map((item, index) => <span key={item.image}>
    <Image src={item.image} alt={`TV ${index + 1}번 화면 예시`} fill sizes="(min-width: 768px) 300px, 33vw" draggable={false} />
  </span>)}</div>;

  const label = frames[frame]?.label;
  const origin = spot ? zoomStyle(spot) : undefined;
  return <>
    <div className="am-detail-fscene" data-zoom={kind === "spot" && lit ? "" : undefined} style={origin}>
      {kind === "video" ? <FeatureVideo feature={feature} running={running} />
        : frames.map((item, index) => <Image key={item.image} src={item.image} alt={index === 0 ? `${feature.label} 예시 화면` : ""} fill sizes={SIZES} draggable={false} data-on={index === frame || undefined} />)}
      {kind === "spot" && spot ? <i className="am-detail-fspot" data-on={lit || undefined} style={spotStyle(spot)} aria-hidden="true" /> : null}
      {kind === "tap" && spot ? <i className="am-detail-ftap" data-on={lit && frame === 0 || undefined} style={{ left: `${spot[0] + spot[2] / 2}%`, top: `${spot[1] + spot[3] / 2}%` }} aria-hidden="true" /> : null}
    </div>
    {label ? <span className="am-detail-flabel" aria-hidden="true">{label}</span> : null}
    {moving ? <PlayButton paused={paused} active={active} onToggle={() => setChoice(!paused)} /> : null}
  </>;
}

/**
 * Feature viewer: the buttons on top and one row of screens under them. Every feature is one screen, so 이전 · 다음 walks
 * through all of them without going back to the buttons (swipe on phones, arrow keys anywhere).
 */
export default function AmTemplateFeatures({ features }: { features: readonly TemplateDetailFeature[] }) {
  const [index, setIndex] = useState(0);
  const count = features.length;
  const [viewport, api] = useEmblaCarousel({ loop: false, breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } } });
  const sync = useCallback(() => setIndex(api?.selectedScrollSnap() ?? 0), [api]);
  useEffect(() => {
    if (!api) return;
    api.on("select", sync).on("reInit", sync);
    return () => { api.off("select", sync).off("reInit", sync); };
  }, [api, sync]);

  // Nothing moves until the viewer is on screen.
  const view = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!view.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(view.current);
    return () => observer.disconnect();
  }, []);

  // Button row: where it scrolls sideways (tablets, phones), arrows show which side still has buttons.
  const chips = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ left: false, right: false });
  useEffect(() => {
    const row = chips.current;
    if (!row) return;
    const update = () => {
      const left = row.scrollLeft > 4, right = row.scrollLeft < row.scrollWidth - row.clientWidth - 4;
      setMore(current => current.left === left && current.right === right ? current : { left, right });
    };
    update();
    row.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(row);
    return () => { row.removeEventListener("scroll", update); observer.disconnect(); };
  }, [count]);
  function scrollChips(direction: -1 | 1) {
    const row = chips.current;
    row?.scrollBy({ left: direction * row.clientWidth * 0.7, behavior: calm() ? "auto" : "smooth" });
  }
  // The current button stays clear of the arrows (40px each side) without moving the page.
  useEffect(() => {
    const row = chips.current, chip = row?.children[index] as HTMLElement | undefined;
    if (!row || !chip) return;
    const behavior = calm() ? "auto" : "smooth";
    if (chip.offsetLeft < row.scrollLeft + 40) row.scrollTo({ left: chip.offsetLeft - 40, behavior });
    else if (chip.offsetLeft + chip.offsetWidth > row.scrollLeft + row.clientWidth - 40) row.scrollTo({ left: chip.offsetLeft + chip.offsetWidth - row.clientWidth + 40, behavior });
  }, [index]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "ArrowLeft") { event.preventDefault(); api?.scrollPrev(); }
    if (event.key === "ArrowRight") { event.preventDefault(); api?.scrollNext(); }
  }

  if (!count) return null;
  return <>
    <div className="am-detail-fchipwrap" data-more-left={more.left || undefined} data-more-right={more.right || undefined}>
      <div className="am-detail-fchips" role="group" aria-label="기능 선택" ref={chips}>
        {features.map((item, position) => <button key={item.id} type="button" aria-pressed={index === position} data-feature-chip={item.id} onClick={() => api?.scrollTo(position, Math.abs(position - index) > 1)}>{item.label}</button>)}
      </div>
      <button type="button" className="am-detail-fchiparrow" data-side="left" aria-label="앞쪽 기능 보기" tabIndex={-1} onClick={() => scrollChips(-1)}><ChevronLeft size={18} aria-hidden="true" /></button>
      <button type="button" className="am-detail-fchiparrow" data-side="right" aria-label="뒤쪽 기능 보기" tabIndex={-1} onClick={() => scrollChips(1)}><ChevronRight size={18} aria-hidden="true" /></button>
    </div>
    <div className="am-detail-fview" ref={view} role="region" aria-roledescription="캐러셀" aria-label="기능 안내" tabIndex={0} onKeyDown={onKeyDown} data-selected-feature={features[index]?.id}>
      <div className="am-detail-fport" ref={viewport}>
        <div className="am-detail-ftrack">
          {features.map((feature, position) => (
            <div key={feature.id} className="am-detail-fslide" role="group" aria-roledescription="슬라이드" aria-label={`${position + 1} / ${count} ${feature.label}`} aria-hidden={index !== position}>
              <div className="am-detail-fstage" data-kind={feature.kind}>
                {/* Only the current screen and its neighbours are loaded. */}
                {Math.abs(position - index) <= 1 ? <FeatureStage feature={feature} active={index === position} visible={visible} /> : null}
              </div>
              <div className="am-detail-ftext"><h3>{feature.title}</h3><p>{feature.description}</p></div>
            </div>
          ))}
        </div>
      </div>
      <div className="am-detail-fnav">
        <span role="status" aria-live="polite" aria-atomic="true" aria-label={`${features[index]?.label} ${index + 1} / ${count}`}><b>{index + 1}</b> / {count}</span>
        <button type="button" aria-label="이전 기능" disabled={index === 0} onClick={() => api?.scrollPrev()}><ChevronLeft size={20} aria-hidden="true" /></button>
        <button type="button" aria-label="다음 기능" disabled={index === count - 1} onClick={() => api?.scrollNext()}><ChevronRight size={20} aria-hidden="true" /></button>
      </div>
    </div>
  </>;
}
