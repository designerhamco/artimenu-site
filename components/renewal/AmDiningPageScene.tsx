"use client";

import { AmCard } from "@/components/renewal";
import AmScenePlayer, { type SceneClock, type SceneTimeline } from "./AmScenePlayer";
import { EditorField, EditorStage, EditorTile, editorStage } from "./EditorScene";

/**
 * 이용가이드 다이닝 '페이지와 메뉴' 장면 (2027-01-02): 페이지를 더하고 이름과 배치를 정한 뒤 카테고리와 메뉴를 넣어 저장한다.
 * 오른쪽 칸은 DiningPagePane과 MenuManagementSection의 카드를 그린 것이라 그 이름이나 순서가 바뀌면 여기도 고친다.
 * 손님 화면은 scripts/capture-guide-pages.mjs가 찍은 오브테이블이다.
 */
const LABEL = "메뉴판 구성에서 페이지를 추가하고 이름을 A La Carte Menu로, 배치를 2열로 정한 뒤 Starter 카테고리와 관자와 시금치 메뉴를 넣고 나머지도 더해 저장하면, 메뉴판에 새 페이지가 생기는 장면";
const INTRO = "단품 메뉴 페이지를 더하려면?";
const CAPTIONS = [
  "‘+ 페이지’를 눌러요",
  "페이지 이름을 적어요",
  "1열이나 2열을 골라요",
  "‘+ 카테고리’로 묶음을 만들어요",
  "‘+ 메뉴’로 이름과 가격을 적어요",
  "나머지도 똑같이 더해요",
  "‘저장’을 눌러요",
  "새 페이지가 생겼어요",
] as const;
const LAST = "휴대폰에서는 항상 1열로 보여요";
const PAGE = "A La Carte Menu";
const TREE = [
  { name: "Signature Course", page: "1", meta: "1열 · 가운데 정렬", es: "opened" },
  { name: "새 페이지 2", page: "1", meta: "1열 · 왼쪽 정렬", es: "page" },
  { name: "새 카테고리 1", count: 0, nested: true, es: "category" },
  { name: "새 메뉴", nested: true, es: "item" },
  { name: "랍스터 비스크", price: "28,000", nested: true, es: "more-0" },
  { name: "Main", count: 2, nested: true, es: "more-1" },
  { name: "Dessert", count: 2, nested: true, es: "more-2" },
] as const;
const ADDED = ["page", "category", "item", "more-0", "more-1", "more-2"] as const;
const PANES = ["page", "category", "item"] as const;
const TILES = ["columns-1", "columns-2"] as const;
const SHOTS = ["dining-course", "dining-page"] as const;

