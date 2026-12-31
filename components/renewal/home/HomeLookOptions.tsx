/* eslint-disable @next/next/no-img-element -- Captures of the same menu, one option apart. */
"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { SlidersHorizontal } from "@/app/components/ui/site-icon";
import { homePicture, LOOK_STEPS, lookValuesAt, type LookKey } from "@/lib/home-story";
import { prefersStill } from "./usePinned";
import styles from "./home.module.css";

const TABS = ["기능", "디자인", "장식"];
const FONTS = { en: ["Oswald", "Cabin", "Forum", "Outfit"], ko: ["Pretendard", "고운바탕", "연성", "나눔스퀘어"], line: ["실선", "파선", "점선"] };
const SEGMENTS = { chip: ["각지게", "둥글게"], align: ["왼쪽", "가운데", "오른쪽"] };
/** Phone chips jump to the first step of that option. */
const CHIPS: readonly (readonly [LookKey, string])[] = [["bg", "배경색"], ["ink", "글자색"], ["en", "영문 서체"], ["ko", "한글 서체"], ["round", "사진 모서리"], ["chip", "텍스트칩"], ["line", "선"], ["align", "정렬"], ["desc", "메뉴 설명"]];
const FEATURES = [["메뉴 정보", ["메뉴 설명", "보조 언어명", "일반 텍스트칩"]], ["영역·이미지", ["대표 영역", "대표 상품", "상품 이미지", "위젯"]], ["가격·판매 상태", ["가격 옵션", "기간 할인"]]] as const;
const OFF = new Set(["상품 이미지", "위젯"]);
const DECORATIONS = ["카테고리명 아래 선", "메뉴 아이템 사이 구분선", "카테고리 사이 구분선", "열 사이 구분선", "메뉴명–가격 연결선"];

function Check({ on, children, target }: { on: boolean; children: ReactNode; target?: string }) {
  return <div className={styles.lookCheck} data-on={on} data-option={target}><i data-hit={target ? "" : undefined} />{children}</div>;
}

