"use client";
/* eslint-disable @next/next/no-img-element -- Cropped captures of real menus. */

import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import { Bell, Check, Download } from "@/app/components/ui/site-icon";
import { ChevronLeft, ChevronRight } from "@/app/components/ui/site-arrow";
import { heldPosition } from "@/lib/home-story";
import { CALL_SCENE, PHOTO_SCENE, QR_SCENE, pasteScene } from "@/lib/basic-page";
import { useScene } from "./useScene";
import styles from "./basic.module.css";

/* The feature cards of the 베이직, 다이닝 and 디스플레이 pages: one shape, each page brings its own menu. */

export const Shot = ({ src, style }: { src: string; style?: CSSProperties }) => <img src={src} alt="" loading="lazy" decoding="async" style={style} />;

export function Card({ title, lines, tight, scene, children }: { title: string; lines: readonly [string, string]; tight?: boolean; scene?: ReturnType<typeof useScene>; children: ReactNode }) {
  return (
    <li ref={scene?.ref as Ref<HTMLLIElement>} className={styles.card} data-k={scene?.step.k}>
      <div className={styles.cardCopy}><h3>{title}</h3><p>{lines[0]}<br />{lines[1]}</p></div>
      <div className={styles.window} aria-hidden="true"><div className={styles.scene} data-tight={tight || undefined}>{children}</div></div>
    </li>
  );
}
/** The dimmed phone behind the part that is lifted out. */
export const Phone = ({ top, children }: { top: number; children: ReactNode }) => <div className={styles.phone} style={{ top }}><div>{children}</div></div>;
/** The lifted part of a capture, a little larger than on the phone. */
export const Crop = ({ src, height, top }: { src: string; height: number; top: number }) => <div className={styles.crop} style={{ height }}><Shot src={src} style={{ top }} /></div>;
export const Pointer = ({ hit }: { hit?: boolean }) => <svg className={styles.pointer} data-hit={hit || undefined} viewBox="0 0 24 24"><path d="M5 2l15 11.5-6.8.9L9.6 21z" /></svg>;

export type AiCardGroup = { title: string; items: readonly (readonly [string, string])[] };
/** `back` takes the place of the phone behind the panel. */
export function AiCard({ pasted, more = "", groups, back }: { pasted: string; more?: string; groups: readonly [AiCardGroup, AiCardGroup]; back?: ReactNode }) {
  const [steps] = useState(() => pasteScene(pasted));
  const scene = useScene(steps), { k, hit, typed } = scene.step;
  return (
    <Card title="AI 메뉴 정리" lines={["메뉴를 붙여 넣으면", "AI가 알아서 나눠요."]} scene={scene}>
      {back ?? <Phone top={-330}><p className={styles.memo}>{`${pasted}\n${more}`}</p></Phone>}
      <div className={`${styles.lifted} ${styles.panel} ${styles.ai}`}>
        <div data-page="before"><div className={styles.paste}>{k === "type" ? pasted.slice(0, typed) : pasted}</div><span className={styles.action} data-hit={hit}>{k === "work" ? "정리하는 중" : "AI로 정리하기"}</span></div>
        <div data-page="after">{groups.map((group, at) => [
          <p key={group.title}>{group.title}</p>,
          ...group.items.map(([name, price], index) => <span key={name} className={styles.row} style={{ "--order": at * groups[0].items.length + index } as CSSProperties}><b>{name}</b>{price}원</span>),
        ])}</div>
        <Pointer />
      </div>
    </Card>
  );
}

/** Drawn, not a working code. */
const QR_CELLS = (() => {
  const size = 21, corners = [[0, 0], [0, 14], [14, 0]];
  let seed = 7, path = "";
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    seed = (seed * 16807) % 2147483647;
    const corner = corners.find(([cy, cx]) => y >= cy - 1 && y <= cy + 7 && x >= cx - 1 && x <= cx + 7);
    const ring = corner ? Math.max(Math.abs(y - corner[0] - 3), Math.abs(x - corner[1] - 3)) : -1;
    if (corner ? ring === 3 || ring <= 1 : seed % 100 < 48) path += `M${x} ${y}h1v1h-1z`;
  }
  return path;
})();
const Qr = ({ size }: { size: number }) => <svg width={size} height={size} viewBox="0 0 21 21" shapeRendering="crispEdges"><path d={QR_CELLS} /></svg>;

