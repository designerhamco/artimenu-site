"use client";

import "./renewal.css";
import "./support.css";

import Link from "next/link";
import { LoadingState } from "@/app/components/ui/loading-state";
import { useEffect, useId, useState } from "react";
import { ANNOUNCEMENT_CATEGORIES, ANNOUNCEMENT_PAGE_SIZE, formatAnnouncementDate, getAnnouncementCategory, type AnnouncementSummary } from "@/lib/announcements";
import { Pushpin, Search } from "@/app/components/ui/site-icon";
import { SitePagination } from "@/app/components/ui/site-pagination";

type AnnouncementResult = { items: AnnouncementSummary[]; count: number; unavailable: boolean };

/** 공지사항 목록 (SupNotice canvas, 2026-12-05): category segment, search, chip · title · date rows, pinned rows tinted. */
export default function AmNoticeBoard() {
  const uid = useId();
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<AnnouncementResult>({ items: [], count: 0, unavailable: false });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: submittedQuery, category, page: String(page) });
        const response = await fetch(`/api/support/announcements?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error("unavailable");
        const data = await response.json() as AnnouncementResult;
        if (active) setResult(data);
      } catch {
        if (active) setResult({ items: [], count: 0, unavailable: true });
      } finally {
        if (active) setLoading(false);
      }
    }, 0);
    return () => { active = false; controller.abort(); window.clearTimeout(timer); };
  }, [submittedQuery, category, page, retry]);

  const status = loading ? <div className="am-sup-status"><LoadingState label="공지사항을 불러오는 중입니다." /></div>
    : result.unavailable ? <div className="am-sup-status" role="status"><p>공지사항을 불러오지 못했어요.</p><button type="button" className="am-btn" onClick={() => { setLoading(true); setRetry(value => value + 1); }}>다시 시도</button></div>
    : result.items.length === 0 ? <div className="am-sup-status" role="status"><p>{submittedQuery || category !== "all" ? "조건에 맞는 공지사항이 없어요." : "등록된 공지사항이 없어요."}</p></div> : undefined;

  return <section aria-label="공지사항 게시판" aria-busy={loading}>
    <div className="am-sup-bar">
      <div className="am-sup-texttabs" role="group" aria-label="공지 유형">
        {[{ value: "all", label: "전체" }, ...ANNOUNCEMENT_CATEGORIES].map(item => (
          <button key={item.value} type="button" aria-pressed={category === item.value}
            onClick={() => { if (category === item.value) return; setLoading(true); setCategory(item.value); setPage(1); }}>{item.label}</button>
        ))}
      </div>
      <form className="am-sup-sbox" role="search" aria-label="공지사항 검색" onSubmit={event => { event.preventDefault(); setLoading(true); setPage(1); setSubmittedQuery(query.trim()); setRetry(value => value + 1); }}>
        <label className="sr-only" htmlFor={`${uid}-query`}>공지 제목과 내용 검색</label>
        <input id={`${uid}-query`} type="search" placeholder="제목·내용 검색" enterKeyHint="search" autoComplete="off" value={query}
          onChange={event => setQuery(event.target.value)}
          onKeyDown={event => { if (event.key === "Enter" && event.nativeEvent.isComposing) event.preventDefault(); }} />
        <button type="submit" aria-label="공지사항 검색"><Search size={20} aria-hidden="true" /></button>
      </form>
    </div>
    <p className="am-sup-cnt" role="status">{loading ? "목록 확인 중" : result.unavailable ? "목록 확인 불가" : <>{submittedQuery ? "검색 결과" : "전체"} <b>{result.count}</b>건</>}</p>
    {status ?? (
      <ul className="am-sup-nl" aria-label="공지사항 목록">
        {result.items.map(item => (
          <li key={item.id}>
            <Link href={`/faq/notices/${item.id}`} data-pinned={item.pinned ? "" : undefined}>
              <span className="am-sup-nl-meta">
                <span className="am-sup-chip" data-tone={item.category}>{getAnnouncementCategory(item.category)}</span>
                <time dateTime={item.published_at ?? undefined}>{formatAnnouncementDate(item.published_at)}</time>
              </span>
              <span className="am-sup-nl-title">
                {item.pinned ? <><Pushpin size={18} aria-hidden="true" /><span className="sr-only">고정 공지: </span></> : null}
                {item.title}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    )}
    {!loading && !result.unavailable && result.count > 0 ? (
      <div className="am-sup-pager">
        <SitePagination showSingle currentPage={page} totalPages={Math.ceil(result.count / ANNOUNCEMENT_PAGE_SIZE)} onSelect={value => { setLoading(true); setPage(value); }} />
      </div>
    ) : null}
  </section>;
}
