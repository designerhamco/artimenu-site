"use client";

import { Palette, Plus, Sparkles } from "@/app/components/ui/site-icon";
import { AmCard } from "@/components/renewal";
import type { GuidePlan } from "@/lib/usage-guides";
import AmScenePlayer, { type SceneClock, type SceneTimeline } from "./AmScenePlayer";
import { EditorField, EditorImageRow, EditorStage, EditorSteps, editorKicker, editorStage } from "./EditorScene";
import { sceneCamera } from "./SceneCaption";

/**
 * 이용가이드 '디자인과 알리기' 장면 셋 (2027-01-02): 디자인 바꾸기, 대표 이미지 넣기, 외국어 메뉴판. 디자인 편집 창과 손님 화면은
 * scripts/capture-guide-design.mjs가 찍은 실제 화면이고, 편집 칸은 BasicDesignWorkspace · FeaturedSlidesEditor ·
 * LocalizationSection의 부품을 그린 것이라 그 이름이 바뀌면 여기도 고친다.
 */
type SceneProps = { startAt?: number; startPaused?: boolean; inPopup?: boolean };
type Point = readonly [number, number];
/** Customer screens by plan, with the real places of the language button and of English (printed by the capture script). */
const SCREENS = {
  basic: { device: "phone", size: [390, 780], globe: [338, 48], english: [253, 145], color: "페이지 배경색", save: [366, 29], ko: "너티 크림 라떼", en: "Nutty Cream Latte" },
  dining: { device: "tablet", size: [1024, 640], globe: [57, 46], english: [50, 130], color: "본문 페이지 배경색", save: [572, 29], ko: "런치 코스", en: "Lunch Course" },
  display: { device: "tv", size: [1280, 720], globe: [1210, 675], english: [1188, 533], color: "페이지 배경색", save: [1231, 29], ko: "복숭아 아이스티", en: "Peach Iced Tea" },
} as const satisfies Record<GuidePlan, { device: "phone" | "tablet" | "tv"; size: Point; globe: Point; english: Point; color: string; save: Point; ko: string; en: string }>;
const FIRST = "기본 정보";
const FirstPane = () => <div data-es={`pane-${FIRST}`}><AmCard title="매장 정보"><EditorField es="store" label="매장명" placeholder="매장 이름" /></AmCard></div>;

const DESIGN_INTRO = "메뉴판 색을 바꾸고 싶어요";
/** Places in the 1440 × 900 design editor window, the same for every plan. */
const WINDOW = { swatch: [59, 309], spectrum: [159, 466], apply: [237, 646] } as const;

