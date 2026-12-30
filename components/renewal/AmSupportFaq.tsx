"use client";

import Link from "next/link";
import { useEdgeFade } from "./useEdgeFade";
import { useId, useMemo, useState, type ReactNode } from "react";
import { DETAILED_FAQ_DATA } from "@/app/components/common/FAQ";
import { ChevronDown, ChevronRight } from "@/app/components/ui/site-arrow";
import { Search } from "@/app/components/ui/site-icon";
import { AmSupportTop } from "./AmSupport";

/** Search shortcuts shown under the search box; each runs the same search as typing the term. */
const POPULAR_SEARCHES = [
  { label: "TV에 띄우기", query: "TV" },
  { label: "30일 무료체험", query: "무료체험" },
  { label: "QR 이미지", query: "QR" },
  { label: "해지·환불", query: "해지" },
  { label: "템플릿 바꾸기", query: "템플릿" },
] as const;

/** Answers that continue in the usage guide. */
const GUIDE_LINKS: Readonly<Record<string, { href: string; label: string }>> = {
  "매장 TV나 큰 화면에는 어떻게 띄우나요?": { href: "/guides?plan=display#display-connection", label: "이용가이드에서 연결 방법 보기" },
};

/** 자주 묻는 질문 (SupFaq canvas, 2026-12-05): search band, sticky category list with help links, grouped questions. */
export default function AmSupportFaq({ sideHelp, bottomHelp }: { sideHelp?: ReactNode; bottomHelp?: ReactNode }) {
  const uid = useId();
  const hotRow = useEdgeFade<HTMLDivElement>(), categoryRow = useEdgeFade<HTMLElement>();
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [openQuestion, setOpenQuestion] = useState<string | null>(null);
  const questions = useMemo(
    () => DETAILED_FAQ_DATA.flatMap(group => group.items.map(item => ({ ...item, category: group.category }))),
    [],
  );
  const normalized = submittedQuery.toLocaleLowerCase("ko-KR");
  const matching = questions.filter(item => `${item.category} ${item.question}`.toLocaleLowerCase("ko-KR").includes(normalized));
  const groups = DETAILED_FAQ_DATA
    .filter(group => category === "all" || category === group.category)
    .map(group => ({ category: group.category, items: matching.filter(item => item.category === group.category) }))
    .filter(group => group.items.length > 0);
  const shownCount = groups.reduce((total, group) => total + group.items.length, 0);

  function submitSearch(value: string) {
    setSubmittedQuery(value.trim());
    setCategory("all");
    setOpenQuestion(null);
  }

  function clearSearch() {
    setQuery("");
    submitSearch("");
    document.getElementById(`${uid}-search`)?.focus();
  }

  return (
    <>
      <AmSupportTop active="/faq" title="무엇을 도와드릴까요?" titleId={`${uid}-title`}>
        <form role="search" aria-label="고객센터 검색" className="am-sup-search"
          onSubmit={event => { event.preventDefault(); submitSearch(query); }}>
          <Search size={22} aria-hidden="true" />
          <label htmlFor={`${uid}-search`} className="sr-only">고객센터 검색</label>
          <input id={`${uid}-search`} type="search" enterKeyHint="search" autoComplete="off" value={query}
            placeholder="궁금한 내용을 검색해 보세요" onChange={event => setQuery(event.target.value)}
            onKeyDown={event => { if (event.key === "Enter" && event.nativeEvent.isComposing) event.preventDefault(); }} />
          <button type="submit" aria-label="검색"><Search size={20} aria-hidden="true" /></button>
        </form>
        <div ref={hotRow} className="am-sup-hot" role="group" aria-label="많이 찾는 질문">
          <span aria-hidden="true">많이 찾는 질문</span>
          {POPULAR_SEARCHES.map(item => (
            <button key={item.query} type="button" onClick={() => { setQuery(item.query); submitSearch(item.query); }}>{item.label}</button>
          ))}
        </div>
      </AmSupportTop>

      <div className="am-sup-body">
        <div className="am-sup-wrap am-sup-two">
          <nav ref={categoryRow} className="am-sup-side" aria-label="질문 분류">
            <p className="am-sup-side-title" aria-hidden="true">분류</p>
            <div className="am-sup-cats">
              {[{ value: "all", label: "전체", count: matching.length }, ...DETAILED_FAQ_DATA.map(group => ({
                value: group.category, label: group.category, count: matching.filter(item => item.category === group.category).length,
              }))].map(entry => (
                <button key={entry.value} type="button" aria-pressed={category === entry.value}
                  onClick={() => { setCategory(entry.value); setOpenQuestion(null); }}>
                  {entry.label}<i>{entry.count}</i>
                </button>
              ))}
            </div>
            {sideHelp}
          </nav>

          <section aria-label="자주 묻는 질문 목록">
            {submittedQuery ? (
              <div className="am-sup-result">
                <h2>“{submittedQuery}” 검색 결과<i role="status">{shownCount}개</i></h2>
                <button type="button" className="am-btn" onClick={clearSearch}>검색 해제</button>
              </div>
            ) : null}
            {groups.length ? groups.map(group => (
              <section key={group.category} className="am-sup-grp" aria-label={group.category}>
                <h2>{group.category}<i>{group.items.length}</i></h2>
                {group.items.map((item, index) => {
                  const open = openQuestion === item.question;
                  const id = `${uid}-${group.category}-${index}`;
                  return (
                    <div key={item.question} className="am-sup-q">
                      <h3>
                        <button type="button" className="am-sup-q-row" aria-expanded={open} aria-controls={`${id}-answer`}
                          onClick={() => setOpenQuestion(open ? null : item.question)}>
                          <span className="am-sup-mk" aria-hidden="true">Q</span>
                          <b>{item.question}</b>
                          <ChevronDown size={22} aria-hidden="true" />
                        </button>
                      </h3>
                      <div id={`${id}-answer`} className="am-sup-ans" role="region" aria-label={`${item.question} 답변`} hidden={!open}>
                        <span className="am-sup-mk" aria-hidden="true">A</span>
                        <div>
                          <p>{item.answer}</p>
                          {GUIDE_LINKS[item.question] ? (
                            <Link href={GUIDE_LINKS[item.question].href}>{GUIDE_LINKS[item.question].label}<ChevronRight size={16} aria-hidden="true" /></Link>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </section>
            )) : (
              <div className="am-sup-empty" role="status">
                <strong>검색 결과가 없어요</strong>
                <span>다른 검색어를 입력하거나 1:1 문의를 이용해 주세요.</span>
              </div>
            )}
            {bottomHelp}
          </section>
        </div>
      </div>
    </>
  );
}
