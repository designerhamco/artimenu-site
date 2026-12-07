"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Maximize2, Pause, Play, X } from "@/app/components/ui/site-icon";
import "./guide-scene.css";

/**
 * The player shared by every drawn 이용가이드 scene (2026-12-07): a 1440-wide stage scaled into a 16:10 box, a
 * video-style bar (play/pause, a seek slider, time, 크게 보기), the 45% pause shade and the 1px edge line.
 * A scene hands over a timeline built from `tickFor`/`wait`; the player measures its length with one dry run, plays
 * it in a loop only while on screen, and seeks by replaying it instantly up to the chosen time.
 * 크게 보기 opens `renderLarge` (the same scene) in a popup at the same moment; the small one pauses meanwhile.
 */
export class SceneStopped extends Error {}
export const sceneEase = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export type SceneClock = {
  frame: HTMLDivElement;
  stage: HTMLDivElement;
  /** Stage pixels per screen pixel. */
  scale: () => number;
  /** Runs `step(t)` (t 0 → 1) over `ms` of playing time. */
  tickFor: (ms: number, step?: (t: number) => void) => Promise<void>;
  wait: (ms: number) => Promise<void>;
  /** True while a seek is replaying the timeline instantly (skip ripples and similar one-off effects). */
  skipping: () => boolean;
};

export type SceneTimeline = {
  /** One loop of the scene; it should start by calling `reset`. */
  play: () => Promise<void>;
  /** Back to the first frame. Set `data-instant` on the stage and leave it while `skipping()`. */
  reset: () => void;
  /** The end of the scene, shown still when motion is reduced. */
  showResult: () => void;
};

export type SceneStart = { at: number; paused: boolean };

