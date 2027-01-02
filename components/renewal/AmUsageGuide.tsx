"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type ReactNode } from "react";
import {
  GUIDE_PLANS,
  GUIDE_VIDEOS,
  getGuideSections,
  normalizeGuidePlan,
  guideVideoKey,
  type GuideControl,
  type GuideScreen,
  type GuideStep,
  type GuidePlan,
  type GuideTabPlan,
  type GuideSection,
} from "@/lib/usage-guides";
import { AmSupportTop } from "./AmSupport";
import AmGuideScene from "./AmGuideScene";
import AmCardTerminalScene from "./AmCardTerminalScene";
import AmDisplayGuideScene from "./AmDisplayGuideScene";

// The editor scene carries the real editor card, so it loads only when its guide is on the page.
const loading = () => <div className="am-gs" aria-hidden="true" />;
const AmOrderOptionScene = dynamic(() => import("./AmOrderOptionScene"), { ssr: false, loading });
const AmTimeSaleScene = dynamic(() => import("./AmTimeSaleScene"), { ssr: false, loading });
const AmPriceColumnScene = dynamic(() => import("./AmPriceColumnScene"), { ssr: false, loading });
const AmCoverPageScene = dynamic(() => import("./AmCoverPageScene"), { ssr: false, loading });
const AmDiningPageScene = dynamic(() => import("./AmDiningPageScene"), { ssr: false, loading });
const AmCourseScene = dynamic(() => import("./AmCourseScene"), { ssr: false, loading });
const AmDisplayPageScene = dynamic(() => import("./AmDisplayPageScene"), { ssr: false, loading });

const GUIDE_DEVICE = "windows";
const GUIDE_BROWSER = "chrome";

/** Shortcut entries are labelled per computer; the OS switch picks one. */
const GUIDE_OS = [
  { id: "windows", label: "Windows · Linux", entry: "Windows·Linux" },
  { id: "mac", label: "Mac", entry: "Mac" },
] as const;
type GuideOs = (typeof GUIDE_OS)[number]["id"];

const CONTROL_LABELS: Record<GuideControl, string> = {
  more: "더보기", fullscreen: "전체 화면", "menu-fullscreen": "전체 화면", "menu-fullscreen-wide": "전체 화면으로 보기", "zoom-in": "확대", "zoom-out": "축소",
};
const stepText = (step: GuideStep) => typeof step === "string" ? step : step.map(part => typeof part === "string" ? part : CONTROL_LABELS[part.control]).join("");

/** Title, an optional switch and the scene: its captions say the steps (2027-01-02). Screen readers get them as text. */
function GuideArticle({ section, plan, index, os, onOsChange }: {
  section: GuideSection;
  plan: GuidePlan;
  index: number;
  os: GuideOs;
  onOsChange: (os: GuideOs) => void;
}) {
  const entry = GUIDE_OS.find(item => item.id === os)?.entry;
  const shortcut = section.shortcuts?.find(item => item.device === entry);
  const titleId = `${plan}-${section.id}-title`;
  const [screen, setScreen] = useState<GuideScreen>(section.screens?.[0]?.id ?? "tv");
  const sectionSteps = section.screens?.find(item => item.id === screen)?.steps ?? section.steps;
  const video = GUIDE_VIDEOS[guideVideoKey(plan, GUIDE_DEVICE, GUIDE_BROWSER, section.id)];
  const scene = () => {
    if (video)
      return (
        <video className="am-sup-vid" controls playsInline preload="none" poster={video.poster} aria-label={`${section.title} 안내 영상`}>
          <source src={video.src} />
          <track kind="captions" src={video.captionsSrc} srcLang="ko" label="한국어 자막" default />
        </video>
      );
    switch (section.id) {
      case "order-option": return <AmOrderOptionScene />;
      case "time-sale": return <AmTimeSaleScene />;
      case "price-column": return <AmPriceColumnScene />;
      case "cover": return <AmCoverPageScene />;
      case "page": return plan === "display" ? <AmDisplayPageScene /> : <AmDiningPageScene />;
      case "course": return <AmCourseScene />;
      case "card": return <AmCardTerminalScene />;
      case "connection": return <AmDisplayGuideScene screen={screen} />;
      case "zoom": return <AmGuideScene scene="zoom" os={os} />;
      case "fullscreen": return <AmGuideScene scene={plan === "display" ? "display-fullscreen" : "fullscreen"} os={os} />;
    }
  };

  return (
    <article id={`${plan}-${section.id}`} className="am-sup-ga" tabIndex={-1} aria-labelledby={titleId} data-guide-article>
      <span className="am-sup-no">GUIDE {String(index + 1).padStart(2, "0")}</span>
      <h2 id={titleId}>{section.title}</h2>
      {section.screens ? (
        <div className="am-sup-os" role="group" aria-label="화면 종류">
          {section.screens.map(item => (
            <button key={item.id} type="button" aria-pressed={screen === item.id} onClick={() => setScreen(item.id)}>{item.label}</button>
          ))}
        </div>
      ) : null}
      {section.shortcuts ? (
        <div className="am-sup-os" role="group" aria-label="컴퓨터 종류">
          {GUIDE_OS.map(item => (
            <button key={item.id} type="button" aria-pressed={os === item.id} onClick={() => onOsChange(item.id)}>{item.label}</button>
          ))}
        </div>
      ) : null}
      <div id={plan === "basic" ? `dining-${section.id}` : undefined} className="am-sup-scene" data-guide-media>{scene()}</div>
      <div className="sr-only">
        <p>{section.body}</p>
        <ol>{(section.button ?? sectionSteps).map((step, stepIndex) => <li key={stepIndex}>{stepText(step)}</li>)}</ol>
        {shortcut ? <p>단축키: {shortcut.commands.map(command => `${command.label} ${command.keys.join(" + ")}`).join(", ")}</p> : null}
        {section.note ? <p>{section.note}</p> : null}
      </div>
    </article>
  );
}

