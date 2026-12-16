import type { ReactNode } from "react";
import { Bell, BellRing, ChefHat, Coins, CreditCard, MessageCircle, PrinterFill, Tablet } from "@/app/components/ui/site-icon";
import type { AmOpsSettingsLink } from "@/components/renewal/AmOpsSettingsNav";
import type { StoreOperationsSite } from "@/lib/server/store-operations-context";

export type OrderSettingsCategory = "payment" | "notifications" | "print" | "kitchen" | "ready" | "online" | "postpay";

/** The order settings (선결제 설정 is the owner's only), shown as tabs on the order settings page and as links from the call settings page. */
export const ORDER_SETTINGS_CATEGORIES: Array<{ value: OrderSettingsCategory; label: string; icon: ReactNode; meta?: string }> = [
  { value: "payment", label: "주문 받는 방식", icon: <CreditCard /> },
  { value: "notifications", label: "알림 · 소리", icon: <Bell /> },
  { value: "print", label: "인쇄", icon: <PrinterFill /> },
  { value: "kitchen", label: "주방", icon: <ChefHat /> },
  { value: "ready", label: "조리완료 알림톡", icon: <MessageCircle /> },
  { value: "online", label: "선결제 설정", icon: <Coins /> },
  { value: "postpay", label: "후결제 설정", icon: <Tablet />, meta: "준비 중" },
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
  return ORDER_SETTINGS_CATEGORIES.filter(item => item.value !== "online" || site.isOwner).map(item => ({ key: item.value, label: item.label, icon: item.icon, meta: item.meta, href: item.value === "payment" ? base : `${base}?tab=${item.value}` }));
}

// 호출 항목 lives inside 호출 설정 (2026-12-13, user: "호출 항목이랑 호출 설정은 합쳐도 되겠는데").
export function callSettingsLinks(site: StoreOperationsSite, current?: "settings"): AmOpsSettingsLink[] {
  const gates = access(site), base = `/mypage/menus/${site.menuSiteId}/calls/settings`;
  return gates.calls || gates.callItems ? [{ key: "call-settings", label: "호출 설정", icon: <BellRing />, href: base, active: current === "settings" }] : [];
}
