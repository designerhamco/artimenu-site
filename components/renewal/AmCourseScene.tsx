"use client";

import { AmCard } from "@/components/renewal";
import AmScenePlayer, { type SceneClock, type SceneTimeline } from "./AmScenePlayer";
import { EditorField, EditorStage, EditorTile, editorStage } from "./EditorScene";

/**
 * 이용가이드 다이닝 '코스' 장면 (2027-01-02): 카테고리의 종류를 코스로 바꾸고 이름과 코스 가격을 적은 뒤 요리를 차례로 넣는다.
 * 오른쪽 칸은 MenuManagementSection의 종류 · 카테고리 정보 · 코스 가격 카드를 그린 것이라 그 이름이나 순서가 바뀌면 여기도
 * 고친다. 손님 화면은 scripts/capture-guide-pages.mjs가 찍은 오브테이블의 Aube signature다.
 */
const LABEL = "메뉴판 구성에서 카테고리를 추가하고 종류를 코스로 바꾼 뒤 이름 Aube signature와 코스 가격 185,000원을 적고 요리를 차례로 넣어 저장하면, 손님 메뉴판에 코스 가격 하나와 요리 이름이 보이는 장면";
const INTRO = "코스를 가격 하나로 보여주려면?";
const CAPTIONS = [
  "‘+ 카테고리’를 눌러요",
  "종류에서 ‘코스’를 골라요",
  "코스 이름을 적어요",
  "코스 가격을 적어요",
  "‘+ 메뉴’로 요리를 차례로 넣어요",
  "‘저장’을 눌러요",
  "코스 가격 하나만 보여요",
] as const;
const LAST = "주문도 코스 하나로 받아요";
const NAME = "Aube signature";
const DISHES = ["Cold starter", "Warm starter", "Fish", "Main", "Dessert"] as const;
const TREE = [
  { name: "Signature Course", page: "1", meta: "1열 · 가운데 정렬", es: "opened" },
  { name: "새 카테고리 1", count: 0, nested: true, es: "category" },
  { name: "새 메뉴", nested: true, es: "item" },
  ...DISHES.map((name, index) => ({ name, nested: true, es: `dish-${index}` })),
] as const;
const PANES = ["page", "category", "item"] as const;
const TILES = ["kind-plain", "kind-course"] as const;
const SHOTS = ["dining-course"] as const;

