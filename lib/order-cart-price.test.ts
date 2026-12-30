import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import type { PostpayOrderCatalogItem } from "@/components/public-menu/order-call/types";
import { hydrateCartLine, quoteOrderLines } from "./order-cart-line";
import { getNextPriceChangeDelayMs } from "./order-price-change";
import { translateMenuText } from "./menu-ui-copy";
import { parsePostpayOrderPayload } from "./postpay-order-payload";

const ITEM = "33333333-3333-4333-8333-333333333333";
const catalogAt = (price: number): PostpayOrderCatalogItem[] => [
  { id: ITEM, name: "하우스 와인", price, optionGroups: [{ id: "size", name: "가격 옵션", isRequired: true, minSelections: 1, maxSelections: 1,
    values: [{ id: "glass", name: "Glass", priceDelta: 0, priceColumnId: "glass" }, { id: "bottle", name: "Bottle", priceDelta: 30000, priceColumnId: "bottle" }] }] },
  { id: "course:c1", name: "코스", price: 185000, optionGroups: [] },
];

test("서버 금액은 손님 장바구니와 같은 계산이고, 할인이 끝나면 달라진다", () => {
  const lines = [{ menuItemId: ITEM, quantity: 2, optionValueIds: ["bottle"] }, { menuCategoryId: "c1", quantity: 1, optionValueIds: [] }];
  const shown = hydrateCartLine({ menuItemId: ITEM, quantity: 2, optionValueIds: ["bottle"] }, catalogAt(9000));
  assert.equal(shown?.unitPrice, 39000);
  assert.equal(quoteOrderLines(lines, catalogAt(9000)), 263000);
  assert.equal(quoteOrderLines(lines, catalogAt(12000)), 269000);
  assert.equal(quoteOrderLines(lines, []), null);
  assert.equal(quoteOrderLines([{ menuItemId: ITEM, quantity: 1, optionValueIds: [] }], catalogAt(9000)), null);
});

test("다음 가격 변경은 진행 중인 할인의 끝과 다음 시작 가운데 빠른 쪽이다", () => {
  const now = Date.parse("2026-12-30T08:00:00Z");
  const sale = (endsAt: string) => ({ scheduleType: "once" as const, startsAt: "2026-12-30T00:00:00Z", endsAt, dailyStartTime: null, dailyEndTime: null,
    timezone: "Asia/Seoul", timeDisplayMode: "deadline" as const, displayText: null });
  assert.equal(getNextPriceChangeDelayMs([sale("2026-12-30T09:00:00Z"), sale("2026-12-30T08:10:00Z")], "2026-12-30T08:30:00Z", now), 600_000);
  assert.equal(getNextPriceChangeDelayMs([sale("2026-12-30T09:00:00Z")], "2026-12-30T08:30:00Z", now), 1_800_000);
  assert.equal(getNextPriceChangeDelayMs([sale("2026-12-30T07:00:00Z")], null, now), null);
  // 매일 17~18시(한국 시간) 할인은 오늘 18시에 끝난다.
  assert.equal(getNextPriceChangeDelayMs([{ ...sale("2027-01-30T00:00:00Z"), scheduleType: "daily_window", dailyStartTime: "17:00", dailyEndTime: "18:00" }], null, now), 3_600_000);
});

test("화면 합계는 0 이상의 정수만 받고, 없으면 예전 화면으로 본다", () => {
  const payload = { menuSiteId: "11111111-1111-4111-8111-111111111111", clientRequestId: "22222222-2222-4222-8222-222222222222",
    lines: [{ menuItemId: ITEM, quantity: 1, optionValueIds: [] }] };
  assert.equal(parsePostpayOrderPayload({ ...payload, expectedTotal: 9000 }).expectedTotal, 9000);
  assert.equal("expectedTotal" in parsePostpayOrderPayload(payload), false);
  for (const expectedTotal of [-1, 1.5, "9000"]) assert.throws(() => parsePostpayOrderPayload({ ...payload, expectedTotal }));
});

// 후결제 금액 확인을 실제 코드 그대로 돌린다 (가짜 DB · 가짜 메뉴 목록).
function priceCheck({ price = 12000, accepted = false, readable = true } = {}) {
  const output = ts.transpileModule(readFileSync(new URL("./server/order-price-check-service.ts", import.meta.url), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const deps: Record<string, unknown> = {
    "server-only": {}, "@/lib/order-cart-line": { quoteOrderLines },
    "@/lib/menu-page-data": { getPublicMenuDataBySlug: async () => readable ? { menuSite: { id: "site" } } : null },
    "@/lib/server/postpay-order-catalog-service": { getPostpayOrderCatalog: async () => catalogAt(price) },
  };
  const mod = { exports: {} as typeof import("./server/order-price-check-service") };
  new Function("require", "module", "exports", output)((name: string) => { assert.ok(name in deps, name); return deps[name]; }, mod, mod.exports);
  const from = (table: string) => { const query = { select: () => query, eq: () => query,
    maybeSingle: async () => ({ data: table === "menu_sites" ? { slug: "shop" } : accepted ? { id: "o1" } : null }) }; return query; };
  return (expectedTotal?: number) => mod.exports.checkOrderPrice({ from } as never,
    { menuSiteId: "site", clientRequestId: "r1", requestText: null, lines: [{ menuItemId: ITEM, quantity: 1, optionValueIds: ["glass"] }], expectedTotal }, "visit");
}

test("화면 금액이 지금 금액과 다르면 주문을 받지 않는다", async () => {
  assert.equal(await priceCheck()(12000), "ok");
  assert.equal(await priceCheck()(9000), "changed");
  assert.equal(await priceCheck()(undefined), "ok");
  assert.equal(await priceCheck({ readable: false })(12000), "unavailable");
  assert.equal(await priceCheck({ accepted: true })(9000), "ok", "이미 접수된 주문의 재전송");
});

test("가격 변경 안내는 네 언어로 나온다", () => {
  for (const text of ["가격이 바뀌었어요. 새 금액을 확인해 주세요.", "가격이 바뀌었어요. 새 금액을 확인한 뒤 다시 주문해 주세요."])
    for (const locale of ["en", "ja", "zh"] as const) assert.notEqual(translateMenuText(text, locale), text);
});
