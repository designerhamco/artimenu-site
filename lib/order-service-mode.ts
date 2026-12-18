/**
 * 테이블 없는 주문 (2026-12-18, canvas TakeoutE): 매장 · 자리 미정 and 포장 orders sit on the store's hidden counter
 * point; everywhere a table name is shown they read as their mode instead ("포장", "매장 · 자리 미정").
 */
export type OrderServiceMode = "table" | "here" | "takeout";

export function readOrderServiceMode(value: unknown): OrderServiceMode {
  return value === "here" || value === "takeout" ? value : "table";
}

export const SERVICE_MODE_LABEL = { here: "매장 · 자리 미정", takeout: "포장" } as const;

/** What to call the place of an order: its mode on the counter point, else the table / kiosk name. */
export function orderPlaceLabel(point: { label: string; point_kind: string } | undefined, mode: OrderServiceMode) {
  if (mode !== "table") return SERVICE_MODE_LABEL[mode];
  if (!point) return "알 수 없는 테이블";
  if (point.point_kind === "counter") return "카운터";
  return point.point_kind === "kiosk" && !point.label.startsWith("키오스크") ? `키오스크 · ${point.label}` : point.label;
}