export function AmDesignScene({ plan, startAt = 0, startPaused = false, inPopup = false }: SceneProps & { plan: GuidePlan }) {
  const { device, save: saveAt, color } = SCREENS[plan];
  const before = plan === "basic" ? "design-basic-before" : `language-${plan}-ko`, after = `design-${plan}-after`, shots = [before, after], STEP = "디자인";
  const spots: Record<string, Point> = { ...WINDOW, "window-save": saveAt };

  const build = (clock: SceneClock): SceneTimeline => {
    const { stage, wait } = clock;
    const { q, on, phone, cursor, say, write, focus, click, shot, openStep, reset: start, end } = editorStage(clock, shots);
    const editor = q("window"), camera = sceneCamera(stage, q("window-world"));
    const view = (step: number) => [1, 2, 3].forEach(item => on(q(`window-${item}`), item === step));
    const reset = () => {
      start(DESIGN_INTRO, before, () => { openStep(plan, FIRST); on(editor, false); view(1); camera.home(); });
      on(phone, false, "data-near"); on(phone, true, "data-top");
    };
    const showResult = () => {
      reset(); stage.setAttribute("data-instant", "");
      on(phone, false); on(editor, true); view(3); write(4, "색을 고르고 ‘적용’을 눌러요");
    };
    const play = async () => {
      reset();
      await wait(1900);
      on(phone, false); on(cursor, true);
      await say(1, "‘디자인’을 눌러요");
      await click(q(`step-${STEP}`), () => openStep(plan, STEP), 600); await wait(500);
      await say(2, "‘디자인 편집 열기’를 눌러요");
      await focus(q(`pane-${STEP}`), 2.6);
      await click(q("open")); on(editor, true); await wait(1100);
      await say(3, `‘${color}’을 눌러요`);
      camera.to(300, 400, 1.9); await wait(700);
      await click(q("swatch"), () => view(2), 600); await wait(700);
      await say(4, "색을 고르고 ‘적용’을 눌러요");
      camera.to(300, 560, 1.9); await wait(600);
      await click(q("spectrum"), undefined, 500); await wait(300);
      await click(q("apply"), () => view(3), 600);
      camera.home(); await wait(1900);
      await say(5, "‘저장’을 눌러요");
      camera.to(saveAt[0], 60, 1.9); await wait(600);
      await click(q("window-save"), undefined, 700); await wait(700);
      shot(after); on(cursor, false); on(editor, false); on(phone, true);
      await say(6, "손님 화면도 바로 바뀌어요");
      await wait(2100);
      await say(0, "글꼴과 장식도 같은 곳에서 바꿔요"); await wait(1900);
      await end();
    };
    return { play, reset, showResult };
  };

  return (
    <AmScenePlayer label="편집 화면의 디자인에서 디자인 편집 창을 열고, 배경색을 골라 적용한 뒤 저장하면 손님 화면의 색이 바뀌는 장면" largeTitle="디자인 바꾸기 장면 크게 보기"
      sceneKey={`design-${plan}`} build={build} renderLarge={start => <AmDesignScene plan={plan} startAt={start.at} startPaused={start.paused} inPopup />}
      stageAttributes={{ "data-kind": "editor" }} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <EditorStage device={device} shots={shots} caption={DESIGN_INTRO} kicker={editorKicker(plan, FIRST)} title={FIRST} side={<EditorSteps plan={plan} />} layer={
        <div className="am-es-window" data-es="window">
          <div className="am-es-window-world" data-es="window-world">
            {/* eslint-disable-next-line @next/next/no-img-element -- fixed local guide captures shown by the timeline */}
            {[1, 2, 3].map(step => <img key={step} src={`/guides/editor/design-${plan}-${step}.jpg`} alt="" loading="lazy" decoding="async" data-es={`window-${step}`} />)}
            {Object.entries(spots).map(([name, [left, top]]) => <i key={name} style={{ left, top }} data-es={name} />)}
          </div>
        </div>
      }>
        <FirstPane />
        <div data-es={`pane-${STEP}`} hidden>
          <AmCard title="디자인 편집">
            <div className="am-design-launch">
              {/* eslint-disable-next-line @next/next/no-img-element -- fixed local guide capture */}
              <span className="am-design-thumb"><img src={`/guides/editor/${before}.jpg`} alt="" decoding="async" /></span>
              <span className="am-btn am-btn-primary" data-es="open"><Palette size={20} aria-hidden="true" />디자인 편집 열기</span>
            </div>
          </AmCard>
        </div>
      </EditorStage>
    </AmScenePlayer>
  );
}

const FEATURED_INTRO = "맨 위에 사진을 보여주고 싶어요";
const FEATURED_SHOTS = ["language-basic-ko", "design-basic-before"] as const;
const FEATURED_IMAGE = "/menu-templates/cafe_design_a/real-matcha-menu-featured.jpg";

