import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { getPromoBand, promoBandDay, PROMO_BAND_BOOT_SCRIPT } from "./site-promo-band";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("each page shows the one promo band that fits it", () => {
  for (const path of ["/basic", "/dining/", "/display", "/operations", "/faq", "/faq/notices", "/guides", "/support/chat"]) assert.equal(getPromoBand(path), "open-sale", path);
  for (const path of ["/templates", "/templates/", "/templates/cafe_design_a"]) assert.equal(getPromoBand(path), "design-request", path);
});

test("no promo band on pricing, purchase, account, editor, preview, store and customer screens", () => {
  for (const path of ["/", "/pricing", "/apply/design-request", "/apply/custom", "/apply/basic", "/sign-in", "/sign-up", "/mypage", "/mypage/menus/1/edit", "/templates/cafe_design_a/preview",
    "/menu/abc", "/m/abc", "/pickup/abc", "/table/abc", "/staff", "/terms", "/privacy"]) assert.equal(getPromoBand(path), null, path);
});

test("the open sale band ends with the sale; the design request band stays", () => {
  assert.equal(getPromoBand("/basic", false), null);
  assert.equal(getPromoBand("/templates", false), "design-request");
});

test("a closed band comes back the next day", () => {
  assert.equal(promoBandDay(new Date(2026, 11, 30, 23, 59)), "2026-12-30");
  assert.equal(promoBandDay(new Date(2027, 0, 1, 0, 0)), "2027-01-01");
});

test("the boot script marks today's closed bands before the first paint", () => {
  const stored = new Map([["artimenu:promo-band:open-sale", promoBandDay()], ["artimenu:promo-band:design-request", "2000-01-01"]]);
  const attributes = new Map<string, string>();
  new Function("localStorage", "document", PROMO_BAND_BOOT_SCRIPT)(
    { getItem: (key: string) => stored.get(key) ?? null },
    { documentElement: { setAttribute: (name: string, value: string) => attributes.set(name, value) } },
  );
  assert.equal(attributes.get("data-promo-off"), "open-sale");
  assert.match(read("app/layout.tsx"), /PROMO_BAND_BOOT_SCRIPT/);
});

test("the band reads the price and the end date from the price list, and the header follows the band", () => {
  const band = read("components/renewal/AmPromoBand.tsx");
  assert.match(band, /serviceTierPricebook\.basic\.menu\.openMember/);
  assert.match(band, /PROMOTION_END_DATE/);
  assert.match(band, /isOpenDiscountPeriod\(\)/);
  assert.doesNotMatch(band, /4,900|2027년/);
  assert.match(read("app/components/layout/Navbar.module.css"), /top: var\(--site-promo-offset, 0px\)/);
  // The band stays fixed above the header and a spacer of the same height pushes the page.
  assert.match(read("components/renewal/promo-band.css"), /\.am-promo \{\s*position: fixed; inset: 0 0 auto;/);
  assert.match(read("components/renewal/promo-band.css"), /\.am-promo-space \{ height: var\(--site-promo-offset, 0px\); \}/);
  assert.match(band, /className="am-promo-space"/);
});
