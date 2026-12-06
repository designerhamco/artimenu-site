import assert from "node:assert/strict";
import { test } from "node:test";

import { getKstMonthWindow } from "./sales-summary";
import { resolveSalesMonth, SALES_MONTHS_BACK } from "./sales-month";

const now = new Date("2026-12-07T03:00:00.000Z"); // 2026-12-07 12:00 KST

test("매출 월 이동은 기본으로 이번 달을 보여 주고 다음 달로는 가지 않는다", () => {
  const current = resolveSalesMonth(undefined, now);
  assert.equal(current.current, true);
  assert.equal(current.at, now);
  assert.equal(current.label, "2026년 12월");
  assert.equal(current.previousMonth, "2026-11");
  assert.equal(current.nextMonth, null);
  assert.equal(resolveSalesMonth("2027-01", now).label, "2026년 12월");
});

test("지난 달은 그 달의 마지막 날(한국 시간)로 집계하고 앞뒤 달 주소를 준다", () => {
  const november = resolveSalesMonth("2026-11", now);
  assert.equal(november.current, false);
  assert.equal(november.label, "2026년 11월");
  assert.equal(november.previousMonth, "2026-10");
  assert.equal(november.nextMonth, "2026-12");
  const window = getKstMonthWindow(november.at);
  assert.equal(window.month, 11);
  assert.equal(window.day, 30);
  const january = resolveSalesMonth("2026-01", now);
  assert.equal(january.previousMonth, "2025-12");
  assert.equal(getKstMonthWindow(january.at).day, 31);
});

test("잘못된 값이나 너무 오래된 달은 이번 달로 돌아간다", () => {
  for (const value of ["2026-13", "2026-00", "26-11", "abc", ["2026-11"], null]) {
    assert.equal(resolveSalesMonth(value, now).current, true, String(value));
  }
  const earliest = resolveSalesMonth("2025-01", now);
  assert.equal(earliest.label, "2025년 1월");
  assert.equal(earliest.previousMonth, null);
  assert.equal(SALES_MONTHS_BACK, 24);
  assert.equal(resolveSalesMonth("2024-12", now).current, true);
});
