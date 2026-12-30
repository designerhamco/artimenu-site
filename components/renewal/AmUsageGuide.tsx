"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";
import { EllipsisVertical, Fullscreen, Info, Minus, Play, Plus } from "@/app/components/ui/site-icon";
import { ArrowUpRight, ChevronDown } from "@/app/components/ui/site-arrow";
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
  type GuideVideo,
} from "@/lib/usage-guides";
import InfoTooltip from "@/components/ui/InfoTooltip";
import { AmSupportTop } from "./AmSupport";
import AmGuideScene from "./AmGuideScene";
import AmDisplayGuideScene, { type DisplayGuideScreen } from "./AmDisplayGuideScene";
import { CARD_TERMINAL_ART, type CardTerminalArtKind } from "./CardTerminalArt";

const GUIDE_DEVICE = "windows";
const GUIDE_BROWSER = "chrome";
const MOBILE_NOTE = "손님이 QR로 여는 휴대폰 메뉴판은 따로 설정할 필요가 없어요.";

/** Shortcut and toolbar entries are labelled per computer; the OS switch picks one. */
const GUIDE_OS = [
  { id: "windows", label: "Windows · Linux", entry: "Windows·Linux" },
  { id: "mac", label: "Mac", entry: "Mac" },
] as const;
type GuideOs = (typeof GUIDE_OS)[number]["id"];

const GUIDE_CONTROLS = {
  more: { label: "더보기", icon: EllipsisVertical },
  fullscreen: { label: "전체 화면", icon: Fullscreen },
  // The menu button draws the same four corners (MenuFullscreenButton).
  "menu-fullscreen": { label: "전체 화면", icon: Fullscreen },
  "menu-fullscreen-wide": { label: "전체 화면으로 보기", icon: Fullscreen },
  "zoom-in": { label: "확대", icon: Plus },
  "zoom-out": { label: "축소", icon: Minus },
} satisfies Record<GuideControl, { label: string; icon: typeof Plus }>;

function VideoFrame({ title, video }: { title: string; video?: GuideVideo }) {
  if (video)
    return (
      <video className="am-sup-vid" controls playsInline preload="none" poster={video.poster} aria-label={`${title} 안내 영상`}>
        <source src={video.src} />
        <track kind="captions" src={video.captionsSrc} srcLang="ko" label="한국어 자막" default />
        브라우저에서 영상을 재생할 수 없습니다. 설명을 확인해 주세요.
      </video>
    );
  return (
    <div className="am-sup-vid" role="img" aria-label={`${title} — 영상 준비 중`}>
      <Play size={44} aria-hidden="true" />
      <b>영상 준비 중</b>
      <span>순서대로 먼저 따라 해 보세요.</span>
    </div>
  );
}

function InstructionStep({ step }: { step: GuideStep }) {
  if (typeof step === "string") return step;
  return step.map((part, index) => {
    if (typeof part === "string") return <Fragment key={index}>{part}</Fragment>;
    const { label, icon: Icon } = GUIDE_CONTROLS[part.control];
    return (
      <span className="am-sup-kbd" key={index}>
        {part.control === "more" ? <Icon size={16} aria-hidden="true" /> : null}
        {label}
        {part.control !== "more" ? <Icon size={16} aria-hidden="true" /> : null}
      </span>
    );
  });
}

function Keys({ keys }: { keys: readonly string[] }) {
  return keys.map((key, index) => (
    <Fragment key={index}>
      {index > 0 && <span aria-hidden="true">+</span>}
      <kbd className="am-sup-kbd" aria-label={key === "⌘" ? "Command" : undefined}>{key}</kbd>
    </Fragment>
  ));
}

