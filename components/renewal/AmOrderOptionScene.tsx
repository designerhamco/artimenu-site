"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import MenuProductOptionsField from "@/components/mypage/menu-editor/MenuProductOptionsField";
import { EMPTY_MENU_ORDER_CUSTOMIZATION, type MenuOrderCustomization, type MenuOrderOptionGroup } from "@/lib/menu-order-customization";
import { AmCard } from "@/components/renewal";
import AmScenePlayer, { type SceneClock, type SceneTimeline } from "./AmScenePlayer";
import { SceneCaption, sceneCaption } from "./SceneCaption";
import "./editor-scene.css";

/**
 * 이용가이드 '주문 옵션' 장면 (2027-01-01): 메뉴판 구성에서 메뉴를 고르고, 옵션 묶음을 만들어 저장하면 손님이 담을 때
 * 나오는 순서. 주문 옵션 카드는 편집기의 실제 부품(MenuProductOptionsField)이라 편집기가 바뀌면 같이 바뀐다. 손님 화면은
 * scripts/capture-guide-order.mjs가 찍은 REAL MATCHA 미리보기이고, 옵션 이름과 금액은 그 샘플(곁들임 추가)과 같아야 한다.
 */
const LABEL = "메뉴판 구성에서 버터 크루아상을 고르고 주문 옵션에 곁들임 추가 묶음과 버터, 딸기잼, 생크림 선택지를 만든 뒤 저장하면, 손님이 메뉴를 담을 때 옵션을 고르고 금액이 더해지는 장면";
/** 글 없이 자막만 보고 따라 할 수 있어야 한다 (2027-01-02, 사용자 요청). 첫 자막은 번호 없이 결과부터 보여준다. */
const INTRO = "토핑 · 맵기, 손님이 고르게 하려면?";
const CAPTIONS = [
  "메뉴를 눌러요",
  "‘옵션 묶음 추가’를 눌러요",
  "옵션 이름을 적어요",
  "선택지와 추가 금액을 적어요",
  "몇 개까지 고를지 정해요",
  "‘저장’을 눌러요",
  "이제 손님이 담을 때 고를 수 있어요",
] as const;
const LAST = "‘주문 받기’가 켜져 있어야 나와요";
const OPENED = "초콜릿 휘낭시에";
const PICKED = "버터 크루아상";
const ITEMS = [[OPENED, "3,500"], [PICKED, "3,800"], ["맛차 테린", "5,800"]] as const;
const GROUP_NAME = ["ㄱ", "곁", "곁들", "곁들임", "곁들임 ", "곁들임 추", "곁들임 추가"];
const CHOICES = [
  { name: ["ㅂ", "버", "버터"], price: ["5", "50", "500"] },
  { name: ["딸", "딸기", "딸기잼"], price: ["5", "50", "500"] },
  { name: ["생", "생크", "생크림"], price: ["1", "10", "100", "1000"] },
];
const SHOTS = ["menu", "sheet", "one", "two", "added"] as const;
/** Centres of the real buttons in the 390 × 780 captures, printed by the capture script. */
const PHONE_TAPS = { add: [350, 567], first: [195, 458], second: [195, 566], submit: [195, 731] } as const;
/** The editor is laid out 768px wide and enlarged, so its words stay readable in the small player. */
const WIDE = 1440 / 768;

const Grip = () => <span className="am-es-grip" aria-hidden="true"><i /><i /><i /></span>;

