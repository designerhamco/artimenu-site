"use client";
/* eslint-disable @next/next/no-img-element -- Cropped captures of real menus. */

import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import { Bell, Check, Download } from "@/app/components/ui/site-icon";
import { ChevronLeft, ChevronRight } from "@/app/components/ui/site-arrow";
import { BASIC_ASSETS, BASIC_ORDER, BASIC_PASTED, BASIC_SCENES, orderTotal, won } from "@/lib/basic-page";
import { HOME_ASSETS } from "@/lib/home-story";
import { useScene } from "./useScene";
import styles from "./basic.module.css";

const basic = (name: string) => `${BASIC_ASSETS}${name}.webp`;
const home = (name: string) => `${HOME_ASSETS}${name}.webp`;
const Shot = ({ src, style }: { src: string; style?: CSSProperties }) => <img src={src} alt="" loading="lazy" decoding="async" style={style} />;

function Card({ title, lines, tight, scene, children }: { title: string; lines: readonly [string, string]; tight?: boolean; scene?: ReturnType<typeof useScene>; children: ReactNode }) {
  return (
    <li ref={scene?.ref as Ref<HTMLLIElement>} className={styles.card} data-k={scene?.step.k}>
      <div className={styles.cardCopy}><h3>{title}</h3><p>{lines[0]}<br />{lines[1]}</p></div>
      <div className={styles.window} aria-hidden="true"><div className={styles.scene} data-tight={tight || undefined}>{children}</div></div>
    </li>
  );
}
/** The dimmed phone behind the part that is lifted out. */
const Phone = ({ top, children }: { top: number; children: ReactNode }) => <div className={styles.phone} style={{ top }}><div>{children}</div></div>;
/** The lifted part of a capture, a little larger than on the phone. */
const Crop = ({ src, height, top }: { src: string; height: number; top: number }) => <div className={styles.crop} style={{ height }}><Shot src={src} style={{ top }} /></div>;
const Pointer = ({ hit }: { hit?: boolean }) => <svg className={styles.pointer} data-hit={hit || undefined} viewBox="0 0 24 24"><path d="M5 2l15 11.5-6.8.9L9.6 21z" /></svg>;

