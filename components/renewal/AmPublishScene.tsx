"use client";

import { useId } from "react";
import { Globe, Lock } from "@/app/components/ui/site-icon";
import { AmCard, AmStatus } from "@/components/renewal";
import type { GuidePlan } from "@/lib/usage-guides";
import AmScenePlayer, { type SceneClock, type SceneTimeline } from "./AmScenePlayer";
import { EditorField, EditorStage, editorStage } from "./EditorScene";

/**
 * 이용가이드 '만들고 공개하기' 장면 (2027-01-02): 메뉴를 넣어 저장하고, 공개 설정에서 공개로 바꿔 저장하면 손님이 볼 수 있다. 왼쪽은
 * 편집 단계 목록, 오른쪽 공개 상태 카드는 edit/page.tsx의 basicPublishForm을 그린 것이라 그 이름이 바뀌면 여기도 고친다.
 */
const INTRO = "손님에게 어떻게 보여줘요?";
const CAPTIONS = [
  "‘메뉴판 구성’에서 메뉴를 넣어요",
  "‘저장’을 눌러요",
  "‘공개 설정’을 눌러요",
  "‘공개’를 골라요",
  "한 번 더 ‘저장’을 눌러요",
  "이제 손님이 볼 수 있어요",
] as const;
const PLANS = {
  basic: { steps: ["기본 정보", "대표 영역", "메뉴판 구성", "디자인", "광고", "다국어", "공개 설정"], device: "phone", shot: "publish-menu", url: "real-matcha", name: "버터 크루아상", price: "3,800", last: "테이블 QR은 매장 운영에서 받아요" },
  dining: { steps: ["기본 정보", "커버 페이지", "메뉴판 구성", "디자인", "광고", "다국어", "공개 설정"], device: "tablet", shot: "cover-on", url: "maison-hazel", name: "한우 안심", price: "52,000", last: "테이블 QR은 매장 운영에서 받아요" },
  display: { steps: ["기본 정보", "메뉴판 구성", "디자인", "다국어", "공개 설정"], device: "tv", shot: "display-split", url: "summer-blue", name: "망고 빙수", price: "14,000", last: "TV에서 공개 주소를 열어요" },
} as const;
const typed = (text: string) => Array.from(text, (_, index) => text.slice(0, index + 1));

