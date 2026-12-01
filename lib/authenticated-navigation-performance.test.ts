import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function read(path: string) {
  return readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
}

test("내 메뉴판은 소유 목록 이후의 독립 조회를 한 번에 시작하고 인증·소유 목록을 중복 조회하지 않는다", () => {
  const source = read("app/mypage/page.tsx");
  const parallelStart = source.indexOf("] = await Promise.all([");
  const parallelEnd = source.indexOf("]);", parallelStart);

  assert.ok(parallelStart > 0 && parallelEnd > parallelStart);
  const parallelBlock = source.slice(parallelStart, parallelEnd);
  for (const label of [
    "menu_site_content_links",
    "accessible_staff_menu_sites",
    "getServiceEntitlementsForMenuSites",
    "ai_credit_balance",
    "business_profiles",
    "notification_events_unread_count",
    "business_subscriptions_for_mypage",
    "account_staff_count",
  ]) {
    assert.match(parallelBlock, new RegExp(label));
  }

  assert.match(source, /getAccessibleStaffMenuSiteListForAuthenticatedActor\(\{/);
  assert.doesNotMatch(source, /getAccessibleMenuSiteList\(\)/);
  assert.doesNotMatch(source, /const memberships = await runMypageQuery\(\s*"account_staff_count"/);
});

test("매장 운영 목록은 메뉴별 권한·테이블 준비 상태를 각각 조회하지 않고 묶어서 읽는다", () => {
  const source = read("lib/server/store-operations-context.ts");

  assert.match(source, /getMenuSiteAccessStatesForMenuSites\(\{/);
  assert.doesNotMatch(source, /candidates\.map\(\(site\) => getMenuSiteAccessStateForMenuSite/);
  assert.match(source, /\.in\("menu_site_id", tableSites\.map\(\(site\) => site\.menuSiteId\)\)/);
  assert.doesNotMatch(source, /tableSites\.map\(async site/);
});

test("운영 상세 화면은 독립적인 대시보드와 공통 운영 문맥을 병렬로 읽되 QR 권한 게이트는 먼저 유지한다", () => {
  for (const path of [
    "app/mypage/menus/[menuId]/orders/page.tsx",
    "app/mypage/menus/[menuId]/calls/page.tsx",
    "app/mypage/menus/[menuId]/sales/page.tsx",
    "app/mypage/menus/[menuId]/pickup/page.tsx",
    "app/mypage/menus/[menuId]/kitchen/page.tsx",
  ]) {
    const source = read(path);
    assert.match(source, /Promise\.all\(\[/, path);
    assert.match(source, /getStoreOperationsContext\(menuId\)/, path);
  }

  const qrSource = read("app/mypage/menus/[menuId]/qr/page.tsx");
  const contextIndex = qrSource.indexOf("getStoreOperationsContext(menuId)");
  const permissionIndex = qrSource.indexOf("!selectedSite.canManageQr");
  const privateReadIndex = qrSource.indexOf("getMenuQrManagementPageData(menuId)");
  assert.ok(contextIndex > 0 && permissionIndex > contextIndex && privateReadIndex > permissionIndex);
});

