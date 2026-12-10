import { AmOpsTabs } from "@/components/renewal/AmOps";

/** 주문·호출 sub pages as the store-operations renewal B underline tabs (same links, gates and reasons). */
export default function OperationFeatureNavigation({ menuId, feature, settings = false, orderHistory = false, historyAvailable, canConfigure, canManageDevices = false, panel = "settings", callItemsAvailable = canConfigure || historyAvailable, count }: {
  menuId: string;
  feature: "orders" | "calls";
  settings?: boolean;
  /** 주문 이력 / 호출 내역 (?tab=history) is the open tab. */
  orderHistory?: boolean;
  historyAvailable: boolean;
  canConfigure: boolean;
  canManageDevices?: boolean;
  panel?: "settings" | "items";
  callItemsAvailable?: boolean;
  /** Open orders (처리할 주문) / waiting calls shown on the first tab, as in the OpsSubC work bar. */
  count?: number;
}) {
  const label = feature === "orders" ? "주문" : "호출";
  const path = `/mypage/menus/${menuId}/${feature}`;
  return <AmOpsTabs label={`${label}관리 화면`} items={[
    { label: feature === "orders" ? "처리할 주문" : "지금 호출", href: path, active: !settings && !orderHistory, count, disabledReason: historyAvailable ? undefined : "운영 연결이 완료되면 이용할 수 있습니다.", disabledLabel: "연결 전" },
    ...[{ label: feature === "orders" ? "주문 이력" : "호출 내역", href: `${path}?tab=history`, active: !settings && orderHistory, disabledReason: historyAvailable ? undefined : "운영 연결이 완료되면 이용할 수 있습니다.", disabledLabel: "연결 전" }],
    { label: `${label} 설정`, href: `${path}/settings`, active: settings && panel === "settings", disabledReason: canConfigure || canManageDevices || historyAvailable ? undefined : "관리 또는 알림 설정 권한이 필요합니다." },
    ...(feature === "calls" ? [{ label: "호출 항목", href: `${path}/settings?tab=items`, active: settings && panel === "items", disabledReason: callItemsAvailable ? undefined : "호출 항목 관리 권한이 필요합니다." }] : []),
  ]} />;
}
