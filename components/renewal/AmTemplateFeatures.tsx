"use client";

import "./template-detail.css";

import Image from "next/image";
import useEmblaCarousel from "embla-carousel-react";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";

import { ChevronLeft, ChevronRight } from "@/app/components/ui/site-arrow";
import { Pause, Play } from "@/app/components/ui/site-icon";
import type { DetailFeatureSlide, TemplateDetailFeatureItem } from "@/lib/template-detail-features";

export type TemplateDetailFeature = TemplateDetailFeatureItem;

/** A muted looping clip with its own pause button; the still image is its poster. */
function FeatureClip({ slide, active }: { slide: DetailFeatureSlide; active: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (active && !paused && !matchMedia("(prefers-reduced-motion: reduce)").matches) void element.play().catch(() => undefined);
    else element.pause();
  }, [active, paused]);
  return <>
    <video ref={video} src={slide.video} poster={slide.image} muted loop playsInline preload="metadata" aria-label={`${slide.title} 움직이는 예시`} />
    <button type="button" className="am-detail-fplay" aria-pressed={paused} tabIndex={active ? 0 : -1} onClick={() => setPaused(value => !value)}>
      {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}{paused ? "재생" : "움직이는 예시"}
    </button>
  </>;
}

/**
 * Feature viewer (2026-12-04, TplDetail canvas): eight buttons, then one slide at a time. A slide is the screen (clip or
 * image), its title and its description, and the three move together: ‹ › on PC, swipe on phones, arrow keys anywhere.
 */
export default function AmTemplateFeatures({ features, wide = false }: { features: readonly TemplateDetailFeature[]; /** TV screens (Display): the stage stays 16:9 on phones so the screen is not cut. */ wide?: boolean }) {
  const [selected, setSelected] = useState(0);
  const [index, setIndex] = useState(0);
  const feature = features[selected];
  const count = feature.slides.length;
  const [viewport, api] = useEmblaCarousel({ loop: false, breakpoints: { "(prefers-reduced-motion: reduce)": { duration: 0 } } });
  const sync = useCallback(() => setIndex(api?.selectedScrollSnap() ?? 0), [api]);
  useEffect(() => {
    if (!api) return;
    api.on("select", sync).on("reInit", sync);
    return () => { api.off("select", sync).off("reInit", sync); };
  }, [api, sync]);

  // Chip row: where it scrolls sideways (tablets), arrows show which side still has chips.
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
  }, [features.length]);
  function scrollChips(direction: -1 | 1) {
    const row = chips.current;
    if (!row) return;
    row.scrollBy({ left: direction * row.clientWidth * 0.7, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  function choose(next: number) {
    setSelected(next);
    setIndex(0);
    api?.scrollTo(0, true);
    const row = chips.current, chip = row?.children[next] as HTMLElement | undefined;
    // Keep the chosen chip clear of the arrows (40px each side) without moving the page.
    if (row && chip) {
      if (chip.offsetLeft < row.scrollLeft + 40) row.scrollTo({ left: chip.offsetLeft - 40 });
      else if (chip.offsetLeft + chip.offsetWidth > row.scrollLeft + row.clientWidth - 40) row.scrollTo({ left: chip.offsetLeft + chip.offsetWidth - row.clientWidth + 40 });
    }
  }
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "ArrowLeft") { event.preventDefault(); api?.scrollPrev(); }
    if (event.key === "ArrowRight") { event.preventDefault(); api?.scrollNext(); }
  }

  return <>
    <div className="am-detail-fchipwrap" data-more-left={more.left || undefined} data-more-right={more.right || undefined}>
      <div className="am-detail-fchips" role="group" aria-label="기능 선택" ref={chips}>
        {features.map((item, position) => <button key={item.id} type="button" aria-pressed={selected === position} data-feature-chip={item.id} onClick={() => choose(position)}>{item.label}</button>)}
      </div>
      <button type="button" className="am-detail-fchiparrow" data-side="left" aria-label="앞쪽 기능 보기" tabIndex={-1} onClick={() => scrollChips(-1)}><ChevronLeft size={18} aria-hidden="true" /></button>
      <button type="button" className="am-detail-fchiparrow" data-side="right" aria-label="뒤쪽 기능 보기" tabIndex={-1} onClick={() => scrollChips(1)}><ChevronRight size={18} aria-hidden="true" /></button>
    </div>
    <div className="am-detail-fview" role="region" aria-roledescription="캐러셀" aria-label={`${feature.label} 안내`} tabIndex={0} onKeyDown={onKeyDown} data-feature-view={feature.id} data-selected-slide={index} data-wide={wide || undefined}>
      <div className="am-detail-fport" ref={viewport}>
        <div className="am-detail-ftrack">
          {feature.slides.map((slide, position) => (
            <div key={`${feature.id}:${slide.title}`} className="am-detail-fslide" role="group" aria-roledescription="슬라이드" aria-label={`${position + 1} / ${count}`} aria-hidden={index !== position}>
              <div className="am-detail-fstage">
                {slide.video
                  ? <FeatureClip slide={slide} active={index === position} />
                  : <Image src={slide.image} alt={`${feature.label} · ${slide.title} 예시`} fill sizes="(min-width: 1200px) 900px, (min-width: 768px) 60vw, 100vw" draggable={false} />}
              </div>
              <div className="am-detail-ftext"><h3>{slide.title}</h3><p>{slide.description}</p></div>
            </div>
          ))}
        </div>
      </div>
      {count > 1 ? <>
        <div className="am-detail-fnav">
          <span role="status" aria-live="polite" aria-atomic="true" aria-label={`${feature.label} ${index + 1} / ${count}`}><b>{index + 1}</b> / {count}</span>
          <button type="button" aria-label="이전" disabled={index === 0} onClick={() => api?.scrollPrev()}><ChevronLeft size={20} aria-hidden="true" /></button>
          <button type="button" aria-label="다음" disabled={index === count - 1} onClick={() => api?.scrollNext()}><ChevronRight size={20} aria-hidden="true" /></button>
        </div>
        <div className="am-detail-fdots" aria-hidden="true">{feature.slides.map((slide, position) => <i key={slide.title} data-on={index === position || undefined} />)}</div>
      </> : null}
    </div>
    {feature.note ? <p className="am-detail-fnote">{feature.note}</p> : null}
  </>;
}
