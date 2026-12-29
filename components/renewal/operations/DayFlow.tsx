"use client";

import { useCallback, useRef, type CSSProperties, type ReactNode, type Ref } from "react";
import { heldPosition } from "@/lib/home-story";
import { DAY_STEPS, dayClock, SOUND_NAMES, SOUND_SCENE, TABLE_SCENE } from "@/lib/operations-page";
import { useScene } from "../basic/useScene";
import { prefersStill, scrollToStep, usePinned } from "../home/usePinned";
import CardReader from "./CardReader";
import { Tick } from "./parts";
import styles from "./operations.module.css";

/** The second child takes over a moment after its step comes to the middle (operations.module.css). */
const Swap = ({ children }: { children: [ReactNode, ReactNode] }) => <span className={styles.swap}><span>{children[0]}</span><span>{children[1]}</span></span>;
const Dot = ({ tone, children }: { tone: "new" | "going" | "off"; children: ReactNode }) => <span className={styles.dot} data-tone={tone}>{children}</span>;
const Done = ({ children }: { children: ReactNode }) => <span className={styles.action}><Tick />{children}</span>;

const TABLES: readonly (readonly [string, number])[] = [["테이블1", 0], ["테이블2", 1], ["테이블3", 2], ["테이블4", 3], ["테이블6", 6]];
const cell = (index: number): CSSProperties => ({ left: index % 3 * 121, top: Math.floor(index / 3) * 76 });
function Tables() {
  const { ref, step } = useScene(TABLE_SCENE);
  return <>
    <div className={styles.rooms}><b>1층 홀</b><span>테라스</span><span>+ 룸</span></div>
    <div ref={ref as Ref<HTMLDivElement>} className={styles.floor}>
      {Array.from({ length: 9 }, (_, index) => <i key={index} style={cell(index)} />)}
      {TABLES.map(([name, at]) => <b key={name} style={cell(at)}>{name}<small>주문 · 호출</small></b>)}
      <b data-moving data-lifted={step.hit} style={cell(step.typed!)}>테이블5<small>주문 · 호출</small></b>
    </div>
  </>;
}
function Settings() {
  const { ref, step } = useScene(SOUND_SCENE);
  return <>
    <b className={styles.label}>새 주문 소리</b>
    <div ref={ref as Ref<HTMLDivElement>} className={styles.sounds}>{SOUND_NAMES.map((name, index) => <p key={name} data-on={index === step.typed || undefined}>{name}<em>{Array.from({ length: 7 }, (_, bar) => <i key={bar} />)}</em></p>)}</div>
    <p className={styles.setting} data-first="">주방 주문서 자동 인쇄<s /></p><p className={styles.setting}>안 받은 주문 다시 알리기<s /></p>
  </>;
}

/** One order (#1063, 58,000원) of one restaurant, from the table to the day's sales. */
const CARDS: readonly ReactNode[] = [
  <Tables key="tables" />,
  <Settings key="settings" />,
  <div key="order">
    <div className={styles.row}><b>테이블1</b><small>방금</small></div>
    <div className={styles.states}><Swap><Dot tone="new">접수 전</Dot><Dot tone="going">조리 전</Dot></Swap><Dot tone="off">미결제</Dot></div>
    <div className={styles.lines}><p><b>2×</b>봉골레 파스타</p><p><b>1×</b>마르게리타 피자</p></div>
    <div className={styles.row}><span className={styles.quiet}>#1063</span><b data-size="price">58,000원</b></div>
    <Swap><span className={styles.action} data-tone="key" data-press="">접수하기</span><Done>접수했어요</Done></Swap>
    <div className={styles.late}><b>테이블5</b><span>16분 늦음</span></div>
  </div>,
  <div key="call">
    <div className={styles.row}><b>테이블1</b><small>방금</small></div>
    <p className={styles.request}>물 요청</p>
    <Swap><Dot tone="new">기다리는 중</Dot><Dot tone="going">수민님이 확인 중 <i className={styles.waiter}>수</i></Dot></Swap>
    <Swap><span className={styles.action} data-press="">확인하러</span><Done>처리 완료</Done></Swap>
  </div>,
  <div key="ready">
    <div className={styles.board}>픽업해 주세요<div><b>1063</b><em>방금 나왔어요</em></div></div>
    <div className={styles.message}><i>알림톡 도착</i><div><b>메뉴가 준비됐어요</b>주문번호 1063</div></div>
  </div>,
  <div key="pay">
    <div className={styles.row}><span className={styles.label}>결제할 금액</span><b data-size="amount">58,000원</b></div>
    <Swap><span className={styles.action} data-tone="key">카드를 꽂아 주세요</span><Done>결제 완료</Done></Swap>
    <CardReader />
  </div>,
  <div key="sales">
    <span className={styles.quiet}>오늘 결제 완료</span>
    <b className={styles.total}>1,842,000원</b>
    {([["봉골레 파스타", 32], ["마르게리타 피자", 24], ["버섯 리조또", 16]] as const).map(([name, count], index) => <div key={name} className={styles.best}><p><b>{index + 1}</b>{name}<span>{count}개</span></p><u style={{ "--share": `${count / 32 * 100}%` } as CSSProperties} /></div>)}
  </div>,
];

