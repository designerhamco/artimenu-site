import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (file: string) => readFileSync(file, "utf8");

test("the settings switch and the top bar switch are one switch", () => {
  const form = read("app/mypage/menus/[menuId]/order-settings/OrderSettingsForm.tsx");
  // Always the saved value (never a copy taken when the page opened), and the same save as the top bar.
  assert.match(form, /const featureEnabled = featurePending \? nextFeature : savedFeature;/);
  assert.match(form, /updateOperationFeature\(\{ menuId, feature: section, enabled, expectedEnabled: savedFeature \}\)/);
  assert.doesNotMatch(form, /name=\{featureKey\}/);
  // Saving the other settings must never bring an old on/off value back.
  assert.match(read("app/mypage/menus/[menuId]/order-settings/actions.ts"), /section, \{ keepFeature: true \}\)/);
});