export function AmFeaturedScene({ startAt = 0, startPaused = false, inPopup = false }: SceneProps) {
  const STEP = "대표 영역";
  const build = (clock: SceneClock): SceneTimeline => {
    const { stage, wait } = clock;
    const { q, on, phone, cursor, say, write, focus, click, shot, pick, openStep, save, reset: start, end } = editorStage(clock, FEATURED_SHOTS);
    const view = (state: "empty" | "editing" | "added") => {
      q("empty").hidden = state !== "empty"; q("slide").hidden = state === "empty"; q("slide-editor").hidden = state !== "editing";
      q("slide-image").hidden = state !== "added"; q("slide-state").hidden = state !== "editing"; q("slide-title").textContent = state === "added" ? "1. 대표 이미지" : "1. 새 대표 이미지";
    };
    const reset = () => {
      start(FEATURED_INTRO, FEATURED_SHOTS[0], () => { openStep("basic", FIRST); view("empty"); pick(null); });
      on(phone, false, "data-near"); on(phone, true, "data-top");
    };
    const showResult = () => { reset(); stage.setAttribute("data-instant", ""); shot(FEATURED_SHOTS[1]); write(6, "메뉴판 맨 위에 보여요"); };
    const play = async () => {
      reset();
      await wait(1900);
      on(phone, false); on(cursor, true);
      await say(1, "‘대표 영역’을 눌러요");
      await click(q(`step-${STEP}`), () => openStep("basic", STEP), 600); await wait(500);
      await say(2, "‘추가’를 눌러요");
      await focus(q(`pane-${STEP}`), 2.6);
      await click(q("slide-new"), () => view("editing")); await wait(500);
      await say(3, "‘파일 선택’에서 사진을 골라요");
      await focus(q("slide"), 2.6, 600, 460);
      await click(q("image-pick"), () => pick("matcha.jpg")); await wait(900);
      await say(4, "아래의 ‘추가’를 눌러요");
      await click(q("slide-add"), () => view("added")); await wait(900);
      await say(5, "‘저장’을 눌러요");
      await save();
      shot(FEATURED_SHOTS[1]); on(cursor, false); on(phone, true);
      await say(6, "메뉴판 맨 위에 보여요");
      await wait(2300);
      await say(0, "사진을 여러 장 넣으면 돌아가며 보여요"); await wait(1900);
      await end();
    };
    return { play, reset, showResult };
  };

  return (
    <AmScenePlayer label="편집 화면의 대표 영역에서 추가를 누르고 사진을 골라 저장하면 손님 메뉴판 맨 위에 사진이 보이는 장면" largeTitle="대표 이미지 넣기 장면 크게 보기"
      sceneKey="featured" build={build} renderLarge={start => <AmFeaturedScene startAt={start.at} startPaused={start.paused} inPopup />}
      stageAttributes={{ "data-kind": "editor" }} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <EditorStage shots={FEATURED_SHOTS} caption={FEATURED_INTRO} kicker={editorKicker("basic", FIRST)} title={FIRST} side={<EditorSteps plan="basic" />}>
        <FirstPane />
        <div data-es={`pane-${STEP}`} hidden>
          <AmCard title="대표 이미지·상품" tools={<span className="am-btn am-btn-sm" data-es="slide-new"><Plus size={16} aria-hidden="true" />추가</span>}>
            <p className="am-note" data-es="empty">아직 등록된 대표 이미지가 없어요.</p>
            <div className="am-slide" data-editing="true" data-es="slide" hidden>
              <div className="am-slide-row" data-new="true">
                {/* eslint-disable-next-line @next/next/no-img-element -- fixed local guide picture */}
                <span className="am-slide-thumb"><img src={FEATURED_IMAGE} alt="" decoding="async" data-es="slide-image" /></span>
                <strong className="am-slide-title" data-es="slide-title">1. 새 대표 이미지</strong>
                <span className="am-slide-state" data-es="slide-state">추가 중</span>
              </div>
              <div className="am-slide-editor" data-es="slide-editor">
                <EditorImageRow label="대표 이미지 1" src={FEATURED_IMAGE} />
                <div className="am-slide-editor-actions"><span className="am-btn">취소</span><span className="am-btn am-btn-primary" data-es="slide-add">추가</span></div>
              </div>
            </div>
          </AmCard>
        </div>
      </EditorStage>
    </AmScenePlayer>
  );
}

const LANGUAGE_INTRO = "외국 손님도 읽을 수 있을까요?";

