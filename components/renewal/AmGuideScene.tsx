"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Maximize2, Pause, Play, X } from "@/app/components/ui/site-icon";
import "./guide-scene.css";

/**
 * 이용가이드 GUIDE 01·02 장면 (2026-12-07, user-approved draft): a drawn Chrome window plays the guide's steps —
 * ⋮ → 전체 화면, or ⋮ → − / + — over real REAL MATCHA captures. Zoom frames are the actual menu laid out at 90/100/110%
 * (the menu re-flows; 125% would change the column count, so it is not shown). Windows · Linux and Mac follow the
 * guide's computer switch. It plays only while on screen and starts paused on reduced motion. A video-style bar
 * (play/pause, a seek slider, time) sits at the bottom; while paused the scene is dimmed and pressing it plays again.
 * Seeking replays the timeline instantly up to the chosen time, so a paused scene can be moved to any moment.
 * 크게 보기 opens the same scene in a large popup at the same moment (the small one pauses meanwhile).
 */
export type GuideSceneKind = "fullscreen" | "zoom";
export type GuideSceneOs = "windows" | "mac";

const STAGE_WIDTH = 1440;
const SHOT_DIR = "/guides/chrome";
const LABELS: Record<GuideSceneKind, string> = {
  fullscreen: "크롬 오른쪽 위 더보기 버튼을 누르고 확대/축소 옆의 전체 화면 버튼을 눌러 메뉴판이 화면을 가득 채우는 장면",
  zoom: "크롬 오른쪽 위 더보기 버튼을 누르고 확대/축소의 축소와 확대 버튼으로 메뉴판 배율을 90%, 100%, 110%로 바꾸는 장면",
};

type MenuItem = readonly [icon: keyof typeof ICONS, label: string, windows: string, mac: string] | "-" | "zoom";

const ICONS = {
  tab: <><rect x="2" y="3" width="12" height="10" rx="1.5" fill="none" stroke="#3c4043" strokeWidth="1.3" /><path d="M2 6h12" stroke="#3c4043" strokeWidth="1.3" /></>,
  win: <rect x="2" y="3" width="12" height="10" rx="1.5" fill="none" stroke="#3c4043" strokeWidth="1.3" />,
  incognito: <><circle cx="5" cy="10" r="2.2" fill="none" stroke="#3c4043" strokeWidth="1.3" /><circle cx="11" cy="10" r="2.2" fill="none" stroke="#3c4043" strokeWidth="1.3" /><path d="M2 6h12M4 6l1.5-3h5L12 6" fill="none" stroke="#3c4043" strokeWidth="1.3" /></>,
  key: <><circle cx="5.5" cy="8" r="3" fill="none" stroke="#3c4043" strokeWidth="1.3" /><path d="M8.5 8H14v2.5M12 8v2" fill="none" stroke="#3c4043" strokeWidth="1.3" /></>,
  history: <><circle cx="8" cy="8" r="6" fill="none" stroke="#3c4043" strokeWidth="1.3" /><path d="M8 4.5V8l2.5 1.5" fill="none" stroke="#3c4043" strokeWidth="1.3" /></>,
  download: <path d="M8 2v8M4.5 6.5L8 10l3.5-3.5M3 13h10" fill="none" stroke="#3c4043" strokeWidth="1.3" />,
  star: <path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z" fill="none" stroke="#3c4043" strokeWidth="1.2" />,
  extension: <path d="M6 2h4v3h3v4h-3v5H6V9H3V5h3z" fill="none" stroke="#3c4043" strokeWidth="1.2" />,
  trash: <path d="M3 4h10M6 4V2.5h4V4M4.5 4l.7 9.5h5.6l.7-9.5" fill="none" stroke="#3c4043" strokeWidth="1.2" />,
  find: <><circle cx="7" cy="7" r="4.5" fill="none" stroke="#3c4043" strokeWidth="1.3" /><path d="M10.5 10.5L14 14" stroke="#3c4043" strokeWidth="1.3" /></>,
  print: <path d="M4 6V2h8v4M4 11H2V6h12v5h-2M4 9h8v5H4z" fill="none" stroke="#3c4043" strokeWidth="1.2" />,
  translate: <path d="M2 3h7M5.5 2v1M3.5 3c.5 3 2.5 5 5 6M7.5 3c-.5 2.5-2.5 5-5.5 6M8 14l3-7 3 7M9 12h4" fill="none" stroke="#3c4043" strokeWidth="1.2" />,
  tools: <path d="M2 12l3-3 2 2 4-4M10 2l4 4-6 6H4v-4z" fill="none" stroke="#3c4043" strokeWidth="1.2" />,
  help: <><circle cx="8" cy="8" r="6" fill="none" stroke="#3c4043" strokeWidth="1.3" /><path d="M6.3 6.3a1.8 1.8 0 1 1 2.4 1.7c-.5.2-.7.6-.7 1.2M8 11.3v.2" fill="none" stroke="#3c4043" strokeWidth="1.3" /></>,
  settings: <><circle cx="8" cy="8" r="2.2" fill="none" stroke="#3c4043" strokeWidth="1.3" /><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4" stroke="#3c4043" strokeWidth="1.3" /></>,
  exit: <path d="M6 2H3v12h3M10 5l3 3-3 3M13 8H6" fill="none" stroke="#3c4043" strokeWidth="1.3" />,
};

