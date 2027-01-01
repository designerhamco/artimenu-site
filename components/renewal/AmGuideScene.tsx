"use client";

import type { ReactNode } from "react";
import AmScenePlayer, { sceneEase as ease, type SceneClock, type SceneTimeline } from "./AmScenePlayer";
import { SceneCaption, SceneKeys, sceneCamera, sceneCaption } from "./SceneCaption";

/**
 * 이용가이드 GUIDE 01·02 장면 (2026-12-07, user-approved draft): a drawn Chrome window plays the guide's steps —
 * the menu's own 전체 화면 button (2026-12-08), or ⋮ → − / + — over real REAL MATCHA captures. Zoom frames are the actual menu laid out at 90/100/110%
 * (the menu re-flows; 125% would change the column count, so it is not shown). Windows · Linux and Mac follow the
 * guide's computer switch. It plays only while on screen and starts paused on reduced motion. A video-style bar
 * (play/pause, a seek slider, time) sits at the bottom; while paused the scene is dimmed and pressing it plays again.
 * Seeking replays the timeline instantly up to the chosen time, so a paused scene can be moved to any moment.
 * 크게 보기 opens the same scene in a large popup at the same moment (the small one pauses meanwhile).
 */
export type GuideSceneKind = "fullscreen" | "zoom" | "display-fullscreen";
/** The menu open in the drawn window: tab title, favicon letter and the example address. */
type SceneSite = { name: string; fav: string; slug: string };
const SITES = {
  basic: { name: "REAL MATCHA", fav: "R", slug: "real-matcha" },
  display: { name: "SUMMER BLUE", fav: "S", slug: "summer-blue" },
} satisfies Record<string, SceneSite>;
export type GuideSceneOs = "windows" | "mac";

const SHOT_DIR = "/guides/chrome";
const LABELS: Record<GuideSceneKind, string> = {
  fullscreen: "메뉴판 맨 위 가운데의 전체 화면으로 보기 버튼을 눌러 메뉴판이 화면을 가득 채우는 장면",
  zoom: "크롬 오른쪽 위 더보기 버튼을 누르고 확대/축소의 축소와 확대 버튼으로 메뉴판 배율을 90%, 100%, 110%로 바꾸는 장면",
  "display-fullscreen": "마우스를 화면 아래로 옮겨 나온 디스플레이 메뉴판의 전체 화면 버튼을 누른 뒤, 아래의 다음 버튼으로 1쪽에서 3쪽까지 넘기는 장면",
};
const INTROS: Record<GuideSceneKind, string> = {
  fullscreen: "메뉴판을 화면 가득 채우려면?",
  zoom: "글씨가 작아 보이나요?",
  "display-fullscreen": "화면에 꽉 채우려면?",
};
/** The closing tip shows these keys: the fallback for 전체 화면, the quick way for the zoom. */
const FULLSCREEN_KEYS = { windows: [{ keys: ["F11"] }], mac: [{ keys: ["⌘", "Ctrl", "F"] }] };
const ZOOM_KEYS = { windows: [{ keys: ["Ctrl", "+"], label: "크게" }, { keys: ["Ctrl", "−"], label: "작게" }], mac: [{ keys: ["⌘", "+"], label: "크게" }, { keys: ["⌘", "−"], label: "작게" }] };
/** Where the menu's own 다음 button sits on the 1440×900 fullscreen display capture. */
const DISPLAY_NEXT = { x: 793, y: 855 };
/** The browser content area on the stage (left 0, width 1440) for each computer. */
const CONTENT = { windows: { top: 81, height: 771 }, mac: { top: 102, height: 723 } };
/** The menu's 전체 화면 button on the windowed captures (content coordinates). */
const BASIC_FS = { x: 720, y: 44 };
const DISPLAY_FS = { windows: { x: 1256, y: 726 }, mac: { x: 1256, y: 678 } };
/** Magnifiers (2.2×) for buttons under the player bar: box on the stage, point = where the button sits inside it. */
const LOUPE_ZOOM = 2.2;
const LOUPE_BOX = { width: 572, height: 132 };

