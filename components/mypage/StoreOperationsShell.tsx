import SitePage from "@/components/layout/SitePage";
import { Armchair, BarChart3, BellRing, ChefHat, LayoutGrid, QrCode, Receipt, Ticket } from "@/app/components/ui/site-icon";
import OperationSiteSelector from "@/components/mypage/OperationSiteSelector";
import { AmOpsShell, type AmOpsNavItem } from "@/components/renewal/AmOpsShell";
import { ALL_MENU_SITE_ID, allMenuOperationsHref, allMenuOperationSites } from "@/lib/all-menu-operations";
import { operationMenuTargets } from "@/lib/operation-menu-targets";
import OperationMenuTarget from "./OperationMenuTarget";
import OrderUpdateRefresh from "./OrderUpdateRefresh";

import type { MenuSitePermission } from "@/lib/menu-site-permissions";
import type { StoreOperationKey } from "@/lib/operations-dashboard";
import type { StoreOperationsSite } from "@/lib/server/store-operations-context";
import { createClient } from "@/lib/supabase/server";

export type StoreOperationsSection = "dashboard" | StoreOperationKey | "order-settings" | "call-settings" | "call-items" | "qr" | "kiosks" | "kitchen";

const operationNavigation: Array<{
  key: StoreOperationKey | "qr" | "kiosks" | "kitchen";
  label: string;
  permission: MenuSitePermission;
}> = [
  { key: "tables", label: "테이블·키오스크 관리", permission: "table.manage" },
  { key: "calls", label: "호출 관리", permission: "call.manage" },
  { key: "orders", label: "주문 관리", permission: "order.read" },
  { key: "kitchen", label: "주방 대시보드", permission: "order.read" },
  { key: "sales", label: "매출 관리", permission: "sales.read" },
  { key: "qr", label: "QR 관리", permission: "qr.manage" },
  { key: "pickup", label: "대기번호", permission: "pickup.manage" },
];

const LOCK_PAGE_FEATURES = new Set<string>(["orders", "calls", "kitchen", "pickup", "sales"]);

function getSectionHref(site: StoreOperationsSite, section: StoreOperationsSection) {
  if (section === "call-items") {
    return site.permissions.includes("call.manage") ? `/mypage/menus/${site.menuSiteId}/calls/settings?tab=items` : `/mypage/menus/${site.menuSiteId}/calls/settings`;
  }
  if (section === "order-settings" || section === "call-settings") {
    const feature = section === "order-settings" ? "orders" : "calls";
    if (site.canConfigure || (site.tableSetupAvailable && site.permissions.includes("table.manage")) || site.operationAccess[feature]) {
      return `/mypage/menus/${site.menuSiteId}/${feature}/settings`;
    }
    return `/mypage/operations?site=${encodeURIComponent(site.menuSiteId)}`;
  }
  if ((section === "orders" || section === "calls") && !site.operationAccess[section] && (site.canConfigure || (site.tableSetupAvailable && site.permissions.includes("table.manage")))) {
    return `/mypage/menus/${site.menuSiteId}/${section}/settings`;
  }
  if (section === "qr") return site.canManageQr ? `/mypage/menus/${site.menuSiteId}/qr` : `/mypage/operations?site=${encodeURIComponent(site.menuSiteId)}`;
  if (section === "kitchen" && site.operationAccess.orders) return `/mypage/menus/${site.menuSiteId}/kitchen`;
  if ((section === "tables" || section === "kiosks") && site.tableSetupAvailable && site.permissions.includes("table.manage")) {
    return `/mypage/menus/${site.menuSiteId}/tables`;
  }
  if (section === "dashboard" || section === "kiosks" || section === "kitchen" || !site.operationAccess[section]) {
    return `/mypage/operations?site=${encodeURIComponent(site.menuSiteId)}`;
  }

  return `/mypage/menus/${site.menuSiteId}/${section}`;
}

/* Renewal B side menu (2026-12-06, OpsDashB canvas): 실시간 and 관리 groups with short labels; same links and gates. */
const operationIcons = { dashboard: LayoutGrid, tables: Armchair, kiosks: Armchair, calls: BellRing, orders: Receipt, kitchen: ChefHat, sales: BarChart3, qr: QrCode, pickup: Ticket } as const;
const navigationGroups: Record<(typeof operationNavigation)[number]["key"], { group: "live" | "manage"; label: string; order: number }> = {
  orders: { group: "live", label: "주문", order: 1 }, calls: { group: "live", label: "호출", order: 2 },
  kitchen: { group: "live", label: "주방 화면", order: 3 }, pickup: { group: "live", label: "대기번호", order: 4 },
  tables: { group: "manage", label: "테이블·키오스크", order: 5 }, kiosks: { group: "manage", label: "테이블·키오스크", order: 5 },
  sales: { group: "manage", label: "매출", order: 6 }, qr: { group: "manage", label: "QR 관리", order: 7 },
};
function NavIcon({ icon }: { icon: keyof typeof operationIcons }) {
  const Icon = operationIcons[icon];
  return <Icon aria-hidden="true" />;
}