/** Chrome's ⋮ menu, with each computer's shortcut text (Mac Chrome has no 종료 row). */
const MENU: readonly MenuItem[] = [
  ["tab", "새 탭", "Ctrl+T", "⌘T"],
  ["win", "새 창", "Ctrl+N", "⌘N"],
  ["incognito", "새 시크릿 창", "Ctrl+Shift+N", "⇧⌘N"],
  "-",
  ["key", "비밀번호 및 자동 완성", "›", "›"],
  ["history", "방문 기록", "›", "›"],
  ["download", "다운로드", "Ctrl+J", "⌥⌘L"],
  ["star", "북마크 및 목록", "›", "›"],
  ["extension", "확장 프로그램", "›", "›"],
  ["trash", "인터넷 사용 기록 삭제…", "Ctrl+Shift+Del", "⇧⌘⌫"],
  "-",
  "zoom",
  "-",
  ["print", "인쇄…", "Ctrl+P", "⌘P"],
  ["translate", "번역…", "", ""],
  ["find", "찾기 및 수정", "›", "›"],
  ["tools", "도구 더보기", "›", "›"],
  "-",
  ["help", "도움말", "›", "›"],
  ["settings", "설정", "", "⌘,"],
  ["exit", "종료", "", ""],
];

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
type Point = { x: number; y: number };
class Stopped extends Error {}

function Svg({ size = 16, children, box = 16 }: { size?: number; box?: number; children: ReactNode }) {
  return <svg width={size} height={size} viewBox={`0 0 ${box} ${box}`} aria-hidden="true">{children}</svg>;
}

function ChromeMenu({ mac }: { mac: boolean }) {
  return (
    <div className="am-gs-menu" data-gs="menu">
      {MENU.map((item, index) => {
        if (item === "-") return <div key={index} className="am-gs-sep" />;
        if (item === "zoom")
          return (
            <div key={index} className="am-gs-mi">
              <span><Svg>{ICONS.find}</Svg></span>
              <span>확대/축소</span>
              <span className="am-gs-ctrls">
                <span className="am-gs-zb" data-gs="minus"><Svg size={14} box={14}><path d="M2 7h10" stroke="#3c4043" strokeWidth="1.4" /></Svg></span>
                <span className="am-gs-zv" data-gs="zoom-value">100%</span>
                <span className="am-gs-zb" data-gs="plus"><Svg size={14} box={14}><path d="M2 7h10M7 2v10" stroke="#3c4043" strokeWidth="1.4" /></Svg></span>
                <span className="am-gs-zdiv" />
                <span className="am-gs-zb" data-gs="fullscreen"><Svg><path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" fill="none" stroke="#3c4043" strokeWidth="1.5" /></Svg></span>
              </span>
            </div>
          );
        if (mac && item[0] === "exit") return null;
        return (
          <div key={index} className="am-gs-mi">
            <span><Svg>{ICONS[item[0]]}</Svg></span>
            <span>{item[1]}</span>
            <span className="am-gs-kb">{mac ? item[3] : item[2]}</span>
          </div>
        );
      })}
    </div>
  );
}

