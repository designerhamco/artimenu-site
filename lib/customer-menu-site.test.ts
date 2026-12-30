import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { toCustomerMenuSite } from "./customer-menu-site";
import { MENU_NOTICE_KEYS, getMenuNoticeVisibleKey } from "./menu-notices";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

test("a customer screen receives only the settings it draws with", () => {
  const site = toCustomerMenuSite({
    id: "menu", name: "Store", user_id: "owner",
    settings: {
      buyer_email: "owner@example.com", subscription_id: "sub", next_billing_at: "2027-01-01", access_expires_at: "2027-01-01",
      access_starts_at: "2026-01-01", current_period_end: "2027-01-01", plan_type: "p", product_key: "k", payment_type: "card",
      billing_cycle: "monthly", ai_usage: {}, table_order: {}, custom_translations: {}, some_future_secret: "x",
      typography: { korean_font_key: "pretendard" }, footer_notice_1: "Wi-Fi", menu_design_id: "design", price_display_mode: "won",
    },
  });
  assert.equal(site.name, "Store");
  assert.equal(site.user_id, "");
  assert.deepEqual(site.settings, {
    footer_notice_1: "Wi-Fi", menu_design_id: "design", price_display_mode: "won", typography: { korean_font_key: "pretendard" },
  });
});

test("every notice field still reaches the screen, and odd settings are safe", () => {
  const settings = Object.fromEntries(MENU_NOTICE_KEYS.flatMap((key) => [[key, "copy"], [getMenuNoticeVisibleKey(key), true]]));
  assert.deepEqual(toCustomerMenuSite({ user_id: "", settings }).settings, settings);
  for (const odd of [null, [], "text"]) assert.deepEqual(toCustomerMenuSite({ user_id: "", settings: odd as unknown }).settings, {});
});

test("the renderer filters the site first, and the public read loads settings on the server", () => {
  assert.match(read("../components/menu/MenuPageRenderer.tsx"), /toCustomerMenuSite\(/);
  const data = read("./menu-page-data.ts");
  const publicRead = data.slice(data.indexOf("export async function getPublicMenuPageData"), data.indexOf("async function loadPreviewMenuSite"));
  assert.doesNotMatch(publicRead, /\.select\((baseSiteSelect|siteSelect)\)/);
  assert.match(publicRead, /createAdminClient\(\)/);
});
