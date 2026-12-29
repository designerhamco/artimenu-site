import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { getOptionColumnFillPrice, getOptionColumnPriceState } from "./option-column-pricing";

const values = (hot: string, ice: string) => [{ priceColumnId: "hot", price: hot }, { priceColumnId: "ice", price: ice }];

test("옵션 컬럼 카테고리의 메뉴는 컬럼 가격이 하나 이상 필요하다", () => {
  assert.equal(getOptionColumnPriceState({ values: values("", ""), basePrice: "" }), "missing");
  assert.equal(getOptionColumnPriceState({ values: values("", ""), basePrice: "0" }), "missing");
  assert.equal(getOptionColumnPriceState({ values: values("", "5500"), basePrice: "" }), "priced");
});

test("예전에 기본 가격만 넣은 메뉴는 막지 않고 안내만 한다", () => {
  assert.equal(getOptionColumnPriceState({ values: values("", ""), basePrice: 6800 }), "base-only");
  assert.equal(getOptionColumnPriceState({ values: values("", ""), basePrice: "", basePriceLabel: "시가" }), "base-only");
});

test("컬럼 가격을 모두 지워도 숨은 기본 가격으로 돌아가지 않는다", () => {
  assert.equal(getOptionColumnPriceState({ values: values("", ""), savedValues: [{ priceColumnId: "hot", price: 5000 }], basePrice: 5000 }), "missing");
  // Prices of another category's columns do not count.
  assert.equal(getOptionColumnPriceState({ values: values("", ""), savedValues: [{ priceColumnId: "glass", price: 5000 }], basePrice: 5000 }), "base-only");
});

test("같은 가격 넣기는 먼저 적은 옵션 가격, 없으면 예전 기본 가격을 쓴다", () => {
  assert.equal(getOptionColumnFillPrice(values("", "5500"), 5000), 5500);
  assert.equal(getOptionColumnFillPrice(values("", ""), "6800"), 6800);
  assert.equal(getOptionColumnFillPrice(values("", ""), ""), null);
});

test("옵션 컬럼이 있으면 편집 화면에 기본 가격 칸이 없고, 저장할 때 첫 컬럼 가격을 따른다", () => {
  const editor = readFileSync("components/mypage/menu-editor/MenuManagementSection.tsx", "utf8");
  assert.match(editor, /\{isSingleMode && !usesOptionColumnPrices && \(/);
  assert.match(editor, /basicPriceInputModeField = basicEditor && isSingleMode && !usesOptionColumnPrices/);
  assert.match(readFileSync("app/mypage/menus/actions.ts", "utf8"), /normalizedBasicPriceColumnValues\[0\]\?\.price \?\? numericPrice/);
});
