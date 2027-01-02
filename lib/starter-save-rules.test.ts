import assert from "node:assert/strict";
import test from "node:test";

import { TRANSLATABLE_LOCALES } from "./locales";
import { MENU_BADGE_MAX_LENGTH, normalizeMenuBadgeLabel } from "./menu-badges";
import { DEFAULT_DESIGN_REVIEWS } from "./menu-design-policy";
import { MENU_FIELD_LIMITS, MENU_LIMITS } from "./menu-limits";
import { getStarterPreset } from "./menu-starter-presets";
import { findOverlappingTimeSales } from "./menu-time-sale-validation";
import { TIME_SALE_BADGE_TEXT_MAX_LENGTH, TIME_SALE_DISPLAY_TEXT_MAX_LENGTH } from "./menu-time-sales";
import { MAX_MENU_WIDGET_DESCRIPTION_LENGTH, MAX_MENU_WIDGET_TITLE_LENGTH, MAX_MENU_WIDGETS_PER_PAGE } from "./menu-widgets";
import { getTemplateCapabilities } from "./template-capabilities";
import { getTemplateContentLimits } from "./template-content-limits";
import { applyStarterPreviewLocalization } from "./template-demo-data/starter-preview-localization";
import { buildStarterPreviewData } from "./template-starter-preview";
import { getTemplatesForService, type TemplateKey } from "./templates";

const HEX = /^#[0-9a-f]{6}$/i;
const cases: [TemplateKey, string | undefined][] = [
  ...[...new Set([...getTemplatesForService("basic"), ...getTemplatesForService("display")].map(template => template.key))].map(key => [key, undefined] as [TemplateKey, undefined]),
  ...DEFAULT_DESIGN_REVIEWS.map(design => [design.renderer, design.id] as [TemplateKey, string]),
];

test("every selectable template and standard design is covered", () => assert.ok(cases.length >= 30, `${cases.length}`));