function Toolbar() {
  return (
    <div className="am-gs-toolbar am-gs-ui">
      <div className="am-gs-ib" style={{ left: 6 }}><Svg><path d="M14 8H3M7 3.5L2.5 8 7 12.5" fill="none" stroke="#3c4043" strokeWidth="1.6" /></Svg></div>
      <div className="am-gs-ib" style={{ left: 42 }}><Svg><path d="M2 8h11M9 3.5L13.5 8 9 12.5" fill="none" stroke="#b0b4b9" strokeWidth="1.6" /></Svg></div>
      <div className="am-gs-ib" style={{ left: 78 }}><Svg><path d="M13 8a5 5 0 1 1-1.5-3.6M13 2.5v3h-3" fill="none" stroke="#3c4043" strokeWidth="1.6" /></Svg></div>
      <div className="am-gs-omni">
        <span className="am-gs-chip"><Svg size={14}><path d="M2 5h7M12 5h2M2 11h2M7 11h7" stroke="#3c4043" strokeWidth="1.4" /><circle cx="10.5" cy="5" r="1.6" fill="none" stroke="#3c4043" strokeWidth="1.4" /><circle cx="5.5" cy="11" r="1.6" fill="none" stroke="#3c4043" strokeWidth="1.4" /></Svg></span>
        <span className="am-gs-url">artimenu.com<i>/menu/real-matcha</i></span>
        <span className="am-gs-zoomchip" data-gs="zoom-chip">
          <Svg><circle cx="7" cy="7" r="4.5" fill="none" stroke="#3c4043" strokeWidth="1.4" /><path d="M10.5 10.5L14 14M5 7h4" stroke="#3c4043" strokeWidth="1.4" /><path data-gs="zoom-plus" d="M7 5v4" stroke="#3c4043" strokeWidth="1.3" /></Svg>
        </span>
        <Svg>{ICONS.star}</Svg>
      </div>
      <div className="am-gs-profile">A</div>
      <div className="am-gs-ib" style={{ right: 6 }} data-gs="kebab"><Svg><circle cx="8" cy="3" r="1.5" fill="#3c4043" /><circle cx="8" cy="8" r="1.5" fill="#3c4043" /><circle cx="8" cy="13" r="1.5" fill="#3c4043" /></Svg></div>
    </div>
  );
}

function Tab() {
  return (
    <div className="am-gs-tab">
      <span className="am-gs-fav">R</span>
      <span>REAL MATCHA</span>
      <Svg><path d="M5 5l6 6M11 5l-6 6" stroke="#3c4043" strokeWidth="1.4" /></Svg>
    </div>
  );
}

