"use client";

import { useCallback, useRef, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { heldPosition } from "@/lib/home-story";
import { HOME_OPERATIONS_ID } from "@/lib/service-home-navigation";
import { scrollToStep, usePinned } from "./usePinned";
import styles from "./home.module.css";

const wait = (seconds: number) => ({ "--wait": `${seconds}s` }) as CSSProperties;
/** Shows the first child, then the second once the order has reached this step. */
const Swap = ({ after, children, className = "" }: { after: number; children: [ReactNode, ReactNode]; className?: string }) => <span className={`${styles.swap} ${className}`} style={wait(after)}><span>{children[0]}</span><span>{children[1]}</span></span>;
const Dot = ({ tone, children }: { tone: "new" | "going" | "off"; children: ReactNode }) => <span className={styles.dotLabel} data-tone={tone}>{children}</span>;
const Tick = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>;
const Action = ({ tone = "done", tick = false, children }: { tone?: "key" | "done" | "off"; tick?: boolean; children: ReactNode }) => <b className={styles.opsAction} data-tone={tone}>{tick ? <Tick /> : null}{children}</b>;
const Flag = ({ on = false }: { on?: boolean }) => <i className={styles.flag} data-on={on}><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M3 1h1.5v1H13l-1.6 3.5L13 9H4.5v6H3z" /></svg></i>;
const Person = ({ color, children }: { color: string; children: ReactNode }) => <i className={styles.person} style={{ background: color }}>{children}</i>;

const STEPS: readonly { name: string; line: string; card: ReactNode }[] = [
  { name: "주문", line: "손님이 고르면 카운터에 바로 떠요.", card: <div className={styles.opsCard} data-new="">
    <div className={styles.opsRow}><b className={styles.opsName}>테이블 3</b><small>방금</small></div>
    <div className={styles.opsStates}><Swap after={.9}><Dot tone="new">접수 전</Dot><Dot tone="going">조리 전</Dot></Swap><Dot tone="off">미결제</Dot></div>
    <div className={styles.opsLines}><p><b>2 ×</b>리얼 맛차 크림 라떼</p><p><b>1 ×</b>클래식 버터 스콘</p></div>
    <div className={styles.opsRow}><small>#1063</small><b className={styles.opsAmount}>13,800원</b></div>
    <Swap after={.7} className={styles.opsFoot}><Action tone="key">접수하기</Action><Action tick>접수했어요</Action></Swap>
  </div> },
  { name: "주방", line: "만들 메뉴가 주방에 바로 떠요.", card: <div className={styles.opsCard}>
    <div className={styles.opsRow}><b className={styles.opsName}>#1063</b><span className={styles.tableChip}>테이블 3</span></div>
    <div className={styles.opsLines} data-kitchen="">
      <p><b>2×</b><span>리얼 맛차 크림 라떼</span><Person color="#8a5a2b">이</Person><Swap after={.5}><Flag /><Flag on /></Swap></p>
      <p><b>1×</b><span>클래식 버터 스콘</span><Person color="#a21caf">박</Person><Swap after={.95}><Flag /><Flag on /></Swap></p>
    </div>
    <Swap after={1.4} className={styles.opsFoot}><Action tone="off">조리 완료</Action><Action tick>조리 완료</Action></Swap>
  </div> },
  { name: "호출", line: "누가 부르는지, 누가 가는지 보여요.", card: <div className={styles.opsCard} data-call="">
    <div className={styles.opsRow}><b className={styles.opsName}>테이블 3</b><small data-now="">방금</small></div>
    <p className={styles.opsRequest}>빨대 하나만 더 주세요</p>
    <Swap after={.8}><Dot tone="new">기다리는 중</Dot><Dot tone="going">수민님이 확인 중<Person color="#1f6fe5">수</Person></Dot></Swap>
    <Swap after={.8} className={styles.opsFoot}><Action>확인하러</Action><Action tick>처리 완료</Action></Swap>
  </div> },
  { name: "알림", line: "대기판에 띄우고, 알림톡도 보내줘요.", card: <>
    <div className={styles.opsCard} data-board=""><b className={styles.opsAmount}>픽업해 주세요</b><div className={styles.pickup}><b>1063</b><em>방금 나왔어요</em></div></div>
    <div className={`${styles.opsCard} ${styles.message}`}><div className={styles.opsRow}><b>알림톡</b><small>방금</small></div><strong>메뉴가 준비됐어요</strong><small>주문번호 1063 · 카운터에서 받아 가세요</small></div>
  </> },
  { name: "마감", line: "오늘 얼마 팔았는지 저절로 정리돼요.", card: <div className={styles.opsCard}>
    <small>오늘 결제 완료</small><div className={styles.opsTotal}>715,800원</div>
    <div className={styles.opsFacts}><span>받은 주문<b>31건</b></span><span>카드<b>24건</b></span><span>현금<b>7건</b></span></div>
    <div className={styles.best}><b>많이 팔린 메뉴</b>{([["리얼 맛차 크림 라떼", 50], ["아메리카노", 41], ["클래식 버터 스콘", 30]] as const).map(([name, count], index) => <p key={name} style={{ "--share": `${count * 2}%` } as CSSProperties}><b>{index + 1}</b>{name}<span>{count}개</span><i /></p>)}</div>
  </div> },
];
/** The fixed stage is drawn 900px tall on PC and 574px on phones; shorter windows shrink it whole. */
const STAGE = { wide: 900, phone: 574, phoneTop: 270 };

/** One order (#1063) rides from the counter to closing time as the page scrolls. */
export default function HomeOpsFlow() {
  const section = useRef<HTMLElement>(null);
  const move = useCallback((position: number, pin: HTMLElement) => {
    const root = section.current;
    if (!root) return;
    const now = Math.round(position), phone = window.innerWidth < 768;
    root.style.setProperty("--at", heldPosition(position, .2, true).toFixed(4));
    const height = pin.clientHeight;
    root.style.setProperty("--fit", Math.min(1, phone ? (height - STAGE.phoneTop) / STAGE.phone : height / STAGE.wide).toFixed(3));
    if (root.dataset.step === String(now)) return;
    root.dataset.step = String(now);
    root.querySelectorAll<HTMLElement>("[data-ops-step]").forEach((element, index) => {
      element.dataset.reached = String(index <= now);
      element.dataset.now = String(index === now);
      element.querySelector("button")?.setAttribute("aria-current", index === now ? "step" : "false");
    });
  }, []);
  usePinned(section, STEPS.length, move);
  return (
    <section ref={section} id={HOME_OPERATIONS_ID} className={styles.ops} aria-labelledby="home-operations-title" data-step="0" data-service-stack data-service-anchor data-home-section="operations">
      <div className={styles.pin}>
        <div className={styles.opsStage}>
          <div className={`${styles.column} ${styles.opsHead}`}>
            <h2 id="home-operations-title" className={styles.title}>주문부터 마감까지,<br />한곳에서</h2>
            <Link href="/pricing" className={styles.darkButton}>이용 범위 보기</Link>
          </div>
          <div className={styles.rail}>
            <div className={styles.track}>
              <i className={styles.line} /><i className={styles.line} data-go="" />
              {STEPS.map((step, index) => <div key={step.name} className={styles.opsStep} style={{ "--index": index } as CSSProperties} data-ops-step data-reached={index === 0} data-now={index === 0}>
                <div className={styles.opsCopy}><h3><button type="button" onClick={() => section.current && scrollToStep(section.current, index, STEPS.length)}>{step.name}</button></h3><p>{step.line}</p></div>
                <i className={styles.node} /><i className={styles.hanger} />{step.card}
              </div>)}
            </div>
            <b className={styles.ticket}><span>#1063</span><span>오늘 주문 31건</span></b>
          </div>
        </div>
      </div>
    </section>
  );
}