/**
 * The fixed stage is drawn 900px tall on PC and 740px on phones; shorter windows shrink it whole. On PC its title starts
 * 92px down and its tallest card ends at 882px, so both stay `gap` below the header and `foot` above the lower edge.
 */
const STAGE = { wide: 900, phone: 740, top: 92, bottom: 882, header: 64, gap: 28, foot: 16 };

export default function DayFlow() {
  const section = useRef<HTMLElement>(null), clock = useRef<HTMLElement>(null);
  const move = useCallback((position: number, pin: HTMLElement) => {
    const root = section.current;
    if (!root) return;
    const at = prefersStill() ? Math.round(position) : heldPosition(position, .22, true), now = Math.round(at);
    root.style.setProperty("--at", at.toFixed(4));
    const height = pin.clientHeight, phone = window.innerWidth < 768;
    const start = STAGE.header * height / (pin.getBoundingClientRect().height || height) + STAGE.gap;
    const fit = Math.min(1, phone ? height / STAGE.phone : (height - start - STAGE.foot) / (STAGE.bottom - STAGE.top));
    root.style.setProperty("--fit", fit.toFixed(3));
    root.style.setProperty("--drop", `${phone || fit === 1 ? 0 : (start - STAGE.top * fit - (height - STAGE.wide * fit) / 2).toFixed(1)}px`);
    if (clock.current) clock.current.textContent = dayClock(at);
    root.querySelectorAll<HTMLElement>("[data-stop]").forEach((element, index) => {
      element.dataset.past = String(index <= at + .02);
      element.setAttribute("aria-current", index === now ? "step" : "false");
    });
    root.querySelectorAll<HTMLElement>("[data-day-step]").forEach((element, index) => { element.dataset.now = String(index === now); });
  }, []);
  usePinned(section, DAY_STEPS.length, move);
  return (
    <section ref={section} className={styles.day} aria-labelledby="operations-day">
      <div className={styles.pin}>
        <div className={styles.stage}>
          <h2 id="operations-day">가게의 하루가<br />한곳에서 이어져요</h2>
          <div className={styles.rail}>
            <u aria-hidden="true"><i /></u>
            <b ref={clock} className={styles.clock} aria-hidden="true">{dayClock(0)}</b>
            {DAY_STEPS.map((stop, index) => <button key={stop.name} type="button" data-stop data-past={index === 0} aria-current={index === 0 ? "step" : "false"} style={{ "--index": index } as CSSProperties} onClick={() => section.current && scrollToStep(section.current, index, DAY_STEPS.length)}><span>{stop.name}</span></button>)}
          </div>
          <div className={styles.track}>
            {DAY_STEPS.map((stop, index) => <div key={stop.name} className={styles.step} data-day-step={stop.name} data-now={index === 0} style={{ "--index": index } as CSSProperties}><p>{stop.line}</p><div className={styles.box} aria-hidden="true">{CARDS[index]}</div></div>)}
          </div>
        </div>
      </div>
    </section>
  );
}