function WindowsChrome() {
  return (
    <>
      <div className="am-gs-tabs am-gs-ui">
        <div className="am-gs-sq" style={{ top: 8, left: 8 }}><Svg size={14}><path d="M4 6l4 4 4-4" fill="none" stroke="#3c4043" strokeWidth="1.6" /></Svg></div>
        <Tab />
        <div className="am-gs-sq" style={{ top: 9, left: 292 }}><Svg size={14}><path d="M8 2v12M2 8h12" stroke="#3c4043" strokeWidth="1.5" /></Svg></div>
        <div className="am-gs-winctl">
          <span><Svg size={10} box={10}><path d="M0 5.5h10" stroke="#1f1f1f" /></Svg></span>
          <span><Svg size={10} box={10}><rect x=".5" y=".5" width="9" height="9" fill="none" stroke="#1f1f1f" /></Svg></span>
          <span><Svg size={10} box={10}><path d="M0 0l10 10M10 0L0 10" stroke="#1f1f1f" /></Svg></span>
        </div>
      </div>
      <Toolbar />
      <div className="am-gs-taskbar am-gs-ui">
        <div className="am-gs-tbc">
          <div className="am-gs-tbi"><Svg size={22} box={22}><rect x="2" y="2" width="8" height="8" rx="2" fill="#4a7fe0" /><rect x="12" y="2" width="8" height="8" rx="2" fill="#4a7fe0" opacity=".8" /><rect x="2" y="12" width="8" height="8" rx="2" fill="#4a7fe0" opacity=".8" /><rect x="12" y="12" width="8" height="8" rx="2" fill="#4a7fe0" opacity=".6" /></Svg></div>
          <div className="am-gs-search"><Svg size={14}><circle cx="7" cy="7" r="4.5" fill="none" stroke="#5f6368" strokeWidth="1.5" /><path d="M10.5 10.5L14 14" stroke="#5f6368" strokeWidth="1.5" /></Svg>검색</div>
          <div className="am-gs-tbi"><Svg size={22} box={22}><path d="M2 6h7l2 2h9v10H2z" fill="#f2c14e" /><path d="M2 9h18v9H2z" fill="#f7d06b" /></Svg></div>
          <div className="am-gs-tbi" data-active=""><Svg size={24} box={24}><circle cx="12" cy="12" r="10" fill="#e9eef7" stroke="#4a7fe0" strokeWidth="1.6" /><path d="M2 12h20M12 2c3 3 3 17 0 20M12 2c-3 3-3 17 0 20" fill="none" stroke="#4a7fe0" strokeWidth="1.4" /></Svg></div>
          <div className="am-gs-tbi"><Svg size={22} box={22}><rect x="3" y="4" width="16" height="14" rx="2" fill="#5b8def" /><path d="M3 7l8 5 8-5" fill="none" stroke="#fff" strokeWidth="1.4" /></Svg></div>
        </div>
        <div className="am-gs-tray">
          <Svg><path d="M1.5 6a9 9 0 0 1 13 0M4 8.6a5.5 5.5 0 0 1 8 0M6.5 11.2a2 2 0 0 1 3 0" fill="none" stroke="#1f1f1f" strokeWidth="1.3" /></Svg>
          <Svg><path d="M2 6h3l4-3v10L5 10H2z" fill="none" stroke="#1f1f1f" strokeWidth="1.3" /><path d="M11 5.5a3.5 3.5 0 0 1 0 5" fill="none" stroke="#1f1f1f" strokeWidth="1.3" /></Svg>
          <div>오후 3:24<br />2026-12-07</div>
        </div>
      </div>
    </>
  );
}