export function AmLanguageScene({ plan, startAt = 0, startPaused = false, inPopup = false }: SceneProps & { plan: GuidePlan }) {
  const { device, size, globe, english, ko, en } = SCREENS[plan];
  const names = { ko: `language-${plan}-ko`, list: `language-${plan}-list`, en: `language-${plan}-en` }, shots = Object.values(names), STEP = "다국어";

  const build = (clock: SceneClock): SceneTimeline => {
    const { stage, wait } = clock;
    const { q, on, phone, cursor, finger, say, write, focus, click, touch, shot, openStep, save, reset: start, end } = editorStage(clock, shots);
    const chip = (tone: "none" | "draft" | "done", text: string) => { q("en-chip").dataset.tone = tone; q("en-chip").textContent = text; };
    const pickEnglish = (yes: boolean) => { on(q("en-tile"), yes); q<HTMLInputElement>("en-check").checked = yes; q("en-ai").hidden = !yes; chip("none", yes ? "번역 전" : "사용 안 함"); };
    const translate = (done: boolean) => { q("result").hidden = !done; q<HTMLInputElement>("en-name").value = done ? en : ""; if (done) chip("draft", "초안 · 저장 필요"); };
    const reset = () => {
      start(LANGUAGE_INTRO, names.ko, () => { openStep(plan, FIRST); pickEnglish(false); translate(false); });
      on(phone, false, "data-near"); on(phone, true, "data-top");
    };
    const showResult = () => { reset(); stage.setAttribute("data-instant", ""); shot(names.list); write(6, "손님이 언어를 골라요"); };
    const play = async () => {
      reset();
      await wait(1900);
      on(phone, false); on(cursor, true);
      await say(1, "‘다국어’를 눌러요");
      await click(q(`step-${STEP}`), () => openStep(plan, STEP), 600); await wait(400);
      await say(2, "보여줄 언어를 골라요");
      await focus(q("tiles"), 2.6);
      await click(q("en-check"), () => pickEnglish(true)); await wait(700);
      await say(3, "‘저장’을 눌러요");
      await save();
      await say(4, "‘AI 번역’을 눌러요");
      await focus(q("tiles"), 2.6);
      await click(q("en-ai")); chip("draft", "번역 중"); await wait(1100);
      translate(true); await wait(300);
      await focus(q("result"), 2.4); await wait(900);
      await say(5, "번역을 보고 한 번 더 저장해요");
      await save(); chip("done", "저장됨");
      on(cursor, false); on(phone, true);
      await say(6, "손님이 언어를 골라요"); await wait(400);
      const pointer = device === "tv" ? cursor : finger;
      await touch(globe, 650, size, pointer); shot(names.list); await wait(700);
      await touch(english, 500, size, pointer); shot(names.en); on(pointer, false); await wait(1900);
      await say(0, "번역은 직접 고칠 수도 있어요"); await wait(1700);
      await end();
    };
    return { play, reset, showResult };
  };

  return (
    <AmScenePlayer label="편집 화면의 다국어에서 영어를 골라 저장하고 AI 번역을 누른 뒤 다시 저장하면, 손님이 메뉴판에서 영어를 골라 보는 장면" largeTitle="외국어 메뉴판 장면 크게 보기"
      sceneKey={`language-${plan}`} build={build} renderLarge={start => <AmLanguageScene plan={plan} startAt={start.at} startPaused={start.paused} inPopup />}
      stageAttributes={{ "data-kind": "editor" }} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <EditorStage device={device} shots={shots} caption={LANGUAGE_INTRO} kicker={editorKicker(plan, FIRST)} title={FIRST} side={<EditorSteps plan={plan} />}>
        <FirstPane />
        <div className="am-es-pane" data-es={`pane-${STEP}`} hidden>
          <AmCard title="언어">
            <div className="am-lang-tiles" data-es="tiles">
              {([["en", "영어", "English"], ["zh", "중국어", "中文"]] as const).map(([locale, label, native]) => (
                <div key={locale} className="am-lang-tile" data-es={`${locale}-tile`}>
                  <span className="am-lang-top"><span className="am-lang-name"><strong>{label}</strong><span>{native}</span></span><input type="checkbox" className="am-lang-check" aria-label={label} readOnly data-es={`${locale}-check`} /></span>
                  <span className="am-lang-bottom"><span className="am-lang-chip" data-tone="none" data-es={`${locale}-chip`}>사용 안 함</span><span className="am-ai-link" data-es={`${locale}-ai`} hidden><Sparkles size={14} aria-hidden="true" />AI 번역 · 1</span></span>
                </div>
              ))}
            </div>
          </AmCard>
          <div data-es="result" hidden>
            <AmCard title="번역 확인·수정">
              <div className="am-l10n-row">
                <div className="am-l10n-orig"><span className="am-l10n-k">메뉴명 · 한국어</span><span className="am-l10n-v">{ko}</span></div>
                <div className="am-l10n-input"><span className="am-l10n-k">English</span><input className="am-input" aria-label="영어 메뉴명" readOnly data-es="en-name" /></div>
              </div>
            </AmCard>
          </div>
        </div>
      </EditorStage>
    </AmScenePlayer>
  );
}
