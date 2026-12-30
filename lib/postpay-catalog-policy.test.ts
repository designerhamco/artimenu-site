import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import * as orderCustomization from "./menu-order-customization";
import { getInitialOrderOptionIds } from "./order-cart-options";
import * as orderOptionCopy from "./order-option-copy";
import * as orderPriceColumns from "./order-price-column-options";
import * as timeSaleTargets from "./time-sale-targets";
import { quoteOrderLines } from "./order-cart-line";

function fixture({ enabled = true, failed = false, scoped = false, priceOptions = [] as unknown[] } = {}) {
  const scopes: [string, unknown][] = [];
  const item = (id: string, category_id: string | null, price = 5000) => ({ id, category_id, price, name: id, price_label: null, image_url: null });
  const ordinary = { ...item("ordinary", "ordinary"), ...(scoped ? {
    order_customization: { title: "음료", choices: ["레몬 에이드"], allowRequest: true, priceColumnIds: ["set"] },
  } : {}) };
  const rows = [ordinary, item("component", "course"), item("hidden", "hidden"), item("orphan", "missing"), item("standalone", null), item("no-price", null, NaN)];
  const output = ts.transpileModule(readFileSync(new URL("./server/postpay-order-catalog-service.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const dependencies: Record<string, unknown> = {
    "server-only": {},
    "@/lib/menu-order-customization": orderCustomization,
    "@/lib/order-price-column-options": orderPriceColumns,
    "@/lib/order-option-copy": orderOptionCopy,
    "@/lib/time-sale-targets": timeSaleTargets,
    "@/lib/server/table-operations-eligibility-service": { hasPaidTableOperationsAccess: async () => true }, "node:crypto": {},
    "@/lib/menu-time-sale-display": { isMenuTimeSaleActive: () => true },
    "@/lib/postpay-order-runtime": { isPostpayOrderRuntimeEnabledForSite: () => enabled },
    "@/lib/supabase/admin": { createAdminClient: () => ({ from(name: string) {
      const chain = { select() { return this; }, eq(key: string, value: unknown) { scopes.push([key, value]); return this; }, order() { return this; }, async limit() { return { data: name === "menu_items" ? rows : name === "menu_item_price_options" ? priceOptions : [], error: failed ? new Error("failed") : null }; } };
      return chain;
    } }) },
  };
  const loaded = { exports: {} };
  new Function("require", "module", "exports", output)((name: string) => { assert.ok(name in dependencies, name); return dependencies[name]; }, loaded, loaded.exports);
  return { service: loaded.exports as typeof import("./server/postpay-order-catalog-service"), scopes };
}

test("주문 목록은 상품별 opt-in 없이 판매 상품을 포함하고 코스 구성품·숨김·유효하지 않은 가격은 제외한다", async () => {
  const f = fixture();
  const data = { categories: [{ id: "ordinary", visible: true }, { id: "course", name: "코스", course_price: 185000, visible: true }, { id: "hidden", visible: false }], timeSales: [], menuSite: { settings: { table_order: { orderableCourseIds: [] } } }, initialNowMs: 0 } as unknown as Parameters<typeof f.service.getPostpayOrderCatalog>[1];
  const catalog = await f.service.getPostpayOrderCatalog("site", data);
  assert.deepEqual(catalog.map(item => item.id), ["ordinary", "standalone", "course:course"]);
  assert.equal(catalog.at(-1)?.price, 185000);
  assert.ok(!f.scopes.some(([key]) => key === "orderable"));
  for (const pair of [["menu_site_id", "site"], ["visible", true], ["price_visible", true], ["is_sold_out", false]]) assert.ok(f.scopes.some(value => JSON.stringify(value) === JSON.stringify(pair)));
  assert.deepEqual((await f.service.getPostpayOrderCatalog("site")).map(item => item.id), ["standalone"]);
});

test("운영 미연결·조회 실패에서는 카탈로그를 노출하지 않는다", async () => {
  for (const config of [{ enabled: false }, { failed: true }]) assert.deepEqual(await fixture(config).service.getPostpayOrderCatalog("site"), []);
});

test("실제 주문 카탈로그는 조건부 상품 옵션에 저장된 컬럼 가격과 ID를 사용한다", async () => {
  const { service } = fixture({ scoped: true });
  const data = {
    categories: [{
      id: "ordinary", visible: true,
      priceColumns: [{ id: "single", label: "단품", visible: true }, { id: "set", label: "세트", visible: true }],
    }],
    items: [{
      id: "ordinary", category_id: "ordinary",
      priceColumnValues: [
        { id: "single-value", priceColumnId: "single", price: 12000, visible: true },
        { id: "set-value", priceColumnId: "set", price: 15900, visible: true },
      ],
    }],
    timeSales: [],
    initialNowMs: 0,
  } as unknown as Parameters<typeof service.getPostpayOrderCatalog>[1];
  const item = (await service.getPostpayOrderCatalog("site", data)).find(entry => entry.id === "ordinary");
  assert.equal(item?.price, 12000);
  assert.equal(item?.optionGroups[0].isRequired, true);
  assert.deepEqual(item?.optionGroups[0].values.map(option => [option.priceColumnId, option.name, option.priceDelta]),
    [["single", "단품", 0], ["set", "세트", 3900]]);
  assert.deepEqual(item?.customization?.priceColumnIds, ["set"]);
});

test("주문 옵션이 없는 메뉴도 HOT / ICE 가격이 있으면 손님이 하나를 고른다", async () => {
  const { service } = fixture();
  const load = async (prices: (number | null)[]) => (await service.getPostpayOrderCatalog("site", {
    categories: [{ id: "ordinary", visible: true, priceColumns: [{ id: "hot", label: "HOT", visible: true }, { id: "ice", label: "ICE", visible: true }] }],
    items: [{ id: "ordinary", category_id: "ordinary", priceColumnValues: prices.map((price, index) => ({ id: ["hot-value", "ice-value"][index], priceColumnId: ["hot", "ice"][index], price, visible: price != null })) }],
    timeSales: [], initialNowMs: 0,
  } as unknown as Parameters<typeof service.getPostpayOrderCatalog>[1])).find(entry => entry.id === "ordinary");
  const both = await load([5000, 5500]);
  assert.equal(both?.price, 5000);
  assert.equal(both?.optionGroups[0].isRequired, true);
  assert.deepEqual(both?.optionGroups[0].values.map(option => [option.id, option.name, option.priceDelta]), [["hot-value", "HOT", 0], ["ice-value", "ICE", 500]]);
  const iceOnly = await load([null, 5500]);
  assert.equal(iceOnly?.price, 5500);
  assert.deepEqual([...getInitialOrderOptionIds(iceOnly?.optionGroups ?? [])], ["ice-value"]);
  assert.deepEqual([...getInitialOrderOptionIds(both?.optionGroups ?? [])], []);
  const single = await load([null, null]);
  assert.equal(single?.price, 5000);
  assert.deepEqual(single?.optionGroups, []);
});

test("다른 언어 메뉴판의 주문 목록은 번역된 메뉴 · 코스 · 가격 옵션 이름을 쓰고 저장된 이름도 함께 준다", async () => {
  const { service } = fixture({ priceOptions: [
    { id: "glass", menu_item_id: "ordinary", label: "잔", price: 35000, sort_order: 0 }, { id: "bottle", menu_item_id: "ordinary", label: "병", price: 210000, sort_order: 1 },
  ] });
  const catalog = await service.getPostpayOrderCatalog("site", {
    locale: "ja",
    categories: [{ id: "ordinary", visible: true, priceColumns: [] }, { id: "course", name: "シグネチャー", course_price: 185000, visible: true }],
    items: [{ id: "ordinary", name: "赤ワイン", category_id: "ordinary", priceColumnValues: [] }],
    priceOptions: [{ id: "glass", label: "グラス" }, { id: "bottle", label: "ボトル" }],
    timeSales: [], initialNowMs: 0,
  } as unknown as Parameters<typeof service.getPostpayOrderCatalog>[1]);
  const wine = catalog.find(entry => entry.id === "ordinary");
  assert.equal(wine?.name, "赤ワイン");
  assert.equal(wine?.sourceName, "ordinary");
  assert.deepEqual(wine?.optionGroups[0].values.map(value => value.name), ["グラス", "ボトル"]);
  assert.equal(catalog.find(entry => entry.id === "course:course")?.name, "シグネチャー · コース");
  assert.equal(orderOptionCopy.getCourseOrderName("시그니처"), "시그니처 · 코스");
  assert.equal(orderOptionCopy.getCourseOrderName("招牌套餐", "zh"), "招牌套餐");
});

test("가격 컬럼을 고르지 않은 주문 줄을 찾는다", () => {
  const items = [{ id: "latte", category_id: "coffee" }, { id: "cookie", category_id: "dessert" }];
  const values = [{ id: "hot-value", menu_item_id: "latte", price_column_id: "hot" }, { id: "moved-value", menu_item_id: "cookie", price_column_id: "hot" }];
  const find = (menuItemId: string | undefined, optionValueIds: string[], columns = [{ id: "hot", category_id: "coffee" }]) =>
    orderPriceColumns.findUnpickedPriceColumnItemIds([{ menuItemId, optionValueIds }], items, values, columns);
  assert.deepEqual(find("latte", []), ["latte"]);
  assert.deepEqual(find("latte", ["other"]), ["latte"]);
  assert.deepEqual(find("latte", ["hot-value"]), []);
  assert.deepEqual(find("latte", [], []), []);
  assert.deepEqual(find("cookie", []), []);
  assert.deepEqual(find(undefined, []), []);
});

test("가격 옵션(Glass / Bottle)으로 값을 매긴 메뉴는 고른 옵션 가격으로 주문 목록에 나온다", async () => {
  const option = (id: string, menu_item_id: string, label: string, price: number | null) => ({ id, menu_item_id, label, price, sort_order: 0 });
  const { service } = fixture({ priceOptions: [
    option("glass", "ordinary", "Glass", 35000), option("bottle", "ordinary", "Bottle", 210000), option("text", "ordinary", "시가", null),
    option("only", "standalone", "Bottle", 90000),
  ] });
  const data = { categories: [{ id: "ordinary", visible: true }], timeSales: [], menuSite: { settings: {} }, initialNowMs: 0 } as unknown as Parameters<typeof service.getPostpayOrderCatalog>[1];
  const catalog = await service.getPostpayOrderCatalog("site", data);
  const wine = catalog.find(item => item.id === "ordinary");
  assert.equal(wine?.price, 35000);
  assert.deepEqual(wine?.optionGroups, [{ id: "ordinary-price", name: "가격 옵션", isRequired: true, minSelections: 1, maxSelections: 1,
    values: [{ id: "glass", name: "Glass", priceDelta: 0 }, { id: "bottle", name: "Bottle", priceDelta: 175000 }] }]);
  const single = catalog.find(item => item.id === "standalone");
  assert.equal(single?.price, 90000);
  assert.deepEqual(single?.optionGroups, []);
});

test("다이닝 가격 옵션 할인은 고른 옵션에만 붙고, 할인이 끝나면 담아 둔 줄의 금액이 정가로 돌아온다", async () => {
  const option = (id: string, menu_item_id: string, price: number) => ({ id, menu_item_id, label: id, price, price_label: null, sort_order: 0 });
  const { service } = fixture({ priceOptions: [option("glass", "ordinary", 35000), option("bottle", "ordinary", 210000), option("only", "standalone", 90000)] });
  const start = Date.UTC(2026, 11, 31), end = start + 3600000;
  const target = (menuItemId: string, priceColumnId: string, salePrice: number) => ({ id: priceColumnId, menuItemId, priceColumnId, salePrice, salePriceLabel: null, visible: true });
  const at = (initialNowMs: number) => service.getPostpayOrderCatalog("site", { categories: [{ id: "ordinary", visible: true }], menuSite: { settings: {} }, initialNowMs,
    timeSales: [{ id: "sale", scheduleType: "once", startsAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString(), timezone: "Asia/Seoul", items: [target("ordinary", "bottle", 180000), target("standalone", "only", 80000)] }],
  } as unknown as Parameters<typeof service.getPostpayOrderCatalog>[1]);
  const quote = (id: string, optionValueIds: string[], catalog: Awaited<ReturnType<typeof at>>) => quoteOrderLines([{ menuItemId: id, quantity: 2, optionValueIds }], catalog);
  const during = await at(start + 1000), after = await at(end + 1000);
  assert.deepEqual([quote("ordinary", ["bottle"], during), quote("ordinary", ["bottle"], after)], [360000, 420000]);
  assert.deepEqual([quote("ordinary", ["glass"], during), quote("ordinary", ["glass"], after)], [70000, 70000]);
  assert.deepEqual([quote("standalone", [], during), quote("standalone", [], after)], [160000, 180000]);
});