/** 이용가이드 (SupGuide canvas, 2026-12-05): plan segment, sticky guide list with help links, one card per guide. */
export default function AmUsageGuide({ initialPlan = "basic", help }: { initialPlan?: GuidePlan; help?: ReactNode }) {
  const [plan, setPlan] = useState<GuideTabPlan>(() => normalizeGuidePlan(initialPlan));
  const [os, setOs] = useState<GuideOs>("windows");
  const sections = getGuideSections(plan, GUIDE_DEVICE, GUIDE_BROWSER);
  const [current, setCurrent] = useState<string>(`${plan}-${sections[0]?.id}`);

  useEffect(() => {
    const articles = [...document.querySelectorAll<HTMLElement>("[data-guide-article]")];
    if (!articles.length) return;
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setCurrent(visible[0].target.id);
    }, { rootMargin: "-20% 0px -60% 0px" });
    for (const article of articles) observer.observe(article);
    return () => observer.disconnect();
  }, [plan]);

  return (
    <div data-usage-guide>
      <AmSupportTop active="/guides" title="이용가이드" lead="메뉴판을 만들고, 매장 화면에 띄우고, 기기를 연결하는 방법이에요." />
      <div className="am-sup-body">
        <div className="am-sup-wrap">
          <div className="am-sup-plan">
            <div className="am-sup-seg" role="group" aria-label="플랜별 사용가이드">
              {GUIDE_PLANS.map(entry => (
                <button key={entry.id} type="button" aria-pressed={plan === entry.id} onClick={() => { setPlan(entry.id); setCurrent(`${entry.id}-${getGuideSections(entry.id, GUIDE_DEVICE, GUIDE_BROWSER)[0]?.id}`); }}>
                  {entry.label.replace("•", " · ")}
                </button>
              ))}
            </div>
          </div>
          <div className="am-sup-two">
            <nav className="am-sup-side" aria-label="이 페이지의 가이드">
              <p className="am-sup-side-title" aria-hidden="true">이 페이지의 가이드</p>
              {/* Phones pick the guide from one select instead of the button row (2026-12-30). */}
              <select className="am-select am-sup-toc-select" aria-label="가이드 고르기" value={current} onChange={event => {
                const id = event.currentTarget.value;
                setCurrent(id);
                document.getElementById(id)?.scrollIntoView();
              }}>
                {sections.map((section, index) => <option key={section.id} value={`${plan}-${section.id}`}>{`${String(index + 1).padStart(2, "0")} ${section.title}`}</option>)}
              </select>
              <div className="am-sup-toc">
                {sections.map((section, index) => (
                  <a key={section.id} href={`#${plan}-${section.id}`} aria-current={current === `${plan}-${section.id}` ? "location" : undefined}>
                    <i>{String(index + 1).padStart(2, "0")}</i>{section.title}
                  </a>
                ))}
                <span aria-disabled="true"><i>+</i>추가 가이드 준비 중</span>
              </div>
              {help}
            </nav>
            <div>
              {sections.map((section, index) => (
                <GuideArticle key={`${plan}-${section.id}`} section={section} plan={plan} index={index} os={os} onOsChange={setOs} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