export function QrCard({ menu, shot }: { menu: string; shot: string }) {
  const scene = useScene(QR_SCENE), { k, hit } = scene.step;
  return (
    <Card title="QR 받기" lines={["테이블마다 이미지로 받아", "인쇄만 하면 돼요."]} scene={scene}>
      <Phone top={-330}><Shot src={shot} /></Phone>
      <div className={`${styles.lifted} ${styles.panel} ${styles.qr}`}>
        <div data-page="before"><b>{menu}</b><p>테이블마다 QR이 만들어져 있어요.</p><span className={styles.action} data-hit={hit}>QR 관리</span></div>
        <div data-page="after">{[2, 3, 4].map(table => <span key={table} className={styles.table}><Qr size={38} /><b>테이블 {table}</b><i data-hit={(k === "listPoint" && table === 3 && hit) || undefined}><Download size={20} /></i></span>)}</div>
        <div className={styles.picture}><Qr size={126} /><b>테이블 3</b></div>
        <Pointer />
      </div>
    </Card>
  );
}

/** `tap` is the small photo inside the lifted part; the pointer goes there. */
export function PhotoCard({ list, listTop, crop, tap, picture, name }: { list: string; listTop: number; crop: { height: number; top: number }; tap: readonly [number, number]; picture: string; name: string }) {
  const scene = useScene(PHOTO_SCENE), { hit } = scene.step;
  return (
    <Card title="상품 사진" lines={["메뉴 옆에 사진을 붙이고", "누르면 크게 보여요."]} scene={scene}>
      <div className={styles.photo} style={{ "--tap-x": `${tap[0]}px`, "--tap-y": `${tap[1]}px` } as CSSProperties}>
        <Phone top={-330}><Shot src={list} style={{ top: listTop }} /></Phone>
        <div className={styles.lifted} style={{ top: -116 }}><Crop src={list} height={crop.height} top={crop.top} /><u data-hit={hit} /><Pointer /></div>
        <div className={styles.zoomed}><span><Shot src={picture} /></span><b>{name}</b></div>
      </div>
    </Card>
  );
}

export function CallCard({ shot, choices }: { shot: string; choices: readonly [string, string, string] }) {
  const scene = useScene(CALL_SCENE), { k, hit } = scene.step;
  return (
    <Card title="호출" lines={["손님이 필요한 걸 고르면", "직원에게 바로 알려요."]} scene={scene}>
      <Phone top={-440}><Shot src={shot} /></Phone>
      <div className={`${styles.lifted} ${styles.call}`} style={{ top: -136 }}>
        <p className={styles.sheetTitle}>무엇을 도와드릴까요?</p>
        {choices.map((name, index) => <span key={name} className={styles.choice} data-on={(index === 0 && k !== "ask") || undefined} data-hit={(index === 0 && hit) || undefined}>{name}<Check size={20} /></span>)}
      </div>
      <div className={`${styles.lifted} ${styles.notice}`}><i><Bell size={24} /></i><span><b>테이블 3 · {choices[0]}</b>방금 전</span></div>
    </Card>
  );
}

/** Phones that hold the section and turn the cards with the page scroll; the same words are in basic.module.css. */
const HELD = "(max-width: 767px) and (min-height: 480px) and (prefers-reduced-motion: no-preference)";
/** Share of each step the card rests before it moves on. */
const REST = .2;

/**
 * Two columns on wide screens. On phones the heading and the cards stay in place while the page scroll turns them one
 * by one, and a sideways swipe scrolls to the next one. Short phones and reduced motion keep the plain swipe row.
 */
