"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "@/app/components/ui/site-arrow";
import {
  GUIDE_PLANS,
  GUIDE_TRACKS,
  GUIDE_VIDEOS,
  findGuide,
  getGuide,
  getGuideCard,
  getGuideGroups,
  getGuidePoster,
  normalizeGuidePlan,
  guideVideoKey,
  type GuideControl,
  type GuideGroup,
  type GuideId,
  type GuideScreen,
  type GuideStep,
  type GuidePlan,
  type GuideTrackId,
} from "@/lib/usage-guides";
import { AmNotice, AmTag } from ".";
import { AmSupportTop } from "./AmSupport";
import AmGuideScene from "./AmGuideScene";
import AmCardTerminalScene from "./AmCardTerminalScene";
import { AmCallsScene, AmCounterScene, AmKitchenScene } from "./AmShopServiceScene";
import { AmOrderOnScene, AmTableQrScene } from "./AmShopSetupScene";
import AmDisplayGuideScene from "./AmDisplayGuideScene";
import { AmCreditScene, AmPasswordScene, AmTwoFactorScene } from "./AmAccountScene";
import { AmBillingDetailScene, AmSubscriptionCancelScene } from "./AmBillingScene";
import { AmPickupScene, AmPrintScene } from "./AmPrintPickupScene";
import AmStaffPermissionScene from "./AmStaffPermissionScene";
import AmStaffScene from "./AmStaffScene";

// The editor scene carries the real editor card, so it loads only when its guide is on the page.
const loading = () => <div className="am-gs" aria-hidden="true" />;
const AmOrderOptionScene = dynamic(() => import("./AmOrderOptionScene"), { ssr: false, loading });
const AmTimeSaleScene = dynamic(() => import("./AmTimeSaleScene"), { ssr: false, loading });
const AmPriceColumnScene = dynamic(() => import("./AmPriceColumnScene"), { ssr: false, loading });
const AmCoverPageScene = dynamic(() => import("./AmCoverPageScene"), { ssr: false, loading });
const AmDiningPageScene = dynamic(() => import("./AmDiningPageScene"), { ssr: false, loading });
const AmCourseScene = dynamic(() => import("./AmCourseScene"), { ssr: false, loading });
const AmPublishScene = dynamic(() => import("./AmPublishScene"), { ssr: false, loading });
const AmDesignScene = dynamic(() => import("./AmLookScene").then(module => module.AmDesignScene), { ssr: false, loading });
const AmFeaturedScene = dynamic(() => import("./AmLookScene").then(module => module.AmFeaturedScene), { ssr: false, loading });
const AmLanguageScene = dynamic(() => import("./AmLookScene").then(module => module.AmLanguageScene), { ssr: false, loading });
const AmWidgetScene = dynamic(() => import("./AmNoticeScene").then(module => module.AmWidgetScene), { ssr: false, loading });
const AmAdScene = dynamic(() => import("./AmNoticeScene").then(module => module.AmAdScene), { ssr: false, loading });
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

