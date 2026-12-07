import type { ReactNode } from "react";
import { Bell, BellRing, CreditCard, List, MessageCircle } from "@/app/components/ui/site-icon";
import type { AmOpsSettingsLink } from "@/components/renewal/AmOpsSettingsNav";
import type { StoreOperationsSite } from "@/lib/server/store-operations-context";

export type OrderSettingsCategory = "payment" | "notifications" | "ready";

/** The three order settings, shown as tabs on the order settings page and as links from the call settings page. */
export const ORDER_SETTINGS_CATEGORIES: Array<{ value: OrderSettingsCategory; label: string; icon: ReactNode; meta?: string }> = [
  { value: "payment", label: "주문 받는 방식", icon: <CreditCard /> },
  { value: "notifications", label: "알림 · 소리", icon: <Bell />, meta: "이 기기" },
  { value: "ready", label: "조리완료 알림톡", icon: <MessageCircle /> },
];

/** Same gates as the 설정 entry of the store-operations bar and the old 주문·호출 sub tabs. */
function access(site: StoreOperationsSite) {
  const tableSetup = Boolean(site.tableSetupAvailable && site.permissions.includes("table.manage"));
  return {
    orders: site.canConfigure || tableSetup || site.operationAccess.orders,
    calls: site.canConfigure || tableSetup || site.operationAccess.calls,
    callItems: site.permissions.includes("call.manage"),
  };
}

export function orderSettingsLinks(site: StoreOperationsSite): AmOpsSettingsLink[] {
  if (!access(site).orders) return [];
  const base = `/mypage/menus/${site.menuSiteId}/orders/settings`;
  return ORDER_SETTINGS_CATEGORIES.map(item => ({ key: item.value, label: item.label, icon: item.icon, meta: item.meta, href: item.value === "payment" ? base : `${base}?tab=${item.value}` }));
}

export function callSettingsLinks(site: StoreOperationsSite, current?: "settings" | "items"): AmOpsSettingsLink[] {
  const gates = access(site), base = `/mypage/menus/${site.menuSiteId}/calls/settings`;
  return [
    ...(gates.calls ? [{ key: "call-settings", label: "호출 설정", icon: <BellRing />, href: base, active: current === "settings" }] : []),
    ...(gates.callItems ? [{ key: "call-items", label: "호출 항목", icon: <List />, href: `${base}?tab=items`, active: current === "items" }] : []),
  ];
}