/** A sample the owner never touched must pass the checks that saving it in the editor runs. */
for (const [templateKey, designId] of cases) {
  test(`${designId ?? templateKey}: the sample passes the editor's own save rules`, () => {
    const preset = getStarterPreset(templateKey, null, null, designId);
    const data = buildStarterPreviewData(templateKey, null, designId);
    const problems: string[] = [];
    const text = (where: string, value: string | null | undefined, max: number, required = false) => {
      const length = value?.trim().length ?? 0;
      if (length > max || (required && !length)) problems.push(`${where}: ${length}/${max} "${value ?? ""}"`);
    };
    const { menuSites, menuPages, menuCategories, menuItems, menuItemPriceOptions } = MENU_FIELD_LIMITS;

    const limits = getTemplateContentLimits(templateKey, data.menuSite.settings);
    const settings = { ...data.pageSettings, ...(data.menuSite.settings as object) } as unknown as Record<string, string | null | undefined>;
    text("매장 이름", data.menuSite.restaurant_name, limits.restaurantName, true);
    text("매장 설명", data.menuSite.brand_description, limits.brandDescription);
    for (const key of ["footer_notice_1", "footer_notice_2", "footer_notice_3"]) text(key, settings[key], limits.footerNotice);
    text("커버 제목", data.menuSite.menu_cover_title, menuSites.menuCoverTitle);
    text("커버 설명", data.menuSite.menu_cover_description, menuSites.menuCoverDescription);

    assert.ok(data.items.length <= MENU_LIMITS.maxItemsPerSite);
    for (const page of data.pages) {
      text("페이지 이름", page.title, menuPages.title, true);
      text("페이지 설명", page.description, menuPages.description);
      if ((data.widgets ?? []).filter(widget => widget.menuPageId === page.id).length > MAX_MENU_WIDGETS_PER_PAGE) problems.push(`${page.title}: 위젯 수`);
    }
    for (const category of data.categories) {
      text("카테고리 이름", category.name, menuCategories.name, true);
      text("카테고리 설명", category.description, menuCategories.description);
      if (data.items.filter(item => item.category_id === category.id).length > MENU_LIMITS.maxItemsPerCategory) problems.push(`${category.name}: 메뉴 수`);
      for (const column of category.priceColumns) text("가격 옵션", column.label, menuItemPriceOptions.label, true);
    }
    // Price options are columns of the whole category: the editor will not save a menu there that fills none of them.
    if (getTemplateCapabilities(templateKey).categoryPriceOptionColumns) for (const category of data.categories) {
      const labels = data.items.filter(item => item.category_id === category.id).map(item => [item.name, data.priceOptions.filter(option => option.menu_item_id === item.id).map(option => option.label).join("/")]);
      for (const [name, label] of labels) if (!label && labels.some(entry => entry[1])) problems.push(`${name}: 같은 카테고리의 옵션 가격이 비어 있음`);
    }
    for (const item of data.items) {
      text("메뉴 이름", item.name, menuItems.name, true);
      text("보조 언어", item.set_name, menuItems.setName);
      text("메뉴 설명", item.description, menuItems.description);
      text("가격 안내", item.priceNote, menuItems.priceNote);
      text("가격 문구", item.price_label, menuItems.priceLabel);
      text("제공량", item.portion_label, menuItems.portionLabel);
      if (!normalizeMenuBadgeLabel(item.badge_label)) text(`${item.name} 배지`, item.badge_label, MENU_BADGE_MAX_LENGTH);
    }
    for (const widget of (data.widgets ?? [])) {
      text("위젯 제목", widget.title, MAX_MENU_WIDGET_TITLE_LENGTH);
      text("위젯 내용", widget.description, MAX_MENU_WIDGET_DESCRIPTION_LENGTH);
    }

    if (preset.time_sales) assert.equal(data.timeSales.length, preset.time_sales.length, "no sale is dropped");
    const itemKeys = new Map(preset.pages.flatMap(page => page.categories.flatMap(category => category.items)).map(item => [item.key, item.name]));
    for (const sale of preset.time_sales ?? []) {
      text(`${sale.name} 배지`, sale.badge_text, TIME_SALE_BADGE_TEXT_MAX_LENGTH, true);
      text(`${sale.name} 문구`, sale.time_display_text, TIME_SALE_DISPLAY_TEXT_MAX_LENGTH, sale.time_display_mode === "message" || sale.time_display_mode === "message_and_countdown");
      if (sale.badge_background_color && !HEX.test(sale.badge_background_color)) problems.push(`${sale.name}: 배지 색`);
      for (const target of sale.targets ?? []) {
        if (target.target_item_key && itemKeys.get(target.target_item_key) !== target.target_item_name) problems.push(`${sale.name}: 대상 메뉴가 다름`);
        if (data.items.filter(item => item.name === target.target_item_name).length !== 1) problems.push(`${sale.name}: 같은 이름의 메뉴`);
      }
    }
    for (const sale of data.timeSales) for (const target of sale.items) {
      const item = data.items.find(candidate => candidate.id === target.menuItemId)!;
      const columns = item.priceColumnValues.filter(value => value.visible);
      const options = data.priceOptions.filter(option => option.menu_item_id === item.id);
      // An item priced per option has no single price, so its sale must name the option.
      const original = target.priceColumnId
        ? columns.find(value => value.priceColumnId === target.priceColumnId)?.price
        : columns.length || options.length || item.price_label ? null : item.price;
      if (!original) problems.push(`${item.name}: 할인할 가격을 찾을 수 없음`);
      else if (!Number.isInteger(target.salePrice) || target.salePrice! <= 0 || target.salePrice! >= original) problems.push(`${item.name}: 할인가 ${target.salePrice} / 정가 ${original}`);
    }
    const overlap = findOverlappingTimeSales(data.timeSales.map(sale => ({
      ...sale, targets: sale.items.map(target => ({ menuItemId: target.menuItemId, itemName: target.menuItemId, priceColumnId: target.priceColumnId })),
    })));
    if (overlap) problems.push(overlap);
    // A sample sale that runs all day must not promise hours ("매일 오전 11시부터 2시까지"): bought menus show it as is.
    const claimsHours = (value: string | null | undefined) => /\d|매일|평일|점심|(?<!브)런치|모닝딜|해피아워|every day|daily|weekday|lunch|happy hour|每天|平日|毎日|(?<!ブ)ランチ|ハッピーアワー/i.test(value ?? "");
    for (const sale of data.timeSales) if (sale.scheduleType === "once" && (claimsHours(sale.displayText) || claimsHours(sale.badgeText))) problems.push(`하루 종일 할인인데 시간 문구: ${sale.badgeText} ${sale.displayText}`);
    for (const locale of TRANSLATABLE_LOCALES) {
      const localized = applyStarterPreviewLocalization(data, locale);
      for (const sale of localized.timeSales) if (sale.scheduleType === "once" && (claimsHours(sale.displayText) || claimsHours(sale.badgeText))) problems.push(`${locale} 하루 종일 할인인데 시간 문구: ${sale.badgeText} ${sale.displayText}`);
      for (const widget of localized.widgets ?? []) {
        text(`${locale} 위젯 제목`, widget.title, MAX_MENU_WIDGET_TITLE_LENGTH);
        text(`${locale} 위젯 내용`, widget.description, MAX_MENU_WIDGET_DESCRIPTION_LENGTH);
      }
      for (const sale of localized.timeSales) {
        text(`${locale} 할인 배지`, sale.badgeText, TIME_SALE_BADGE_TEXT_MAX_LENGTH);
        text(`${locale} 할인 문구`, sale.displayText, TIME_SALE_DISPLAY_TEXT_MAX_LENGTH);
      }
    }

    assert.deepEqual(problems, []);
  });
}