export default function AmDiningPageScene({ startAt = 0, startPaused = false, inPopup = false }: {
  startAt?: number;
  startPaused?: boolean;
  inPopup?: boolean;
}) {
  const build = (clock: SceneClock): SceneTimeline => {
    const { stage, wait } = clock;
    const { q, on, phone, cursor, say, write, focus, click, type, shot, choose, select, save, reset: start, end } = editorStage(clock, SHOTS);
    const field = (name: string) => q<HTMLInputElement>(name);
    const setCaption = (step: number) => say(step, CAPTIONS[step - 1]);
    const show = (pane: (typeof PANES)[number], kicker: string, title: string) => {
      PANES.forEach(name => { q(`pane-${name}`).hidden = name !== pane; });
      q("kicker").textContent = kicker; q("title").textContent = title;
    };
    /** The new row appears in the structure and its pane opens. */
    const add = (row: (typeof PANES)[number], kicker: string) => { q(row).hidden = false; select(row); show(row, kicker, q(`${row}-name`).textContent ?? ""); };
    const named = (row: string) => (word: string) => { q(`${row}-name`).textContent = word; q("title").textContent = word; };
    const columns = (count: 1 | 2) => {
      choose(TILES, `columns-${count}`); q("page-meta").textContent = `${count}열 · 왼쪽 정렬`;
      const sketch = q("page").querySelector(".am-dsheet")!; sketch.setAttribute("data-columns", String(count)); (sketch.children[1] as HTMLElement).hidden = count === 1;
    };

    const reset = () => start(INTRO, "dining-course", () => {
      ADDED.forEach(name => { q(name).hidden = true; });
      q("page-name").textContent = field("page-title").value = "새 페이지 2"; q("category-name").textContent = field("category-title").value = "새 카테고리 1"; q("category-count").textContent = "0";
      q("item-name").textContent = "새 메뉴"; field("item-title").value = ""; field("item-cost").value = ""; q("item-price").textContent = "";
      columns(1); select("opened"); show("page", "메뉴판 구조 › 페이지", "Signature Course"); field("page-title").value = "Signature Course";
    });
    const showResult = () => { reset(); stage.setAttribute("data-instant", ""); shot("dining-page"); write(8, CAPTIONS[7]); };

    const play = async () => {
      reset();
      await wait(900); shot("dining-page"); await wait(1400);
      on(phone, false); on(cursor, true);
      await setCaption(1);
      await click(q("add-페이지"), () => { add("page", "메뉴판 구조 › 페이지"); field("page-title").value = "새 페이지 2"; }, 600);
      await wait(600);
      shot("dining-course");
      await setCaption(2);
      await focus(field("page-title"), 2.6);
      await click(field("page-title"), undefined, 350); await type(field("page-title"), ["A", "A La", "A La Carte", PAGE], 150, named("page"));
      await wait(400);
      await setCaption(3);
      await focus(q("columns-2"), 2.3, 600, 400);
      await click(q("columns-2"), () => columns(2)); await wait(700);
      await setCaption(4);
      await focus(q("add-카테고리"), 1.875, 500);
      await click(q("add-카테고리"), () => add("category", "카테고리"), 350); await wait(300);
      await focus(field("category-title"), 2.3, 500);
      await click(field("category-title"), undefined, 300); await type(field("category-title"), ["St", "Start", "Starter"], 130, named("category"));
      await wait(300);
      await setCaption(5);
      await focus(q("add-메뉴"), 1.875, 500);
      await click(q("add-메뉴"), () => { add("item", "Starter › 메뉴"); q("category-count").textContent = "1"; }, 350); await wait(300);
      await focus(q("item-fields"), 2.1, 500);
      await click(field("item-title"), undefined, 300); await type(field("item-title"), ["관자", "관자와", "관자와 시금치"], 150, named("item"));
      await click(field("item-cost"), undefined, 300); await type(field("item-cost"), ["3", "320", "32000"], 120);
      q("item-price").textContent = "32,000"; await wait(500);
      await setCaption(6);
      await focus(q("category"), 2, 500);
      for (const name of ["more-0", "more-1", "more-2"]) { q(name).hidden = false; if (name === "more-0") q("category-count").textContent = "2"; await wait(380); }
      await wait(400);
      await setCaption(7);
      await save(10);
      on(cursor, false); on(phone, true);
      await setCaption(8);
      await wait(500); shot("dining-page"); await wait(2000);
      await say(0, LAST); await wait(1700);
      await end();
    };
    return { play, reset, showResult };
  };

  return (
    <AmScenePlayer label={LABEL} largeTitle="다이닝 페이지와 메뉴 장면 크게 보기" sceneKey="dining-page" build={build}
      renderLarge={start => <AmDiningPageScene startAt={start.at} startPaused={start.paused} inPopup />}
      stageAttributes={{ "data-kind": "editor" }} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <EditorStage device="tablet" tools={["페이지", "카테고리", "위젯", "메뉴"]} tree={TREE.map(row => row.es === "page" ? { ...row, page: "2" as const } : row)}
        shots={SHOTS} caption={INTRO} kicker="메뉴판 구조 › 페이지" title="Signature Course">
        <div className="am-es-fields" data-es="pane-page">
          <AmCard title="페이지 정보"><EditorField es="page-title" label="페이지 이름" /></AmCard>
          <AmCard title="PC·태블릿 배치">
            <div className="am-field">
              <span className="am-label">배치 열</span>
              <div className="am-dpage-tiles">
                <EditorTile es="columns-1" title="1열" sketch="1" chosen description="코스처럼 한 줄로 차례대로 읽는 구성에 좋아요." />
                <EditorTile es="columns-2" title="2열" sketch="2" description="단품·음료처럼 메뉴가 많을 때 좋아요." />
              </div>
            </div>
          </AmCard>
        </div>
        <div className="am-es-fields" data-es="pane-category" hidden>
          <AmCard title="종류">
            <div className="am-dpage-tiles">
              <EditorTile es="kind-plain" title="일반 카테고리" chosen description="메뉴를 묶기만 해요. 메뉴마다 사진과 가격이 보여요." />
              <EditorTile es="kind-course" title="코스" description="코스 이름 옆에 코스 가격이 보여요. 메뉴 사진은 숨겨져요." />
            </div>
          </AmCard>
          <AmCard title="카테고리 정보"><EditorField es="category-title" label="카테고리 이름" /></AmCard>
        </div>
        <div className="am-es-fields" data-es="pane-item" hidden>
          <div className="am-es-fields" data-es="item-fields">
            <AmCard title="기본 정보"><EditorField es="item-title" label="메뉴명" placeholder="예: 아메리카노, 바닐라 라떼, 티라미수" /></AmCard>
            <AmCard title="가격"><EditorField es="item-cost" label="가격" placeholder="4500" /></AmCard>
          </div>
        </div>
      </EditorStage>
    </AmScenePlayer>
  );
}