export function FeatureCards({ count, heading, children }: { count: number; heading: ReactNode; children: ReactNode }) {
  const section = useRef<HTMLDivElement>(null), pin = useRef<HTMLDivElement>(null), list = useRef<HTMLUListElement>(null);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const root = section.current, held = pin.current, element = list.current;
    if (!root || !held || !element) return;
    const mode = window.matchMedia(HELD);
    let frame = 0, touch: { x: number; y: number } | null = null;
    const travel = () => root.getBoundingClientRect().height - held.getBoundingClientRect().height;
    const read = () => {
      frame = 0;
      if (!mode.matches) {
        const first = element.children[0].getBoundingClientRect().left, stride = element.children[1].getBoundingClientRect().left - first;
        const end = element.scrollLeft > 0 && element.scrollLeft + element.clientWidth >= element.scrollWidth - 4;
        element.style.transform = "";
        return setNow(end ? count - 1 : Math.max(0, Math.min(count - 1, Math.round((element.getBoundingClientRect().left - first) / Math.max(1, stride)))));
      }
      element.scrollLeft = 0;
      const length = travel(), passed = held.getBoundingClientRect().top - root.getBoundingClientRect().top;
      const at = heldPosition(length > 0 ? Math.max(0, Math.min(count - 1, passed / length * (count - 1))) : 0, REST, true);
      const row = element.getBoundingClientRect(), first = element.children[0].getBoundingClientRect(), second = element.children[1].getBoundingClientRect();
      const last = element.children[count - 1].getBoundingClientRect(), side = first.left - row.left;
      const most = last.right - first.left + side * 2 - row.width;
      // A share of the row's own width: the same at every --home-zoom.
      element.style.transform = `translateX(${(-Math.min(at * (second.left - first.left), most) / row.width * 100).toFixed(3)}%)`;
      setNow(Math.round(at));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(read); };
    const measure = () => { root.style.setProperty("--pin", `${held.offsetHeight}px`); schedule(); };
    const down = (event: TouchEvent) => { touch = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null; };
    const up = (event: TouchEvent) => {
      if (!touch || !mode.matches) return;
      const x = event.changedTouches[0].clientX - touch.x, y = event.changedTouches[0].clientY - touch.y, step = travel() / (count - 1);
      touch = null;
      if (Math.abs(x) < 40 || Math.abs(x) < Math.abs(y) * 1.5) return;
      const passed = held.getBoundingClientRect().top - root.getBoundingClientRect().top, to = Math.round(passed / step) - Math.sign(x);
      if (to >= 0 && to < count) window.scrollBy({ top: to * step - passed, behavior: "smooth" });
    };
    const size = new ResizeObserver(measure);
    size.observe(held);
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    element.addEventListener("scroll", schedule, { passive: true });
    element.addEventListener("touchstart", down, { passive: true });
    element.addEventListener("touchend", up, { passive: true });
    mode.addEventListener("change", schedule);
    // Lazy loading waits for each card to be swiped in; fetch them together once the row is near.
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      for (const image of element.querySelectorAll("img")) image.loading = "eager";
      near.disconnect();
    }, { rootMargin: "600px 0px" });
    near.observe(element);
    return () => {
      cancelAnimationFrame(frame); size.disconnect(); near.disconnect();
      window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule);
      element.removeEventListener("scroll", schedule); element.removeEventListener("touchstart", down); element.removeEventListener("touchend", up);
      mode.removeEventListener("change", schedule);
    };
  }, [count]);
  const go = (to: number) => {
    const element = list.current;
    if (!element) return;
    const stride = (element.children[1] as HTMLElement).offsetLeft - (element.children[0] as HTMLElement).offsetLeft;
    element.scrollTo({ left: stride * to, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };
  return (
    <div ref={section} className={styles.turn} style={{ "--count": count } as CSSProperties}>
      <div ref={pin} className={styles.turnPin}>
        {heading}
        <ul ref={list} className={styles.cards}>
          {children}
        </ul>
        <div className={styles.pager}>
          <button type="button" aria-label="이전 기능" disabled={now === 0} onClick={() => go(now - 1)}><ChevronLeft size={20} aria-hidden="true" /></button>
          <span><b>{now + 1}</b> / {count}</span>
          <button type="button" aria-label="다음 기능" disabled={now === count - 1} onClick={() => go(now + 1)}><ChevronRight size={20} aria-hidden="true" /></button>
        </div>
      </div>
    </div>
  );
}