/** Plays through the view options one by one; the menu and the sentence above change together. */
export default function HomeLookOptions() {
  const root = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null), chips = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0), [applied, setApplied] = useState(0), [previous, setPrevious] = useState(0);
  const [open, setOpen] = useState(false), [picked, setPicked] = useState(false), [taps, setTaps] = useState(0);
  const [cursor, setCursor] = useState<readonly [number, number]>([70, 30]), [playing, setPlaying] = useState(false), [seen, setSeen] = useState(false);
  const current = LOOK_STEPS[step], values = lookValuesAt(applied), active = current.key ?? "bg";

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      const visible = entries[entries.length - 1].isIntersecting;
      if (visible) setSeen(true);
      setPlaying(visible && !prefersStill());
    }, { rootMargin: "20% 0px" });
    if (root.current) observer.observe(root.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const row = chips.current, chip = row?.querySelector<HTMLElement>("[aria-pressed='true']");
    if (row && chip) row.scrollTo({ left: chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2, behavior: "smooth" });
  }, [active]);

  useEffect(() => {
    if (!playing) return;
    const timers: number[] = [], later = (run: () => void, ms: number) => timers.push(window.setTimeout(run, ms));
    const point = (element: Element | null | undefined, x: number, y: number) => {
      const frame = panel.current?.getBoundingClientRect(), box = element?.getBoundingClientRect();
      if (frame && box && frame.width) setCursor([(box.left - frame.left + box.width * x) / frame.width * 100, (box.top - frame.top + box.height * y) / frame.height * 100]);
    };
    const tap = () => setTaps(count => count + 1);
    const apply = () => { tap(); setPrevious(step ? step - 1 : LOOK_STEPS.length - 1); setApplied(step); };
    const next = () => { setOpen(false); setPicked(false); setStep((step + 1) % LOOK_STEPS.length); };
    if (!current.key) {
      later(() => { setPrevious(LOOK_STEPS.length - 1); setApplied(0); }, 0);
      later(next, 2400);
    } else {
      const option = panel.current?.querySelector(`[data-option="${current.key}"]`), hit = option?.querySelector("[data-hit]") ?? option, list = option?.querySelector("[data-list]");
      if (list) {
        later(() => point(hit, .6, .6), 60);
        later(() => { tap(); setOpen(true); }, 700);
        later(() => {
          setPicked(true);
          if (current.at) point(list.querySelector("[data-area]"), ...current.at);
          else point(list.children[Number(current.value)], .55, .6);
        }, 1050);
        later(apply, 1650);
        later(() => setOpen(false), 2250);
      } else {
        const choice = option?.querySelectorAll("[data-choice]")[Number(current.value)];
        later(() => point(choice ?? hit, current.key === "round" ? 0 : .6, .5), 60);
        later(() => { apply(); if (current.key === "round") point(hit, .5, .5); }, 900);
      }
      later(next, step === LOOK_STEPS.length - 1 ? 4400 : 3400);
    }
    return () => timers.forEach(timer => window.clearTimeout(timer));
  }, [playing, step, current]);

  const jump = (key: LookKey) => {
    const target = LOOK_STEPS.findIndex(item => item.key === key);
    setOpen(false); setPicked(false); setPrevious(applied);
    if (!playing) setApplied(target);
    setStep(target);
  };
  const option = (key: LookKey) => ({ "data-option": key, "data-now": active === key });
  const color = (key: "bg" | "ink", label: string) => {
    const now = current.key === key, spot = now && picked && current.at ? current.at : [.5, .5];
    const hue = LOOK_STEPS.findLast((item, index) => index <= step && item.key === key)?.hue ?? 103;
    return <div className={styles.lookOption} {...option(key)}>
      <b>{label}</b>
      <div className={styles.lookColor}><span className={styles.lookSwatch} data-hit=""><u style={{ background: String(values[key]) }} /></span><span>{values[key]}</span></div>
      <div className={`${styles.lookPopup} ${styles.lookPicker}`} data-open={now && open} data-list="">
        <div className={styles.lookArea} data-area="" style={{ backgroundImage: `linear-gradient(transparent,#000),linear-gradient(90deg,#fff,hsl(${hue} 100% 50%))` }}><em style={{ left: `${spot[0] * 100}%`, top: `${spot[1] * 100}%`, background: String(now && picked ? current.value : values[key]) }} /></div>
        <div className={styles.lookHue}><em style={{ left: `${hue / 3.6}%` }} /></div>
      </div>
    </div>;
  };
  const list = (key: "en" | "ko" | "line", label: string) => <div className={styles.lookOption} {...option(key)}>
    <b>{label}</b><div className={styles.lookSelect} data-hit=""><span>{FONTS[key][Number(values[key])]}</span><i /></div>
    <div className={`${styles.lookPopup} ${styles.lookList}`} data-open={current.key === key && open} data-list="">{FONTS[key].map((name, index) => <span key={name} data-on={index === Number(values[key])}>{name}</span>)}</div>
  </div>;
  const segment = (key: "chip" | "align", label: string) => <div className={styles.lookOption} {...option(key)}>
    <b>{label}</b><div className={styles.lookSegment} data-hit="">{SEGMENTS[key].map((name, index) => <span key={name} data-choice="" data-on={index === Number(values[key])}>{name}</span>)}</div>
  </div>;

  return (
    <div ref={root} className={styles.look} data-home-section="look">
      <h3 className={styles.title}>골라서, 우리 매장답게</h3>
      <p key={step} className={`${styles.lead} ${styles.lookSay}`}>{current.say}</p>
      <div className={styles.lookBody}>
        <div className={styles.lookScreen} role="img" aria-label="옵션을 바꿀 때마다 달라지는 리얼 맛차 메뉴판">
          {LOOK_STEPS.map((_, index) => seen || index === 0 ? <img key={index} {...homePicture(`look-${String(index).padStart(2, "0")}`, 1520, 760)} width={1520} height={966} alt="" loading="lazy" decoding="async" data-state={index === applied ? "on" : index === previous ? "before" : undefined} /> : null)}
        </div>
        <div className={styles.lookPanel}>
          <div ref={chips} className={styles.lookChips} role="group" aria-label="바꿔 볼 옵션">
            {CHIPS.map(([key, label]) => <button key={key} type="button" aria-pressed={active === key} onClick={() => jump(key)}>{label}</button>)}
          </div>
          <div ref={panel} className={styles.lookOptions} aria-hidden="true">
            <div className={styles.lookHead}><SlidersHorizontal size={18} />보기 옵션</div>
            <div className={styles.lookTabs}>{TABS.map((name, index) => <span key={name} data-on={index === current.tab}>{name}</span>)}</div>
            <div className={styles.lookPage} data-on={current.tab === 0} data-page="features">
              {FEATURES.map(([group, names]) => <div key={group} className={styles.lookGroup}><h6>{group}</h6>{names.map(name => <Check key={name} on={name === "메뉴 설명" ? Boolean(values.desc) : !OFF.has(name)} target={name === "메뉴 설명" ? "desc" : undefined}>{name}</Check>)}</div>)}
            </div>
            <div className={styles.lookPage} data-on={current.tab === 1}>
              <div className={styles.lookColors}>{color("bg", "배경색")}{color("ink", "글자색")}</div>
              {list("en", "영문 서체")}{list("ko", "한글 서체")}
              <div className={styles.lookOption} {...option("round")}><b>이미지 라운드</b><div className={styles.lookRange} data-hit=""><em style={{ left: values.round ? "50%" : 0 }} /></div><div className={styles.lookRangeEnds}><span>반듯하게</span><span>둥글게</span></div></div>
              {segment("chip", "텍스트칩")}{segment("align", "정렬")}
            </div>
            <div className={styles.lookPage} data-on={current.tab === 2}>
              <div className={styles.lookGroup}><h6>장식 선택</h6>{DECORATIONS.map((name, index) => <Check key={name} on={index === 0 || (index === 1 && applied >= 7)}>{name}</Check>)}</div>
              {list("line", "선 스타일")}
            </div>
            <svg className={styles.lookCursor} style={{ left: `${cursor[0]}%`, top: `${cursor[1]}%` }} width="24" height="26" viewBox="0 0 24 26"><path key={taps} d="M4 2v18l4.6-4.2 3 7 3.6-1.5-3-6.9H19z" fill="#000" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" /></svg>
          </div>
        </div>
      </div>
    </div>
  );
}
