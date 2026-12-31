"use client";

import type { ReactNode, Ref } from "react";
import { FILTER_NAMES, FILTER_SCENE, FIXED_SCENE, MINE_SCENE, SPLIT_SCENE } from "@/lib/operations-page";
import { FeatureCards } from "../basic/FeatureCards";
import { useScene } from "../basic/useScene";
import { Cook, Flag, Tick } from "./parts";
import styles from "./operations.module.css";

function KitchenCard({ title, lines, wide, cardRef, children }: { title: string; lines: readonly string[]; wide?: boolean; cardRef: Ref<HTMLElement>; children: ReactNode }) {
  return (
    <li ref={cardRef as Ref<HTMLLIElement>} className={styles.card} data-wide={wide || undefined}>
      <div className={styles.cardCopy}><h3>{title}</h3><p>{lines.map((line, index) => <span key={line}>{index ? <br /> : null}{line}</span>)}</p></div>
      <div className={styles.window} aria-hidden="true"><div className={styles.scene}>{children}</div></div>
    </li>
  );
}
const Head = ({ number, table, children }: { number?: string; table?: string; children?: ReactNode }) => <div className={styles.head}>{number}{table ? <span>{table}</span> : null}{children}</div>;

function FixedCard() {
  const { ref, step } = useScene(FIXED_SCENE), at = step.typed!;
  return (
    <KitchenCard title="고정 조리 담당" lines={["스테이크는 준호, 파스타는 서연.", "한 번 정해 두면", "주문마다 이름이 저절로 붙어요."]} wide cardRef={ref}>
      <div className={styles.sheet} data-place="left"><Head>고정 담당</Head>{([["스테이크", "이"], ["파스타", "박"], ["전채", "김"]] as const).map(([name, cook], index) => <p key={name} className={styles.line}>{name}<Cook name={cook} on={at > index} /></p>)}</div>
      <div className={styles.sheet} data-place="right" data-away={at < 4 || undefined}><Head number="#1064" table="테이블1"><small>방금</small></Head>{([[2, "한우 안심 스테이크", "이"], [1, "트러플 크림 파스타", "박"], [1, "관자 구이", "김"]] as const).map(([count, name, cook], index) => <p key={name} className={styles.line}><b>{count}×</b>{name}<Cook name={cook} on={at > index + 4} /></p>)}</div>
    </KitchenCard>
  );
}
function SplitCard() {
  const { ref, step } = useScene(SPLIT_SCENE), at = step.typed!, split = at > 0;
  return (
    <KitchenCard title="나눠서 맡기기" lines={["많이 들어온 메뉴는", "여러 명이 나눠 만들어요."]} cardRef={ref}>
      <div className={styles.sheet} data-place="one"><Head number="#1065" table="테이블8" />
        <p className={styles.line} data-hidden={split || undefined} data-hit={step.hit}><b>6×</b>한우 안심 스테이크<Cook name="이" /><Flag /></p>
        <p className={styles.line} data-hidden={!split || undefined}><b>3×</b>한우 안심 스테이크<em>A</em><Cook name="이" /><Flag on={at > 1} /></p>
        <p className={styles.line} data-hidden={!split || undefined}><b>3×</b>한우 안심 스테이크<em>B</em><Cook name="박" /><Flag on={at > 3} /></p>
        <p className={styles.line}><b>1×</b>관자 구이<Cook name="박" /><Flag on={at > 2} /></p>
      </div>
    </KitchenCard>
  );
}
function MineCard() {
  const { ref, step } = useScene(MINE_SCENE), at = step.typed!, mine = at > 0;
  return (
    <KitchenCard title="내 것만 보기" lines={["내가 만들 메뉴만 보고", "다 되면 하나씩 표시해요."]} cardRef={ref}>
      <span className={styles.toggle} data-on={mine || undefined} data-hit={step.hit}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /></svg>내 것만</span>
      <div className={styles.sheet} data-place="under"><Head number="#1064" table="테이블1" />
        <p className={styles.line}><b>2×</b>한우 안심 스테이크<Cook name="이" /><Flag on={at > 1} /></p>
        <p className={styles.line} data-hidden={mine || undefined}><b>1×</b>트러플 크림 파스타<Cook name="박" /><Flag /></p>
        <p className={styles.line}><b>1×</b>양갈비 구이<Cook name="이" /><Flag on={at > 2} /></p>
        <p className={styles.folded} data-on={mine || undefined}>다른 담당 1줄은 접혀 있어요</p>
      </div>
    </KitchenCard>
  );
}
function FilterCard() {
  const { ref, step } = useScene(FILTER_SCENE), only = step.typed!, shown = (kind: number) => only < 0 || kind === only;
  return (
    <KitchenCard title="메뉴 필터" lines={["원하는 카테고리를 골라서", "필요한 메뉴만 봐요."]} wide cardRef={ref}>
      <div className={styles.sheet} data-place="left"><Head>메뉴 필터</Head>{FILTER_NAMES.map((name, kind) => <p key={name} className={styles.line}>{name}<i className={styles.check} data-on={shown(kind) || undefined}><Tick size={16} /></i></p>)}</div>
      <div className={styles.sheet} data-place="right"><Head>주방 화면</Head>{([[0, 2, "한우 안심 스테이크"], [1, 1, "관자 구이"], [0, 1, "양갈비 구이"], [2, 1, "티라미수"]] as const).map(([kind, count, name]) => <p key={name} className={styles.line} data-hidden={!shown(kind) || undefined}><b>{count}×</b>{name}</p>)}</div>
    </KitchenCard>
  );
}

export default function KitchenCards({ heading }: { heading: ReactNode }) {
  return <div className={styles.kitchen}><FeatureCards count={4} heading={heading}><FixedCard /><SplitCard /><MineCard /><FilterCard /></FeatureCards></div>;
}
