import assert from "node:assert/strict";
import test from "node:test";
import { getMenuNoticeRows, getMenuNoticeTexts, hideSwitchedOffMenuNotices, isMenuNoticeVisible } from "./menu-notices";

test("notice rows preserve explicit empties and use legacy fallbacks only for missing fields", () => {
  const legacy = { opening_hours: "  영업시간  ", restaurant_address: "주소", settings: { footer_sns_text: "SNS", footer_note: "메모" } };
  assert.deepEqual(getMenuNoticeRows(legacy), ["영업시간", "주소", "SNS"]);
  assert.deepEqual(getMenuNoticeRows({ ...legacy, settings: { ...legacy.settings, footer_notice_1: "", footer_notice_2: "", footer_notice_3: "" } }), []);
  assert.deepEqual(getMenuNoticeRows({ ...legacy, settings: { footer_notice_1: "첫째", footer_notice_2: "", footer_notice_3: "셋째" } }), ["첫째", "셋째"]);
});
test("zero to three notices retain complete copy in registration order", () => {
  for (const count of [0, 1, 2, 3]) {
    const rows = Array.from({ length: count }, (_, i) => `안내 ${i + 1}\n${"긴 설명 ".repeat(20)}`.trim());
    const settings = Object.fromEntries([1, 2, 3].map((n, i) => [`footer_notice_${n}`, rows[i] ?? ""]));
    assert.deepEqual(getMenuNoticeRows({ settings }), rows);
  }
  assert.deepEqual(getMenuNoticeRows({ settings: [] }), []);
  assert.deepEqual(getMenuNoticeRows({ settings: { footer_notice_1: 1, footer_notice_2: null } }), []);
});

// 안내사항 사용 스위치 (2026-12-04)
test("a notice switched off is hidden from customers while its copy stays stored", () => {
  const site = { opening_hours: "영업시간", settings: { footer_notice_1: "첫째", footer_notice_2: "둘째", footer_notice_3: "셋째", footer_notice_2_visible: false } };
  assert.deepEqual(getMenuNoticeRows(site), ["첫째", "셋째"]);
  assert.deepEqual(getMenuNoticeTexts(site), ["첫째", "둘째", "셋째"]);
  const shown = hideSwitchedOffMenuNotices(site);
  assert.equal((shown.settings as Record<string, unknown>).footer_notice_2, "");
  assert.equal(site.settings.footer_notice_2, "둘째");
  // A legacy fallback is switched off too: the hidden field becomes an explicit empty.
  assert.deepEqual(getMenuNoticeRows({ opening_hours: "영업시간", settings: { footer_notice_1_visible: false } }), []);
  // Without a saved false nothing changes, and the same object comes back.
  const untouched = { settings: { footer_notice_1: "첫째", footer_notice_1_visible: true } };
  assert.equal(hideSwitchedOffMenuNotices(untouched), untouched);
});
test("menus saved before the switch start on when they have copy and off when empty", () => {
  assert.equal(isMenuNoticeVisible({}, "footer_notice_1", "문구"), true);
  assert.equal(isMenuNoticeVisible({}, "footer_notice_1", "  "), false);
  assert.equal(isMenuNoticeVisible({ footer_notice_1_visible: true }, "footer_notice_1", ""), true);
  assert.equal(isMenuNoticeVisible({ footer_notice_1_visible: false }, "footer_notice_1", "문구"), false);
  assert.equal(isMenuNoticeVisible({ footer_notice_1_visible: "on" }, "footer_notice_1", "문구"), true);
});