function GuideArticle({ section, plan, index, os, onOsChange }: {
  section: GuideSection;
  plan: GuidePlan;
  index: number;
  os: GuideOs;
  onOsChange: (os: GuideOs) => void;
}) {
  const entry = GUIDE_OS.find(item => item.id === os)?.entry;
  const shortcut = section.shortcuts?.find(item => item.device === entry);
  const toolbar = section.toolbar?.find(item => item.device === entry);
  const titleId = `${plan}-${section.id}-title`;
  const [screen, setScreen] = useState<GuideScreen>(section.screens?.[0]?.id ?? "tv");
  const sectionSteps = section.screens?.find(item => item.id === screen)?.steps ?? section.steps;
  const list = (items: readonly GuideStep[]) => (
    <ol className="am-sup-steps">
      {items.map((step, stepIndex) => <li key={stepIndex}><span><InstructionStep step={step} /></span></li>)}
    </ol>
  );
  // With the menu's own 전체 화면 button, the browser menu and shortcuts are the fallback (2026-12-08).
  const buttonSteps = section.button ? <div><h3>메뉴판 버튼으로</h3>{list(section.button)}</div> : null;
  const steps = (
    <div>
      <h3>{section.id === "connection" || section.id === "card" ? "연결 순서" : section.button ? "버튼이 안 될 때 · 브라우저 메뉴로" : "브라우저 메뉴로"}</h3>
      {list(sectionSteps)}
    </div>
  );
  const shortcuts = shortcut ? (
    <div>
      <h3>단축키로</h3>
      <dl className="am-sup-keys">
        {shortcut.commands.map(command => (
          <div key={command.label}><dt>{command.label}</dt><dd><Keys keys={command.keys} /></dd></div>
        ))}
      </dl>
    </div>
  ) : null;

  return (
    <article id={`${plan}-${section.id}`} className="am-sup-ga" tabIndex={-1} aria-labelledby={titleId} data-guide-article>
      <span className="am-sup-no">GUIDE {String(index + 1).padStart(2, "0")}</span>
      <h2 id={titleId}>
        {section.title}
        {section.id === "fullscreen" && <InfoTooltip label="권장 브라우저 안내">아티메뉴 메뉴판은 Chrome(크롬) 사용을 권장합니다. 아래 브라우저 설정은 컴퓨터용 Chrome 기준입니다.</InfoTooltip>}
      </h2>
      <p className="am-sup-ds">{section.body}</p>
      <div className="am-sup-gg">
        <div id={plan === "basic" ? `dining-${section.id}` : undefined} data-guide-media>
          {(() => {
            const video = GUIDE_VIDEOS[guideVideoKey(plan, GUIDE_DEVICE, GUIDE_BROWSER, section.id)];
            // Basic · Dining GUIDE 01·02 play the drawn Chrome scene for the chosen computer until real footage is registered.
            if (!video && plan === "basic" && (section.id === "fullscreen" || section.id === "zoom"))
              return <AmGuideScene scene={section.id} os={os} />;
            // Display GUIDE 01 plays the drawn smart TV / 일반 모니터 scene for the chosen screen type.
            if (!video && plan === "display" && section.id === "connection") return <AmDisplayGuideScene screen={screen as DisplayGuideScreen} />;
            // 카드 단말기 연결: the chosen kind's drawing, as in 설정 › 결제.
            if (!video && section.id === "card") {
              const label = section.screens?.find(item => item.id === screen)?.label ?? "";
              return <div className="am-sup-vid am-sup-card-art" role="img" aria-label={`${label} 그림`}>{CARD_TERMINAL_ART[screen as CardTerminalArtKind]}<b>{label}</b></div>;
            }
            // Display GUIDE 02: fullscreen first, then the menu's own 다음 button turns pages.
            if (!video && plan === "display" && section.id === "fullscreen") return <AmGuideScene scene="display-fullscreen" os={os} />;
            return <VideoFrame title={section.title} video={video} />;
          })()}
        </div>
        <div className="am-sup-how">
          {section.screens ? (
            <div className="am-sup-os" role="group" aria-label={section.screensLabel ?? "화면 종류"} data-many={section.screens.length > 2 || undefined}>
              {section.screens.map(item => (
                <button key={item.id} type="button" aria-pressed={screen === item.id} onClick={() => setScreen(item.id)}>{item.label}</button>
              ))}
            </div>
          ) : null}
          {section.shortcuts || section.toolbar ? (
            <div className="am-sup-os" role="group" aria-label="컴퓨터 종류">
              {GUIDE_OS.map(item => (
                <button key={item.id} type="button" aria-pressed={os === item.id} onClick={() => onOsChange(item.id)}>{item.label}</button>
              ))}
            </div>
          ) : null}
          {buttonSteps}
          {section.id === "zoom" ? <>{shortcuts}{steps}</> : <>{steps}{shortcuts}</>}
        </div>
      </div>
      {toolbar ? (
        <details className="am-sup-fold">
          <summary>주소창 · 툴바 숨기기<ChevronDown size={20} aria-hidden="true" /></summary>
          <ol className="am-sup-steps">{toolbar.steps.map(step => <li key={step}><span>{step}</span></li>)}</ol>
        </details>
      ) : null}
      {section.note ? <p className="am-sup-note"><Info size={18} aria-hidden="true" /><span>{section.note}</span></p> : null}
      {section.sources ? (
        <div className="am-sup-src">
          {section.sources.map(source => (
            <a key={source.href} href={source.href} target="_blank" rel="noopener noreferrer">
              {source.label}<ArrowUpRight size={16} aria-hidden="true" /><span className="sr-only"> (새 창)</span>
            </a>
          ))}
        </div>
      ) : null}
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
      <AmSupportTop active="/guides" title="이용가이드" lead="매장 화면에 메뉴판을 보기 좋게 띄우고, 매장 기기를 연결하는 방법이에요." />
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
            <p><Info size={18} aria-hidden="true" />{MOBILE_NOTE}</p>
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
              <p className="am-sup-note am-sup-guide-note"><Info size={18} aria-hidden="true" /><span>{MOBILE_NOTE}</span></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
