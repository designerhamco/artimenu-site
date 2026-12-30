import assert from "node:assert/strict";
import test from "node:test";
import { findActiveTimeSale, getTimeSaleTargetIds, getTimeSaleTargetPriceId } from "./time-sale-targets";

const item = (id: string, extra = {}) => ({ id, category_id: "plain", price: 10000, price_label: null, price_visible: true, priceColumnValues: [], ...extra });
const option = (id: string, extra = {}) => ({ id, menu_item_id: "salad", price: 13900, price_label: null, visible: true, ...extra });
const categories = [{ id: "plain", course_price: null, course_price_label: null }, { id: "course", course_price: 90000, course_price_label: null }, { id: "label", course_price: null, course_price_label: "시가" }];
const items = [item("single"), item("salad"), item("in-course", { category_id: "course" }), item("in-label", { category_id: "label" }), item("words", { price_label: "시가" }), item("hidden", { price_visible: false })];
const priceOptions = [option("r"), option("l", { price: 16900 }), option("off", { visible: false }), option("words-only", { price_label: "시가" })];

test("다이닝은 단일 가격과 가격 옵션을 할인할 수 있고 가격 있는 코스 안 메뉴는 빼요", () => {
  const targets = getTimeSaleTargetIds({ items, priceOptions, categories, dining: true });
  assert.deepEqual([...targets].map(([id, ids]) => [id, [...ids]]), [["single", [null]], ["salad", ["r", "l"]]]);
});

test("베이직은 다이닝 가격 옵션을 할인 대상으로 쓰지 않아요", () => {
  assert.equal(getTimeSaleTargetIds({ items, priceOptions, categories, dining: false }).has("salad"), false);
});

test("할인은 고른 가격에만, 할인 시간 안에서, 정가보다 쌀 때만 적용돼요", () => {
  const start = Date.UTC(2026, 0, 1);
  const sale = { id: "s", name: "", scheduleType: "once", startsAt: new Date(start).toISOString(), endsAt: new Date(start + 3600000).toISOString(), dailyStartTime: null, dailyEndTime: null, timezone: "Asia/Seoul", timeDisplayMode: "countdown", displayText: null, badgeText: "SALE", badgeBackgroundColor: "#111111",
    items: [{ id: "i", menuItemId: "salad", priceColumnId: "r", salePrice: 11800, salePriceLabel: null, visible: true }] } as unknown as Parameters<typeof findActiveTimeSale>[0][number];
  const find = (id: string | null, price: number | null, at: number) => findActiveTimeSale([sale], "salad", id, price, at)?.salePrice ?? null;
  assert.equal(find("r", 13900, start + 1000), 11800);
  assert.equal(find("l", 16900, start + 1000), null);
  assert.equal(find(null, 13900, start + 1000), null);
  assert.equal(find("r", 11800, start + 1000), null);
  assert.equal(find("r", null, start + 1000), null);
  assert.equal(find("r", 13900, start - 1000), null);
  assert.equal(find("r", 13900, start + 3600001), null);
});

test("DB의 가격 열과 가격 옵션은 화면에서 한 칸으로 읽어요", () => {
  assert.equal(getTimeSaleTargetPriceId({ price_column_id: "c", price_option_id: null }), "c");
  assert.equal(getTimeSaleTargetPriceId({ price_column_id: null, price_option_id: "o" }), "o");
  assert.equal(getTimeSaleTargetPriceId({ price_column_id: null }), null);
});
