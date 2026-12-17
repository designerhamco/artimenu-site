/**
 * 매장 유형 (2026-12-18, canvas StoreTypeE; user: "응 그렇게 하고 1단계부터 만들어줘"): how this store's customers mostly
 * order. It only decides what the counter opens with (and, with orders without a table, what 직접 주문 받기 picks first);
 * every way of ordering stays available. Saved as `settings.table_order.storeType`; missing = not chosen yet ("table").
 */
export type MenuStoreType = "table" | "counter" | "both";

export const STORE_TYPES: readonly MenuStoreType[] = ["table", "counter", "both"];

export const STORE_TYPE_OPTIONS: ReadonlyArray<{ value: MenuStoreType; label: string; description: string; short: string }> = [
  { value: "table", label: "테이블에 앉아서 주문해요", description: "식당 · 술집", short: "테이블 매장" },
  { value: "counter", label: "카운터에서 주문하고 번호로 받아요", description: "카페 · 베이커리", short: "카운터 매장" },
  { value: "both", label: "둘 다 받아요", description: "테이블 손님도, 포장 손님도", short: "둘 다 받는 매장" },
];

export function readStoreType(value: unknown): MenuStoreType | undefined {
  return STORE_TYPES.find(type => type === value);
}

export function storeTypeOption(type: MenuStoreType) {
  return STORE_TYPE_OPTIONS.find(option => option.value === type) ?? STORE_TYPE_OPTIONS[0];
}

/** What the counter opens with when this browser has no saved choice: a counter store reads its orders as a list. */
export function counterDefaultView(type: MenuStoreType | undefined): "floor" | "list" {
  return type === "counter" ? "list" : "floor";
}
