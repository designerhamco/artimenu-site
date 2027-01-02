"use client";

import { AmCard } from "@/components/renewal";
import AmScenePlayer, { type SceneClock, type SceneTimeline } from "./AmScenePlayer";
import { EditorField, EditorImageRow, EditorStage, editorStage } from "./EditorScene";

/**
 * 이용가이드 다이닝 '커버 페이지' 장면 (2027-01-02): 커버 페이지 탭에서 켜고 제목 · 설명 · 이미지를 넣어 저장한다. 왼쪽은 편집 단계
 * 목록, 오른쪽은 edit/page.tsx의 diningCoverForm을 그린 것이라 그 이름이나 순서가 바뀌면 여기도 고친다. 손님 화면은
 * scripts/capture-guide-pages.mjs가 찍은 메종 헤이즐이다.
 */
const LABEL = "편집 화면의 커버 페이지 단계에서 커버 페이지를 켜고 제목과 설명을 적은 뒤 커버 이미지를 골라 저장하면, 손님이 메뉴판을 열 때 커버가 맨 먼저 보이는 장면";
const INTRO = "첫 화면에 분위기를 담으려면?";
const CAPTIONS = [
  "‘커버 페이지’를 눌러요",
  "커버 페이지를 켜요",
  "제목과 설명을 적어요",
  "커버 이미지를 골라요",
  "‘저장’을 눌러요",
  "손님이 맨 먼저 보는 화면이에요",
] as const;
const LAST = "색과 글꼴은 ‘디자인’에서 바꿔요";
const STEPS = ["기본 정보", "커버 페이지", "메뉴판 구성", "디자인", "광고", "다국어", "공개 설정"] as const;
const SHOTS = ["cover-off", "cover-on"] as const;

export default function AmCoverPageScene({ startAt = 0, startPaused = false, inPopup = false }: {
  startAt?: number;
  startPaused?: boolean;
  inPopup?: boolean;
}) {
  const build = (clock: SceneClock): SceneTimeline => {
    const { stage, wait } = clock;
    const { q, on, phone, cursor, say, write, focus, click, type, shot, pick, save, reset: start, end } = editorStage(clock, SHOTS);
    const field = (name: string) => q<HTMLInputElement>(name);
    const setCaption = (step: number) => say(step, CAPTIONS[step - 1]);
    const open = (index: number) => {
      STEPS.forEach((_, at) => { if (at === index) q(`step-${at}`).setAttribute("aria-current", "step"); else q(`step-${at}`).removeAttribute("aria-current"); });
      q("kicker").textContent = `${index + 1} / ${STEPS.length} 단계`; q("title").textContent = STEPS[index];
      q("pane-basic").hidden = index !== 0; q("pane-cover").hidden = index !== 1;
    };
    const turn = (yes: boolean) => { q("switch").setAttribute("data-state", yes ? "checked" : "unchecked"); on(q("fields"), !yes, "data-locked"); on(q("background"), !yes, "data-locked"); };

    const reset = () => start(INTRO, "cover-off", () => {
      open(0); turn(false); pick(null); field("shop").value = "MAISON HAZEL"; field("cover-title").value = ""; field("cover-text").value = "";
    });
    const showResult = () => { reset(); stage.setAttribute("data-instant", ""); shot("cover-on"); write(6, CAPTIONS[5]); };

    const play = async () => {
      reset();
      await wait(1200); shot("cover-on"); await wait(1400);
      on(phone, false); on(cursor, true);
      await setCaption(1);
      await click(q("step-1"), undefined, 600);
      open(1); await wait(500); shot("cover-off");
      await setCaption(2);
      await focus(q("switch"), 2.5);
      await click(q("switch"), () => turn(true)); await wait(500);
      await setCaption(3);
      await focus(q("fields"), 2.7);
      await click(field("cover-title"), undefined, 350); await type(field("cover-title"), ["MAI", "MAISON", "MAISON HA", "MAISON HAZEL"], 130);
      await click(field("cover-text"), undefined, 350); await type(field("cover-text"), ["촛불", "촛불 아래,", "촛불 아래, 천천히", "촛불 아래, 천천히 이어지는", "촛불 아래, 천천히 이어지는 프렌치 디너"], 150);
      await wait(600);
      await setCaption(4);
      await focus(q("image"), 2.7);
      await click(q("image-pick"), () => pick("촛불 테이블.jpg")); await wait(900);
      await setCaption(5);
      await save(4);
      on(cursor, false); on(phone, true);
      await setCaption(6);
      await wait(600); shot("cover-on"); await wait(2000);
      await say(0, LAST); await wait(1900);
      await end();
    };
    return { play, reset, showResult };
  };

  return (
    <AmScenePlayer label={LABEL} largeTitle="다이닝 커버 페이지 장면 크게 보기" sceneKey="dining-cover" build={build}
      renderLarge={start => <AmCoverPageScene startAt={start.at} startPaused={start.paused} inPopup />}
      stageAttributes={{ "data-kind": "editor" }} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <EditorStage device="tablet" shots={SHOTS} caption={INTRO} kicker={`1 / ${STEPS.length} 단계`} title={STEPS[0]} side={
        <ol className="am-steps am-es-tree">
          {STEPS.map((name, index) => <li key={name}><span className="am-step" data-es={`step-${index}`}><span className="am-step-dot">{index + 1}</span>{name}</span></li>)}
        </ol>
      }>
        <div data-es="pane-basic"><AmCard title="매장 정보"><EditorField es="shop" label="매장명" /></AmCard></div>
        <div className="am-es-fields" data-es="pane-cover" hidden>
          <AmCard title="커버 페이지" tools={<span className="am-switch" data-state="unchecked" data-es="switch"><span className="am-switch-thumb" /></span>}>
            <div className="am-es-fields" data-es="fields">
              <EditorField es="cover-title" label="커버 제목" placeholder="예: 오늘의 대표 메뉴" />
              <EditorField es="cover-text" label="커버 설명" placeholder="예: 매장의 대표 메뉴와 추천 구성을 소개해보세요." />
            </div>
          </AmCard>
          <div data-es="background"><AmCard title="커버 배경"><EditorImageRow label="커버 이미지" src="/menu-templates/dining_maison_hazel_a/cover.webp" /></AmCard></div>
        </div>
      </EditorStage>
    </AmScenePlayer>
  );
}
