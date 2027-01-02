"use client";

import { ArrowDown, ArrowUp } from "@/app/components/ui/site-arrow";
import { X } from "@/app/components/ui/site-icon";
import { AmCard } from "@/components/renewal";
import type { GuidePlan } from "@/lib/usage-guides";
import AmScenePlayer, { type SceneClock, type SceneTimeline } from "./AmScenePlayer";
import { EditorField, EditorImageRow, EditorStage, EditorSteps, editorKicker, editorStage } from "./EditorScene";

/**
 * 이용가이드 '위젯 넣기 · 광고 띄우기' 장면 (2027-01-02). 편집 칸은 MenuWidgetDraftEditor · MenuPopupSettingsForm의 부품을 그린 것이라
 * 그 이름이 바뀌면 여기도 고친다. 광고 그림과 손님 화면은 scripts/capture-guide-notice.mjs가 찍는다.
 */
type SceneProps = { startAt?: number; startPaused?: boolean; inPopup?: boolean };

const WIDGET_INTRO = "메뉴 사이에 소식을 넣고 싶어요";
const WIDGET_SHOTS = ["widget-off", "widget-on"] as const;
const WIDGET_IMAGE = "/menu-templates/cafe_design_a/malcha_present.jpg";
const TREE = [
  { name: "MATCHA SIGNATURE", count: 4, es: "first" }, { name: "새 위젯", price: "위젯", es: "widget" }, { name: "CLASSIC COFFEE", count: 4 },
  { name: "NON-COFFEE", count: 4 }, { name: "ADE", count: 4 }, { name: "BAKERY", count: 6 },
] as const;
const TYPES = ["이미지", "텍스트", "이미지 + 텍스트"] as const, TYPE = TYPES[2];
const TITLE = ["텀", "텀블", "텀블러", "텀블러 ", "텀블러 할", "텀블러 할인"];
const BODY = ["텀블러", "텀블러를 가져", "텀블러를 가져오시면", "텀블러를 가져오시면 500원", "텀블러를 가져오시면 500원 할인", "텀블러를 가져오시면 500원 할인해 드려요."];

