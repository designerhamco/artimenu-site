import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import test from "node:test";
import LatestAnnouncements from "../components/support/LatestAnnouncements";
import AmSupportFaq from "../components/renewal/AmSupportFaq";
import { DETAILED_FAQ_DATA } from "../app/components/common/FAQ";


test("FAQ는 독립 질문 목록만 표시하고 공지 목록을 섞지 않는다", () => {
  // 2026-12-05 renewal: every question is listed by category (no pages), under the 고객센터 band.
  const html = renderToStaticMarkup(createElement(AmSupportFaq));
  assert.doesNotMatch(html, /role="tablist"|최신 공지사항|site-content-list-row/);
  const total = DETAILED_FAQ_DATA.reduce((count, group) => count + group.items.length, 0);
  assert.equal((html.match(/aria-expanded="false"/g) ?? []).length, total);
  assert.ok(html.includes('aria-label="자주 묻는 질문 목록"'));
  assert.match(html, /<h1[^>]*>무엇을 도와드릴까요\?<\/h1>/);
  assert.match(html, /aria-current="page"[^>]*>자주 묻는 질문</);
});

test("최신 공지는 로딩·빈 목록·오류를 구분하고 전체보기 진입을 항상 유지한다", () => {
  for (const [props, expected] of [[{ loading: true }, "불러오는 중"], [{}, "등록된 공지사항이 없습니다"], [{ unavailable: true }, "불러오지 못했습니다"]] as const) {
    const html = renderToStaticMarkup(createElement(LatestAnnouncements, props));
    assert.ok(html.includes(expected));
    assert.ok(html.includes('href="/faq/notices"'));
    assert.match(html, /role="status"/);
  }
});
