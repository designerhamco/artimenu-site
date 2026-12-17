import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NewWindowIndicator } from "../app/components/ui/new-window-indicator";

function readSource(relativePath: string) {
  return readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");
}

test("매장 운영은 로그인 헤더에서 제공하고 직원 관리는 마이페이지에 연결한다", () => {
  const mypageSource = readSource("app/mypage/page.tsx");
  const sidebarSource = readSource("components/mypage/MypageSidebar.tsx");
  const navbarSource = readSource("app/components/layout/Navbar.tsx");

  assert.doesNotMatch(mypageSource, /href="\/mypage\/operations"/);
  assert.doesNotMatch(sidebarSource, /href="\/mypage\/operations"/);
  assert.match(sidebarSource, /href="\/mypage\/staff"/);
  assert.match(sidebarSource, /DisabledNavigationItem label="직원 관리"/);
  assert.doesNotMatch(sidebarSource, /<ExternalLink/);
  assert.match(navbarSource, /href="\/mypage\/operations"/);
  assert.match(navbarSource, /data-site-header-operations/);
  const mobileMenuSource = readSource("components/layout/MobileSiteMenu.tsx");
  const operationsLinks = `${navbarSource}\n${mobileMenuSource}`.match(/<Link\s+href="\/mypage\/operations"[\s\S]*?<\/Link>/g) ?? [];
  assert.equal(operationsLinks.length, 2);
  for (const link of operationsLinks) {
    assert.match(link, /target="_blank"/);
    assert.match(link, /rel="noopener noreferrer"/);
    assert.match(link, /<NewWindowIndicator showIcon=\{false\} \/>/);
  }
  assert.match(navbarSource, />\s*매장 운영\s*</);
});

test("헤더 운영 링크는 화살표를 생략해도 새 창 안내를 보조기기에 제공한다", () => {
  const withoutIcon = renderToStaticMarkup(createElement(NewWindowIndicator, { showIcon: false }));
  assert.match(withoutIcon, /새 창으로 열기/);
  assert.match(withoutIcon, /sr-only/);
  assert.doesNotMatch(withoutIcon, /<svg/);
  assert.match(renderToStaticMarkup(createElement(NewWindowIndicator)), /<svg/);
});

test("매장 운영 내비게이션은 주문과 권한에 따른 매출 관리를 제공한다", () => {
  const shellSource = readSource("components/mypage/StoreOperationsShell.tsx");
  const navigationBlock = shellSource.match(/const operationNavigation[\s\S]*?\n];/)?.[0];

  assert.ok(navigationBlock);
  assert.match(navigationBlock, /key: "orders", label: "카운터", permission: "order.read"/);
  assert.match(shellSource, /selectedSite\.operationAccess\[item.key\]/);
  assert.match(navigationBlock, /key: "sales", label: "매출 관리", permission: "sales.read"/);
  assert.match(navigationBlock, /key: "calls"/);
  assert.match(navigationBlock, /key: "tables", label: "테이블 배치"/);
  assert.doesNotMatch(navigationBlock, /key: "kiosks"/);
  assert.match(navigationBlock, /key: "pickup"/);
});

test("매장 운영 대시보드는 권한에 따라 주문·호출 최근 내역만 불러온다", () => {
  const dashboardSource = readSource("app/mypage/operations/page.tsx");

  assert.match(dashboardSource, /loadOptionalDashboard\(access.orders, "orders", \(\) => listOrderDashboard/);
  assert.match(dashboardSource, /label="처리할 주문"/);
  // Renewal C: today's sales only with 매출 보기, read for today alone (the dashboard refreshes every 15s).
  assert.match(dashboardSource, /const canReadSales = access\.sales && selectedSite\.permissions\.includes\("sales\.read"\)/);
  assert.match(dashboardSource, /getSalesSummaryDashboard\(selectedSite\.menuSiteId, new Date\(\), \{ includeItems: false, todayOnly: true \}\)/);
  assert.match(dashboardSource, /title="최근 주문"/);
  assert.match(dashboardSource, /label="기다리는 호출"/);
  assert.match(dashboardSource, /label="운영 테이블"/);
  assert.match(dashboardSource, /label="활성 대기번호"/);
  assert.match(dashboardSource, /title="최근 호출"/);
  assert.match(dashboardSource, /title="지금 할 일"/);
  assert.match(dashboardSource, /<AmOpsFavorites options=\{favoriteOptions\} \/>/);
  assert.match(dashboardSource, /if \(!isStoreOperationsAvailable\(\)\) redirect\("\/mypage\?tab=menus"\)/);
});

test("매장 운영 화면은 리뉴얼 C 작업 화면(위쪽 메뉴 줄 + 제목 줄)과 카드 부품을 사용한다", () => {
  const shellSource = readSource("components/mypage/StoreOperationsShell.tsx");
  const dashboardSource = readSource("app/mypage/operations/page.tsx");

  assert.match(shellSource, /<SitePage title=\{pageTitle\} typography="management" canvas=\{canvas\} workspace siteChrome=\{false\}>/);
  assert.match(shellSource, /<AmOpsShell brand=\{<AmOpsBrandMark name=\{brandName\} colorKey=\{allMenus \? null : selectedSite\?\.menuSiteId \?\? null\} \/>\} selector=\{selector\} items=\{items\}/);
  assert.match(shellSource, /<OperationSiteSelector/);
  assert.match(shellSource, /active: activeSection === "dashboard"/);
  assert.match(shellSource, /key: "settings", label: "설정"/);
  assert.doesNotMatch(shellSource, /shadow-sm|breadcrumbs/);

  assert.match(dashboardSource, /<SmNum/);
  assert.match(dashboardSource, /<SmSetup/);
  assert.match(dashboardSource, /<AnnouncementBar label="권한 안내"/);
  assert.doesNotMatch(dashboardSource, /shadow-sm/);
});

test("쓸 수 없는 운영 기능은 대시보드로 조용히 돌아가지 않고 잠금 화면을 보여 준다", () => {
  for (const [page, access] of [["orders", "orders"], ["calls", "calls"], ["kitchen", "orders"], ["pickup", "pickup"], ["sales", "sales"]] as const) {
    const source = readSource(`app/mypage/menus/[menuId]/${page}/page.tsx`);
    assert.match(source, new RegExp(`if \\(!selectedSite\\?\\.operationAccess\\.${access}\\) return <OperationLockedPage menuId=\\{menuId\\} feature="${page}" />`));
    assert.doesNotMatch(source, /redirect\("\/mypage\/operations"\)/);
    assert.match(source, /message=permission-denied/);
  }
  const locked = readSource("components/mypage/OperationLockedPage.tsx");
  assert.match(locked, /if \(!site\.permissions\.includes\(permission\)\) redirect\(`\$\{dashboard\}&message=permission-denied&feature=\$\{notice\}`\)/);
  // Editorial lock screen (2026-12-17, canvas RestE 01): own parts, with 지금 상태 for owners and managers.
  assert.match(locked, /<LkPage title=/);
  assert.match(locked, /facts=\{facts\}/);
});
