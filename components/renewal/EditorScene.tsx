import type { ReactNode } from "react";
import type { GuidePlan } from "@/lib/usage-guides";
import type { SceneClock } from "./AmScenePlayer";
import { SceneCaption, sceneCaption } from "./SceneCaption";
import "./editor-scene.css";

/**
 * 이용가이드 편집기 장면의 공통 틀 (2027-01-02): 왼쪽 구조 목록 · 오른쪽 편집 칸 · 저장 막대, 손님 화면(휴대폰 · 태블릿 · TV),
 * 마우스와 손가락. 장면마다 오른쪽 칸(children)과 손님 화면 사진, 순서만 정한다.
 */
/** The editor is laid out 768px wide and enlarged, so its words stay readable in the small player. */
const WIDE = 1440 / 768;
const SAVED = "모든 변경사항이 저장됨";

export type EditorPageSketch = "1" | "2" | "full" | "split" | "promo";
/** `page` rows are pages with their sketch and meta line, rows with `count` categories, the rest menus. */
export type EditorTreeRow = { name: string; price?: string; count?: number; es?: string; page?: EditorPageSketch; meta?: string; nested?: boolean };

const Grip = () => <span className="am-es-grip" aria-hidden="true"><i /><i /><i /></span>;

/** The page sketches of DiningPagePane (1 · 2 columns) and DisplayPagePane (full · split · promo). */
export function PageSketch({ kind, size = "sm" }: { kind: EditorPageSketch; size?: "sm" | "md" }) {
  if (kind === "1" || kind === "2") return <span className="am-dsheet" data-size={size} data-columns={kind}><i />{kind === "2" ? <i /> : null}</span>;
  return (
    <span className="am-tv" data-size={size} data-kind={kind}>
      {kind === "full" ? <><i data-fill="list" /><i data-fill="list" /><i data-fill="list" /></> : <><i data-fill="image" />{kind === "split" ? <i data-fill="list" /> : null}</>}
    </span>
  );
}

/** The editor's choice tile (am-dpage-tile). `choose` in editorStage marks the picked one. */
export function EditorTile({ es, title, description, sketch, chosen = false }: { es: string; title: string; description: string; sketch?: EditorPageSketch; chosen?: boolean }) {
  return (
    <button type="button" className="am-dpage-tile" aria-pressed={chosen} data-es={es}>
      {sketch ? <PageSketch kind={sketch} size="md" /> : null}
      <span className="am-dpage-tile-top"><strong>{title}</strong><span className="am-dpage-radio" /></span>
      <span className="am-dpage-tile-desc">{description}</span>
    </button>
  );
}

/** A labelled field the scene types into. */
export function EditorField({ es, label, placeholder, unit, hidden }: { es: string; label: string; placeholder?: string; unit?: string; hidden?: boolean }) {
  const input = <input className="am-input" aria-label={label} placeholder={placeholder} readOnly data-es={es} />;
  return <div className="am-field" data-es={`${es}-row`} hidden={hidden}><span className="am-label" data-es={`${es}-label`}>{label}</span>{unit ? <div className="am-input-unit">{input}<span>{unit}</span></div> : input}</div>;
}

/** The image row of ImageUploadField: `pick` in editorStage shows the chosen picture and file name. */
export function EditorImageRow({ label, src, fit }: { label: string; src: string; fit?: string }) {
  return (
    <div className="am-field" data-es="image">
      <span className="am-label">{label}</span>
      <div className="am-image-row">
        {/* eslint-disable-next-line @next/next/no-img-element -- fixed local guide picture */}
        <span className="am-image-thumb"><img src={src} alt="" decoding="async" style={{ objectPosition: fit }} data-es="image-thumb" hidden /></span>
        <span className="am-image-name" data-es="image-name">선택한 파일 없음</span>
        <span className="am-btn am-btn-sm" data-es="image-pick">파일 선택</span>
      </div>
    </div>
  );
}

/** 메뉴판 종류마다 편집 화면의 단계 이름 (edit/page.tsx의 visibleEditorTabs). */
export const EDITOR_STEPS: Readonly<Record<GuidePlan, readonly string[]>> = {
  basic: ["기본 정보", "대표 영역", "메뉴판 구성", "디자인", "광고", "다국어", "공개 설정"],
  dining: ["기본 정보", "커버 페이지", "메뉴판 구성", "디자인", "광고", "다국어", "공개 설정"],
  display: ["기본 정보", "메뉴판 구성", "디자인", "다국어", "공개 설정"],
};
export const editorKicker = (plan: GuidePlan, step: string) => `${EDITOR_STEPS[plan].indexOf(step) + 1} / ${EDITOR_STEPS[plan].length} 단계`;

/** The editor's step list, for `side`. Each row is `step-{name}`; `openStep` in editorStage moves between them. */
export function EditorSteps({ plan }: { plan: GuidePlan }) {
  return (
    <ol className="am-steps am-es-tree">
      {EDITOR_STEPS[plan].map((step, index) => <li key={step}><span className="am-step" data-es={`step-${step}`}><span className="am-step-dot">{index + 1}</span>{step}</span></li>)}
    </ol>
  );
}