function AiCard() {
  const scene = useScene(BASIC_SCENES.ai), { k, hit, typed } = scene.step;
  const row = (name: string, price: string, order: number) => <span className={styles.row} style={{ "--order": order } as CSSProperties}><b>{name}</b>{price}원</span>;
  return (
    <Card title="AI 메뉴 정리" lines={["메뉴를 붙여 넣으면", "AI가 알아서 나눠요."]} scene={scene}>
      <Phone top={-330}><p className={styles.memo}>{BASIC_PASTED}{"\n레몬에이드 5,500원\n크루아상 4,200원\n소금빵 3,500원\n초코 쿠키 3,000원\n자몽티 5,800원"}</p></Phone>
      <div className={`${styles.lifted} ${styles.panel} ${styles.ai}`}>
        <div data-page="before"><div className={styles.paste}>{k === "type" ? BASIC_PASTED.slice(0, typed) : BASIC_PASTED}</div><span className={styles.action} data-hit={hit}>{k === "work" ? "정리하는 중" : "AI로 정리하기"}</span></div>
        <div data-page="after"><p>커피</p>{row("아메리카노", "4,500", 0)}{row("카페라떼", "5,000", 1)}<p>디저트</p>{row("바스크 치즈케이크", "6,500", 2)}{row("티라미수", "7,000", 3)}</div>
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

function QrCard() {
  const scene = useScene(BASIC_SCENES.qr), { k, hit } = scene.step;
  return (
    <Card title="QR 받기" lines={["테이블마다 이미지로 받아", "인쇄만 하면 돼요."]} scene={scene}>
      <Phone top={-330}><Shot src={basic("look-matcha")} /></Phone>
      <div className={`${styles.lifted} ${styles.panel} ${styles.qr}`}>
        <div data-page="before"><b>리얼 맛차</b><p>테이블마다 QR이 만들어져 있어요.</p><span className={styles.action} data-hit={hit}>QR 관리</span></div>
        <div data-page="after">{[2, 3, 4].map(table => <span key={table} className={styles.table}><Qr size={38} /><b>테이블 {table}</b><i data-hit={(k === "listPoint" && table === 3 && hit) || undefined}><Download size={20} /></i></span>)}</div>
        <div className={styles.picture}><Qr size={126} /><b>테이블 3</b></div>
        <Pointer />
      </div>
    </Card>
  );
}

function PhotoCard() {
  const scene = useScene(BASIC_SCENES.photo), { hit } = scene.step;
  return (
    <Card title="상품 사진" lines={["메뉴 옆에 사진을 붙이고", "누르면 크게 보여요."]} scene={scene}>
      <div className={styles.photo}>
        <Phone top={-330}><Shot src={basic("list-loop")} style={{ top: -10 }} /></Phone>
        <div className={styles.lifted} style={{ top: -116 }}><Crop src={basic("list-loop")} height={186} top={-302} /><u data-hit={hit} /><Pointer /></div>
        <div className={styles.zoomed}><span><Shot src={basic("bagel")} /></span><b>에그 햄치즈 베이글</b></div>
      </div>
    </Card>
  );
}

function CallCard() {
  const scene = useScene(BASIC_SCENES.call), { k, hit } = scene.step;
  return (
    <Card title="호출" lines={["손님이 필요한 걸 고르면", "직원에게 바로 알려요."]} scene={scene}>
      <Phone top={-440}><Shot src={basic("phone-call")} /></Phone>
      <div className={`${styles.lifted} ${styles.call}`} style={{ top: -136 }}>
        <p className={styles.sheetTitle}>무엇을 도와드릴까요?</p>
        {["물 요청", "식기 요청", "계산 요청"].map((name, index) => <span key={name} className={styles.choice} data-on={(index === 0 && k !== "ask") || undefined} data-hit={(index === 0 && hit) || undefined}>{name}<Check size={20} /></span>)}
      </div>
      <div className={`${styles.lifted} ${styles.notice}`}><i><Bell size={24} /></i><span><b>테이블 3 · 물 요청</b>방금 전</span></div>
    </Card>
  );
}

function OrderCard() {
  const scene = useScene(BASIC_SCENES.order), { k, hit, typed } = scene.step, picked = Number(k);
  return (
    <Card title="주문" lines={["앉은 자리에서", "옵션까지 골라 주문해요."]} scene={scene}>
      <Phone top={-440}><Shot src={basic("phone-order")} /></Phone>
      <div className={styles.lifted} style={{ top: -128 }}>
        <p className={styles.sheetTitle}>{BASIC_ORDER.name}<small>{won(BASIC_ORDER.price)}원</small></p>
        {BASIC_ORDER.options.map(([name, price], index) => <span key={name} className={styles.choice} data-filled data-on={index < picked || undefined} data-hit={(hit && !typed && index === picked - 1) || undefined}>{name}<em>+{won(price)}원</em></span>)}
        <span className={styles.action} data-hit={(hit && typed) || undefined}>{won(orderTotal(picked))}원 · 장바구니 담기</span>
      </div>
    </Card>
  );
}

const CARDS = 8;

export default function BasicFeatures() {
  const list = useRef<HTMLUListElement>(null);
  const [now, setNow] = useState(0);
  const step = (element: HTMLElement) => (element.children[1] as HTMLElement).offsetLeft - (element.children[0] as HTMLElement).offsetLeft;
  useEffect(() => {
    const element = list.current;
    if (!element) return;
    const read = () => setNow(element.scrollLeft + element.clientWidth >= element.scrollWidth - 4 && element.scrollLeft > 0 ? CARDS - 1 : Math.min(CARDS - 1, Math.round(element.scrollLeft / Math.max(1, step(element)))));
    element.addEventListener("scroll", read, { passive: true });
    // Lazy loading waits for each card to be swiped in; fetch them together once the row is near.
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      for (const image of element.querySelectorAll("img")) image.loading = "eager";
      near.disconnect();
    }, { rootMargin: "600px 0px" });
    near.observe(element);
    return () => { element.removeEventListener("scroll", read); near.disconnect(); };
  }, []);
  const go = (to: number) => {
    const element = list.current;
    if (element) element.scrollTo({ left: step(element) * to, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };
  return (
    <>
      <ul ref={list} className={styles.cards}>
        <AiCard />
        <QrCard />
        <Card title="대표 영역" lines={["오늘 팔고 싶은 메뉴를", "맨 앞에 크게 보여줘요."]} tight>
          <Phone top={-320}><Shot src={basic("look-matcha")} /></Phone>
          <div className={`${styles.lifted} ${styles.slides}`}>{[1, 2, 3].map(n => <Shot key={n} src={home(`cover-${n}`)} />)}</div>
        </Card>
        <PhotoCard />
        <Card title="가격과 할인" lines={["할인은 남은 시간까지", "HOT과 ICE는 나란히 보여요."]}>
          <Phone top={-336}><Shot src={home("phone-sale")} /></Phone>
          <div className={styles.lifted} style={{ top: -138, paddingBlock: 16 }}><Crop src={home("phone-sale")} height={106} top={-436} /></div>
          <div className={styles.lifted} style={{ top: 18, paddingBlock: 16 }}><Crop src={basic("options-matcha")} height={112} top={-3} /></div>
        </Card>
        <Card title="광고와 위젯" lines={["새 소식을 팝업으로 띄우고", "메뉴 사이에도 넣어요."]}>
          <Phone top={-494}><Shot src={home("phone-widget")} /></Phone>
          <div className={`${styles.lifted} ${styles.advert}`}><Shot src={home("ad")} /></div>
          <div className={`${styles.lifted} ${styles.widget}`}><div className={styles.crop}><Shot src={home("phone-widget")} /></div><b>텀블러 할인</b><p>가져오시면 500원 할인해 드려요.</p></div>
        </Card>
        <CallCard />
        <OrderCard />
      </ul>
      <div className={styles.pager}>
        <button type="button" aria-label="이전 기능" disabled={now === 0} onClick={() => go(now - 1)}><ChevronLeft size={20} aria-hidden="true" /></button>
        <span aria-live="polite"><b>{now + 1}</b> / {CARDS}</span>
        <button type="button" aria-label="다음 기능" disabled={now === CARDS - 1} onClick={() => go(now + 1)}><ChevronRight size={20} aria-hidden="true" /></button>
      </div>
    </>
  );
}
