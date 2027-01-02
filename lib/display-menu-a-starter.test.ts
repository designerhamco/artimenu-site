import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { DISPLAY_COLUMN_LIMITS } from "./display-menu-quality";
import { getActiveDisplayMenuTimeSalesByItemId } from "./display-menu-time-sales";
import { getMenuLocalizationStructure } from "./menu-localization-structure";
import { buildDisplayMenuAPreviewData } from "./template-demo-data/display-menu-a";

test("Summer Blue starter keeps a concise menu and distinct discount copy", () => {
  const data = buildDisplayMenuAPreviewData();

  assert.equal(data.pages.length, 5);
  assert.equal(data.categories.length, 8);
  assert.equal(data.items.length, 38);
  // 10 menus a column: the most that still reads well from a few metres (the editor notice uses the same number).
  for (const [page, keys] of [[1, ["1-0", "1-1"]], [2, ["0-0", "0-1"]], [2, ["0-2", "0-3"]]] as const) {
    const count = data.items.filter((item) => keys.some((key) => item.category_id?.endsWith(`category-${key}`))).length;
    assert.equal(count, DISPLAY_COLUMN_LIMITS.readableItems, `page ${page + 1} ${keys.join()}`);
  }
  assert.equal(data.items.filter((item) => item.badge_label).length, 8);
  assert.equal(data.timeSales.length, 2);

  assert.deepEqual(
    data.timeSales.map((sale) => [sale.badgeText, sale.displayText]),
    [
      ["시즌할인", "썸머 시그니처 특별가"],
      ["커피할인", null],
    ],
  );
  const targets = data.timeSales.flatMap((sale) => sale.items).map((target) => ({
    target,
    item: data.items.find((item) => item.id === target.menuItemId),
  }));
  assert.deepEqual(
    targets.map(({ item, target }) => [item?.name, item?.price, target.salePrice, target.priceColumnId]),
    [
      ["바질 크림 라떼", 6500, 5700, "template-preview-display-menu-a-category-0-0-price-column-hot"],
      ["바질 크림 라떼", 6500, 5700, "template-preview-display-menu-a-category-0-0-price-column-ice"],
      ["카푸치노", 5000, 4300, "template-preview-display-menu-a-category-0-1-price-column-hot"],
      ["카푸치노", 5000, 4300, "template-preview-display-menu-a-category-0-1-price-column-ice"],
    ],
  );

  for (const itemName of ["카푸치노", "바질 크림 라떼"]) {
    const item = data.items.find((candidate) => candidate.name === itemName);
    assert.ok(item);
    assert.equal(item.priceColumnValues.length, 2);
    assert.deepEqual(
      item.priceColumnValues.map((value) => data.categories
        .find((category) => category.id === item.category_id)
        ?.priceColumns.find((column) => column.id === value.priceColumnId)?.label),
      ["HOT", "ICE"],
    );
  }

  const activeSales = getActiveDisplayMenuTimeSalesByItemId(data.timeSales, Date.now() + 1000);
  assert.equal(activeSales.size, 2);
  assert.deepEqual(data.timeSales.map((sale) => sale.timeDisplayMode), ["message", "countdown"]);
  assert.equal(Date.parse(data.timeSales[1].endsAt ?? "") - Date.parse(data.timeSales[1].startsAt ?? ""), 60 * 60_000);
  const basilSale = data.timeSales[0];
  const cappuccinoSale = data.timeSales[1];
  assert.equal(activeSales.get(basilSale.items[0].menuItemId)?.optionItemsByPriceColumnId.get(basilSale.items[0].priceColumnId ?? "")?.salePrice, 5700);
  assert.equal(activeSales.get(basilSale.items[1].menuItemId)?.optionItemsByPriceColumnId.get(basilSale.items[1].priceColumnId ?? "")?.salePrice, 5700);
  assert.equal(activeSales.get(cappuccinoSale.items[0].menuItemId)?.optionItemsByPriceColumnId.get(cappuccinoSale.items[0].priceColumnId ?? "")?.salePrice, 4300);
  assert.equal(activeSales.get(cappuccinoSale.items[1].menuItemId)?.optionItemsByPriceColumnId.get(cappuccinoSale.items[1].priceColumnId ?? "")?.salePrice, 4300);
  const scone = data.items.find((item) => item.name === "클래식 버터 스콘");
  assert.ok(scone);
  assert.equal(activeSales.has(scone.id), false);
});

test("Display translation flow includes visible menu and discount copy", () => {
  const source = readFileSync(new URL("./server/menu-translation-service.ts", import.meta.url), "utf8");

  assert.equal(getMenuLocalizationStructure("display_menu_a"), "display");
  assert.match(source, /usesDisplayLocalization\s*=\s*localizationStructure\s*===\s*"display"/);
  assert.match(source, /menu_category_translations/);
  assert.match(source, /menu_item_translations/);
  assert.match(source, /usesBasicTimeSaleLocalization/);
  assert.match(source, /menu_promotion_translations/);
});
