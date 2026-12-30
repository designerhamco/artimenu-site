import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { buildCustomPhrases, CUSTOM_PHRASE_ID_PATTERN } from "./menu-custom-phrases";
import { copyCustomTranslations, getBuiltInTranslation, getCustomCopy, readCustomTranslations, withCustomTranslations } from "./menu-custom-translations";
import { parseAutoTranslationDraftPayload } from "./menu-localization-draft";
import { translateOrderOption, translateOrderOptionLine } from "./order-option-copy";

const group = (name: string, choices: string[]) => ({
  id: `g${choices.length}`, name, required: false, max: 1, choices: choices.map((choice, index) => ({ id: `c${index}`, name: choice, price: 0 })),
});

test("owner-made names are listed once, without names that hold no Korean", () => {
  const phrases = buildCustomPhrases({
    categories: [
      { id: "coffee", name: "커피" },
      { id: "course", name: "디너", course_price: 90000, course_order_groups: [group("사장님 추천", ["한우 추가"])] },
      { id: "plain", name: "일반", course_price: null, course_order_groups: [group("안 쓰는 묶음", ["안 쓰는 선택"])] },
    ],
    items: [
      { order_customization: { title: "", choices: [], allowRequest: false, groups: [group("원두", ["고소한 맛", "Decaf"])] } },
      { order_customization: { title: "", choices: [], allowRequest: false, groups: [group("원두", ["고소한 맛", "산미 있는 맛"])] } },
      { order_customization: { title: "맵기", choices: ["아주 매운맛"], allowRequest: false } },
      { order_customization: null },
    ],
    priceColumns: [{ category_id: "coffee", label: "HOT" }, { category_id: "coffee", label: "보통 컵" }, { category_id: "hidden", label: "숨은 칸" }],
    callItems: [{ label: "물", active: true }, { label: "아기 의자 주세요", active: true }, { label: "꺼진 항목", active: false }],
    includeOptions: true, includeCallItems: true,
  });
  const names = phrases.map(phrase => phrase.name);
  for (const name of ["원두", "고소한 맛", "산미 있는 맛", "맵기", "아주 매운맛", "사장님 추천", "한우 추가", "보통 컵", "아기 의자 주세요"]) {
    assert.equal(names.filter(value => value === name).length, 1, name);
  }
  for (const name of ["Decaf", "HOT", "숨은 칸", "꺼진 항목", "안 쓰는 묶음"]) assert.ok(!names.includes(name), name);
  assert.equal(new Set(phrases.map(phrase => phrase.id)).size, phrases.length);
  assert.ok(phrases.every(phrase => CUSTOM_PHRASE_ID_PATTERN.test(phrase.id)));
});

test("a menu without ordering lists price columns only", () => {
  const phrases = buildCustomPhrases({
    categories: [{ id: "a", name: "커피" }], items: [{ order_customization: { title: "맵기", choices: ["보통"], allowRequest: false } }],
    priceColumns: [{ category_id: "a", label: "큰 컵" }], callItems: [{ label: "담요", active: true }], includeOptions: false, includeCallItems: false,
  });
  assert.deepEqual(phrases.map(phrase => phrase.name), ["큰 컵"]);
});

test("saving keeps other settings, skips built-in and empty texts, and customers read the result", () => {
  const settings = withCustomTranslations({ enabled_locales: ["ko", "ja"] }, [
    { kind: "option", name: "고소한 맛", translations: { en: " Nutty ", ja: "香ばしい", zh: "" } },
    { kind: "option", name: "당도", translations: { en: getBuiltInTranslation("option", "당도", "en"), ja: "甘さの調整" } },
    { kind: "option", name: "__proto__", translations: { en: "Safe" } },
  ]);
  assert.deepEqual(settings.enabled_locales, ["ko", "ja"]);
  const stored = JSON.parse(JSON.stringify(settings));
  const saved = readCustomTranslations(stored);
  assert.deepEqual(saved.option.get("고소한 맛"), { en: "Nutty", ja: "香ばしい" });
  assert.deepEqual(saved.option.get("당도"), { ja: "甘さの調整" });
  assert.deepEqual(saved.option.get("__proto__"), { en: "Safe" });

  const copy = getCustomCopy(stored, ["option"], "ja");
  assert.equal(translateOrderOption("고소한 맛", "ja", copy), "香ばしい");
  assert.equal(translateOrderOption("당도", "ja", copy), "甘さの調整");
  assert.equal(translateOrderOption("덜 달게", "ja", copy), getBuiltInTranslation("option", "덜 달게", "ja"));
  assert.equal(translateOrderOptionLine("당도: 고소한 맛 (+500원)", "ja", copy), "甘さの調整: 香ばしい (+₩500)");
  assert.equal(translateOrderOptionLine("요청사항: 고소한 맛", "ja", copy).endsWith("고소한 맛"), true);
  assert.deepEqual(getCustomCopy(stored, ["option"], "ko"), {});

  const cleared = withCustomTranslations(stored, [{ kind: "option", name: "고소한 맛", translations: {} }]);
  assert.equal(readCustomTranslations(cleared).option.has("고소한 맛"), false);
});

test("menu import brings option and price column names, not call items", () => {
  const source = withCustomTranslations({ enabled_locales: ["ko", "en"] }, [
    { kind: "option", name: "원두", translations: { en: "Beans" } }, { kind: "callItem", name: "담요", translations: { en: "Blanket" } },
  ]);
  const target = withCustomTranslations({ logo: 1 }, [{ kind: "priceColumn", name: "큰 컵", translations: { en: "Large cup" } }]);
  const next = readCustomTranslations(copyCustomTranslations(target, source));
  assert.equal(next.option.get("원두")?.en, "Beans");
  assert.equal(next.priceColumn.get("큰 컵")?.en, "Large cup");
  assert.equal(next.callItem.size, 0);
});

test("an AI draft for an owner-made name is accepted only with its own id and length", () => {
  const patch = { entityType: "phrase", entityId: `option-${"a".repeat(20)}`, field: "text", locale: "en", value: "Nutty", sourceHash: "h" };
  assert.equal(parseAutoTranslationDraftPayload([patch]).length, 1);
  assert.equal(parseAutoTranslationDraftPayload([{ ...patch, entityId: "option-x" }, { ...patch, value: "a".repeat(61) }, { ...patch, field: "name" }]).length, 0);
});

test("the 다국어 save keeps Display time-sale copy", () => {
  const source = readFileSync(new URL("../app/mypage/menus/actions.ts", import.meta.url), "utf8");
  const display = source.slice(source.indexOf("= isDisplayLocalization ? {"), source.indexOf("} : {", source.indexOf("= isDisplayLocalization ? {")));
  assert.match(display, /promotion: isBasicTimeSaleTemplate\(templateKey\) \? \["badge_text", "time_display_text"\]/);
});

test("a Dining menu offers every language the owner turned on, also while some texts are not translated", () => {
  const source = readFileSync(new URL("./menu-page-data.ts", import.meta.url), "utf8");
  assert.match(source, /const enabledLocales = configuredEnabledLocales;/);
  assert.doesNotMatch(source, /getReadyAubeTableLocales/);
});

test("the picker and the cart name a price option the same way", () => {
  const source = readFileSync(new URL("../components/public-menu/order-call/PostpayOrderCartDrawer.tsx", import.meta.url), "utf8");
  assert.match(source, /<span>\{optionText\(value\.name\)\}<\/span>/);
  assert.doesNotMatch(source, /<span>\{value\.name\}<\/span>/);
});
