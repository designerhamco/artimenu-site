"use client";

import { AmCard } from "@/components/renewal";
import AmScenePlayer, { type SceneClock, type SceneTimeline } from "./AmScenePlayer";
import { EditorStage, editorStage } from "./EditorScene";

/**
 * 이용가이드 '기간할인' 장면 (2027-01-02): 타임 세일을 켜고 시간 · 할인가 · 표시 방식 · 배지를 정해 저장하면 메뉴판이 바뀐다.
 * 오른쪽 칸은 MenuManagementSection의 타임 세일 카드(basicTimeSaleFields)를 그대로 그린 것이라, 그 카드의 이름이나 순서가
 * 바뀌면 여기도 고친다. 손님 화면은 scripts/capture-guide-prices.mjs가 찍은 REAL MATCHA의 클래식 버터 스콘이다.
 */
const LABEL = "메뉴판 구성에서 클래식 버터 스콘을 고르고 타임 세일을 켠 뒤 시작과 종료 일시, 할인가, 남은 시간 카운트다운, 배지 문구를 정하고 저장하면, 손님 메뉴판에 할인가와 남은 시간이 보이는 장면";
const INTRO = "시간 할인, 메뉴판에 알리려면?";
const CAPTIONS = [
  "할인할 메뉴를 눌러요",
  "‘타임 세일’을 켜요",
  "시작과 종료 일시를 정해요",
  "할인가를 적어요",
  "남은 시간이나 문구를 골라요",
  "배지 문구를 적어요",
  "‘저장’을 눌러요",
  "시작 시간이 되면 이렇게 보여요",
] as const;
const LAST = "끝나면 원래 가격으로 돌아가요";
const OPENED = "레몬 마들렌";
const PICKED = "클래식 버터 스콘";
const TREE = [
  { name: "ADE", count: 4 }, { name: "BAKERY", count: 6 },
  { name: PICKED, price: "3,200", es: "picked" }, { name: OPENED, price: "3,000", es: "opened" }, { name: "초콜릿 휘낭시에", price: "3,500" },
] as const;
const TICKS = ["sale-1", "sale-2", "sale-3", "sale-4"] as const;
const SHOTS = ["sale-off", ...TICKS] as const;
const MODES = ["종료 일시 표시", "남은 시간 카운트다운", "원하는 문구", "문구 + 카운트다운"] as const;
const DEFAULT_BADGE = "타임세일";

