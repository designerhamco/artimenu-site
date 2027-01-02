"use client";

import { AmCard } from "@/components/renewal";
import AmScenePlayer, { type SceneClock, type SceneTimeline } from "./AmScenePlayer";
import { EditorField, EditorImageRow, EditorStage, EditorTile, editorStage } from "./EditorScene";

/**
 * 이용가이드 디스플레이 '페이지 만들기' 장면 (2027-01-02): 페이지를 더하고 이미지 + 메뉴 분할형으로 정한 뒤 이미지와 메뉴를 넣어
 * 저장한다. 오른쪽 칸은 DisplayPagePane과 MenuManagementSection의 카드를 그린 것이라 그 이름이나 순서가 바뀌면 여기도 고친다.
 * 손님 화면은 scripts/capture-guide-pages.mjs가 찍은 썸머블루다.
 */
const LABEL = "메뉴판 구성에서 페이지를 추가하고 이름을 시그니처 추천으로 적은 뒤 이미지 + 메뉴 분할형을 고르고 이미지와 카테고리, 메뉴를 넣어 저장하면, 매장 TV에 이미지와 메뉴가 함께 보이는 장면";
const INTRO = "TV에 보여줄 화면을 더하려면?";
const CAPTIONS = [
  "‘+ 페이지’를 눌러요",
  "페이지 이름을 적어요",
  "화면 구성을 골라요",
  "이미지를 골라요",
  "‘+ 카테고리’로 묶음을 만들어요",
  "‘+ 메뉴’로 이름과 가격을 적어요",
  "‘저장’을 눌러요",
  "TV에 새 화면이 생겼어요",
] as const;
const LAST = "포스터는 ‘프로모션 페이지’로";
const TREE = [
  { name: "전체 메뉴", page: "full", meta: "메뉴 · 전체 메뉴", es: "opened" },
  { name: "새 페이지 2", page: "split", meta: "메뉴 · 전체 메뉴", es: "page" },
  { name: "새 카테고리 1", count: 0, nested: true, es: "category" },
  { name: "새 메뉴", nested: true, es: "item" },
  { name: "청포도 라임 에이드", price: "6.3", nested: true, es: "more-0" },
  { name: "레몬 바질 에이드", price: "6", nested: true, es: "more-1" },
  { name: "SUMMER TEA", count: 4, nested: true, es: "more-2" },
] as const;
const ADDED = ["page", "category", "item", "more-0", "more-1", "more-2"] as const;
const PANES = ["page", "category", "item"] as const;
const TILES = ["layout-full", "layout-split"] as const;
const SHOTS = ["display-full", "display-split", "display-promo"] as const;

