"use client";

import type { ReactNode, Ref } from "react";
import { ChevronLeft, ChevronRight } from "@/app/components/ui/site-arrow";
import { DISPLAY_LAYOUTS, DISPLAY_SIZES, DISPLAY_TV_NAMES, DISPLAY_TV_PAGES, TV_SCENE, tvPage } from "@/lib/display-page";
import { useScene } from "../basic/useScene";
import { Strength, useTurns } from "../dining/DiningStrengths";
import dining from "../dining/dining.module.css";
import Tv from "./Tv";
import styles from "./display.module.css";

const LAYOUT_PICTURES = DISPLAY_LAYOUTS.map(layout => layout.picture);
const lines = (x: number) => <path d={`M${x} 12h18M${x} 20h18M${x} 28h18`} stroke="#707070" strokeWidth="2.4" />;
const wide = <><rect x="6" y="6" width="52" height="28" rx="2" fill="#cfd3d8" /><path d="M9 30l16-12 11 8 7-5 10 9z" fill="#8c929a" /></>;
/** Small drawings of the four layouts, in the order of DISPLAY_LAYOUTS. */
const SKETCHES: readonly ReactNode[] = [
  <>{lines(9)}{lines(37)}</>,
  <><rect x="6" y="6" width="24" height="28" rx="2" fill="#cfd3d8" /><path d="M9 30l7-12 5 8 3-5 5 9z" fill="#8c929a" />{lines(37)}</>,
  wide,
  <>{wide}<circle cx="32" cy="20" r="9" fill="#17181b" /><path d="M29.5 16l6 4-6 4z" fill="#fff" /></>,
];

function Layouts() {
  const { now, ref } = useTurns(DISPLAY_LAYOUTS.length, 2800, 1);
  return (
    <Strength title="화면 구성" lines={["메뉴, 사진, 영상 중에서", "골라서 띄워요."]} art={ref}>
      <Tv hung className={styles.big} pictures={LAYOUT_PICTURES} now={now} />
      <div className={`${dining.paper} ${styles.layouts}`}>
        {DISPLAY_LAYOUTS.map((layout, index) => <span key={layout.name} data-on={index === now || undefined}><i><svg viewBox="0 0 64 40">{SKETCHES[index]}</svg></i>{layout.name}</span>)}
      </div>
    </Strength>
  );
}

function Screens() {
  const scene = useScene(TV_SCENE), [tv, page] = scene.step.k.split("-").map(Number);
  return (
    <Strength title="TV마다 다른 화면" lines={["메뉴판은 하나여도", "TV마다 다른 페이지를 띄워요."]} art={scene.ref as Ref<HTMLDivElement>}>
      <div className={styles.trio}>
        {DISPLAY_TV_NAMES.map((name, index) => <div key={name} data-on={index === tv || undefined}><Tv hung pictures={DISPLAY_TV_PAGES} now={tvPage(index, tv, page)} /></div>)}
      </div>
      <div className={`${dining.paper} ${styles.turner}`}>
        <p>{DISPLAY_TV_NAMES[tv]}</p>
        <div><i><ChevronLeft size={20} /></i><span><b>{page + 1}</b> / 4</span><i data-hit={scene.step.hit || undefined}><ChevronRight size={20} /></i></div>
      </div>
    </Strength>
  );
}

function Sizes() {
  const { now, ref } = useTurns(DISPLAY_SIZES.length, 2300, 2);
  return (
    <Strength title="큰 글씨" lines={["TV가 커지면 글자도", "같은 비율로 커져요."]} art={ref}>
      <Tv hung className={styles.growing} style={{ transform: `scale(${DISPLAY_SIZES[now][1]})` }} pictures={["screen-menu"]} />
      <div className={`${dining.paper} ${styles.inches}`}>{DISPLAY_SIZES.map(([inch], index) => <b key={inch} data-on={index === now || undefined}>{inch}인치</b>)}</div>
    </Strength>
  );
}

export default function DisplayStrengths() {
  return <ul className={dining.strengths}><Layouts /><Screens /><Sizes /></ul>;
}