export default function AmScenePlayer({
  label,
  largeTitle,
  sceneKey,
  build,
  renderLarge,
  stageAttributes,
  stageWidth = 1440,
  startAt = 0,
  startPaused = false,
  inPopup = false,
  children,
}: {
  /** What the scene shows, for screen readers. */
  label: string;
  /** Title of the 크게 보기 popup, for screen readers. */
  largeTitle: string;
  /** Restarts the timeline when it changes (scene kind, computer, screen type). */
  sceneKey: string;
  build: (clock: SceneClock) => SceneTimeline;
  /** The same scene for the 크게 보기 popup, starting at `start`. */
  renderLarge: (start: SceneStart) => ReactNode;
  stageAttributes?: Record<`data-${string}`, string | undefined>;
  stageWidth?: number;
  /** Where to begin (ms), used by the 크게 보기 popup to continue from the small scene. */
  startAt?: number;
  startPaused?: boolean;
  /** Inside the popup: no 크게 보기 button. */
  inPopup?: boolean;
  children: ReactNode;
}) {
  const startRef = useRef<SceneStart>({ at: startAt, paused: startPaused });
  const buildRef = useRef(build);
  const clockRef = useRef(0);
  const [large, setLarge] = useState<SceneStart | null>(null);
  const largeButtonRef = useRef<HTMLButtonElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const seekRef = useRef<(ms: number) => void>(() => {});
  const [paused, setPaused] = useState(false);

  useEffect(() => { buildRef.current = build; });

  useEffect(() => {
    const frame = frameRef.current, stage = stageRef.current;
    if (!frame || !stage) return;
    const seek = frame.querySelector<HTMLInputElement>('[data-gs="seek"]')!, time = frame.querySelector<HTMLElement>('[data-gs="time"]')!;

    const scale = () => frame.clientWidth / stageWidth;
    const fit = () => { stage.style.transform = `scale(${scale()})`; };
    const resize = new ResizeObserver(fit);
    resize.observe(frame);
    fit();

    let visible = false;
    const seen = new IntersectionObserver(entries => { visible = entries.some(entry => entry.isIntersecting); }, { threshold: 0.2 });
    seen.observe(frame);

    let alive = true;
    /** Playing time of the current loop and the loop length, measured once by a dry run of the timeline. */
    let clock = 0, length = 0, measuring = false;
    /** A seek replays the timeline without waiting up to `skipTo`; `run` bumps `generation` so the old run stops. */
    let skipTo = -1, generation = 0;
    const clockText = (ms: number, up = false) => { const s = (up ? Math.ceil : Math.floor)(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
    const showClock = () => {
      clockRef.current = clock;
      const share = length ? Math.min(clock / length, 1) : 0;
      const text = `${clockText(clock)} / ${clockText(length, true)}`;
      seek.max = String(Math.round(length));
      seek.value = String(Math.round(clock));
      seek.style.setProperty("--am-gs-p", `${share * 100}%`);
      seek.setAttribute("aria-valuetext", text);
      time.textContent = text;
    };
    const running = () => !pausedRef.current && visible;
    const tickFor = (ms: number, step?: (t: number) => void) => new Promise<void>((resolve, reject) => {
      if (measuring) { length += ms; return resolve(); }
      const mine = generation;
      let elapsed = 0, last = performance.now();
      if (skipTo >= 0) {
        if (clock + ms <= skipTo) { step?.(1); clock += ms; return resolve(); }
        elapsed = Math.max(0, skipTo - clock);
        clock = skipTo;
        skipTo = -1;
        step?.(elapsed / ms);
        void stage.offsetWidth; // apply the replayed state before transitions come back
        stage.removeAttribute("data-instant");
        showClock();
      }
      const tick = (now: number) => {
        if (!alive || mine !== generation) return reject(new SceneStopped());
        if (running()) {
          const delta = Math.min(now - last, ms - elapsed);
          elapsed += delta;
          if (ms > 1) { clock += delta; showClock(); }
        }
        last = now;
        const t = Math.min(elapsed / ms, 1);
        step?.(t);
        if (t >= 1) resolve(); else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const timeline = buildRef.current({ frame, stage, scale, tickFor, wait: ms => tickFor(ms), skipping: () => skipTo >= 0 });

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    /** Plays the loop from `from` ms (0 = start), replaying everything before it instantly. */
    const run = async (from: number) => {
      generation += 1;
      try {
        clock = 0;
        skipTo = from > 0 ? Math.min(from, length - 1) : -1;
        if (skipTo >= 0) stage.setAttribute("data-instant", "");
        for (;;) { await timeline.play(); clock = 0; showClock(); }
      } catch (error) {
        if (!(error instanceof SceneStopped)) throw error;
      }
    };
    (async () => {
      try {
        measuring = true;
        await timeline.play();
        measuring = false;
        timeline.reset();
        showClock();
        seekRef.current = ms => { void run(ms); };
        if (reduced) {
          pausedRef.current = true;
          timeline.showResult();
          requestAnimationFrame(() => setPaused(true));
          await tickFor(1);
        }
        const start = startRef.current;
        if (start.paused && !reduced) {
          pausedRef.current = true;
          requestAnimationFrame(() => setPaused(true));
        }
        void run(reduced ? 0 : start.at);
      } catch (error) {
        if (!(error instanceof SceneStopped)) throw error;
      }
    })();

    return () => { alive = false; generation += 1; seekRef.current = () => {}; resize.disconnect(); seen.disconnect(); };
  }, [sceneKey, stageWidth]);

  const toggle = () => {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
  };
  const openLarge = () => {
    setLarge({ at: clockRef.current, paused: pausedRef.current });
    pausedRef.current = true;
    setPaused(true);
  };
  const closeLarge = () => {
    if (large && !large.paused) { pausedRef.current = false; setPaused(false); }
    setLarge(null);
  };

  return (
    <div className="am-gs" ref={frameRef} data-paused={paused ? "" : undefined}>
      <div className="am-gs-stage" ref={stageRef} style={{ width: stageWidth }} role="img" aria-label={label} {...stageAttributes}>
        {children}
      </div>
      <button type="button" className="am-gs-shade" onClick={toggle} tabIndex={-1} aria-hidden="true">
        <span className="am-gs-big"><Play size={28} aria-hidden="true" /></span>
      </button>
      <div className="am-gs-bar">
        <button type="button" className="am-gs-toggle" onClick={toggle} aria-label={paused ? "장면 재생" : "장면 일시정지"}>
          {paused ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
        </button>
        <input
          type="range"
          className="am-gs-seek"
          data-gs="seek"
          min={0}
          max={0}
          step={100}
          defaultValue={0}
          aria-label="장면 위치"
          onInput={event => seekRef.current(Number(event.currentTarget.value))}
        />
        <span className="am-gs-time" data-gs="time" aria-hidden="true">0:00 / 0:00</span>
        {inPopup ? null : (
          <button type="button" ref={largeButtonRef} className="am-gs-toggle" onClick={openLarge} aria-label="장면 크게 보기">
            <Maximize2 size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      {inPopup ? null : (
        <DialogPrimitive.Root open={large !== null} onOpenChange={open => { if (!open) closeLarge(); }}>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay className="am am-gs-overlay" />
            <DialogPrimitive.Content
              className="am am-gs-popup"
              aria-describedby={undefined}
              onCloseAutoFocus={event => { event.preventDefault(); largeButtonRef.current?.focus(); }}
            >
              <DialogPrimitive.Title className="am-gs-sr">{largeTitle}</DialogPrimitive.Title>
              <DialogPrimitive.Close className="am-gs-close" aria-label="닫기"><X size={22} aria-hidden="true" /></DialogPrimitive.Close>
              {large ? renderLarge(large) : null}
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
      )}
    </div>
  );
}