type LoupeProps = { name: string; top: number; left: number; point: { x: number; y: number }; target: { x: number; y: number }; shotHeight: number; shots: readonly [key: string, src: string][] };
/** An enlarged view of `target` (capture coordinates) with the cursor drawn on it. */
function Loupe({ name, top, left, point, target, shotHeight, shots }: LoupeProps) {
  return (
    <div className="am-gs-loupe" data-gs={name} style={{ top, left }} aria-hidden="true">
      <div className="am-gs-loupe-in" style={{ left: point.x - target.x * LOUPE_ZOOM, top: point.y - target.y * LOUPE_ZOOM, width: 1440 * LOUPE_ZOOM, height: shotHeight * LOUPE_ZOOM }}>
        {shots.map(([key, src]) => (
          // eslint-disable-next-line @next/next/no-img-element -- the same local captures, enlarged around the buttons
          <img key={key} data-shot={key} src={`${src}.jpg`} alt="" loading="lazy" decoding="async" />
        ))}
      </div>
      <div className="am-gs-loupe-ring" data-gs={`${name}-ring`} style={{ top: point.y, left: point.x }} />
      <svg className="am-gs-loupe-cursor" style={{ top: point.y - 4, left: point.x - 4 }} width="33" height="45" viewBox="0 0 22 30" aria-hidden="true"><path d="M2 2v22l5.5-5.2 3.6 8.4 3.4-1.5-3.6-8.2H18z" fill="#fff" stroke="#000" strokeWidth="1.4" strokeLinejoin="round" /></svg>
    </div>
  );
}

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

type Point = { x: number; y: number };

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

