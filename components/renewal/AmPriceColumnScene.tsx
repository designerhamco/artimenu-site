"use client";

import { AmCard } from "@/components/renewal";
import AmScenePlayer, { type SceneClock, type SceneTimeline } from "./AmScenePlayer";
import { EditorStage, editorStage } from "./EditorScene";

/**
 * 이용가이드 '옵션 컬럼' 장면 (2027-01-02): 카테고리에 HOT · ICE 컬럼을 만들고 메뉴마다 가격을 적어 저장하면 가격이 나란히
 * 보인다. 오른쪽 칸은 MenuManagementSection의 '가격 옵션 컬럼' 카드와 '가격' 카드(옵션별 가격)를 그대로 그린 것이라, 그 카드가
 * 바뀌면 여기도 고친다. 손님 화면은 scripts/capture-guide-prices.mjs가 찍은 REAL MATCHA의 CLASSIC COFFEE다.
 */
const LABEL = "메뉴판 구성에서 CLASSIC COFFEE 카테고리를 고르고 가격 옵션 컬럼에 HOT과 ICE를 추가한 뒤, 아메리카노의 HOT 가격과 ICE 가격을 적고 저장하면, 손님 메뉴판에 두 가격이 나란히 보이는 장면";
const INTRO = "HOT · ICE 가격을 나란히 넣으려면?";
const CAPTIONS = [
  "카테고리를 눌러요",
  "HOT을 적고 ‘추가’를 눌러요",
  "ICE도 똑같이 추가해요",
  "메뉴마다 가격을 적어요",
  "‘저장’을 눌러요",
  "가격이 나란히 보여요",
] as const;
const LAST = "비워 둔 가격은 ‘-’로 보여요";
const CATEGORY = "CLASSIC COFFEE";
const PICKED = "아메리카노";
const TREE = [
  { name: "MATCHA SIGNATURE", count: 4, es: "opened" }, { name: CATEGORY, count: 4, es: "category" },
  { name: PICKED, price: "3,500", es: "picked" }, { name: "카페 라떼", price: "4,300" }, { name: "플랫화이트", price: "4,800" },
] as const;
const SHOTS = ["columns-off", "columns-on"] as const;
const COLUMNS = ["HOT", "ICE"] as const;

export default function AmPriceColumnScene({ startAt = 0, startPaused = false, inPopup = false }: {
  startAt?: number;
  startPaused?: boolean;
  inPopup?: boolean;
}) {
  const build = (clock: SceneClock): SceneTimeline => {
    const { stage, wait } = clock;
    const { q, on, phone, cursor, say, write, focus, click, type, shot, select, save, reset: start, end } = editorStage(clock, SHOTS);
    const field = (name: string) => q<HTMLInputElement>(name);
    const setCaption = (step: number) => say(step, CAPTIONS[step - 1]);
    const show = (pane: "category" | "item", title: string) => {
      q("pane-category").hidden = pane !== "category"; q("pane-item").hidden = pane !== "item";
      q("kicker").textContent = pane === "category" ? "카테고리" : `${CATEGORY} › 메뉴`; q("title").textContent = title;
    };
    const added = (count: number) => {
      COLUMNS.forEach((name, index) => { q(`column-${name}`).hidden = index >= count; });
      q("columns").hidden = count === 0;
      q("switch").setAttribute("data-state", count ? "checked" : "unchecked");
    };
    const add = async (index: number) => {
      const name = COLUMNS[index];
      await click(field("new"), undefined, 350);
      await type(field("new"), [name[0], name.slice(0, 2), name], 120);
      await click(q("add"), () => { added(index + 1); field("new").value = ""; }, 350);
      await wait(500);
    };

    const reset = () => start(INTRO, "columns-off", () => {
      added(0); field("new").value = ""; field("price-HOT").value = ""; field("price-ICE").value = "";
      show("category", "MATCHA SIGNATURE"); select("opened");
    }, true);
    const showResult = () => { reset(); stage.setAttribute("data-instant", ""); shot("columns-on"); write(6, CAPTIONS[5]); };

    const play = async () => {
      reset();
      await wait(1000); shot("columns-on"); await wait(1300);
      on(phone, false); on(cursor, true);
      await setCaption(1);
      await click(q("category"), undefined, 600);
      select("category"); show("category", CATEGORY); await wait(450);
      shot("columns-off");
      await setCaption(2);
      await focus(q("new-row"), 2.7);
      await add(0);
      await setCaption(3);
      await focus(q("new-row"), 2.7, 300, 480);
      await add(1);
      await wait(300);
      await setCaption(4);
      await focus(q("picked"), 1.875, 650);
      await click(q("picked"), undefined, 450);
      select("picked"); show("item", PICKED); await wait(400);
      await focus(q("prices"), 2.7);
      await click(field("price-HOT"), undefined, 350); await type(field("price-HOT"), ["3", "35", "350", "3500"], 110);
      await click(field("price-ICE"), undefined, 350); await type(field("price-ICE"), ["4", "40", "400", "4000"], 110);
      await wait(700);
      await setCaption(5);
      await save();
      on(cursor, false); on(phone, true);
      await setCaption(6);
      await wait(700); shot("columns-on"); await wait(1900);
      await say(0, LAST); await wait(1900);
      await end();
    };
    return { play, reset, showResult };
  };

  return (
    <AmScenePlayer label={LABEL} largeTitle="옵션 컬럼 넣기 장면 크게 보기" sceneKey="price-column" build={build}
      renderLarge={start => <AmPriceColumnScene startAt={start.at} startPaused={start.paused} inPopup />}
      stageAttributes={{ "data-kind": "editor" }} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <EditorStage tree={TREE} kicker="카테고리" title="MATCHA SIGNATURE" shots={SHOTS} caption={INTRO}>
        <div data-es="pane-category">
          <AmCard title="가격 옵션 컬럼" tools={<span className="am-switch" data-state="unchecked" data-es="switch"><span className="am-switch-thumb" /></span>}>
            <ol className="am-option-list" data-es="columns" hidden>
              {COLUMNS.map(name => (
                <li key={name} className="am-option-row am-es-column" data-es={`column-${name}`} hidden>
                  <input className="am-input" aria-label={`${name} 컬럼`} value={name} readOnly />
                  <span className="am-option-actions"><span className="am-btn am-btn-sm">수정</span><span className="am-btn am-btn-sm am-btn-danger">삭제</span></span>
                </li>
              ))}
            </ol>
            <div className="am-field" data-es="new-row">
              <span className="am-label">컬럼 추가</span>
              <div className="am-inline-row"><input className="am-input" aria-label="컬럼 추가" placeholder="예: HOT, ICE, LARGE" readOnly data-es="new" /><span className="am-btn" data-es="add">추가</span></div>
            </div>
          </AmCard>
        </div>
        <div data-es="pane-item" hidden>
          <AmCard title="가격">
            <div className="am-field" data-es="prices">
              <span className="am-label">옵션별 가격</span>
              <div className="am-cols-2">
                {COLUMNS.map(name => (
                  <div key={name} className="am-field"><span className="am-label">{name}</span><input className="am-input" aria-label={`${name} 가격`} placeholder="4500" readOnly data-es={`price-${name}`} /></div>
                ))}
              </div>
            </div>
          </AmCard>
        </div>
      </EditorStage>
    </AmScenePlayer>
  );
}
