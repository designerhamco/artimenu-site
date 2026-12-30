import "./tokens.css";
import "./renewal.css";
import "./support.css";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import AiSupportChatOpenButton from "@/app/support/chat/AiSupportChatOpenButton";
import { ChevronRight } from "@/app/components/ui/site-arrow";
import { Mail, SupportSparkle } from "@/app/components/ui/site-icon";
import { SITE_SUPPORT_LINKS } from "@/lib/site-support-navigation";

/** One restaurant photo a page: all dark wood and amber light: copper kitchen lamps, wine glasses, velvet chairs. */
const SUPPORT_PHOTOS: Readonly<Record<string, string>> = {
  "/faq": "/assets/support-v1/kitchen.webp",
  "/faq/notices": "/assets/support-v1/wine-glasses.webp",
  "/guides": "/assets/support-v1/velvet-chairs.webp",
};

/** 고객센터 top: a photo band (kicker, page title, optional lead/search) above a white bar with the three support tabs (SupFaq canvas, 2026-12-05). */
export function AmSupportTop({ active, title, lead, titleId, children }: {
  active: (typeof SITE_SUPPORT_LINKS)[number]["href"];
  title: ReactNode;
  lead?: ReactNode;
  titleId?: string;
  children?: ReactNode;
}) {
  return (
    <section className="am-sup-top" aria-labelledby={titleId}>
      <div className="am-sup-hero" style={{ "--am-sup-photo": `url(${SUPPORT_PHOTOS[active] ?? SUPPORT_PHOTOS["/faq"]})` } as CSSProperties}>
        <div className="am-sup-wrap">
          <span className="am-sup-kicker">고객센터</span>
          <h1 id={titleId}>{title}</h1>
          {lead ? <p className="am-sup-lead">{lead}</p> : null}
          {children}
        </div>
      </div>
      <div className="am-sup-tabbar">
        <div className="am-sup-wrap">
          <nav className="am-sup-tabs" aria-label="고객센터 메뉴">
            {SITE_SUPPORT_LINKS.map(link => (
              <Link key={link.href} href={link.href} aria-current={link.href === active ? "page" : undefined}>{link.label}</Link>
            ))}
          </nav>
        </div>
      </div>
    </section>
  );
}

/** 1:1 문의 and AI 상담. `side` sits under the PC category/TOC column; `cards` closes the page below 1024px. */
export function AmSupportHelp({ variant, aiEnabled }: { variant: "side" | "cards"; aiEnabled: boolean }) {
  const soon = aiEnabled ? null : <em className="am-sup-soon">준비 중</em>;
  if (variant === "side") return (
    <div className="am-sup-side-help">
      <p>도움이 더 필요하신가요?</p>
      <Link href="/mypage/inquiries" className="am-sup-help-link">
        <span className="am-sup-icon"><Mail size={18} aria-hidden="true" /></span>1:1 문의<ChevronRight size={18} aria-hidden="true" />
      </Link>
      <AiSupportChatOpenButton className="am-sup-help-link" data-ai="">
        <span className="am-sup-icon" data-ai=""><SupportSparkle size={18} aria-hidden="true" /></span>AI 상담{soon}
      </AiSupportChatOpenButton>
    </div>
  );
  return (
    <section className="am-sup-help" aria-labelledby="am-sup-help-title">
      <h2 id="am-sup-help-title">원하는 답을 찾지 못했나요?</h2>
      <div className="am-sup-help-cards">
        <div className="am-sup-card">
          <span className="am-sup-icon"><Mail size={22} aria-hidden="true" /></span>
          <div><b>1:1 문의</b><span>남긴 문의와 답변은 마이페이지 › 문의 내역에서 볼 수 있어요.</span></div>
          <Link href="/mypage/inquiries" className="am-btn am-btn-primary">문의 남기기</Link>
        </div>
        <div className="am-sup-card" data-ai="">
          <span className="am-sup-icon" data-ai=""><SupportSparkle size={22} aria-hidden="true" /></span>
          <div><b>AI 상담{soon}</b><span>{aiEnabled ? "궁금한 점을 바로 물어보세요." : "곧 열려요. 지금은 1:1 문의를 이용해 주세요."}</span></div>
          <AiSupportChatOpenButton className="am-btn am-btn-ai">상담 창 열기</AiSupportChatOpenButton>
        </div>
      </div>
    </section>
  );
}