function MacChrome() {
  const dock: readonly [string, ReactNode, boolean?][] = [
    ["linear-gradient(#7fb5ff,#2f6fe0)", <><rect x="4" y="5" width="18" height="16" rx="2" fill="#fff" opacity=".9" /><path d="M13 5v16" stroke="#2f6fe0" strokeWidth="1.5" /></>],
    ["#fff", <><circle cx="13" cy="13" r="10" fill="none" stroke="#4a7fe0" strokeWidth="2" /><path d="M3 13h20M13 3c4 4 4 16 0 20M13 3c-4 4-4 16 0 20" fill="none" stroke="#4a7fe0" strokeWidth="1.6" /></>],
    ["#fff", <><circle cx="13" cy="13" r="10" fill="#e9eef7" stroke="#1f9d55" strokeWidth="2" /><circle cx="13" cy="13" r="4" fill="#1f9d55" /></>, true],
    ["linear-gradient(#5ad06b,#21a038)", <path key="messages" d="M5 8a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-7l-4 3v-3a3 3 0 0 1-2-3z" fill="#fff" />],
    ["linear-gradient(#ffd66b,#f2a93b)", <><rect x="5" y="4" width="16" height="18" rx="2" fill="#fff" /><path d="M8 9h10M8 13h10M8 17h6" stroke="#f2a93b" strokeWidth="1.5" /></>],
    ["linear-gradient(#a0a7b4,#6b7280)", <><circle cx="13" cy="13" r="4" fill="none" stroke="#fff" strokeWidth="2" /><path d="M13 4v3M13 19v3M4 13h3M19 13h3M6.6 6.6l2.1 2.1M17.3 17.3l2.1 2.1M6.6 19.4l2.1-2.1M17.3 8.7l2.1-2.1" stroke="#fff" strokeWidth="2" /></>],
  ];
  return (
    <>
      <div className="am-gs-menubar am-gs-ui">
        <Svg size={14}><circle cx="8" cy="8" r="5.5" fill="none" stroke="#1f1f1f" strokeWidth="1.5" /></Svg>
        <b>Chrome</b>
        {["파일", "편집", "보기", "방문 기록", "북마크", "프로필", "탭", "창", "도움말"].map(label => <span key={label}>{label}</span>)}
        <span>
          <Svg><path d="M1.5 6a9 9 0 0 1 13 0M4 8.6a5.5 5.5 0 0 1 8 0M6.5 11.2a2 2 0 0 1 3 0" fill="none" stroke="#1f1f1f" strokeWidth="1.4" /></Svg>
          <svg width="24" height="12" viewBox="0 0 24 12" aria-hidden="true"><rect x=".5" y=".5" width="20" height="11" rx="3" fill="none" stroke="#1f1f1f" /><rect x="2.5" y="2.5" width="13" height="7" rx="1.5" fill="#1f1f1f" /><path d="M22 4v4" stroke="#1f1f1f" strokeWidth="1.5" /></svg>
          <span>12월 7일 (월) 오후 3:24</span>
        </span>
      </div>
      <div className="am-gs-shell" />
      <div className="am-gs-tabs am-gs-ui">
        <div className="am-gs-lights"><i style={{ background: "#ff5f57" }} /><i style={{ background: "#febc2e" }} /><i style={{ background: "#28c840" }} /></div>
        <Tab />
        <div className="am-gs-sq" style={{ top: 5, left: 334 }}><Svg size={14}><path d="M8 2v12M2 8h12" stroke="#3c4043" strokeWidth="1.5" /></Svg></div>
        <div className="am-gs-sq" style={{ top: 5, right: 10 }}><Svg size={14}><path d="M4 6l4 4 4-4" fill="none" stroke="#3c4043" strokeWidth="1.6" /></Svg></div>
      </div>
      <Toolbar />
      <div className="am-gs-dock am-gs-ui">
        {dock.map(([background, glyph, active], index) => (
          <div key={index} className="am-gs-dk" style={{ background }} data-active={active ? "" : undefined}><Svg size={26} box={26}>{glyph}</Svg></div>
        ))}
        <div className="am-gs-dsep" />
        <div className="am-gs-dk" style={{ background: "rgb(255 255 255 / 55%)" }}><Svg size={24} box={24}><path d="M5 8h14l-1.2 12H6.2z" fill="none" stroke="#5f6368" strokeWidth="1.5" /><path d="M4 8h16M9 5h6" stroke="#5f6368" strokeWidth="1.5" /></Svg></div>
      </div>
    </>
  );
}