const DEFAULT_TOOLS = ["카테고리", "메뉴"] as const;

export function EditorStage({ tree, side, tools = DEFAULT_TOOLS, device = "phone", kicker, title, shots, caption, layer, children }: {
  tree?: readonly EditorTreeRow[];
  /** Shown instead of the 메뉴판 구성 list (other editor tabs). */
  side?: ReactNode;
  /** The + buttons; each is `add-{name}`. */
  tools?: readonly string[];
  device?: "phone" | "tablet" | "tv";
  kicker: string;
  title: string;
  /** Customer screen pictures in public/guides/editor, without .jpg. */
  shots: readonly string[];
  caption: string;
  /** Another full screen over the editor (a window it opens). */
  layer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <div className="am-es-world" data-es="world" inert>
        <div className="am-es-grid">
          {side ?? (
            <div className="am-es-tree">
              <div className="am-tree-heading"><strong>메뉴판 구성</strong></div>
              <div className="am-es-tools">{tools.map(name => <span key={name} className="am-btn am-btn-sm" data-es={`add-${name}`}>+ {name}</span>)}</div>
              {tree?.map(row => row.page ? (
                <div key={row.name} className="am-tree-row am-tree-page" data-es={row.es}>
                  <Grip /><PageSketch kind={row.page} />
                  <span className="am-tree-page-copy am-es-grow"><span className="am-tree-page-name" data-es={row.es && `${row.es}-name`}>{row.name}</span><span className="am-tree-page-meta" data-es={row.es && `${row.es}-meta`}>{row.meta}</span></span>
                </div>
              ) : row.count == null ? (
                <div key={row.name} className="am-tree-row am-tree-item am-es-item" data-nested={row.nested || undefined} data-es={row.es}><Grip /><span className="am-es-grow" data-es={row.es && `${row.es}-name`}>{row.name}</span><span className="am-tree-price" data-es={row.es && `${row.es}-price`}>{row.price}</span></div>
              ) : (
                <div key={row.name} className="am-tree-row am-tree-cat" data-nested={row.nested || undefined} data-es={row.es}><Grip /><span data-es={row.es && `${row.es}-name`}>{row.name}</span><span className="am-tree-count" data-es={row.es && `${row.es}-count`}>{row.count}</span></div>
              ))}
            </div>
          )}
          <div className="am-es-pane">
            <div className="am-edit-head"><div className="am-edit-title"><p data-es="kicker">{kicker}</p><strong data-es="title">{title}</strong></div></div>
            {children}
          </div>
        </div>
        <div className="am-savebar am-es-savebar" data-es="savebar">
          <p className="am-savebar-status" data-es="save-state">{SAVED}</p>
          <span className="am-btn am-btn-primary" data-es="save">저장</span>
        </div>
      </div>
      {layer}
      <div className="am-es-phone" data-es="phone" data-device={device}>
        <div className="am-es-phone-body">
          <div className="am-es-screen" data-es="screen">
            {shots.map(name => (
              // eslint-disable-next-line @next/next/no-img-element -- fixed local guide captures shown by the timeline
              <img key={name} src={`/guides/editor/${name}.jpg`} alt="" decoding="async" data-es={`shot-${name}`} />
            ))}
          </div>
        </div>
      </div>
      <div className="am-es-ripple" data-es="ripple" />
      <div className="am-es-cursor" data-es="cursor">
        <svg width="44" height="60" viewBox="0 0 22 30" aria-hidden="true"><path d="M2 2v22l5.5-5.2 3.6 8.4 3.4-1.5-3.6-8.2H18z" fill="#fff" stroke="#000" strokeWidth="1.4" strokeLinejoin="round" /></svg>
      </div>
      <div className="am-es-finger" data-es="finger" />
      <SceneCaption text={caption} />
      <div className="am-gs-fade" data-es="fade" />
    </>
  );
}

