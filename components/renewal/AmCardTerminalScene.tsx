"use client";

import AmScenePlayer, { sceneEase as ease, type SceneClock, type SceneTimeline } from "./AmScenePlayer";
import { SceneCaption, sceneCamera, sceneCaption } from "./SceneCaption";
import "./card-scene.css";

/**
 * 이용가이드 '카드 단말기로 결제하기' 장면 (2027-01-02): 단말기를 연결하지 않는 방법. 카운터에서 결제하기 → 단말기에 금액 입력 →
 * 카드 승인 → 결제했어요. 카운터 화면은 scripts/capture-guide-card.mjs로 찍고, 단말기는 특정 제품이 아닌 그림이다.
 */
const LABEL = "카운터에서 결제하기를 누르고, 카드 단말기에 13,500원을 입력해 카드로 승인받은 뒤, 결제했어요를 눌러 기록하는 장면";
const INTRO = "카드 단말기, 연결 안 해도 돼요";
const LAST = "환불은 단말기에서 먼저 취소해요";
const SHOTS = ["drawer", "dialog", "after"] as const;
/** Centres of the real buttons in the 1440 × 900 captures, printed by the capture script. */
const TAPS = { pay: [1336, 816], done: [879, 645] } as const;
const AMOUNTS = [["1", "1"], ["3", "13"], ["5", "135"], ["0", "1,350"], ["0", "13,500"]] as const;
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "취소", "0", "확인"];

export default function AmCardTerminalScene({ startAt = 0, startPaused = false, inPopup = false }: { startAt?: number; startPaused?: boolean; inPopup?: boolean }) {
  const build = ({ stage, tickFor, wait, skipping }: SceneClock): SceneTimeline => {
    const q = (name: string) => stage.querySelector<HTMLElement>(`[data-ct="${name}"]`)!;
    const on = (el: Element, yes: boolean, attr = "data-on") => (yes ? el.setAttribute(attr, "") : el.removeAttribute(attr));
    const cursor = q("cursor"), ripple = q("ripple"), terminal = q("terminal"), card = q("card"), state = q("state"), amount = q("amount"), fade = q("fade");
    const keys = new Map([...stage.querySelectorAll<HTMLElement>("[data-key]")].map(key => [key.dataset.key!, key]));
    const camera = sceneCamera(stage, q("world")), { say, write } = sceneCaption(stage, wait);
    const shot = (name: (typeof SHOTS)[number]) => SHOTS.forEach(item => on(q(`shot-${item}`), item === name));
    const display = (text: string, value: string) => { state.textContent = text; amount.textContent = value; };
    const place = (el: HTMLElement, [x, y]: readonly [number, number]) => { el.style.transform = `translate(${x}px, ${y}px)`; };

    const click = async (key: keyof typeof TAPS) => {
      place(cursor, TAPS[key]); await wait(600);
      place(ripple, TAPS[key]);
      if (!skipping()) { on(ripple, false, "data-go"); void ripple.offsetWidth; on(ripple, true, "data-go"); }
      await wait(260);
    };
    const pressKey = async (key: string) => { on(keys.get(key)!, true, "data-hit"); await wait(130); on(keys.get(key)!, false, "data-hit"); await wait(110); };

    const reset = () => {
      stage.setAttribute("data-instant", "");
      shot("drawer"); camera.home(); place(cursor, [900, 620]); on(cursor, true); on(ripple, false, "data-go");
      on(terminal, false); on(terminal, false, "data-ok"); card.style.transform = "translateY(190px)"; display("금액을 입력하세요", "0");
      write(0, INTRO);
      void stage.offsetWidth;
      if (!skipping()) stage.removeAttribute("data-instant");
      on(fade, false);
    };
    const showResult = () => {
      reset(); stage.setAttribute("data-instant", "");
      on(cursor, false); on(terminal, true); on(terminal, true, "data-ok"); card.style.transform = ""; display("승인 완료", "13,500");
      write(3, "손님 카드를 받아요");
    };
    const play = async () => {
      reset();
      await wait(1500);
      await say(1, "‘결제하기’를 눌러요");
      camera.to(...TAPS.pay, 1.8); await click("pay");
      shot("dialog"); camera.to(720, 450, 1.7); await wait(1000);
      await say(2, "단말기에 금액을 입력해요");
      on(cursor, false); on(terminal, true); await wait(700);
      for (const [key, value] of AMOUNTS) { display("금액", value); await pressKey(key); }
      await pressKey("확인"); display("카드를 넣어 주세요", "13,500");
      await say(3, "손님 카드를 받아요");
      await tickFor(700, t => { card.style.transform = `translateY(${190 * (1 - ease(t))}px)`; });
      display("승인 중…", "13,500"); await wait(700);
      display("승인 완료", "13,500"); on(terminal, true, "data-ok"); await wait(1100);
      on(terminal, false); on(cursor, true);
      await say(4, "‘결제했어요’를 눌러요");
      await click("done");
      shot("after"); camera.home(); on(cursor, false); await wait(1300);
      card.style.transform = "translateY(190px)"; display("결제 취소 완료", "-13,500");
      on(terminal, true);
      await say(0, LAST); await wait(2100);
      on(fade, true); await wait(420);
    };
    return { play, reset, showResult };
  };

  return (
    <AmScenePlayer label={LABEL} largeTitle="카드 단말기로 결제하기 장면 크게 보기" sceneKey="card" build={build}
      renderLarge={start => <AmCardTerminalScene startAt={start.at} startPaused={start.paused} inPopup />}
      startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <div className="am-sc-world am-ct-world" data-ct="world">
        {SHOTS.map(name => (
          // eslint-disable-next-line @next/next/no-img-element -- fixed local guide captures shown by the timeline
          <img key={name} src={`/guides/card/${name}.jpg`} alt="" loading="lazy" decoding="async" data-ct={`shot-${name}`} />
        ))}
        <div className="am-ct-ripple" data-ct="ripple" />
        <div className="am-ct-cursor" data-ct="cursor">
          <svg width="33" height="45" viewBox="0 0 22 30" aria-hidden="true"><path d="M2 2v22l5.5-5.2 3.6 8.4 3.4-1.5-3.6-8.2H18z" fill="#fff" stroke="#000" strokeWidth="1.4" strokeLinejoin="round" /></svg>
        </div>
      </div>
      <div className="am-ct-layer" data-ct="terminal">
        <div className="am-ct-card" data-ct="card"><i /></div>
        <div className="am-ct-body">
          <div className="am-ct-screen"><span data-ct="state">금액을 입력하세요</span><p><strong data-ct="amount">0</strong>원</p></div>
          <div className="am-ct-keys">{KEYS.map(key => <span key={key} data-key={key}>{key}</span>)}</div>
        </div>
      </div>
      <SceneCaption text={INTRO} />
      <div className="am-gs-fade" data-ct="fade" />
    </AmScenePlayer>
  );
}