export function AmWidgetScene({ startAt = 0, startPaused = false, inPopup = false }: SceneProps) {
  const build = (clock: SceneClock): SceneTimeline => {
    const { stage, wait } = clock;
    const { q, on, phone, cursor, say, write, focus, click, type, shot, choose, pick, select, save, reset: start, end } = editorStage(clock, WIDGET_SHOTS);
    const input = (name: string) => q<HTMLInputElement>(name);
    const pickType = (name: string) => { choose(TYPES, name); q("text-card").hidden = name !== TYPE; };
    const open = (yes: boolean) => {
      q("widget").hidden = !yes; q("pane-widget").hidden = !yes; q("pane-category").hidden = yes;
      q("kicker").textContent = yes ? "새 위젯" : "카테고리"; q("title").textContent = yes ? "이미지 위젯" : "MATCHA SIGNATURE"; select(yes ? "widget" : "first");
    };
    const reset = () => start(WIDGET_INTRO, WIDGET_SHOTS[0], () => {
      open(false); pickType("이미지"); pick(null); input("w-title").value = ""; input("w-body").value = ""; q("widget-name").textContent = "새 위젯";
    });
    const showResult = () => { reset(); on(phone, false, "data-near"); stage.setAttribute("data-instant", ""); shot(WIDGET_SHOTS[1]); write(6, "메뉴 사이에 보여요"); };
    const play = async () => {
      reset();
      await wait(1900);
      on(phone, false); on(cursor, true);
      await say(1, "‘메뉴판 구성’에서 ‘위젯’을 눌러요");
      await click(q("add-위젯"), () => open(true), 700); await wait(700);
      await say(2, "‘이미지 + 텍스트’를 골라요");
      await focus(q("types"), 2.6);
      await click(q(TYPE), () => pickType(TYPE)); await wait(600);
      await say(3, "‘파일 선택’에서 사진을 골라요");
      await focus(q("image"), 2.6);
      await click(q("image-pick"), () => pick("tumbler.jpg")); await wait(900);
      await say(4, "제목과 내용을 적어요");
      await focus(q("text-fields"), 2.6);
      await click(q("w-title"), undefined, 350);
      await type(input("w-title"), TITLE, 100, word => { q("widget-name").textContent = word; q("title").textContent = word; });
      await click(q("w-body"), undefined, 350); await type(input("w-body"), BODY, 130); await wait(700);
      await say(5, "‘저장’을 눌러요");
      await save();
      on(cursor, false); on(phone, false, "data-near"); on(phone, true);
      await say(6, "메뉴 사이에 보여요");
      await wait(500); on(phone, true, "data-near"); shot(WIDGET_SHOTS[1]); await wait(2200);
      await say(0, "왼쪽 목록에서 끌면 자리가 바뀌어요"); await wait(1900);
      await end();
    };
    return { play, reset, showResult };
  };

  return (
    <AmScenePlayer label="메뉴판 구성에서 위젯을 누르고 사진과 글을 넣어 저장하면, 손님 메뉴판의 메뉴 사이에 텀블러 할인 소식이 보이는 장면" largeTitle="위젯 넣기 장면 크게 보기"
      sceneKey="widget" build={build} renderLarge={start => <AmWidgetScene startAt={start.at} startPaused={start.paused} inPopup />}
      stageAttributes={{ "data-kind": "editor" }} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <EditorStage tree={TREE} tools={["카테고리", "메뉴", "위젯"]} kicker="카테고리" title="MATCHA SIGNATURE" shots={WIDGET_SHOTS} caption={WIDGET_INTRO}>
        <div data-es="pane-category"><AmCard title="카테고리 정보"><EditorField es="category" label="카테고리명" placeholder="MATCHA SIGNATURE" /></AmCard></div>
        <div className="am-es-pane" data-es="pane-widget" hidden>
          <AmCard title="위젯">
            <div className="am-field" data-es="types">
              <span className="am-label">유형</span>
              <div className="am-segment">{TYPES.map(name => <button key={name} type="button" aria-pressed={name === "이미지"} data-es={name}>{name}</button>)}</div>
            </div>
          </AmCard>
          <AmCard title="이미지"><EditorImageRow label="위젯 이미지" src={WIDGET_IMAGE} /></AmCard>
          <div data-es="text-card" hidden>
            <AmCard title="텍스트">
              <div className="am-es-fields" data-es="text-fields">
                <EditorField es="w-title" label="제목" placeholder="예: 매장 이용 안내" />
                <EditorField es="w-body" label="본문" placeholder="예: 계절 메뉴와 매장 소식을 확인해 주세요." />
              </div>
            </AmCard>
          </div>
        </div>
      </EditorStage>
    </AmScenePlayer>
  );
}

const AD_INTRO = "새 메뉴를 크게 알리고 싶어요", FIRST = "기본 정보", STEP = "광고";
/** Customer screens by plan, with the real place of the ad's close button (printed by the capture script). */
const ADS = {
  basic: { device: "phone", size: [390, 780], close: [344, 196], file: "latte.jpg" },
  dining: { device: "tablet", size: [1024, 640], close: [722, 50], file: "duck.jpg" },
} as const;

