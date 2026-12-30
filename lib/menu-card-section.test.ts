import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { pickEntitlementBySite, resolveMenuCardSection } from "./menu-card-section";

const now = new Date("2026-12-30T03:00:00.000Z");
const site = { id: "m1", status: "published", settings: {} };
const paid = { plan_type: "business_basic", status: "active", access_expires_at: "2027-01-20T00:00:00.000Z" };
const subscription = { id: "s1", menu_site_id: "m1", plan_type: "business_basic", status: "active", current_period_end: "2027-01-20T00:00:00.000Z" };
const section = (entitlement: Parameters<typeof resolveMenuCardSection>[0]["entitlement"], subscriptions = [subscription], menu = site) =>
  resolveMenuCardSection({ site: menu, entitlement, subscriptions, now });

test("a menu in use is active, also while its renewal is late", () => {
  assert.equal(section(paid), "active");
  assert.equal(section({ ...paid, access_expires_at: "2026-12-13T00:00:00.000Z" }, [{ ...subscription, current_period_end: "2026-12-13T00:00:00.000Z" }]), "active");
});

test("an ended menu is recoverable until its data window closes, then it is not counted", () => {
  const ended = { ...paid, status: "expired", access_expires_at: "2026-12-01T00:00:00.000Z" };
  assert.equal(section({ ...ended, data_retention_until: "2027-01-10T00:00:00.000Z" }, []), "holding");
  assert.equal(section({ ...ended, data_retention_until: "2026-12-20T00:00:00.000Z" }, []), "deleted");
  assert.equal(section(ended, []), "deleted");
  assert.equal(section(undefined, []), "deleted");
  assert.equal(section(paid, [subscription], { ...site, status: "archived" }), "deleted");
});

test("the entitlement that speaks for a menu is business before trial, active before ended", () => {
  const rows = [{ menu_site_id: "m1", plan_type: "personal_trial", status: "active" }, { menu_site_id: "m1", plan_type: "business_basic", status: "expired" }, { menu_site_id: "m1", plan_type: "business_basic", status: "active" }];
  assert.equal(pickEntitlementBySite(rows).get("m1"), rows[2]);
});

test("every 내 메뉴판 count uses the one rule", () => {
  const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  const page = read("app/mypage/page.tsx");
  assert.match(page, /const section = resolveMenuCardSection\(/);
  assert.match(page, /const shouldLoadServiceEntitlements = true;/);
  assert.match(page, /const shouldLoadBusinessSubscriptions = true;/);
  assert.match(read("app/mypage/staff/page.tsx"), /countMyMenus\(supabase, user\.id\)/);
  assert.match(read("app/api/account/navigation/route.ts"), /countMyMenus\(supabase, user\.id,/);
});