export default function AmPublishScene({ plan, startAt = 0, startPaused = false, inPopup = false }: {
  plan: GuidePlan;
  startAt?: number;
  startPaused?: boolean;
  inPopup?: boolean;
}) {
  const { steps, device, shot: result, url, name, price, last } = PLANS[plan];
  const group = useId(), menuStep = steps.findIndex(step => step === "메뉴판 구성"), publishStep = steps.length - 1;

  const build = (clock: SceneClock): SceneTimeline => {
    const { stage, wait } = clock;
    const { q, on, phone, cursor, say, write, focus, click, type, save, reset: start, end } = editorStage(clock, [result]);
    const field = (key: string) => q<HTMLInputElement>(key);
    const setCaption = (step: number) => say(step, CAPTIONS[step - 1]);
    const open = (index: number) => {
      steps.forEach((_, at) => { if (at === index) q(`step-${at}`).setAttribute("aria-current", "step"); else q(`step-${at}`).removeAttribute("aria-current"); });
      q("kicker").textContent = `${index + 1} / ${steps.length} 단계`; q("title").textContent = steps[index];
      q("pane-menu").hidden = index !== menuStep; q("pane-publish").hidden = index !== publishStep;
    };
    const pickState = (published: boolean) => { field("published").checked = published; field("draft").checked = !published; };
    const setLive = (live: boolean) => { q("live").hidden = !live; q("private").hidden = live; };

    const reset = () => {
      start(INTRO, result, () => { open(menuStep); pickState(false); setLive(false); field("menu-name").value = ""; field("menu-price").value = ""; });
      on(phone, false, "data-near");
    };
    // The still frame is the 공개 상태 card: the customer's screen alone would look like the other guides' pictures.
    const showResult = () => {
      reset(); stage.setAttribute("data-instant", "");
      on(phone, false); open(publishStep); pickState(true); setLive(true); write(4, CAPTIONS[3]);
      void focus(q("options"), 3).catch(() => {});
    };

    const play = async () => {
      reset();
      await wait(1900);
      on(phone, false); on(cursor, true);
      await setCaption(1);
      await focus(q("pane-menu"), 3);
      await click(field("menu-name"), undefined, 350); await type(field("menu-name"), typed(name), 90);
      await click(field("menu-price"), undefined, 350); await type(field("menu-price"), typed(price), 80);
      await wait(500);
      await setCaption(2);
      await save();
      await setCaption(3);
      await click(q(`step-${publishStep}`), undefined, 600);
      open(publishStep); await wait(700);
      await setCaption(4);
      await focus(q("options"), 3);
      await click(field("published"), () => pickState(true)); await wait(1100);
      await setCaption(5);
      await save();
      setLive(true); await focus(q("pane-publish"), 3, 700); await wait(1000);
      on(cursor, false); on(phone, true);
      await setCaption(6);
      await wait(2300);
      await say(0, last); await wait(1900);
      await end();
    };
    return { play, reset, showResult };
  };

  return (
    <AmScenePlayer label="메뉴판 구성에서 메뉴를 넣어 저장하고, 공개 설정에서 공개를 골라 한 번 더 저장하면 손님이 메뉴판을 볼 수 있는 장면" largeTitle="만들고 공개하기 장면 크게 보기"
      sceneKey={`publish-${plan}`} build={build}
      renderLarge={start => <AmPublishScene plan={plan} startAt={start.at} startPaused={start.paused} inPopup />}
      stageAttributes={{ "data-kind": "editor" }} startAt={startAt} startPaused={startPaused} inPopup={inPopup}>
      <EditorStage device={device} shots={[result]} caption={INTRO} kicker={`${menuStep + 1} / ${steps.length} 단계`} title={steps[menuStep]} side={
        <ol className="am-steps am-es-tree">
          {steps.map((step, index) => <li key={step}><span className="am-step" data-es={`step-${index}`}><span className="am-step-dot">{index + 1}</span>{step}</span></li>)}
        </ol>
      }>
        <div data-es="pane-menu">
          <AmCard title="새 메뉴"><div className="am-es-fields"><EditorField es="menu-name" label="메뉴명" placeholder="메뉴 이름을 적어요" /><EditorField es="menu-price" label="가격" placeholder="0" unit="원" /></div></AmCard>
        </div>
        <div data-es="pane-publish" hidden>
          <AmCard title="공개 상태" tools={<><span data-es="private"><AmStatus tone="draft">지금 비공개</AmStatus></span><span data-es="live" hidden><AmStatus tone="live">지금 공개 중</AmStatus></span></>}>
            <div className="am-publish-options am-es-publish" data-es="options">
              {([["draft", "비공개", "나만 미리볼 수 있어요.", Lock], ["published", "공개", "손님이 메뉴판을 볼 수 있어요.", Globe]] as const).map(([value, label, description, Icon]) => (
                <label key={value} className="am-publish-option">
                  <span className="am-publish-option-top">
                    <span className="am-publish-icon"><Icon size={22} aria-hidden="true" /></span>
                    <input type="radio" name={group} defaultChecked={value === "draft"} className="am-publish-radio" data-es={value} />
                  </span>
                  <strong>{label}</strong>
                  <span className="am-publish-desc">{description}</span>
                </label>
              ))}
            </div>
            <div className="am-publish-address"><span className="am-publish-address-label">공개 주소</span><strong>artimenu-site.vercel.app/menu/{url}</strong></div>
          </AmCard>
        </div>
      </EditorStage>
    </AmScenePlayer>
  );
}