export default function AmDisplayPageScene({ startAt = 0, startPaused = false, inPopup = false }: {
  startAt?: number;
  startPaused?: boolean;
  inPopup?: boolean;
}) {
  const build = (clock: SceneClock): SceneTimeline => {
    const { stage, wait } = clock;
    const { q, on, phone, cursor, say, write, focus, click, type, shot, choose, pick, select, save, reset: start, end } = editorStage(clock, SHOTS);
    const field = (name: string) => q<HTMLInputElement>(name);
    const setCaption = (step: number) => say(step, CAPTIONS[step - 1]);
    const show = (pane: (typeof PANES)[number], kicker: string, title: string) => {
      PANES.forEach(name => { q(`pane-${name}`).hidden = name !== pane; });
      q("kicker").textContent = kicker; q("title").textContent = title;
    };
    const add = (row: (typeof PANES)[number], kicker: string) => { q(row).hidden = false; select(row); show(row, kicker, q(`${row}-name`).textContent ?? ""); };
    const named = (row: string) => (word: string) => { q(`${row}-name`).textContent = word; q("title").textContent = word; };
    const split = (yes: boolean) => {
      choose(TILES, yes ? "layout-split" : "layout-full"); q("split-fields").hidden = !yes;
      q("page-meta").textContent = yes ? "메뉴 · 이미지 + 메뉴 분할" : "메뉴 · 전체 메뉴";
      q("page").querySelector(".am-tv > i")!.setAttribute("data-fill", yes ? "image" : "list");
    };

    const reset = () => start(INTRO, "display-full", () => {
      ADDED.forEach(name => { q(name).hidden = true; });
      q("page-name").textContent = "새 페이지 2"; q("category-name").textContent = field("category-title").value = "새 카테고리 1"; q("category-count").textContent = "0";
      q("item-name").textContent = "새 메뉴"; q("item-price").textContent = ""; field("item-title").value = ""; field("item-cost").value = "";
      split(false); pick(null); select("opened"); show("page", "메뉴판 구조 › 페이지", "전체 메뉴"); field("page-title").value = "전체 메뉴";
    });
    const showResult = () => { reset(); stage.setAttribute("data-instant", ""); shot("display-split"); write(8, CAPTIONS[7]); };

    const play = async () => {
      reset();
      await wait(900); shot("display-split"); await wait(1400);
      on(phone, false); on(cursor, true);
      await setCaption(1);
      await click(q("add-페이지"), () => { add("page", "메뉴판 구조 › 페이지"); field("page-title").value = "새 페이지 2"; }, 600);
      await wait(600); shot("display-full");
      await setCaption(2);
      await focus(field("page-title"), 2.6);
      await click(field("page-title"), undefined, 350); await type(field("page-title"), ["시그", "시그니처", "시그니처 추천"], 160, named("page"));
      await wait(400);
      await setCaption(3);
      await focus(q("layout-split"), 2.1, 600, 400);
      await click(q("layout-split"), () => split(true)); await wait(600);
      await setCaption(4);
      await focus(q("image"), 2.7);
      await click(q("image-pick"), () => pick("여름 에이드.jpg")); await wait(700);
      await setCaption(5);
      await focus(q("add-카테고리"), 1.875, 500);
      await click(q("add-카테고리"), () => add("category", "카테고리"), 350); await wait(200);
      await focus(field("category-title"), 2.3, 500);
      await click(field("category-title"), undefined, 300); await type(field("category-title"), ["FRESH", "FRESH ADE", "FRESH ADE & JUICE"], 150, named("category"));
      await wait(300);
      await setCaption(6);
      await focus(q("add-메뉴"), 1.875, 500);
      await click(q("add-메뉴"), () => { add("item", "FRESH ADE & JUICE › 메뉴"); q("category-count").textContent = "1"; }, 350); await wait(200);
      await focus(q("item-fields"), 2.1, 500);
      await click(field("item-title"), undefined, 300); await type(field("item-title"), ["자몽", "자몽 허니", "자몽 허니 에이드"], 140, named("item"));
      await click(field("item-cost"), undefined, 300); await type(field("item-cost"), ["6", "6.", "6.2"], 120);
      q("item-price").textContent = "6.2"; await wait(300);
      await focus(q("category"), 2, 500);
      for (const [index, name] of ["more-0", "more-1", "more-2"].entries()) { q(name).hidden = false; q("category-count").textContent = ["2", "3", "6"][index]; await wait(320); }
      await wait(300);
      await setCaption(7);
      await save(13);
      on(cursor, false); on(phone, true);
      await setCaption(8);
      await wait(400); shot("display-split"); await wait(1900);
      await say(0, LAST); shot("display-promo"); await wait(2000);
      await end();
    };
    return { play, reset, showResult };
  };

  return (
    <AmScenePlayer label={LABEL} largeTitle="디스플레이 페이지 만들기 장면 크게 보기" sceneKey="display-page" build={build}
      renderLarge={start => <AmDisplayPageScene startAt={start.at} startPaused={start.paused} inPopup />}
      stageAttributes={{ "data-kind": "editor" }} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <EditorStage device="tv" tools={["페이지", "카테고리", "메뉴"]} tree={TREE} shots={SHOTS} caption={INTRO} kicker="메뉴판 구조 › 페이지" title="전체 메뉴">
        <div className="am-es-fields" data-es="pane-page">
          <AmCard title="페이지 정보"><EditorField es="page-title" label="페이지 이름" /></AmCard>
          <AmCard title="화면 종류">
            <div className="am-dpage-tiles">
              <EditorTile es="type-menu" title="메뉴 페이지" chosen description="카테고리와 메뉴를 보여줘요." />
              <EditorTile es="type-promo" title="프로모션 페이지" description="신메뉴·이벤트 포스터나 영상을 화면 가득 보여줘요." />
            </div>
          </AmCard>
          <AmCard title="화면 구성">
            <div className="am-dpage-tiles">
              <EditorTile es="layout-full" title="전체 메뉴형" sketch="full" chosen description="화면 전체를 메뉴 목록으로 써요." />
              <EditorTile es="layout-split" title="이미지 + 메뉴 분할형" sketch="split" description="절반은 이미지, 절반은 메뉴 목록이에요." />
            </div>
            <div className="am-dpage-sub" data-es="split-fields" hidden>
              <div className="am-field"><span className="am-label">이미지 위치</span><div className="am-segment"><button type="button" aria-pressed="true">왼쪽</button><button type="button" aria-pressed="false">오른쪽</button></div></div>
              <EditorImageRow label="분할 이미지" src="/guides/editor/display-split.jpg" fit="0 50%" />
            </div>
          </AmCard>
        </div>
        <div data-es="pane-category" hidden><AmCard title="카테고리 정보"><EditorField es="category-title" label="카테고리 이름" /></AmCard></div>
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