export default function AmCourseScene({ startAt = 0, startPaused = false, inPopup = false }: {
  startAt?: number;
  startPaused?: boolean;
  inPopup?: boolean;
}) {
  const build = (clock: SceneClock): SceneTimeline => {
    const { stage, wait } = clock;
    const { q, on, phone, cursor, say, write, focus, click, type, choose, select, save, reset: start, end } = editorStage(clock, SHOTS);
    const field = (name: string) => q<HTMLInputElement>(name);
    const setCaption = (step: number) => say(step, CAPTIONS[step - 1]);
    const show = (pane: (typeof PANES)[number], kicker: string, title: string) => {
      PANES.forEach(name => { q(`pane-${name}`).hidden = name !== pane; });
      q("kicker").textContent = kicker; q("title").textContent = title;
    };
    const named = (row: string) => (word: string) => { q(`${row}-name`).textContent = word; q("title").textContent = word; };
    const course = (yes: boolean) => {
      choose(TILES, yes ? "kind-course" : "kind-plain"); q("price-card").hidden = !yes;
      q("category-title-label").textContent = yes ? "코스 이름" : "카테고리 이름"; q("info").querySelector(".am-card-title h2, .am-card-title h3, .am-card-title strong")!.textContent = yes ? "코스 정보" : "카테고리 정보";
      if (!q("pane-category").hidden) q("kicker").textContent = yes ? "코스" : "카테고리";
    };

    const reset = () => start(INTRO, "dining-course", () => {
      ["category", "item", ...DISHES.map((_, index) => `dish-${index}`)].forEach(name => { q(name).hidden = true; });
      course(false); q("category-name").textContent = field("category-title").value = "새 카테고리 1"; q("category-count").textContent = "0"; field("course-price").value = "";
      q("item-name").textContent = "새 메뉴"; field("item-title").value = ""; field("item-text").value = "";
      field("page-title").value = "Signature Course"; select("opened"); show("page", "메뉴판 구조 › 페이지", "Signature Course");
    }, true);
    const showResult = () => { reset(); stage.setAttribute("data-instant", ""); write(7, CAPTIONS[6]); };

    const play = async () => {
      reset();
      await wait(2200);
      on(phone, false); on(cursor, true);
      await setCaption(1);
      await click(q("add-카테고리"), () => { q("category").hidden = false; select("category"); show("category", "카테고리", "새 카테고리 1"); }, 600);
      await wait(500); on(phone, false, "data-close");
      await setCaption(2);
      await focus(q("kind-course"), 2.3);
      await click(q("kind-course"), () => course(true)); await wait(600);
      await setCaption(3);
      await focus(field("category-title"), 2.6);
      await click(field("category-title"), undefined, 350); await type(field("category-title"), ["Au", "Aube", "Aube sig", NAME], 140, named("category"));
      await wait(400);
      await setCaption(4);
      await focus(field("course-price"), 2.7);
      await click(field("course-price"), undefined, 350); await type(field("course-price"), ["1", "185", "18500", "185000"], 120);
      await wait(600);
      await setCaption(5);
      await focus(q("add-메뉴"), 1.875, 500);
      await click(q("add-메뉴"), () => { q("item").hidden = false; select("item"); show("item", `${NAME} › 메뉴`, "새 메뉴"); q("category-count").textContent = "1"; }, 350);
      await wait(300);
      await focus(q("item-fields"), 2.2, 500);
      await click(field("item-title"), undefined, 300); await type(field("item-title"), ["Amuse", "Amuse-bouche"], 180, named("item"));
      await click(field("item-text"), undefined, 300); await type(field("item-text"), ["제주 성게", "제주 성게 · 감태", "제주 성게 · 감태 · 유자"], 160);
      await wait(300);
      await focus(q("item"), 2, 500);
      for (let index = 0; index < DISHES.length; index += 1) { q(`dish-${index}`).hidden = false; q("category-count").textContent = String(index + 2); await wait(260); }
      await wait(500);
      await setCaption(6);
      await save(7);
      on(cursor, false); on(phone, true);
      await setCaption(7);
      await wait(900); on(phone, true, "data-close"); await wait(2000);
      await say(0, LAST); await wait(1700);
      await end();
    };
    return { play, reset, showResult };
  };

  return (
    <AmScenePlayer label={LABEL} largeTitle="다이닝 코스 장면 크게 보기" sceneKey="dining-course" build={build}
      renderLarge={start => <AmCourseScene startAt={start.at} startPaused={start.paused} inPopup />}
      stageAttributes={{ "data-kind": "editor" }} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <EditorStage device="tablet" tools={["페이지", "카테고리", "위젯", "메뉴"]} tree={TREE} shots={SHOTS} caption={INTRO} kicker="메뉴판 구조 › 페이지" title="Signature Course">
        <div data-es="pane-page"><AmCard title="페이지 정보"><EditorField es="page-title" label="페이지 이름" /></AmCard></div>
        <div className="am-es-fields" data-es="pane-category" hidden>
          <AmCard title="종류">
            <div className="am-dpage-tiles">
              <EditorTile es="kind-plain" title="일반 카테고리" chosen description="메뉴를 묶기만 해요. 메뉴마다 사진과 가격이 보여요." />
              <EditorTile es="kind-course" title="코스" description="코스 이름 옆에 코스 가격이 보여요. 메뉴 사진은 숨겨져요." />
            </div>
          </AmCard>
          <div data-es="info"><AmCard title="카테고리 정보"><EditorField es="category-title" label="카테고리 이름" /></AmCard></div>
          <div data-es="price-card" hidden><AmCard title="코스 가격"><EditorField es="course-price" label="코스 가격" placeholder="180000" unit="원" /></AmCard></div>
        </div>
        <div data-es="pane-item" hidden>
          <AmCard title="기본 정보">
            <div className="am-es-fields" data-es="item-fields">
              <EditorField es="item-title" label="메뉴명" placeholder="예: 아메리카노, 바닐라 라떼, 티라미수" />
              <EditorField es="item-text" label="메뉴 설명" placeholder="간단한 설명을 입력하세요" />
            </div>
          </AmCard>
        </div>
      </EditorStage>
    </AmScenePlayer>
  );
}
