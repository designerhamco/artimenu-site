import type { ReactNode } from "react";
import type { SceneClock } from "./AmScenePlayer";
import { SceneCaption, sceneCaption } from "./SceneCaption";
import "./editor-scene.css";

/**
 * 이용가이드 편집기 장면의 공통 틀 (2027-01-02): 왼쪽 구조 목록 · 오른쪽 편집 칸 · 저장 막대, 손님 휴대폰, 마우스와 손가락.
 * 장면마다 오른쪽 칸(children)과 휴대폰 사진, 순서만 정한다.
 */
/** The editor is laid out 768px wide and enlarged, so its words stay readable in the small player. */
const WIDE = 1440 / 768;
const SAVED = "모든 변경사항이 저장됨";

export type EditorTreeRow = { name: string; price?: string; count?: number; es?: string };

const Grip = () => <span className="am-es-grip" aria-hidden="true"><i /><i /><i /></span>;

export function EditorStage({ tree, kicker, title, shots, caption, children }: {
  /** Rows with `count` are categories, rows with `price` menus. */
  tree: readonly EditorTreeRow[];
  kicker: string;
  title: string;
  /** Customer phone pictures in public/guides/editor, without .jpg. */
  shots: readonly string[];
  caption: string;
  children: ReactNode;
}) {
  return (
    <>
      <div className="am-es-world" data-es="world" inert>
        <div className="am-es-grid">
          <div className="am-es-tree">
            <div className="am-tree-heading"><strong>메뉴판 구성</strong></div>
            <div className="am-es-tools"><span className="am-btn am-btn-sm">+ 카테고리</span><span className="am-btn am-btn-sm">+ 메뉴</span></div>
            {tree.map(row => row.count == null ? (
              <div key={row.name} className="am-tree-row am-tree-item am-es-item" data-es={row.es}><Grip /><span className="am-es-grow">{row.name}</span><span className="am-tree-price">{row.price}</span></div>
            ) : (
              <div key={row.name} className="am-tree-row am-tree-cat" data-es={row.es}><Grip /><span>{row.name}</span><span className="am-tree-count">{row.count}</span></div>
            ))}
          </div>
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
      <div className="am-es-phone" data-es="phone">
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
  /** Types into a field the scene itself fills (not a controlled one). */
  const type = async (el: HTMLInputElement, words: readonly string[], pace: number) => {
    on(el, true, "data-es-typing");
    for (const word of words) { el.value = word; await wait(pace); }
    on(el, false, "data-es-typing");
  };
  const shot = (name: string) => shots.forEach(item => on(q(`shot-${item}`), item === name));
  /** Taps a point of the 390 × 780 phone capture. */
  const touch = async ([x, y]: readonly [number, number], ms = 650) => {
    const r = q("screen").getBoundingClientRect(), s = stage.getBoundingClientRect(), k = scale();
    on(finger, true);
    place(finger, (r.left - s.left + (r.width * x) / 390) / k, (r.top - s.top + (r.height * y) / 780) / k);
    await wait(ms); await press(finger);
  };
  const select = (name: string) => {
    stage.querySelectorAll(".am-es-tree [data-active]").forEach(el => on(el, false, "data-active"));
    q(name).setAttribute("data-active", "true");
  };
  const save = async () => {
    on(savebar, true, "data-dirty"); saveState.textContent = "저장하지 않은 변경 1개";
    await focus(savebar, WIDE, 700, 620);
    await click(q("save"));
    saveState.textContent = "저장 중…"; await wait(450);
    on(savebar, false, "data-dirty"); saveState.textContent = SAVED; await wait(600);
  };
  /** Back to the first frame: the customer's phone close up with `first`, and the opening caption. `fields` resets the pane,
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
  return { q, on, phone, cursor, finger, say, write, focus, click, type, shot, touch, select, save, reset, end };
}
