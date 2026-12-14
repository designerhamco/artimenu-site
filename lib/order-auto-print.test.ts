import assert from "node:assert/strict";
import test from "node:test";
import { pickOrdersToPrint, prunePrinted } from "./order-auto-print";

const since = Date.parse("2026-12-14T03:00:00Z");
const order = (id: string, createdAt: string, status = "accepted") => ({ id, createdAt, status });

test("자동 인쇄는 켠 뒤 들어온, 아직 안 뽑은 접수 주문만 오래된 순서로 고른다", () => {
  const picked = pickOrdersToPrint([
    order("late", "2026-12-14T03:05:00Z", "cooking"),
    order("before-on", "2026-12-14T02:59:00Z"),
    order("printed", "2026-12-14T03:01:00Z"),
    order("served", "2026-12-14T03:02:00Z", "served"),
    order("cancelled", "2026-12-14T03:02:00Z", "cancelled"),
    order("first", "2026-12-14T03:00:30Z", "received"),
  ], since, { printed: since });
  assert.deepEqual(picked.map(item => item.id), ["first", "late"]);
});

test("뽑은 주문 기록은 이틀이 지나면 지운다", () => {
  const now = since + 3 * 24 * 60 * 60 * 1000;
  assert.deepEqual(prunePrinted({ old: since, recent: now - 1000, broken: Number.NaN }, now), { recent: now - 1000 });
});