export default function AmGuideScene({ scene, os, startAt = 0, startPaused = false, inPopup = false }: {
  scene: GuideSceneKind;
  os: GuideSceneOs;
  /** Where to begin (ms), used by the 크게 보기 popup to continue from the small scene. */
  startAt?: number;
  startPaused?: boolean;
  /** Inside the popup: no 크게 보기 button. */
  inPopup?: boolean;
}) {
  const startRef = useRef({ at: startAt, paused: startPaused });
  const clockRef = useRef(0);
  const [large, setLarge] = useState<{ at: number; paused: boolean } | null>(null);
  const largeButtonRef = useRef<HTMLButtonElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const seekRef = useRef<(ms: number) => void>(() => {});
  const [paused, setPaused] = useState(false);
  const mac = os === "mac";
  const shots = scene === "fullscreen" ? { base: `${os}-100`, full: "fullscreen" } : { base: `${os}-100`, 90: `${os}-90`, 110: `${os}-110` };

  useEffect(() => {
    const frame = frameRef.current, stage = stageRef.current;
    if (!frame || !stage) return;
    const q = <T extends HTMLElement>(name: string) => stage.querySelector<T>(`[data-gs="${name}"]`)!;
    const seek = frame.querySelector<HTMLInputElement>('[data-gs="seek"]')!, time = frame.querySelector<HTMLElement>('[data-gs="time"]')!;
    const cursor = q("cursor"), ripple = q("ripple"), menu = q("menu"), kebab = q("kebab"), fade = q("fade"), content = q("content");
    const fsButton = q("fullscreen"), minus = q("minus"), plus = q("plus"), zoomValue = q("zoom-value"), zoomChip = q("zoom-chip");
    const zoomPlus = stage.querySelector<SVGPathElement>('[data-gs="zoom-plus"]')!;
    const hint = stage.querySelector<HTMLElement>('[data-gs="hint"]');
    const on = (el: Element, value: boolean, attr = "data-on") => (value ? el.setAttribute(attr, "") : el.removeAttribute(attr));

    const fit = () => { stage.style.transform = `scale(${frame.clientWidth / STAGE_WIDTH})`; };
    const resize = new ResizeObserver(fit);
    resize.observe(frame);
    fit();

    let visible = false;
    const seen = new IntersectionObserver(entries => { visible = entries.some(entry => entry.isIntersecting); }, { threshold: 0.2 });
    seen.observe(frame);

    let alive = true;
    let pos: Point = { x: 760, y: 520 };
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
    const setCursor = (p: Point) => { pos = p; cursor.style.transform = `translate(${p.x - 2}px, ${p.y - 2}px)`; };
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
        if (!alive || mine !== generation) return reject(new Stopped());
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
    const wait = (ms: number) => tickFor(ms);
    const move = (to: Point, ms: number) => {
      const from = { ...pos };
      const bend = { x: (from.x + to.x) / 2 + (to.y - from.y) * 0.12, y: (from.y + to.y) / 2 - (to.x - from.x) * 0.08 };
      return tickFor(ms, raw => {
        const t = ease(raw), u = 1 - t;
        setCursor({ x: u * u * from.x + 2 * u * t * bend.x + t * t * to.x, y: u * u * from.y + 2 * u * t * bend.y + t * t * to.y });
      });
    };
    const center = (el: Element): Point => {
      const scale = frame.clientWidth / STAGE_WIDTH, r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
      return { x: (r.left - s.left + r.width / 2) / scale, y: (r.top - s.top + r.height / 2) / scale };
    };
    const click = async () => {
      on(cursor, true, "data-press");
      if (skipTo < 0) ripple.style.left = `${pos.x}px`; ripple.style.top = `${pos.y}px`;
      if (skipTo < 0) { ripple.removeAttribute("data-go"); void ripple.offsetWidth; ripple.setAttribute("data-go", ""); }
      await wait(140);
      on(cursor, false, "data-press");
    };
    const showShot = (key: string) => content.querySelectorAll("img").forEach(img => on(img, img.dataset.shot === key));
    const setZoom = (zoom: number) => {
      zoomValue.textContent = `${zoom}%`;
      on(zoomChip, zoom !== 100);
      zoomPlus.style.display = zoom > 100 ? "" : "none";
      showShot(zoom === 100 ? "base" : String(zoom));
    };
    const reset = () => {
      stage.setAttribute("data-instant", "");
      on(stage, false, "data-fs");
      on(menu, false, "data-open"); on(kebab, false);
      [fsButton, minus, plus].forEach(button => on(button, false));
      if (hint) on(hint, false);
      setZoom(100);
      on(cursor, false, "data-hidden"); setCursor({ x: 760, y: 520 });
      void stage.offsetWidth;
      if (skipTo < 0) stage.removeAttribute("data-instant");
      on(fade, false);
    };
    /** The end of each scene, shown still when motion is reduced. */
    const showResult = () => {
      reset();
      on(cursor, true, "data-hidden");
      if (scene === "fullscreen") { stage.setAttribute("data-instant", ""); on(stage, true, "data-fs"); showShot("full"); }
      else setZoom(110);
    };
    const openMenu = async () => {
      await wait(900);
      await move(center(kebab), 1200);
      on(kebab, true);
      await wait(250); await click();
      on(menu, true, "data-open");
      await wait(700);
    };
    const press = async (button: HTMLElement, after: () => void) => {
      on(button, true);
      await wait(350); await click(); after(); await wait(900);
      on(button, false);
    };
    const end = async () => {
      on(cursor, true, "data-hidden");
      await wait(scene === "fullscreen" ? 2200 : 2600);
      on(fade, true);
      await wait(450);
    };
    const playFullscreen = async () => {
      reset();
      await openMenu();
      const target = center(fsButton);
      await move({ x: target.x - 60, y: target.y + 6 }, 900);
      await move(target, 350);
      on(fsButton, true);
      await wait(450); await click(); await wait(80);
      on(menu, false, "data-open"); on(kebab, false);
      on(stage, true, "data-fs"); showShot("full");
      await wait(mac ? 650 : 500);
      if (hint) on(hint, true);
      await move({ x: 900, y: 600 }, 900);
      await wait(1800);
      if (hint) on(hint, false);
      await end();
    };
    const playZoom = async () => {
      reset();
      await openMenu();
      const m = center(minus), p = center(plus);
      await move({ x: m.x - 80, y: m.y + 6 }, 900);
      await move(m, 350);
      await press(minus, () => setZoom(90));
      await move(p, 500);
      await press(plus, () => setZoom(100));
      await press(plus, () => setZoom(110));
      await move({ x: 640, y: 560 }, 900);
      await click();
      on(menu, false, "data-open"); on(kebab, false);
      await wait(400);
      await end();
    };

    const play = () => (scene === "fullscreen" ? playFullscreen() : playZoom());
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const waitForPlay = () => tickFor(1);
    /** Plays the loop from `from` ms (0 = start), replaying everything before it instantly. */
    const run = async (from: number) => {
      generation += 1;
      try {
        clock = 0;
        skipTo = from > 0 ? Math.min(from, length - 1) : -1;
        if (skipTo >= 0) stage.setAttribute("data-instant", "");
        for (;;) { await play(); clock = 0; showClock(); }
      } catch (error) {
        if (!(error instanceof Stopped)) throw error;
      }
    };
    (async () => {
      try {
        measuring = true;
        await play();
        measuring = false;
        reset();
        showClock();
        seekRef.current = ms => { void run(ms); };
        if (reduced) {
          pausedRef.current = true;
          showResult();
          requestAnimationFrame(() => setPaused(true));
          await waitForPlay();
        }
        const start = startRef.current;
        if (start.paused && !reduced) {
          pausedRef.current = true;
          requestAnimationFrame(() => setPaused(true));
        }
        void run(reduced ? 0 : start.at);
      } catch (error) {
        if (!(error instanceof Stopped)) throw error;
      }
    })();

    return () => { alive = false; generation += 1; seekRef.current = () => {}; resize.disconnect(); seen.disconnect(); };
  }, [scene, mac]);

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
      <div className="am-gs-stage" ref={stageRef} data-os={os} role="img" aria-label={`${mac ? "Mac" : "Windows · Linux"} ${LABELS[scene]}`}>
        <div className="am-gs-content" data-gs="content" data-quick={scene === "zoom" ? "" : undefined}>
          {Object.entries(shots).map(([key, name]) => (
            // eslint-disable-next-line @next/next/no-img-element -- fixed local guide captures swapped by the timeline
            <img key={key} data-shot={key} src={`${SHOT_DIR}/${name}.jpg`} alt="" loading="lazy" decoding="async" />
          ))}
        </div>
        {mac ? <MacChrome /> : <WindowsChrome />}
        <ChromeMenu mac={mac} />
        {!mac && scene === "fullscreen" ? <div className="am-gs-hint" data-gs="hint">전체 화면 모드를 종료하려면 <kbd>F11</kbd> 키를 누르세요</div> : null}
        <div className="am-gs-ripple" data-gs="ripple" />
        <div className="am-gs-cursor" data-gs="cursor">
          <svg width="22" height="30" viewBox="0 0 22 30" aria-hidden="true"><path d="M2 2v22l5.5-5.2 3.6 8.4 3.4-1.5-3.6-8.2H18z" fill="#fff" stroke="#000" strokeWidth="1.4" strokeLinejoin="round" /></svg>
        </div>
        <div className="am-gs-fade" data-gs="fade" />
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
              <DialogPrimitive.Title className="am-gs-sr">{`${mac ? "Mac" : "Windows · Linux"} 장면 크게 보기`}</DialogPrimitive.Title>
              <DialogPrimitive.Close className="am-gs-close" aria-label="닫기"><X size={22} aria-hidden="true" /></DialogPrimitive.Close>
              {large ? <AmGuideScene scene={scene} os={os} startAt={large.at} startPaused={large.paused} inPopup /> : null}
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
      )}
    </div>
  );
}
