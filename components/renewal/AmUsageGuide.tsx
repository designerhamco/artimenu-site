"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ChevronDown, ChevronLeft } from "@/app/components/ui/site-arrow";
import {
  GUIDE_CATEGORIES,
  GUIDE_PLANS,
  GUIDE_VIDEOS,
  getGuideCard,
  getGuidePoster,
  getGuideSections,
  normalizeGuidePlan,
  guideVideoKey,
  type GuideControl,
  type GuideScreen,
  type GuideStep,
  type GuidePlan,
  type GuideSection,
} from "@/lib/usage-guides";
import { AmNotice } from ".";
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

const sectionsOf = (plan: GuidePlan) => getGuideSections(plan, GUIDE_DEVICE, GUIDE_BROWSER);
/** `#dining-cover` opens one guide (also as `#basic-cover`, its address while both plans shared a tab); any other hash shows the list. */
function findGuide(hash: string) {
  const asked = hash.replace(/^#/, "");
  for (const id of [asked, asked.replace(/^basic-/, "dining-")])
    for (const { id: plan } of GUIDE_PLANS) {
      const section = sectionsOf(plan).find(item => `${plan}-${item.id}` === id);
      if (section) return { id, plan, section };
    }
  return null;
}
const subscribeHash = (change: () => void) => { window.addEventListener("hashchange", change); return () => window.removeEventListener("hashchange", change); };

function Poster({ src, time }: { src: string; time?: string }) {
  return (
    <span className="am-ug-poster">
      {/* eslint-disable-next-line @next/next/no-img-element -- fixed local guide picture */}
      <img src={src} alt="" width={960} height={523} loading="lazy" decoding="async" />
      {time ? <span className="am-ug-time"><span className="sr-only">영상 길이 </span>{time}</span> : null}
    </span>
  );
}

/** PC only: every guide by category at the left, beside the picture list and beside an open guide. */
function GuideSide({ plan, openId }: { plan: GuidePlan; openId?: string }) {
  const sections = sectionsOf(plan);
  return (
    <nav className="am-ug-side" aria-label="가이드 목록">
      <a href="#guide-list" aria-current={openId ? undefined : "true"}>전체 가이드</a>
      {GUIDE_CATEGORIES.map(category => {
        const guides = sections.filter(section => getGuideCard(plan, section.id).category === category.id);
        if (!guides.length) return null;
        return (
          <div key={category.id}>
            <p id={`guide-side-${category.id}`}>{category.label}</p>
            <ul aria-labelledby={`guide-side-${category.id}`}>
              {guides.map(section => {
                const id = `${plan}-${section.id}`;
                return <li key={id}><a href={`#${id}`} aria-current={openId === id ? "true" : undefined}>{section.title}</a></li>;
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

/** 그림 목록: one group per category, each guide a picture that opens its video. */
function GuideList({ plan }: { plan: GuidePlan }) {
  const sections = sectionsOf(plan);
  return GUIDE_CATEGORIES.map(category => {
    const guides = sections.filter(section => getGuideCard(plan, section.id).category === category.id);
    if (!guides.length) return null;
    return (
      <section key={category.id} className="am-ug-group" aria-labelledby={`guide-${category.id}`}>
        <h2 id={`guide-${category.id}`}>{category.label} <i>{guides.length}</i></h2>
        <p>{category.lead}</p>
        <ul>
          {guides.map(section => {
            const id = `${plan}-${section.id}`, card = getGuideCard(plan, section.id);
            return (
              <li key={id}>
                <a href={`#${id}`} className="am-ug-card" data-guide-card={id}>
                  <Poster src={getGuidePoster(plan, section.id)} time={card.time} />
                  <span className="am-ug-copy">
                    <strong className="am-ug-name">{section.title}</strong>
                    <span className="am-ug-line">{card.line}</span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </section>
    );
  });
}

/** One guide: a short text, an optional switch, the scene, one thing to know and the folded written steps. */
function GuideArticle({ section, plan, os, onOsChange }: {
  section: GuideSection;
  plan: GuidePlan;
  os: GuideOs;
  onOsChange: (os: GuideOs) => void;
}) {
  const id = `${plan}-${section.id}`, card = getGuideCard(plan, section.id);
  const sections = sectionsOf(plan);
  const next = sections[sections.findIndex(item => item.id === section.id) + 1];
  const entry = GUIDE_OS.find(item => item.id === os)?.entry;
  const shortcut = section.shortcuts?.find(item => item.device === entry);
  const [screen, setScreen] = useState<GuideScreen>(section.screens?.[0]?.id ?? "tv");
  const sectionSteps = section.screens?.find(item => item.id === screen)?.steps ?? section.steps;
  const tip = card.tip ?? section.note;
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
    <article id={id} className="am-ug-watch" tabIndex={-1} aria-labelledby={`${id}-title`} data-guide-article>
      <p className="am-ug-kicker">{GUIDE_CATEGORIES.find(item => item.id === card.category)?.label}</p>
      <h2 id={`${id}-title`}>{section.title}</h2>
      <p className="am-ug-text">{card.text ?? section.body}</p>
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
      <div className="am-sup-scene" data-guide-media>{scene()}</div>
      {tip ? <AmNotice role="note"><strong>알아 두세요</strong> {tip}</AmNotice> : null}
      <details className="am-ug-steps">
        <summary>순서를 글로 보기<ChevronDown size={18} aria-hidden="true" /></summary>
        <ol>{(section.button ?? sectionSteps).map((step, stepIndex) => <li key={stepIndex}>{stepText(step)}</li>)}</ol>
        {shortcut ? <p>단축키: {shortcut.commands.map(command => `${command.label} ${command.keys.join(" + ")}`).join(", ")}</p> : null}
        {card.tip && section.note ? <p>{section.note}</p> : null}
      </details>
      {next ? (
        <a href={`#${plan}-${next.id}`} className="am-ug-next">
          <Poster src={getGuidePoster(plan, next.id)} />
          <span><small>다음 가이드</small><strong>{next.title}</strong></span>
        </a>
      ) : null}
    </article>
  );
}

/** 이용가이드 (2027-01-02, 그림 목록 시안 B): plan segment, the guide menu at the left on PC, then the picture list or, with a guide in the address, that one guide. */
export default function AmUsageGuide({ initialPlan = "basic", help }: { initialPlan?: GuidePlan; help?: ReactNode }) {
  const [picked, setPicked] = useState<GuidePlan>(() => normalizeGuidePlan(initialPlan));
  const [os, setOs] = useState<GuideOs>("windows");
  const open = findGuide(useSyncExternalStore(subscribeHash, () => window.location.hash, () => ""));
  const openId = open?.id, plan = open?.plan ?? picked;
  const top = useRef<HTMLDivElement>(null), last = useRef<string | undefined>(undefined);

  // The list keeps the plan of the guide it was opened from (a link may open a display guide first).
  const openPlan = open?.plan;
  if (openPlan && openPlan !== picked) setPicked(openPlan);

  // Opening a guide shows it from its top; going back returns to its picture in the list.
  useEffect(() => {
    const before = last.current;
    last.current = openId;
    if (openId) {
      top.current?.scrollIntoView({ behavior: "instant" });
      document.getElementById(openId)?.focus({ preventScroll: true });
    } else if (before) {
      const card = document.querySelector<HTMLElement>(`[data-guide-card="${before}"]`);
      card?.scrollIntoView({ block: "center", behavior: "instant" });
      card?.focus({ preventScroll: true });
    }
  }, [openId]);

  const choose = (next: GuidePlan) => {
    setPicked(next);
    if (!open) return;
    last.current = undefined;
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- same-page hash; the router does not fire hashchange
    window.location.assign("#guide-list");
  };

  return (
    <div data-usage-guide>
      <AmSupportTop active="/guides" title="이용가이드" lead="30초 영상으로 하나씩 따라 해 보세요." />
      <div className="am-sup-body">
        <div className="am-sup-wrap am-ug" id="guide-list" ref={top}>
          <div className="am-sup-plan">
            <div className="am-sup-seg" role="group" aria-label="플랜별 사용가이드">
              {GUIDE_PLANS.map(entry => (
                <button key={entry.id} type="button" aria-pressed={plan === entry.id} onClick={() => choose(entry.id)}>
                  {entry.label}
                </button>
              ))}
            </div>
          </div>
          <div className="am-ug-two">
            <GuideSide plan={plan} openId={openId} />
            <div className="am-ug-main">
              {open ? (
                <>
                  <a href="#guide-list" className="am-ug-back"><ChevronLeft size={18} aria-hidden="true" />전체 가이드</a>
                  <GuideArticle key={open.id} section={open.section} plan={open.plan} os={os} onOsChange={setOs} />
                </>
              ) : <GuideList plan={plan} />}
            </div>
          </div>
          {help}
        </div>
      </div>
    </div>
  );
}