export default function AmTimeSaleScene({ startAt = 0, startPaused = false, inPopup = false }: {
  startAt?: number;
  startPaused?: boolean;
  inPopup?: boolean;
}) {
  const build = (clock: SceneClock): SceneTimeline => {
    const { stage, wait } = clock;
    const { q, on, phone, cursor, say, write, focus, click, type, shot, select, save, reset: start, end } = editorStage(clock, SHOTS);
    const field = (name: string) => q<HTMLInputElement>(name);
    const setCaption = (step: number) => say(step, CAPTIONS[step - 1]);
    const turn = (yes: boolean) => { q("switch").setAttribute("data-state", yes ? "checked" : "unchecked"); q("fields").hidden = !yes; };
    const mode = (index: number) => {
      q("mode").textContent = MODES[index];
      stage.querySelectorAll("[data-es-mode]").forEach((el, at) => on(el, at === index, "data-chosen"));
    };
    const list = (open: boolean) => { q("modes").hidden = !open; };
    const badge = (text: string) => { q("preview").textContent = text || DEFAULT_BADGE; };
    const ticking = async (rounds: number) => { for (let at = 0; at < rounds; at += 1) { shot(TICKS[at % TICKS.length]); await wait(1000); } };

    const reset = () => start(INTRO, "sale-1", () => {
      turn(false); list(false); mode(0);
      field("from").value = ""; field("to").value = ""; field("price").value = ""; field("badge").value = DEFAULT_BADGE; badge("");
      q("title").textContent = OPENED; select("opened");
    }, true);
    const showResult = () => { reset(); stage.setAttribute("data-instant", ""); write(8, CAPTIONS[7]); };

    const play = async () => {
      reset();
      await ticking(2);
      on(phone, false); on(cursor, true);
      await setCaption(1);
      await click(q("picked"), undefined, 600);
      select("picked"); q("title").textContent = PICKED; await wait(450);
      shot("sale-off");
      await setCaption(2);
      await focus(q("switch"), 2.5);
      await click(q("switch"), () => turn(true)); await wait(450);
      await setCaption(3);
      await focus(q("when"), 2.9);
      await click(field("from"), undefined, 350); await type(field("from"), ["1월 5일", "1월 5일 오후 4:00"], 260);
      await click(field("to"), undefined, 350); await type(field("to"), ["1월 5일", "1월 5일 오후 5:00"], 260);
      await wait(600);
      await setCaption(4);
      await focus(field("price"), 2.9);
      await click(field("price"), undefined, 350); await type(field("price"), ["2", "22", "220", "2200"], 110);
      await wait(500);
      await setCaption(5);
      await focus(q("modes-anchor"), 2.7, 600, 330);
      await click(q("mode"), () => list(true), 350); await wait(900);
      await click(stage.querySelectorAll<HTMLElement>("[data-es-mode]")[1], () => { mode(1); }); await wait(200); list(false); await wait(500);
      await setCaption(6);
      await focus(q("badge-row"), 2.9);
      await click(field("badge"), undefined, 350);
      for (const word of ["", "재", "재고", "재고 마", "재고 마감"]) { badge(word); await type(field("badge"), [word], 110); }
      await wait(700);
      await setCaption(7);
      await save();
      on(cursor, false); on(phone, true);
      await setCaption(8);
      await wait(700);
      await ticking(3);
      await say(0, LAST); shot("sale-4"); await wait(700); shot("sale-off"); await wait(1500);
      await end();
    };
    return { play, reset, showResult };
  };

  return (
    <AmScenePlayer label={LABEL} largeTitle="기간할인 넣기 장면 크게 보기" sceneKey="time-sale" build={build}
      renderLarge={start => <AmTimeSaleScene startAt={start.at} startPaused={start.paused} inPopup />}
      stageAttributes={{ "data-kind": "editor" }} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <EditorStage tree={TREE} kicker="BAKERY › 메뉴" title={OPENED} shots={SHOTS} caption={INTRO}>
        <AmCard title="타임 세일" tools={<span className="am-switch" data-state="unchecked" data-es="switch"><span className="am-switch-thumb" /></span>}>
          <div className="am-es-fields" data-es="fields" hidden>
            <div className="am-field">
              <span className="am-label">할인 일정</span>
              <div className="am-segment"><button type="button" aria-pressed="true">한 번만</button><button type="button" aria-pressed="false">매일 같은 시간</button></div>
            </div>
            <div className="am-cols-2" data-es="when">
              <div className="am-field"><span className="am-label">시작 일시</span><input className="am-input" aria-label="시작 일시" readOnly data-es="from" /></div>
              <div className="am-field"><span className="am-label">종료 일시</span><input className="am-input" aria-label="종료 일시" readOnly data-es="to" /></div>
            </div>
            <div className="am-field"><span className="am-label">할인가</span><input className="am-input" aria-label="할인가" placeholder="예: 4.5" readOnly data-es="price" /></div>
            <div className="am-field am-es-modes" data-es="modes-anchor">
              <span className="am-label">표시 방식</span>
              <span className="am-input am-es-select" data-es="mode">{MODES[0]}</span>
              <div className="am-es-list" data-es="modes" hidden>{MODES.map(name => <span key={name} data-es-mode="">{name}</span>)}</div>
            </div>
            <div className="am-field" data-es="badge-row">
              <span className="am-label">배지 문구</span>
              <div className="am-inline-row"><input className="am-input" aria-label="배지 문구" readOnly data-es="badge" /><span className="am-badge-preview" style={{ backgroundColor: "#259b62", color: "#fff" }} data-es="preview">{DEFAULT_BADGE}</span></div>
            </div>
          </div>
        </AmCard>
      </EditorStage>
    </AmScenePlayer>
  );
}
