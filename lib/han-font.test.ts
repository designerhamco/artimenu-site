import assert from "node:assert/strict";
import test from "node:test";

import { splitScriptRuns } from "../components/menu-templates/shared/ScriptAwareText";
import { getHanFontOption } from "./font-options";
import { getHanFontLoadAssets, getTypographyCssVariables, mergeTypographySettings } from "./template-typography-presets";

test("Chinese and Japanese Dining menus draw every Han character with one complete font of the same kind", () => {
  assert.equal(getHanFontOption("zh", "nanum-myeongjo")?.family, "'Noto Serif SC'");
  assert.equal(getHanFontOption("ja", "nanum-myeongjo")?.family, "'Noto Serif JP'");
  assert.equal(getHanFontOption("zh", "pretendard")?.family, "'Noto Sans SC'");

  const settings = mergeTypographySettings("dining_maison_hazel_a", {});
  const variables = (locale?: string) => (getTypographyCssVariables(settings, "dining_maison_hazel_a", locale) as Record<string, string>)["--menu-font-ko"];
  const chinese = getTypographyCssVariables(settings, "dining_maison_hazel_a", "zh") as Record<string, string>;
  assert.equal(chinese["--menu-font-han"], "'Noto Serif SC'");
  assert.match(chinese["--menu-time-sale-font-family"], /^'Noto Serif SC'/);
  assert.match(variables("zh"), /^'Noto Serif SC', 'Nanum Myeongjo'/);
  assert.ok(getHanFontLoadAssets(settings, "zh").some((asset) => asset.key === "noto-serif-sc"));
});

test("Korean and English menus keep the chosen font and load nothing extra", () => {
  const settings = mergeTypographySettings("dining_maison_hazel_a", {});
  for (const locale of ["ko", "en", undefined]) {
    assert.equal(getHanFontOption(locale, "nanum-myeongjo"), null);
    assert.deepEqual(getHanFontLoadAssets(settings, locale), []);
    assert.deepEqual(getTypographyCssVariables(settings, "dining_maison_hazel_a", locale), getTypographyCssVariables(settings, "dining_maison_hazel_a"));
  }
});

test("the won sign uses the same font with and without a size label", () => {
  const wonFont = (text: string) => splitScriptRuns(text).find((run) => run.text.includes("₩"))?.kind;
  assert.equal(wonFont("₩15,000"), "ko");
  assert.equal(wonFont("R ₩15,000"), "ko");
});