function Toolbar({ site }: { site: SceneSite }) {
  return (
    <div className="am-gs-toolbar am-gs-ui">
      <div className="am-gs-ib" style={{ left: 6 }}><Svg><path d="M14 8H3M7 3.5L2.5 8 7 12.5" fill="none" stroke="#3c4043" strokeWidth="1.6" /></Svg></div>
      <div className="am-gs-ib" style={{ left: 42 }}><Svg><path d="M2 8h11M9 3.5L13.5 8 9 12.5" fill="none" stroke="#b0b4b9" strokeWidth="1.6" /></Svg></div>
      <div className="am-gs-ib" style={{ left: 78 }}><Svg><path d="M13 8a5 5 0 1 1-1.5-3.6M13 2.5v3h-3" fill="none" stroke="#3c4043" strokeWidth="1.6" /></Svg></div>
      <div className="am-gs-omni">
        <span className="am-gs-chip"><Svg size={14}><path d="M2 5h7M12 5h2M2 11h2M7 11h7" stroke="#3c4043" strokeWidth="1.4" /><circle cx="10.5" cy="5" r="1.6" fill="none" stroke="#3c4043" strokeWidth="1.4" /><circle cx="5.5" cy="11" r="1.6" fill="none" stroke="#3c4043" strokeWidth="1.4" /></Svg></span>
        <span className="am-gs-url">artimenu-site.vercel.app<i>/menu/{site.slug}</i></span>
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

function Tab({ site }: { site: SceneSite }) {
  return (
    <div className="am-gs-tab">
      <span className="am-gs-fav">{site.fav}</span>
      <span>{site.name}</span>
      <Svg><path d="M5 5l6 6M11 5l-6 6" stroke="#3c4043" strokeWidth="1.4" /></Svg>
    </div>
  );
}

function WindowsChrome({ site }: { site: SceneSite }) {
  return (
    <>
      <div className="am-gs-tabs am-gs-ui">
        <div className="am-gs-sq" style={{ top: 8, left: 8 }}><Svg size={14}><path d="M4 6l4 4 4-4" fill="none" stroke="#3c4043" strokeWidth="1.6" /></Svg></div>
        <Tab site={site} />
        <div className="am-gs-sq" style={{ top: 9, left: 292 }}><Svg size={14}><path d="M8 2v12M2 8h12" stroke="#3c4043" strokeWidth="1.5" /></Svg></div>
        <div className="am-gs-winctl">
          <span><Svg size={10} box={10}><path d="M0 5.5h10" stroke="#1f1f1f" /></Svg></span>
          <span><Svg size={10} box={10}><rect x=".5" y=".5" width="9" height="9" fill="none" stroke="#1f1f1f" /></Svg></span>
          <span><Svg size={10} box={10}><path d="M0 0l10 10M10 0L0 10" stroke="#1f1f1f" /></Svg></span>
        </div>
      </div>
      <Toolbar site={site} />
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

function MacChrome({ site }: { site: SceneSite }) {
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
        <Tab site={site} />
        <div className="am-gs-sq" style={{ top: 5, left: 334 }}><Svg size={14}><path d="M8 2v12M2 8h12" stroke="#3c4043" strokeWidth="1.5" /></Svg></div>
        <div className="am-gs-sq" style={{ top: 5, right: 10 }}><Svg size={14}><path d="M4 6l4 4 4-4" fill="none" stroke="#3c4043" strokeWidth="1.6" /></Svg></div>
      </div>
      <Toolbar site={site} />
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
  /** Where to begin (ms), used by the 크게 보기 popup. */
  startAt?: number;
  startPaused?: boolean;
  /** Inside the popup: no 크게 보기 button. */
  inPopup?: boolean;
}) {
  const mac = os === "mac";
  const display = scene === "display-fullscreen";
  const site = display ? SITES.display : SITES.basic;
  const shots: Record<string, string> = display
    ? { base: `/guides/display/${os}-1`, "base-hover": `/guides/display/${os}-1-hover`, full: "/guides/display/full-1", p1: "/guides/display/full-1-hover", p2: "/guides/display/full-2-hover", p3: "/guides/display/full-3-hover", rest: "/guides/display/full-3" }
    : scene === "fullscreen"
      ? { base: `${SHOT_DIR}/${os}-100`, full: `${SHOT_DIR}/fullscreen` }
      : { base: `${SHOT_DIR}/${os}-100`, 90: `${SHOT_DIR}/${os}-90`, 110: `${SHOT_DIR}/${os}-110` };

  const build = ({ stage, tickFor, wait, skipping }: SceneClock): SceneTimeline => {
    const q = <T extends HTMLElement>(name: string) => stage.querySelector<T>(`[data-gs="${name}"]`)!;
    const world = q("world"), camera = sceneCamera(stage, world), { say, write, showKeys } = sceneCaption(stage, wait);
    const cursor = q("cursor"), ripple = q("ripple"), menu = q("menu"), kebab = q("kebab"), fade = q("fade");
    const fsButton = q("fullscreen"), minus = q("minus"), plus = q("plus"), zoomValue = q("zoom-value"), zoomChip = q("zoom-chip");
    const zoomPlus = stage.querySelector<SVGPathElement>('[data-gs="zoom-plus"]')!;
    const hint = stage.querySelector<HTMLElement>('[data-gs="hint"]');
    const loupe = stage.querySelector<HTMLElement>('[data-gs="loupe"]');
    const loupeRing = stage.querySelector<HTMLElement>('[data-gs="loupe-ring"]');
    const fsLoupe = stage.querySelector<HTMLElement>('[data-gs="fs-loupe"]');
    const fsLoupeRing = stage.querySelector<HTMLElement>('[data-gs="fs-loupe-ring"]');
    const on = (el: Element, value: boolean, attr = "data-on") => (value ? el.setAttribute(attr, "") : el.removeAttribute(attr));

    let pos: Point = { x: 760, y: 520 };
    const setCursor = (p: Point) => { pos = p; cursor.style.transform = `translate(${p.x - 2}px, ${p.y - 2}px)`; };
    const move = (to: Point, ms: number) => {
      const from = { ...pos };
      const bend = { x: (from.x + to.x) / 2 + (to.y - from.y) * 0.12, y: (from.y + to.y) / 2 - (to.x - from.x) * 0.08 };
      return tickFor(ms, raw => {
        const t = ease(raw), u = 1 - t;
        setCursor({ x: u * u * from.x + 2 * u * t * bend.x + t * t * to.x, y: u * u * from.y + 2 * u * t * bend.y + t * t * to.y });
      });
    };
    const center = (el: Element): Point => {
      const r = el.getBoundingClientRect(), s = world.getBoundingClientRect(), k = s.width / 1440;
      return { x: (r.left - s.left + r.width / 2) / k, y: (r.top - s.top + r.height / 2) / k };
    };
    const click = async () => {
      on(cursor, true, "data-press");
      if (!skipping()) {
        ripple.style.left = `${pos.x}px`; ripple.style.top = `${pos.y}px`;
        ripple.removeAttribute("data-go"); void ripple.offsetWidth; ripple.setAttribute("data-go", "");
      }
      await wait(140);
      on(cursor, false, "data-press");
    };
    const showShot = (key: string) => stage.querySelectorAll<HTMLImageElement>("img[data-shot]").forEach(img => on(img, img.dataset.shot === key));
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
      if (loupe) on(loupe, false);
      if (fsLoupe) on(fsLoupe, false);
      camera.home(); showKeys(false); write(0, INTROS[scene]);
      void stage.offsetWidth;
      if (!skipping()) stage.removeAttribute("data-instant");
      on(fade, false);
    };
    const showResult = () => {
      reset();
      on(cursor, true, "data-hidden");
      if (scene === "fullscreen") { stage.setAttribute("data-instant", ""); on(stage, true, "data-fs"); showShot("full"); }
      else if (display) { stage.setAttribute("data-instant", ""); on(stage, true, "data-fs"); showShot("p3"); }
      else setZoom(110);
    };
    const openMenu = async () => {
      await wait(1300);
      await say(1, "오른쪽 위 ⋮를 눌러요");
      const more = center(kebab);
      camera.to(more.x, more.y, 2);
      await move(more, 800);
      on(kebab, true);
      await wait(250); await click();
      on(menu, true, "data-open");
      await wait(300);
    };
    const press = async (button: HTMLElement, after: () => void) => {
      on(button, true);
      await wait(350); await click(); after(); await wait(750);
      on(button, false);
    };
    /** The closing tip with its keys, then the loop fades out. */
    const end = async (tip: string) => {
      on(cursor, true, "data-hidden"); showKeys(true);
      await say(0, tip);
      await wait(2200);
      on(fade, true);
      await wait(450);
    };
    /** The page went fullscreen: the browser frame slides away and Chrome shows its Esc notice. */
    const enterFullscreen = async (shot: string, hold: number) => {
      on(stage, true, "data-fs"); showShot(shot);
      await wait(mac ? 650 : 500);
      if (hint) on(hint, true);
      await wait(hold);
      if (hint) on(hint, false);
    };
    const ringClick = async (ring: HTMLElement | null) => {
      if (ring && !skipping()) { ring.removeAttribute("data-go"); void ring.offsetWidth; ring.setAttribute("data-go", ""); }
      await click();
    };
    /** Basic: the menu's own 전체 화면 button beside the language button. */
    const playFullscreen = async () => {
      reset();
      await wait(1300);
      await say(1, "‘전체 화면으로 보기’를 눌러요");
      const target = { x: BASIC_FS.x, y: CONTENT[os].top + BASIC_FS.y };
      camera.to(target.x, target.y, 2);
      await move(target, 900);
      await wait(350); await click(); await wait(80);
      camera.home();
      on(stage, true, "data-fs"); showShot("full");
      await wait(mac ? 650 : 500);
      if (hint) on(hint, true);
      await say(2, "끝낼 때는 Esc를 눌러요");
      await move({ x: 900, y: 600 }, 700);
      await wait(1000);
      if (hint) on(hint, false);
      await end("버튼이 안 되면 이 키를 눌러요");
    };
    const pressNext = () => ringClick(loupeRing);
    /**
     * Display: moving the mouse to the bottom brings up the menu's buttons; its 전체 화면 button (shown in a magnifier,
     * it sits under the player bar) makes the page fullscreen, then 다음 turns the pages.
     */
    const playDisplay = async () => {
      reset();
      await wait(1300);
      await say(1, "마우스를 아래로 내려요");
      const fs = { x: DISPLAY_FS[os].x, y: CONTENT[os].top + DISPLAY_FS[os].y };
      const from = { ...pos };
      await tickFor(1300, raw => {
        const t = ease(raw);
        setCursor({ x: from.x + (fs.x - from.x) * t, y: from.y + (fs.y - from.y) * t });
        if (raw > 0.55) showShot("base-hover");
      });
      if (fsLoupe) on(fsLoupe, true);
      await say(2, "전체 화면 버튼을 눌러요");
      await wait(600);
      await ringClick(fsLoupeRing); await wait(250);
      if (fsLoupe) on(fsLoupe, false);
      await enterFullscreen("p1", 900);
      await say(3, "‘다음’으로 페이지를 골라요");
      await move(DISPLAY_NEXT, 700);
      // The buttons sit at the screen's bottom edge, under the player bar: a magnifier shows them above it.
      if (loupe) on(loupe, true);
      await wait(800);
      await pressNext(); showShot("p2");
      await wait(1200);
      await pressNext(); showShot("p3");
      await wait(1100);
      if (loupe) on(loupe, false);
      await say(0, "가만히 두면 버튼이 사라져요");
      await move({ x: 1120, y: 320 }, 700);
      await wait(500);
      on(cursor, true, "data-hidden");
      showShot("rest");
      await wait(1300);
      await end("버튼이 안 되면 이 키를 눌러요");
    };
    const playZoom = async () => {
      reset();
      await openMenu();
      await say(2, "−, +로 크기를 맞춰요");
      // Close enough to read − and +, with the menu re-flowing beside them.
      const m = center(minus), p = center(plus);
      camera.to(1150, m.y, 2.3); await wait(600);
      await move(m, 600);
      await press(minus, () => setZoom(90));
      await move(p, 500);
      await press(plus, () => setZoom(100));
      await press(plus, () => setZoom(110));
      camera.home();
      await move({ x: 640, y: 560 }, 700);
      await click();
      on(menu, false, "data-open"); on(kebab, false);
      await wait(1000);
      await end("이 키로도 돼요");
    };
    return { play: () => (display ? playDisplay() : scene === "fullscreen" ? playFullscreen() : playZoom()), reset, showResult };
  };

  return (
    <AmScenePlayer
      label={`${mac ? "Mac" : "Windows · Linux"} ${LABELS[scene]}`}
      largeTitle={`${mac ? "Mac" : "Windows · Linux"} 장면 크게 보기`}
      sceneKey={`${scene}:${os}`}
      build={build}
      renderLarge={start => <AmGuideScene scene={scene} os={os} startAt={start.at} startPaused={start.paused} inPopup />}
      stageAttributes={{ "data-os": os }}
      startAt={startAt}
      startPaused={startPaused}
      inPopup={inPopup}
    >
      <div className="am-sc-world" data-gs="world">
      <div className="am-gs-content" data-gs="content" data-quick={scene === "fullscreen" ? undefined : ""}>
        {Object.entries(shots).map(([key, name]) => (
          // eslint-disable-next-line @next/next/no-img-element -- fixed local guide captures swapped by the timeline
          <img key={key} data-shot={key} src={`${name}.jpg`} alt="" loading="lazy" decoding="async" />
        ))}
      </div>
      {mac ? <MacChrome site={site} /> : <WindowsChrome site={site} />}
      <ChromeMenu mac={mac} />
      {scene !== "zoom" ? <div className="am-gs-hint" data-gs="hint">전체 화면 모드를 종료하려면 <kbd>Esc</kbd> 키를 누르세요</div> : null}
      <div className="am-gs-ripple" data-gs="ripple" />
      <div className="am-gs-cursor" data-gs="cursor">
        <svg width="22" height="30" viewBox="0 0 22 30" aria-hidden="true"><path d="M2 2v22l5.5-5.2 3.6 8.4 3.4-1.5-3.6-8.2H18z" fill="#fff" stroke="#000" strokeWidth="1.4" strokeLinejoin="round" /></svg>
      </div>
      {display ? (
        <>
          {/* 전체 화면 button at the bottom right of the windowed menu, then the page buttons of the fullscreen menu. */}
          <Loupe name="fs-loupe" top={CONTENT[os].top + DISPLAY_FS[os].y - 250} left={1440 - LOUPE_BOX.width - 60} point={{ x: 300, y: 66 }}
            target={DISPLAY_FS[os]} shotHeight={CONTENT[os].height} shots={[["base-hover", shots["base-hover"]]]} />
          <Loupe name="loupe" top={560} left={434} point={{ x: 447, y: 66 }} target={DISPLAY_NEXT} shotHeight={900}
            shots={(["p1", "p2", "p3"] as const).map(key => [key, shots[key]])} />
        </>
      ) : null}
      </div>
      <SceneKeys rows={scene === "zoom" ? ZOOM_KEYS[os] : FULLSCREEN_KEYS[os]} />
      <SceneCaption text={INTROS[scene]} />
      <div className="am-gs-fade" data-gs="fade" />
    </AmScenePlayer>
  );
}
