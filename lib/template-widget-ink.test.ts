import assert from "node:assert/strict";
import test from "node:test";

import { getStarterPreset } from "./menu-starter-presets";

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255).map(value => value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => { const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y); return (high + 0.05) / (low + 0.05); };

// Widgets sit on the page, not on the colored header or the cover, so their words need the page's own contrast.
test("widget words are readable on every starter's page background", () => {
  let checked = 0;
  for (const key of ["fast_food_pauls_burger_a", "restaurant_gnq_a", "restaurant_hanago_a", "restaurant_aonami_a", "restaurant_toriclub_a", "restaurant_aged_hanwoo_a", "dining_maison_hazel_a", "dining_artiplate_a", "dining_suachu_a", "dining_saladia_a", "dining_wild_crust_a"]) {
    const found = JSON.stringify(getStarterPreset(key));
    const ink = found.match(/"information":"(#[0-9A-Fa-f]{6})"/)?.[1], page = found.match(/"backgroundColor":"(#[0-9A-Fa-f]{6})"/)?.[1];
    if (!ink || !page) continue;
    checked += 1;
    assert.ok(contrast(ink, page) >= 4.5, `${key}: ${ink} on ${page}`);
  }
  assert.ok(checked >= 6, `only ${checked} starters checked`);
});
