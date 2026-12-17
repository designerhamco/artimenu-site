import type { ReactNode } from "react";
import { BellRing, CreditCard, MessageCircle, Receipt, Volume2 } from "@/app/components/ui/site-icon";
import type { AmOpsSettingsLink } from "@/components/renewal/AmOpsSettingsNav";
import type { StoreOperationsSite } from "@/lib/server/store-operations-context";

export type OrderSettingsCategory = "payment" | "pay" | "ready" | "notifications";

/**
 * The order settings, as tabs on the order settings page and as links from the call settings page. Five groups by
 * what they are about (2026-12-17, user: "메뉴가 너무 많고, 합칠 부분은 합치고"): 주문 (how the store takes orders,
 * with the 조리 담당 switches), 결제 (how customers pay: 결제 방식, 선결제 키, 카드 단말기 준비 중), 알림톡, 이 기기
 * (알림 · 소리 and 인쇄, both saved in this browser only). 호출 is its own page, linked under them.
 */
export const ORDER_SETTINGS_CATEGORIES: Array<{ value: OrderSettingsCategory; label: string; icon: ReactNode; meta?: string }> = [
  { value: "payment", label: "주문", icon: <Receipt /> },
  { value: "pay", label: "결제", icon: <CreditCard /> },
  { value: "ready", label: "알림톡", icon: <MessageCircle /> },
  { value: "notifications", label: "이 기기", icon: <Volume2 />, meta: "알림 · 인쇄" },
];

/** Old ?tab= values (bookmarks, links in other screens) and where they live now. */
export function orderSettingsTab(tab: string | undefined): OrderSettingsCategory {
  switch (tab) {
    case "pay": case "online": case "postpay": return "pay";
    case "ready": return "ready";
    case "notifications": case "print": return "notifications";
    default: return "payment";
  }
}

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

// 호출 항목 lives inside 호출 설정 (2026-12-13, user: "호출 항목이랑 호출 설정은 합쳐도 되겠는데").
export function callSettingsLinks(site: StoreOperationsSite, current?: "settings"): AmOpsSettingsLink[] {
  const gates = access(site), base = `/mypage/menus/${site.menuSiteId}/calls/settings`;
  return gates.calls || gates.callItems ? [{ key: "call-settings", label: "호출", icon: <BellRing />, href: base, active: current === "settings" }] : [];
}
