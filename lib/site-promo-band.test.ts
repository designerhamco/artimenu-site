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
  // The header is tied to the scroll position by the browser where it can, so it does not drag behind the band.
  assert.match(read("app/components/layout/Navbar.module.css"), /animation-timeline: scroll\(root\); animation-range: 0 var\(--site-promo-offset, 0px\)/);
  assert.match(band, /if \(!scrollLinked\) window\.addEventListener\("scroll"/);
  // The page does not bounce at the top while the band shows: only the band would move, not the fixed header.
  assert.match(read("components/renewal/promo-band.css"), /html:has\(\.am-promo\) \{ overscroll-behavior-y: none; \}/);
});
