"use client";
/* eslint-disable @next/next/no-img-element -- Cropped captures of real menus. */

import { useState, type ReactNode, type Ref } from "react";
import { ORDER_SCENE, won } from "@/lib/basic-page";
import { courseTotal, DINING_ASSETS, DINING_COURSE, DINING_COVERS, DINING_PRICE_SETS } from "@/lib/dining-page";
import shared from "../basic/basic.module.css";
import { useOnScreen, useScene } from "../basic/useScene";
import styles from "./dining.module.css";

/** What only this menu has: one wide card each, copy on the left and the menu itself on the right. 디스플레이 uses it too. */
export function Strength({ title, lines, art, children }: { title: string; lines: readonly [string, string]; art?: Ref<HTMLDivElement>; children: ReactNode }) {
  return (
    <li className={styles.strength}>
      <div className={styles.copy}><h3>{title}</h3><p>{lines[0]}<br />{lines[1]}</p></div>
      <div ref={art} className={styles.art} aria-hidden="true">{children}</div>
    </li>
  );
}
/** Goes round `count` pictures, starting at `first`, which is also the still one. */
export function useTurns(count: number, ms: number, first = 0) {
  const [now, setNow] = useState(first);
  const ref = useOnScreen<HTMLDivElement>(() => {
    const timer = window.setInterval(() => setNow(current => (current + 1) % count), ms);
    return () => window.clearInterval(timer);
  });
  return { now, ref };
}

function Course() {
  const scene = useScene(ORDER_SCENE), { k, hit, typed } = scene.step, picked = Number(k);
  return (
    <Strength title="코스" lines={["여러 요리를 하나로 묶고", "가격은 한 번만 적어요."]} art={scene.ref as Ref<HTMLDivElement>}>
      <div className={`${styles.paper} ${styles.course}`}><img src={`${DINING_ASSETS}phone-1.webp`} alt="" loading="lazy" decoding="async" /></div>
      <div className={`${styles.paper} ${styles.order}`}>
        <p className={shared.sheetTitle}>{DINING_COURSE.name}<small>{won(DINING_COURSE.price)}원</small></p>
        {DINING_COURSE.options.map(([name, , value], index) => <span key={name} className={shared.choice} data-filled data-on={index < picked || undefined} data-hit={(hit && !typed && index === picked - 1) || undefined}>{name}<em>{value}</em></span>)}
        <span className={shared.action} data-hit={(hit && typed) || undefined}>{won(courseTotal(picked))}원 · 담기</span>
      </div>
    </Strength>
  );
}

function Prices() {
  const { now, ref } = useTurns(DINING_PRICE_SETS.length, 3000);
  return (
    <Strength title="옵션별 가격" lines={["한 메뉴에 여러 가격을", "나란히 보여줘요."]} art={ref}>
      {DINING_PRICE_SETS.map((set, index) => (
        <div key={set.title} className={`${styles.paper} ${styles.prices}`} data-on={index === now || undefined}>
          <p><b>{set.title}</b>{set.options.map(option => <i key={option}>{option}</i>)}</p>
          {set.rows.map(([name, values]) => <div key={name}><b>{name}</b><u /><span>{values.map((value, at) => <span key={value}><em>{set.options[at]}</em>{value}원</span>)}</span></div>)}
        </div>
      ))}
    </Strength>
  );
}

function Cover() {
  const { now, ref } = useTurns(DINING_COVERS.length, 2800, 2), strength = DINING_COVERS[now][1];
  return (
    <Strength title="커버 페이지" lines={["메뉴를 펼치기 전에", "가게 분위기부터 전해요."]} art={ref}>
      <div className={styles.tablet}>{DINING_COVERS.map(([color], index) => <img key={color} src={`${DINING_ASSETS}cover-${index}.webp`} alt="" loading="lazy" decoding="async" data-on={index === now || undefined} />)}</div>
      <div className={`${styles.paper} ${styles.controls}`}>
        <p>배경색</p>
        <div className={styles.colors}>{DINING_COVERS.map(([color], index) => <i key={color} data-on={index === now || undefined} style={{ background: color }} />)}</div>
        <p>진하기<span>{strength}%</span></p>
        <div className={styles.range}><i style={{ width: `${strength}%` }} /></div>
      </div>
    </Strength>
  );
}

export default function DiningStrengths() {
  return <ul className={styles.strengths}><Course /><Prices /><Cover /></ul>;
}