/** Pointer, camera, phone and save bar moves shared by the editor scenes. */
export function editorStage({ stage, scale, tickFor, wait, skipping }: SceneClock, shots: readonly string[]) {
  const q = <T extends HTMLElement = HTMLElement>(name: string) => stage.querySelector<T>(`[data-es="${name}"]`)!;
  const on = (el: Element, yes: boolean, attr = "data-on") => (yes ? el.setAttribute(attr, "") : el.removeAttribute(attr));
  const world = q("world"), phone = q("phone"), cursor = q("cursor"), finger = q("finger"), ripple = q("ripple"), fade = q("fade"), savebar = q("savebar"), saveState = q("save-state");
  const { say, write } = sceneCaption(stage, wait);
  let zoom = WIDE;

  const overview = () => { zoom = WIDE; world.style.transform = `translate(0px, 110px) scale(${WIDE})`; };
  /** Moves the camera so `el` sits in the clear middle of the stage (between the caption and the player bar). */
  const focus = async (el: HTMLElement, next: number, ms = 600, level = 430) => {
    const r = el.getBoundingClientRect(), w = world.getBoundingClientRect(), now = scale() * zoom;
    const x = (r.left + r.width / 2 - w.left) / now, y = (r.top + r.height / 2 - w.top) / now;
    zoom = next;
    // Never show past the editor's left and right edges.
    const left = Math.min(0, Math.max(1440 - 768 * next, 720 - x * next));
    world.style.transform = `translate(${left}px, ${Math.min(110, level - y * next)}px) scale(${next})`;
    await wait(ms);
  };
  const place = (el: HTMLElement, x: number, y: number) => { el.style.transform = `translate(${x}px, ${y}px)`; };
  const press = async (pointer: HTMLElement) => {
    on(pointer, true, "data-press");
    if (!skipping()) {
      ripple.style.transform = pointer.style.transform;
      ripple.removeAttribute("data-go"); void ripple.offsetWidth; ripple.setAttribute("data-go", "");
    }
    await wait(120); on(pointer, false, "data-press"); await wait(100);
  };
  const click = async (el: HTMLElement, act?: () => void, ms = 420) => {
    const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect(), k = scale();
    place(cursor, (r.left + r.width / 2 - s.left) / k, (r.top + r.height / 2 - s.top) / k); await wait(ms);
    await press(cursor);
    act?.();
    await wait(140);
  };
  /** Types into a field the scene itself fills (not a controlled one); `each` mirrors the words elsewhere. */
  const type = async (el: HTMLInputElement, words: readonly string[], pace: number, each?: (word: string) => void) => {
    on(el, true, "data-es-typing");
    for (const word of words) { el.value = word; each?.(word); await wait(pace); }
    on(el, false, "data-es-typing");
  };
  const shot = (name: string) => shots.forEach(item => on(q(`shot-${item}`), item === name));
  /** Taps a point of the customer's screen: 390 × 780 on a phone, or the capture's own `size`. */
  const touch = async ([x, y]: readonly [number, number], ms = 650, size: readonly [number, number] = [390, 780], pointer = finger) => {
    const r = q("screen").getBoundingClientRect(), s = stage.getBoundingClientRect(), k = scale();
    on(pointer, true);
    place(pointer, (r.left - s.left + (r.width * x) / size[0]) / k, (r.top - s.top + (r.height * y) / size[1]) / k);
    await wait(ms); await press(pointer);
  };
  /** Marks one of a group of choice tiles. */
  const choose = (names: readonly string[], chosen: string) => names.forEach(name => q(name).setAttribute("aria-pressed", String(name === chosen)));
  /** Shows or empties the image row. */
  const pick = (file: string | null) => {
    q("image-thumb").hidden = !file; q("image-name").textContent = file ?? "선택한 파일 없음"; q("image-pick").textContent = file ? "변경" : "파일 선택";
  };
  const select = (name: string) => {
    stage.querySelectorAll(".am-es-tree [data-active]").forEach(el => on(el, false, "data-active"));
    q(name).setAttribute("data-active", "true");
  };
  /** Opens an editor step: its pane is `pane-{step}`, every other pane closes. */
  const openStep = (plan: GuidePlan, step: string) => {
    EDITOR_STEPS[plan].forEach(name => { if (name === step) q(`step-${name}`).setAttribute("aria-current", "step"); else q(`step-${name}`).removeAttribute("aria-current"); });
    stage.querySelectorAll<HTMLElement>('[data-es^="pane-"]').forEach(pane => { pane.hidden = pane.dataset.es !== `pane-${step}`; });
    q("kicker").textContent = editorKicker(plan, step); q("title").textContent = step;
  };
  const save = async (changes = 1) => {
    on(savebar, true, "data-dirty"); saveState.textContent = `저장하지 않은 변경 ${changes}개`;
    await focus(savebar, WIDE, 700, 620);
    await click(q("save"));
    saveState.textContent = "저장 중…"; await wait(450);
    on(savebar, false, "data-dirty"); saveState.textContent = SAVED; await wait(600);
  };
  /** Back to the first frame: the customer's screen close up with `first`, and the opening caption. `fields` resets the pane,
   *  `close` shows only the part of the phone under the category heading. */
  const reset = (intro: string, first: string, fields: () => void, close = false) => {
    stage.setAttribute("data-instant", "");
    fields();
    overview();
    on(ripple, false, "data-go"); on(savebar, false, "data-dirty"); saveState.textContent = SAVED;
    on(phone, true); on(phone, true, "data-near"); on(phone, close, "data-close"); shot(first);
    on(finger, false); on(cursor, false); place(cursor, 1120, 640);
    write(0, intro);
    void stage.offsetWidth;
    if (!skipping()) stage.removeAttribute("data-instant");
    on(fade, false);
  };
  const end = async () => { on(fade, true); await tickFor(420); };
  return { q, on, phone, cursor, finger, say, write, focus, click, type, shot, touch, choose, pick, select, openStep, save, reset, end };
}
