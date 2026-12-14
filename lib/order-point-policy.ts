/** A physical table and a numbered kiosk share reception infrastructure, not identity. */
export type OrderPointKind = "table" | "kiosk";
export type OrderPointChannel = "terminal" | "customer";
export type OrderPointFeature = "orders" | "calls";
export type OrderPointPolicy = {
  terminalOrderEnabled: boolean;
  terminalCallEnabled: boolean;
  customerOrderEnabled: boolean;
  customerCallEnabled: boolean;
};
export const DEFAULT_ORDER_POINT_POLICY: OrderPointPolicy = {
  terminalOrderEnabled: true, terminalCallEnabled: true,
  customerOrderEnabled: true, customerCallEnabled: true,
};
export const ORDER_POINT_POLICY_COLUMNS = {
  terminalOrderEnabled: "terminal_order_enabled", terminalCallEnabled: "terminal_call_enabled",
  customerOrderEnabled: "customer_order_enabled", customerCallEnabled: "customer_call_enabled",
} as const;
export function orderPointKind(value: unknown): OrderPointKind {
  return value === "kiosk" ? "kiosk" : "table";
}
export function readOrderPointPolicy(row: Record<string, unknown>): OrderPointPolicy {
  return Object.fromEntries(Object.entries(ORDER_POINT_POLICY_COLUMNS).map(([key, column]) => [key, typeof row[column] === "boolean" ? row[column] : true])) as OrderPointPolicy;
}
export function orderPointPolicyKey(channel: OrderPointChannel, feature: OrderPointFeature): keyof OrderPointPolicy {
  return `${channel}${feature === "orders" ? "Order" : "Call"}Enabled`;
}
export function isOrderPointChannelAllowed(kind: OrderPointKind, policy: OrderPointPolicy, channel: OrderPointChannel, feature: OrderPointFeature) {
  return !(kind === "kiosk" && channel !== "terminal") && policy[orderPointPolicyKey(channel, feature)];
}

export type OrderPointFeatureUpdateInput = { menuSiteId: string; tableId: string; channel: OrderPointChannel; feature: OrderPointFeature; enabled: boolean; expectedEnabled: boolean; expectedStatus?: "active" | "disabled" };
export type OrderPointFeatureUpdate = (input: OrderPointFeatureUpdateInput) => Promise<{ status: "success" | "error"; message: string }>;

export const ORDER_POINT_CONNECTION_REQUIRED = "먼저 ‘연결하기’에서 사용할 기기를 연결해 주세요. 연결 후 태블릿·키오스크 주문과 호출을 켤 수 있습니다.";
export const ORDER_POINT_CONNECTION_UNKNOWN = "기기 연결 상태를 확인하지 못했습니다. 새로고침 후 다시 확인해 주세요.";

/** One table/kiosk row as read for reception readiness (snake_case columns of `menu_tables`). */
export type OrderPointReceptionRow = {
  point_kind?: unknown; status?: unknown;
  customer_order_enabled?: boolean | null; customer_call_enabled?: boolean | null;
  terminal_order_enabled?: boolean | null; terminal_call_enabled?: boolean | null;
};
/**
 * Whether this place really takes orders / calls (2026-12-14, user: "휴대폰 주문, 태블릿 주문 모두 꺼지면 전체주문도 꺼지기로"):
 * active, and either the customer QR switch (tables only) or the tablet switch with a tablet connected now.
 */
export function orderPointReceives(row: OrderPointReceptionRow, terminalConnected: boolean, feature: OrderPointFeature) {
  if (row.status !== "active") return false;
  const customer = feature === "orders" ? row.customer_order_enabled : row.customer_call_enabled;
  const terminal = feature === "orders" ? row.terminal_order_enabled : row.terminal_call_enabled;
  return (orderPointKind(row.point_kind) !== "kiosk" && customer !== false) || (terminalConnected && terminal === true);
}