export function AmAdScene({ plan, startAt = 0, startPaused = false, inPopup = false }: SceneProps & { plan: Exclude<GuidePlan, "display"> }) {
  const { device, size, close, file } = ADS[plan], off = `ad-${plan}-off`, shown = `ad-${plan}-on`, shots = [off, shown];
  const build = (clock: SceneClock): SceneTimeline => {
    const { stage, wait } = clock;
    const { q, on, phone, cursor, finger, say, write, focus, click, touch, shot, openStep, save, reset: start, end } = editorStage(clock, shots);
    const fill = (image: boolean) => { q("ad-row").hidden = !image; q("ad-count").textContent = `${image ? 1 : 0}/3`; };
    const turn = (yes: boolean) => q("ad-switch").setAttribute("data-state", yes ? "checked" : "unchecked");
    const top = () => { on(phone, false, "data-near"); on(phone, true, "data-top"); };
    const reset = () => { start(AD_INTRO, off, () => { openStep(plan, FIRST); fill(false); turn(false); }); top(); };
    const showResult = () => { reset(); stage.setAttribute("data-instant", ""); shot(shown); write(5, "메뉴판을 열면 먼저 보여요"); };
    const play = async () => {
      reset();
      await wait(1900);
      on(phone, false); on(cursor, true);
      await say(1, "‘광고’를 눌러요");
      await click(q(`step-${STEP}`), () => openStep(plan, STEP), 600); await wait(500);
      await say(2, "‘이미지 추가’에서 그림을 골라요");
      await focus(q("ad-card"), 2.6);
      await click(q("ad-add"), () => fill(true)); await wait(1200);
      await say(3, "스위치를 켜요");
      await click(q("ad-switch"), () => turn(true)); await wait(900);
      await say(4, "‘저장’을 눌러요");
      await save(2);
      on(cursor, false); on(phone, true);
      await say(5, "메뉴판을 열면 먼저 보여요");
      shot(shown); await wait(2200);
      await say(0, "손님은 ✕를 눌러 닫아요");
      await touch(close, 600, size); shot(off); on(finger, false); await wait(1300);
      await say(0, "세 장까지 차례로 보여줄 수 있어요"); await wait(1900);
      await end();
    };
    return { play, reset, showResult };
  };

  return (
    <AmScenePlayer label="편집 화면의 광고에서 그림을 올리고 스위치를 켜서 저장하면, 손님이 메뉴판을 열 때 광고가 먼저 보이고 닫기를 누르면 메뉴판이 보이는 장면" largeTitle="광고 띄우기 장면 크게 보기"
      sceneKey={`ad-${plan}`} build={build} renderLarge={start => <AmAdScene plan={plan} startAt={start.at} startPaused={start.paused} inPopup />}
      stageAttributes={{ "data-kind": "editor" }} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <EditorStage device={device} shots={shots} caption={AD_INTRO} kicker={editorKicker(plan, FIRST)} title={FIRST} side={<EditorSteps plan={plan} />}>
        <div data-es={`pane-${FIRST}`}><AmCard title="매장 정보"><EditorField es="store" label="매장명" placeholder="매장 이름" /></AmCard></div>
        <div data-es={`pane-${STEP}`} hidden>
          <div data-es="ad-card">
            <AmCard title="광고 팝업" tools={<span className="am-switch" data-state="unchecked" data-es="ad-switch"><span className="am-switch-thumb" /></span>}>
              <div className="am-ad-list">
                <div className="am-ad-row" data-es="ad-row" hidden>
                  <span className="am-ad-num">1</span>
                  {/* eslint-disable-next-line @next/next/no-img-element -- fixed local guide picture */}
                  <span className="am-ad-thumb"><img src={`/guides/editor/ad-${plan}.jpg`} alt="" decoding="async" /></span>
                  <span className="am-ad-name">{file}</span>
                  <span className="am-ad-actions">
                    <span className="am-btn am-btn-icon am-btn-sm"><ArrowUp size={16} aria-hidden="true" /></span><span className="am-btn am-btn-icon am-btn-sm"><ArrowDown size={16} aria-hidden="true" /></span>
                    <span className="am-btn am-btn-sm">변경</span><span className="am-btn am-btn-icon am-btn-sm"><X size={16} aria-hidden="true" /></span>
                  </span>
                </div>
                <span className="am-ad-add" data-es="ad-add">+ 이미지 추가 <span data-es="ad-count">0/3</span></span>
              </div>
            </AmCard>
          </div>
        </div>
      </EditorStage>
    </AmScenePlayer>
  );
}
