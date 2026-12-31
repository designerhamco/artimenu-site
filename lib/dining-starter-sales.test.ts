import assert from "node:assert/strict";
import test from "node:test";

import { getStarterPreset } from "./menu-starter-presets";
import { applyStarterPreviewLocalization } from "./template-demo-data/starter-preview-localization";
import { buildStarterPreviewData } from "./template-starter-preview";
import { getTemplatesForService } from "./templates";
import { isAubeTableTemplate } from "./aube-table";

const keys = getTemplatesForService("basic").map(template => template.key).filter(key => key.startsWith("dining_") && isAubeTableTemplate(key));
const neutral = [["dining_aube_table_a", "dining-full-page"], ["dining_aube_table_b", "dining-sidebar"], ["dining_aube_table_a", "dining-full-page-album"], ["dining_aube_table_b", "dining-sidebar-album"]] as const;

for (const [key, design] of [...keys.map(key => [key, undefined] as const), ...neutral]) {
  test(`${design ?? key} starts with one sample 기간할인 in words, on a dish a sale may lower`, () => {
    assert.equal(getStarterPreset(key, null, null, design).time_sales?.length, 1);
    const data = buildStarterPreviewData(key, null, design);
    const [sale] = data.timeSales;
    assert.equal(sale.timeDisplayMode, "message");
    const target = sale.items[0];
    const item = data.items.find(row => row.id === target.menuItemId)!;
    assert.equal(data.items.filter(row => row.name === item.name).length, 1, "the editor restores samples by name");
    assert.ok(target.salePrice! < item.price! && !item.is_sold_out && !item.badge_label);
    const course = data.categories.find(category => category.id === item.category_id)!;
    assert.ok(course.course_price == null && !data.priceOptions.some(option => option.menu_item_id === item.id));
    for (const locale of ["en", "zh", "ja"] as const) {
      const [copy] = applyStarterPreviewLocalization(data, locale).timeSales;
      assert.doesNotMatch(`${copy.badgeText}${copy.displayText}`, /[가-힣]/);
    }
  });
}
test("every Dining template is covered", () => assert.equal(keys.length, 7));