/** Title, card and picture of one guide. */
function guideOf(id: GuideId) {
  const { plan, section } = getGuide(id);
  return { plan, section, card: getGuideCard(plan, section.id), poster: getGuidePoster(plan, section.id) };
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

/** Which menus a group is for, where no menu type is picked above. */
function PlanTags({ plans }: { plans?: readonly GuidePlan[] }) {
  if (!plans) return null;
  return <span className="am-ug-tags">{GUIDE_PLANS.filter(plan => plans.includes(plan.id)).map(plan => <AmTag key={plan.id}>{plan.label}</AmTag>)}</span>;
}

/** PC only: every guide of the track by group at the left, beside the picture list and beside an open guide. */
function GuideSide({ groups, openId }: { groups: readonly GuideGroup[]; openId?: GuideId }) {
  return (
    <nav className="am-ug-side" aria-label="가이드 목록">
      {groups.map((group, index) => (
        <div key={group.label}>
          <p id={`guide-side-${index}`}>{group.label}</p>
          <ul aria-labelledby={`guide-side-${index}`}>
            {group.guides.map(id => <li key={id}><a href={`#${id}`} aria-current={openId === id ? "true" : undefined}>{guideOf(id).section.title}</a></li>)}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** 그림 목록: one section per group, each guide a picture that opens its video. */
function GuideList({ groups }: { groups: readonly GuideGroup[] }) {
  return groups.map((group, index) => (
    <section key={group.label} className="am-ug-group" aria-labelledby={`guide-group-${index}`}>
      <h2 id={`guide-group-${index}`}>{group.label} <i>{group.guides.length}</i><PlanTags plans={group.plans} /></h2>
      <ul>
        {group.guides.map(id => {
          const { section, card, poster } = guideOf(id);
          return (
            <li key={id}>
              <a href={`#${id}`} className="am-ug-card" data-guide-card={id}>
                <Poster src={poster} time={card.time} />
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
  ));
}

/** The neighbours of an open guide in its track's list; the first and last have one side only. */
function GuidePager({ id, groups }: { id: GuideId; groups: readonly GuideGroup[] }) {
  const all = groups.flatMap(group => group.guides), at = all.indexOf(id);
  const link = (target: GuideId | undefined, side: "prev" | "next") => {
    if (!target) return null;
    const { section, poster } = guideOf(target);
    return (
      <a href={`#${target}`} className="am-ug-step" data-side={side}>
        {side === "prev" ? <ChevronLeft size={18} aria-hidden="true" /> : null}
        <Poster src={poster} />
        <span><small>{side === "prev" ? "이전 가이드" : "다음 가이드"}</small><strong>{section.title}</strong></span>
        {side === "next" ? <ChevronRight size={18} aria-hidden="true" /> : null}
      </a>
    );
  };
  if (all.length < 2) return null;
  return <nav className="am-ug-pager" aria-label="이전 · 다음 가이드">{link(all[at - 1], "prev")}{link(all[at + 1], "next")}</nav>;
}

/** One guide: a short text, an optional switch, the scene, one thing to know and the neighbouring guides. The written steps
 *  are for screen readers only, because the captions in the scene already say them (2027-01-02, user request). */
function GuideArticle({ id, groups, group, os, onOsChange }: {
  id: GuideId;
  groups: readonly GuideGroup[];
  group: string;
  os: GuideOs;
  onOsChange: (os: GuideOs) => void;
}) {
  const { plan, section, card } = guideOf(id);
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
      case "publish": return <AmPublishScene plan={plan} />;
      case "design": return <AmDesignScene plan={plan} />;
      case "featured": return <AmFeaturedScene />;
      case "language": return <AmLanguageScene plan={plan} />;
      case "widget": return <AmWidgetScene />;
      case "ad": return plan === "display" ? null : <AmAdScene plan={plan} />;
      case "table": return <AmTableQrScene />;
      case "order-on": return <AmOrderOnScene />;
      case "counter": return <AmCounterScene />;
      case "kitchen": return <AmKitchenScene />;
      case "calls": return <AmCallsScene />;
      case "staff": return <AmStaffScene />;
      case "staff-permission": return <AmStaffPermissionScene />;
      case "billing": return <AmBillingDetailScene />;
      case "subscription-cancel": return <AmSubscriptionCancelScene />;
      case "ai-credit": return <AmCreditScene />;
      case "password": return <AmPasswordScene />;
      case "two-factor": return <AmTwoFactorScene />;
      case "print": return <AmPrintScene />;
      case "pickup": return <AmPickupScene />;
      case "card": return <AmCardTerminalScene />;
      case "connection": return <AmDisplayGuideScene screen={screen} />;
      case "zoom": return <AmGuideScene scene="zoom" os={os} />;
      case "fullscreen": return <AmGuideScene scene={plan === "display" ? "display-fullscreen" : "fullscreen"} os={os} />;
    }
  };

  return (
    <article id={id} className="am-ug-watch" tabIndex={-1} aria-labelledby={`${id}-title`} data-guide-article>
      <p className="am-ug-kicker">{group}<PlanTags plans={groups.find(item => item.label === group)?.plans} /></p>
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
      {tip ? (
        <AmNotice role="note">
          <strong>알아 두세요</strong> {tip}
          {card.link ? <> <a href={`#${card.link.guide}`} className="am-ug-more">{card.link.label} ›</a></> : null}
        </AmNotice>
      ) : null}
      <div className="sr-only">
        <p>순서</p>
        <ol>{(section.button ?? sectionSteps).map((step, stepIndex) => <li key={stepIndex}>{stepText(step)}</li>)}</ol>
        {shortcut ? <p>단축키: {shortcut.commands.map(command => `${command.label} ${command.keys.join(" + ")}`).join(", ")}</p> : null}
      </div>
      <GuidePager id={id} groups={groups} />
    </article>
  );
}

/** 이용가이드 (2027-01-02, 세 갈래 시안): 메뉴판 편집 · 화면에 띄우기 · 매장 운영, a menu-type segment for 메뉴판 편집 only, the guide
 *  menu at the left on PC, then the picture list or, with a guide in the address, that one guide. */
export default function AmUsageGuide({ initialPlan = "basic", help }: { initialPlan?: GuidePlan; help?: ReactNode }) {
  const [pickedPlan, setPickedPlan] = useState<GuidePlan>(() => normalizeGuidePlan(initialPlan));
  const [pickedTrack, setPickedTrack] = useState<GuideTrackId>("edit");
  const [os, setOs] = useState<GuideOs>("windows");
  const open = findGuide(useSyncExternalStore(subscribeHash, () => window.location.hash, () => ""));
  const openId = open?.id, track = open?.track ?? pickedTrack;
  const plan = open?.track === "edit" ? open.plan : pickedPlan;
  const groups = getGuideGroups(track, plan), note = GUIDE_TRACKS.find(item => item.id === track)?.note;
  const top = useRef<HTMLDivElement>(null), last = useRef<string | undefined>(undefined);

  // The list keeps the track and menu type of the guide it was opened from.
  if (track !== pickedTrack) setPickedTrack(track);
  if (plan !== pickedPlan) setPickedPlan(plan);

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

  // On phones the chosen category stays in sight while the row scrolls sideways.
  const tracks = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = tracks.current, button = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && button) row.scrollLeft = button.offsetLeft - (row.clientWidth - button.offsetWidth) / 2;
  }, [track]);

  /** Another track or menu type shows its list. */
  const showList = () => {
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
          <div className="am-ug-tracks" ref={tracks} role="group" aria-label="가이드 종류">
            {GUIDE_TRACKS.map(entry => (
              <button key={entry.id} type="button" aria-pressed={track === entry.id} onClick={() => { setPickedTrack(entry.id); showList(); }}>{entry.label}</button>
            ))}
          </div>
          {track === "edit" ? (
            <div className="am-ug-plan">
              <p id="guide-plan-label">어떤 메뉴판인가요?</p>
              <div className="am-sup-texttabs" role="group" aria-labelledby="guide-plan-label">
                {GUIDE_PLANS.map(entry => (
                  <button key={entry.id} type="button" aria-pressed={plan === entry.id} onClick={() => { setPickedPlan(entry.id); showList(); }}>
                    {entry.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <div className="am-ug-two">
            <GuideSide groups={groups} openId={openId} />
            <div className="am-ug-main">
              {open ? (
                <>
                  <a href="#guide-list" className="am-ug-back"><ChevronLeft size={18} aria-hidden="true" />목록으로</a>
                  <GuideArticle key={open.id} id={open.id} groups={groups} group={open.group} os={os} onOsChange={setOs} />
                </>
              ) : (
                <>
                  {note ? <AmNotice role="note">{note}</AmNotice> : null}
                  <GuideList groups={groups} />
                </>
              )}
            </div>
          </div>
          {help}
        </div>
      </div>
    </div>
  );
}