export default function AmOrderOptionScene({ startAt = 0, startPaused = false, inPopup = false }: {
  startAt?: number;
  startPaused?: boolean;
  inPopup?: boolean;
}) {
  const [value, setValue] = useState<MenuOrderCustomization>(EMPTY_MENU_ORDER_CUSTOMIZATION);
  // A new key per loop folds the card's own open row again.
  const [round, setRound] = useState(0);

  const build = ({ stage, scale, tickFor, wait, skipping }: SceneClock): SceneTimeline => {
    const q = (name: string) => stage.querySelector<HTMLElement>(`[data-es="${name}"]`)!;
    const on = (el: Element, yes: boolean, attr = "data-on") => (yes ? el.setAttribute(attr, "") : el.removeAttribute(attr));
    const world = q("world"), title = q("title"), phone = q("phone"), cursor = q("cursor"), finger = q("finger"), ripple = q("ripple"), fade = q("fade");
    const { say, write } = sceneCaption(stage, wait), saveState = q("save-state"), savebar = q("savebar");
    const card = () => q("card");
    const input = (label: string) => card().querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!;
    const button = (text: string) => [...card().querySelectorAll<HTMLButtonElement>("button")].find(el => el.textContent?.trim() === text)!;
    let zoom = WIDE;

    const setCaption = (step: number) => say(step, CAPTIONS[step - 1]);
    const overview = () => { zoom = WIDE; world.style.transform = `translate(0px, 110px) scale(${WIDE})`; };
    /** Moves the camera so `el` sits in the clear middle of the stage (between the caption and the player bar). */
    const focus = async (el: HTMLElement, next: number, ms = 600, level = 430) => {
      const r = el.getBoundingClientRect(), w = world.getBoundingClientRect(), now = scale() * zoom;
      const x = (r.left + r.width / 2 - w.left) / now, y = (r.top + r.height / 2 - w.top) / now;
      zoom = next;
      // Never show past the editor's left and right edges.
      const left = Math.min(0, Math.max(1440 - 768 * next, 720 - x * next));
      world.style.transform = `translate(${left}px, ${Math.min(110, level - y * next)}px) scale(${next})`;
      await wait(ms);
    };
    const place = (el: HTMLElement, x: number, y: number) => { el.style.transform = `translate(${x}px, ${y}px)`; };
    const at = (el: HTMLElement) => {
      const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect(), k = scale();
      return [(r.left + r.width / 2 - s.left) / k, (r.top + r.height / 2 - s.top) / k] as const;
    };
    const press = async (pointer: HTMLElement) => {
      on(pointer, true, "data-press");
      if (!skipping()) {
        ripple.style.transform = pointer.style.transform;
        ripple.removeAttribute("data-go"); void ripple.offsetWidth; ripple.setAttribute("data-go", "");
      }
      await wait(120); on(pointer, false, "data-press"); await wait(100);
    };
    const click = async (el: HTMLElement, act?: () => void, ms = 420) => {
      const [x, y] = at(el);
      place(cursor, x, y); await wait(ms);
      await press(cursor);
      if (act) flushSync(act);
      await wait(140);
    };
    const edit = (change: (group: MenuOrderOptionGroup) => MenuOrderOptionGroup) =>
      flushSync(() => setValue(current => ({ ...current, groups: current.groups?.map(change) })));
    const type = async (el: HTMLInputElement, words: readonly string[], apply: (group: MenuOrderOptionGroup, word: string) => MenuOrderOptionGroup, pace: number) => {
      const field = () => el.isConnected ? el : null;
      on(el, true, "data-es-typing");
      for (const word of words) { edit(group => apply(group, word)); await wait(pace); }
      if (field()) on(el, false, "data-es-typing");
    };
    const shot = (name: (typeof SHOTS)[number]) => SHOTS.forEach(item => on(q(`shot-${item}`), item === name));
    const touch = async (key: keyof typeof PHONE_TAPS, ms = 650) => {
      const r = q("screen").getBoundingClientRect(), s = stage.getBoundingClientRect(), k = scale();
      const [x, y] = PHONE_TAPS[key];
      on(finger, true);
      place(finger, (r.left - s.left + (r.width * x) / 390) / k, (r.top - s.top + (r.height * y) / 780) / k);
      await wait(ms); await press(finger);
    };

    const reset = () => {
      stage.setAttribute("data-instant", "");
      flushSync(() => { setValue(EMPTY_MENU_ORDER_CUSTOMIZATION); setRound(count => count + 1); });
      overview();
      title.textContent = OPENED; q("opened").setAttribute("data-active", "true"); on(q("picked"), false, "data-active");
      on(ripple, false, "data-go"); on(savebar, false, "data-dirty"); saveState.textContent = "모든 변경사항이 저장됨";
      on(phone, true); on(phone, true, "data-near"); shot("sheet");
      on(finger, false); on(cursor, false); place(cursor, 1120, 640);
      write(0, INTRO);
      void stage.offsetWidth;
      if (!skipping()) stage.removeAttribute("data-instant");
      on(fade, false);
    };
    const showResult = () => {
      reset();
      stage.setAttribute("data-instant", "");
      shot("two"); write(7, CAPTIONS[6]);
    };

    const play = async () => {
      await Promise.resolve(); // flushSync must not run inside the player's effect
      reset();
      // The result first: what the customer will see.
      await wait(900); shot("one"); await wait(450); shot("two"); await wait(900);
      on(phone, false); on(cursor, true);
      // 1. the menu
      await setCaption(1);
      await click(q("picked"), undefined, 600);
      on(q("opened"), false, "data-active"); q("picked").setAttribute("data-active", "true"); title.textContent = PICKED; await wait(450);
      on(phone, false, "data-near"); shot("menu");
      // 2. a new group
      await setCaption(2);
      await focus(card(), 2.5);
      await click(button("옵션 묶음 추가"), () => button("옵션 묶음 추가").click());
      // 3. name
      await setCaption(3);
      const name = card().querySelector<HTMLInputElement>(".am-optgroup-body .am-field input")!;
      await focus(name, 2.9);
      await click(name, undefined, 350);
      await type(name, ["", ...GROUP_NAME], (group, word) => ({ ...group, name: word }), 80);
      await wait(450);
      // 4. choices and prices: the first one step by step, the others quickly
      await setCaption(4);
      for (const [index, choice] of CHOICES.entries()) {
        const fast = index > 0;
        if (fast) await click(button("선택지 추가"), () => button("선택지 추가").click(), 260);
        const patch = (change: { name?: string; price?: number }) => (group: MenuOrderOptionGroup) =>
          ({ ...group, choices: group.choices.map((entry, at) => at === index ? { ...entry, ...change } : entry) });
        const label = input(`선택지 ${index + 1} 이름`), price = input(`선택지 ${index + 1} 추가 금액`);
        if (!fast) { await focus(label.closest<HTMLElement>("li")!, 2.9); await click(label, undefined, 350); }
        await type(label, choice.name, (group, word) => patch({ name: word })(group), fast ? 60 : 110);
        if (!fast) await click(price, undefined, 350);
        await type(price, choice.price, (group, word) => patch({ price: Number(word) })(group), fast ? 50 : 100);
      }
      await wait(600);
      // 5. one or several
      await setCaption(5);
      await focus(card().querySelector<HTMLElement>(".am-optgroup-rules")!, 2.9);
      await click(button("여러 개"), () => button("여러 개").click());
      await wait(300);
      const max = card().querySelector<HTMLElement>(".am-optgroup-rules select")!;
      await click(max, () => setValue(current => ({ ...current, groups: current.groups?.map(group => ({ ...group, max: 2 })) })), 350);
      await wait(600);
      // 6. save
      await setCaption(6);
      on(savebar, true, "data-dirty"); saveState.textContent = "저장하지 않은 변경 1개";
      await focus(savebar, WIDE, 700, 620);
      await click(q("save"));
      saveState.textContent = "저장 중…"; await wait(450);
      on(savebar, false, "data-dirty"); saveState.textContent = "모든 변경사항이 저장됨"; await wait(600);
      // 7. the customer's phone
      on(cursor, false); on(phone, true);
      await setCaption(7);
      await wait(200);
      await touch("add", 500); shot("sheet"); await wait(150);
      on(finger, false); on(phone, true, "data-near"); await wait(850);
      await touch("first", 400); shot("one"); await wait(300);
      await touch("second", 400); shot("two"); await wait(700);
      await touch("submit", 400); shot("added"); on(finger, false); await wait(300);
      await say(0, LAST); await wait(2000);
      on(fade, true); await tickFor(420);
    };
    return { play, reset, showResult };
  };

  return (
    <AmScenePlayer label={LABEL} largeTitle="주문 옵션 넣기 장면 크게 보기" sceneKey="order-option" build={build}
      renderLarge={start => <AmOrderOptionScene startAt={start.at} startPaused={start.paused} inPopup />}
      stageAttributes={{ "data-kind": "editor" }} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <div className="am-es-world" data-es="world" inert>
        <div className="am-es-grid">
          <div className="am-es-tree">
            <div className="am-tree-heading"><strong>메뉴판 구성</strong></div>
            <div className="am-es-tools"><span className="am-btn am-btn-sm">+ 카테고리</span><span className="am-btn am-btn-sm">+ 메뉴</span></div>
            <div className="am-tree-row am-tree-cat"><Grip /><span>MATCHA SIGNATURE</span><span className="am-tree-count">4</span></div>
            <div className="am-tree-row am-tree-cat"><Grip /><span>BAKERY</span><span className="am-tree-count">6</span></div>
            <div className="am-tree-items">
              {ITEMS.map(([name, price]) => (
                <div key={name} className="am-tree-row am-tree-item" data-es={name === PICKED ? "picked" : name === OPENED ? "opened" : undefined}>
                  <Grip /><span className="am-es-grow">{name}</span><span className="am-tree-price">{price}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="am-es-pane">
            <div className="am-edit-head"><div className="am-edit-title"><p>BAKERY › 메뉴</p><strong data-es="title">{OPENED}</strong></div></div>
            <div data-es="card">
              <MenuProductOptionsField key={round} basicEditor value={value} onChange={setValue} error="" />
            </div>
            <AmCard title="타임 세일"><p className="am-es-more">할인가와 기간을 정해요</p></AmCard>
          </div>
        </div>
        <div className="am-savebar am-es-savebar" data-es="savebar">
          <p className="am-savebar-status" data-es="save-state">모든 변경사항이 저장됨</p>
          <span className="am-btn am-btn-primary" data-es="save">저장</span>
        </div>
      </div>
      <div className="am-es-phone" data-es="phone">
        <div className="am-es-phone-body">
          <div className="am-es-screen" data-es="screen">
            {SHOTS.map(name => (
              // eslint-disable-next-line @next/next/no-img-element -- fixed local guide captures shown by the timeline
              <img key={name} src={`/guides/editor/order-${name}.jpg`} alt="" decoding="async" data-es={`shot-${name}`} />
            ))}
          </div>
        </div>
      </div>
      <div className="am-es-ripple" data-es="ripple" />
      <div className="am-es-cursor" data-es="cursor">
        <svg width="44" height="60" viewBox="0 0 22 30" aria-hidden="true"><path d="M2 2v22l5.5-5.2 3.6 8.4 3.4-1.5-3.6-8.2H18z" fill="#fff" stroke="#000" strokeWidth="1.4" strokeLinejoin="round" /></svg>
      </div>
      <div className="am-es-finger" data-es="finger" />
      <SceneCaption text={INTRO} />
      <div className="am-gs-fade" data-es="fade" />
    </AmScenePlayer>
  );
}
