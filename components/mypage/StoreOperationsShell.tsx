import SitePage from "@/components/layout/SitePage";
import { Armchair, BarChart3, BellRing, ChefHat, LayoutGrid, QrCode, Receipt, Settings, Ticket } from "@/app/components/ui/site-icon";
import { SERVICE_TIER_LABELS, getServiceTierLock } from "@/lib/service-tiers";
import OperationSiteSelector from "@/components/mypage/OperationSiteSelector";
import { AmOpsBrandMark, AmOpsShell, type AmOpsNavItem } from "@/components/renewal/AmOpsShell";
import AmOpsClock from "@/components/renewal/AmOpsClock";
import AmOpsAccount from "@/components/renewal/AmOpsAccount";
import OperationsDashboardRefresh from "./OperationsDashboardRefresh";
import { getAccountAvatarUrl } from "@/lib/account-profile";
import { resolveAccountName } from "@/lib/account-name";
import OperationReceptionStatus, { type loadReception } from "./OperationReceptionStatus";
import { loadOperationNavCounts } from "@/lib/server/operation-nav-counts";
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

/* Renewal C top bar (2026-12-07, OpsSubC canvas): 실시간 | 관리 pills with short labels, then 설정; same links and gates. */
const operationIcons = { dashboard: LayoutGrid, tables: Armchair, kiosks: Armchair, calls: BellRing, orders: Receipt, kitchen: ChefHat, sales: BarChart3, qr: QrCode, pickup: Ticket } as const;
const navigationGroups: Record<(typeof operationNavigation)[number]["key"], { group: "live" | "manage"; label: string; order: number }> = {
  orders: { group: "live", label: "주문", order: 1 }, calls: { group: "live", label: "호출", order: 2 },
  kitchen: { group: "live", label: "주방", order: 3 }, pickup: { group: "live", label: "대기번호", order: 4 },
  tables: { group: "manage", label: "테이블·키오스크", order: 5 }, kiosks: { group: "manage", label: "테이블·키오스크", order: 5 },
  sales: { group: "manage", label: "매출", order: 6 }, qr: { group: "manage", label: "QR", order: 7 },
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
  title,
  tabs,
  titleMeta,
  titlebar = true,
  liveStatus,
  reception,
  children,
}: {
  sites: StoreOperationsSite[];
  selectedSite: StoreOperationsSite | null;
  activeSection: StoreOperationsSection;
  allMenus?: boolean;
  canvas?: "muted";
  /** Tools on the title row (dashboard: date, live refresh, reception switches, kitchen link). */
  titleTools?: React.ReactNode;
  /** Work bar title when it is not the section's (e.g. 현재 주문 / 주문 이력, 설정). */
  title?: string;
  /** Sub-page tabs beside the title. */
  tabs?: React.ReactNode;
  /** Short gray line after the title (dashboard date, 대기번호 counts). */
  titleMeta?: React.ReactNode;
  /** false: the page draws its own work bar (AmOpsTitlebar) because its tools need client state. */
  titlebar?: boolean;
  /** Dashboard: the live refresh ("● 실시간 · 방금") placed before the reception switches in the top bar. */
  liveStatus?: React.ReactNode;
  /** Reception settings the page already loaded (dashboard), so the bar does not read them twice. */
  reception?: Awaited<ReturnType<typeof loadReception>>;
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const allOrders = allMenuOperationSites(sites, "orders");
  const allCalls = allMenuOperationSites(sites, "calls");

  const pageTitles: Record<StoreOperationsSection, string> = {
    dashboard: "운영 대시보드", tables: "테이블·키오스크 관리", kiosks: "테이블·키오스크 관리",
    calls: "호출 관리", orders: "주문 관리", kitchen: "주방 대시보드", sales: "매출 관리",
    pickup: "대기번호", qr: "QR 관리", "order-settings": "주문 관리", "call-settings": "호출 관리", "call-items": "호출 관리",
  };
  const pageTitle = pageTitles[activeSection];
  // Work bar titles follow the OpsSubC canvas (short names; settings share one 설정 screen).
  const workTitles: Record<StoreOperationsSection, string> = {
    dashboard: "운영 대시보드", tables: "테이블·키오스크", kiosks: "테이블·키오스크", calls: "호출", orders: "현재 주문",
    kitchen: "주방", sales: "매출", pickup: "대기번호", qr: "QR 관리", "order-settings": "설정", "call-settings": "설정", "call-items": "설정",
  };

  const selector = selectedSite || allMenus ? <OperationSiteSelector appearance="renewal" selectedId={allMenus ? ALL_MENU_SITE_ID : selectedSite!.menuSiteId} items={[
    ...(activeSection !== "kitchen" && (allOrders.length || allCalls.length || allMenus) ? [{ id: ALL_MENU_SITE_ID, label: "전체 메뉴판", href: allMenuOperationsHref(activeSection) }] : []),
    ...sites.map(site => ({
      id: site.menuSiteId, label: site.name || "이름 없는 메뉴판", href: getSectionHref(site, activeSection),
    }))]} /> : null;

  // Numbers beside 주문 · 호출 · 주방 · 대기번호 (canvas top bar), only for what this person may open.
  const navCounts = selectedSite && !allMenus ? await loadOperationNavCounts(selectedSite.menuSiteId, {
    orders: Boolean(selectedSite.operationAccess.orders), calls: Boolean(selectedSite.operationAccess.calls), pickup: Boolean(selectedSite.operationAccess.pickup),
  }) : {};
  const items: AmOpsNavItem[] = [{
    key: "dashboard", label: "대시보드", group: "live", icon: <NavIcon icon="dashboard" />, active: activeSection === "dashboard",
    href: selectedSite || allMenus ? allMenus ? allMenuOperationsHref("dashboard") : `/mypage/operations?site=${encodeURIComponent(selectedSite!.menuSiteId)}` : null,
    reason: selectedSite || allMenus ? undefined : "먼저 운영할 메뉴판을 선택해 주세요.",
  }];
  for (const item of [...operationNavigation].sort((a, b) => navigationGroups[a.key].order - navigationGroups[b.key].order)) {
    const { group, label } = navigationGroups[item.key];
    const active = activeSection === item.key || (item.key === "tables" && activeSection === "kiosks") || (allMenus && item.key === "orders" && activeSection === "order-settings") || (allMenus && item.key === "calls" && (activeSection === "call-settings" || activeSection === "call-items"));
    const base = { key: item.key, label, group, icon: <NavIcon icon={item.key} />, active };
    if (allMenus && item.key !== "orders" && item.key !== "calls") {
      const targets = operationMenuTargets(sites, item.key === "kiosks" ? "tables" : item.key);
      if (targets.length) {
        items.push({ ...base, href: null, render: content => <OperationMenuTarget label={item.label} items={targets} navigation renewal active={active}>{content}</OperationMenuTarget> });
        continue;
      }
    }
    // 이용 범위로 잠긴 기능(2026-12-10): 잠금 화면이 있는 기능은 그 화면으로, 나머지는 잠긴 줄.
    const tierLock = !allMenus && selectedSite ? getServiceTierLock(selectedSite.serviceTier, item.key) : null;
    if (tierLock && selectedSite) {
      const lockPage = selectedSite.permissions.includes(item.permission) && LOCK_PAGE_FEATURES.has(item.key) ? `/mypage/menus/${selectedSite.menuSiteId}/${item.key}` : null;
      items.push({ ...base, href: lockPage, reason: `${SERVICE_TIER_LABELS[tierLock.required].short}부터 쓸 수 있어요` });
      continue;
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
    const count = enabled && !allMenus && (item.key === "orders" || item.key === "calls" || item.key === "kitchen" || item.key === "pickup") ? navCounts[item.key] : undefined;
    items.push({ ...base, settingsOnly: !enabled, count,
      href: allMenus ? allMenuOperationsHref(item.key) : `/mypage/menus/${selectedSite!.menuSiteId}/${item.key}${enabled ? "" : "/settings"}` });
  }

  // 설정: the order / call settings pages (same gates as their old entries under 주문 and 호출).
  if (selectedSite && !allMenus) {
    const tableSetup = Boolean(selectedSite.tableSetupAvailable && selectedSite.permissions.includes("table.manage"));
    const feature = selectedSite.canConfigure || tableSetup || selectedSite.operationAccess.orders ? "orders" : selectedSite.operationAccess.calls ? "calls" : null;
    if (feature) items.push({ key: "settings", label: "설정", group: "manage", icon: <Settings aria-hidden="true" />,
      active: activeSection === "order-settings" || activeSection === "call-settings" || activeSection === "call-items",
      href: `/mypage/menus/${selectedSite.menuSiteId}/${feature}/settings` });
  }

  const brandName = allMenus ? "전체 메뉴판" : selectedSite?.name || "매장 운영";
  // Every page shows "● 실시간 · 방금" in the bar (OpsSubC canvas); pressing it refreshes now. The dashboard passes its
  // own one, which also refreshes every 15 seconds; other pages keep their own updates and only refresh on press.
  const status = <>
    {liveStatus ?? <OperationsDashboardRefresh live poll={false} renderedAt={serverRenderTime()} />}
    {selectedSite && !allMenus ? <OperationReceptionStatus site={selectedSite} reception={reception} /> : null}
    <AmOpsClock />
  </>;

  return (
    <SitePage title={pageTitle} typography="management" canvas={canvas} workspace siteChrome={false}>
      <AmOpsShell brand={<AmOpsBrandMark name={brandName} colorKey={allMenus ? null : selectedSite?.menuSiteId ?? null} />} selector={selector} items={items} title={title ?? workTitles[activeSection]} tabs={tabs} meta={titleMeta} tools={titleTools} titlebar={titlebar} status={status}
        account={user ? <AmOpsAccount userId={user.id} email={user.email ?? ""} name={resolveAccountName({ appMetadata: user.app_metadata, userMetadata: user.user_metadata })}
          avatarUrl={getAccountAvatarUrl(user.id, user.user_metadata)} owner={sites.some(site => site.isOwner)} /> : null} canvas={canvas}>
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

/** When this server render happened; the bar's "실시간 · 방금" counts from it after the page refreshes itself. */
function serverRenderTime() {
  return Date.now();
}