export default async function StoreOperationsShell({
  sites,
  selectedSite,
  activeSection,
  allMenus = false,
  canvas,
  titleTools,
  children,
}: {
  sites: StoreOperationsSite[];
  selectedSite: StoreOperationsSite | null;
  activeSection: StoreOperationsSection;
  allMenus?: boolean;
  canvas?: "muted";
  /** Tools on the title row (dashboard: date, live refresh, reception switches, kitchen link). */
  titleTools?: React.ReactNode;
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const allOrders = allMenuOperationSites(sites, "orders");
  const allCalls = allMenuOperationSites(sites, "calls");

  const pageTitles: Record<StoreOperationsSection, string> = {
    dashboard: "운영 대시보드", tables: "테이블·키오스크 관리", kiosks: "테이블·키오스크 관리",
    calls: "호출 관리", orders: "주문 관리", kitchen: "주방 대시보드", sales: "매출 관리",
    pickup: "대기번호", qr: "QR 관리", "order-settings": "주문 관리", "call-settings": "호출 관리", "call-items": "호출 관리",
  };
  const pageTitle = pageTitles[activeSection];

  const selector = selectedSite || allMenus ? <OperationSiteSelector appearance="renewal" selectedId={allMenus ? ALL_MENU_SITE_ID : selectedSite!.menuSiteId} items={[
    ...(activeSection !== "kitchen" && (allOrders.length || allCalls.length || allMenus) ? [{ id: ALL_MENU_SITE_ID, label: "전체 메뉴판", href: allMenuOperationsHref(activeSection) }] : []),
    ...sites.map(site => ({
      id: site.menuSiteId, label: site.name || "이름 없는 메뉴판", href: getSectionHref(site, activeSection),
    }))]} /> : null;

  const items: AmOpsNavItem[] = [{
    key: "dashboard", label: "운영 대시보드", icon: <NavIcon icon="dashboard" />, active: activeSection === "dashboard",
    href: selectedSite || allMenus ? allMenus ? allMenuOperationsHref("dashboard") : `/mypage/operations?site=${encodeURIComponent(selectedSite!.menuSiteId)}` : null,
    reason: selectedSite || allMenus ? undefined : "먼저 운영할 메뉴판을 선택해 주세요.",
  }];
  for (const item of [...operationNavigation].sort((a, b) => navigationGroups[a.key].order - navigationGroups[b.key].order)) {
    const { group, label } = navigationGroups[item.key];
    const active = activeSection === item.key || (item.key === "tables" && activeSection === "kiosks") || (item.key === "orders" && activeSection === "order-settings") || (item.key === "calls" && (activeSection === "call-settings" || activeSection === "call-items"));
    const base = { key: item.key, label, group, icon: <NavIcon icon={item.key} />, active };
    if (allMenus && item.key !== "orders" && item.key !== "calls") {
      const targets = operationMenuTargets(sites, item.key === "kiosks" ? "tables" : item.key);
      if (targets.length) {
        items.push({ ...base, href: null, render: content => <OperationMenuTarget label={item.label} items={targets} navigation renewal active={active}>{content}</OperationMenuTarget> });
        continue;
      }
    }
    const enabled = allMenus
      ? (item.key === "orders" && allOrders.length > 0) || (item.key === "calls" && allCalls.length > 0)
      : Boolean(selectedSite && (
        item.key === "qr" ? selectedSite.canManageQr
          : item.key === "tables" || item.key === "kiosks" ? selectedSite.tableSetupAvailable && selectedSite.permissions.includes("table.manage")
          : item.key === "kitchen" ? selectedSite.operationAccess.orders
          : selectedSite.operationAccess[item.key]
      ));
    const configurationAvailable = Boolean((selectedSite?.canConfigure || (selectedSite?.tableSetupAvailable && selectedSite.permissions.includes("table.manage"))) && (item.key === "orders" || item.key === "calls"));
    if ((!selectedSite && !allMenus) || (!enabled && !configurationAvailable)) {
      const hasRolePermission = Boolean(selectedSite?.permissions.includes(item.permission));
      const reason = allMenus
        ? "이 기능을 이용할 수 있는 메뉴판이 없습니다."
        : !selectedSite
          ? "먼저 운영할 메뉴판을 선택해 주세요."
          : !hasRolePermission
            ? `현재 직원 역할에는 ${item.label} 접근 권한이 없습니다.`
            : `${item.label} 기능이 현재 메뉴판에서 활성화되지 않았습니다.`;
      // Features with a lock screen open it (why it is locked + what to do); the rest stay plain locked rows.
      const lockPage = !allMenus && selectedSite && hasRolePermission && LOCK_PAGE_FEATURES.has(item.key) ? `/mypage/menus/${selectedSite.menuSiteId}/${item.key}` : null;
      items.push({ ...base, href: lockPage, reason });
      continue;
    }
    items.push({ ...base, settingsOnly: !enabled,
      href: allMenus ? allMenuOperationsHref(item.key) : `/mypage/menus/${selectedSite!.menuSiteId}/${item.key}${enabled ? "" : "/settings"}` });
  }

  return (
    <SitePage title={pageTitle} typography="management" canvas={canvas} workspace>
      <AmOpsShell selector={selector} items={items} title={pageTitle} tools={titleTools} canvas={canvas}>
        <section className="site-account-page min-w-0" data-ops-content>
          {user && (activeSection === "orders" || activeSection === "kitchen") && (
            <OrderUpdateRefresh userId={user.id} menuSiteId={allMenus ? undefined : selectedSite?.menuSiteId} kitchen={activeSection === "kitchen"} />
          )}
          {children}
        </section>
      </AmOpsShell>
    </SitePage>
  );
}
