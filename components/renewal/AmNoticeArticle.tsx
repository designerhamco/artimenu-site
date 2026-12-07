import "./tokens.css";
import "./renewal.css";
import "./support.css";

import Link from "next/link";
import type { ReactNode } from "react";

import { ChevronDown, ChevronLeft, ChevronUp } from "@/app/components/ui/site-arrow";

type Neighbor = { href: string; title: string; date: string; dateTime?: string } | null;

/** 공지사항 글 (SupNoticeDetail canvas, 2026-12-05): back link, chip + date, title, body, previous/next rows, 목록으로. */
export function AmNoticeArticle({ title, category, categoryLabel, date, dateTime, previous, next, children }: {
  title: string;
  category: string;
  categoryLabel: string;
  date: string;
  dateTime?: string;
  previous?: Neighbor;
  next?: Neighbor;
  children: ReactNode;
}) {
  const showNavigation = previous !== undefined || next !== undefined;
  return (
    <article className="am-sup-detail">
      <Link href="/faq/notices" className="am-sup-back"><ChevronLeft size={20} aria-hidden="true" />공지사항</Link>
      <div className="am-sup-meta">
        <span className="am-sup-chip" data-tone={category}>{categoryLabel}</span>
        <time dateTime={dateTime}>{date}</time>
      </div>
      <h1>{title}</h1>
      <div className="am-sup-art">{children}</div>
      {showNavigation ? (
        <nav className="am-sup-nav" aria-label="이전글·다음글">
          {([{ label: "이전 글", item: previous, Icon: ChevronUp }, { label: "다음 글", item: next, Icon: ChevronDown }] as const).map(({ label, item, Icon }) => {
            const content = <>
              <span><Icon size={16} aria-hidden="true" />{label}</span>
              <b>{item?.title ?? `${label === "이전 글" ? "이전" : "다음"} 글이 없어요.`}</b>
              {item?.date ? <time dateTime={item.dateTime}>{item.date}</time> : null}
            </>;
            return item ? <Link key={label} href={item.href} aria-label={`${label}: ${item.title}`}>{content}</Link>
              : <div key={label} aria-disabled="true">{content}</div>;
          })}
        </nav>
      ) : null}
      <div className="am-sup-ret"><Link href="/faq/notices" className="am-btn am-btn-lg">목록으로</Link></div>
    </article>
  );
}
