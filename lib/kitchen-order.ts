import type { KitchenItemSplit } from "@/lib/kitchen-assignee";
import type { ImportantTableMark } from "@/lib/important-table";
export const KITCHEN_ACTIVE_STATUSES = ["received", "accepted", "cooking", "ready"] as const;
export const KITCHEN_ORDER_STATUSES = [...KITCHEN_ACTIVE_STATUSES, "served"] as const;
type KitchenStatus = (typeof KITCHEN_ORDER_STATUSES)[number];

export type KitchenAction = "start" | "check" | "finish" | "return";
export type KitchenMenuSource = {
  id: string;
  sortOrder: number;
  category: { id: string; name: string; sortOrder: number } | null;
};

export type KitchenOrderOption = { groupName: string; valueName: string; kind?: "price" | "product" | "request" };

export type KitchenOrderItem = {
  id: string;
  name: string;
  quantity: number;
  options: KitchenOrderOption[];
  priceNote?: string | null;
  done: boolean;
  lineTotal: number;
  menuSource?: KitchenMenuSource;
  /** 조리 담당 (2026-12-16): who makes this line; undefined when the feature is off. */
  assignee?: string | null;
  /** Changed on the ticket rather than taken from the rules (shows 원래 담당으로 되돌리기). */
  assigneeManual?: boolean;
  /** 나눠서 배정: the kitchen-only parts of this line (receipt and history keep one line). */
  splits?: KitchenItemSplit[];
};
export type KitchenOrder = {
  id: string;
  orderNumber: number;
  tableId: string;
  totalAmount: number;
  paymentStatus: string;
  /** manual_card / manual_cash / pg: 환불 후 취소 of a card payment can cancel it through the app's payment app. */
  paymentMethod?: string | null;
  paymentCompletedAt?: string | null;
  tableLabel: string;
  /** 중요 테이블 (renewal C): ★ + memo, shown above 요청사항 on the ticket. */
  important?: ImportantTableMark | null;
  status: KitchenStatus;
  createdAt: string;
  requestText: string | null;
  items: KitchenOrderItem[];
};

export const KITCHEN_STAGES = ["before", "cooking", "ready"] as const;
export const KITCHEN_STAGE_LABELS = { before: "조리전", cooking: "조리중", ready: "조리완료" } as const;

export function getKitchenStage(status: KitchenStatus): KitchenStage {
  if (status === "received" || status === "accepted") return "before";
  return status === "served" ? "ready" : status;
}

export function getKitchenOptionLabels(options: KitchenOrderOption[]) {
  const product = options.filter(option => option.kind === "product").map(option => option.valueName).join(", ");
  const request = options.filter(option => option.kind === "request").map(option => option.valueName).join(", ");
  return {
    product: request ? `${product}(${request})` : product,
    price: options.filter(option => !option.kind || option.kind === "price").map(option => option.valueName).join(", "),
  };
}

export function canFinishKitchenOrder(order: Pick<KitchenOrder, "status" | "items">) {
  return order.status === "cooking" && order.items.length > 0 && order.items.every(item => item.done);
}

export const KITCHEN_SELECTION_LIMIT = 50;
export const KITCHEN_STAGE_ACTIONS = { before: "return", cooking: "start", ready: "finish" } as const;
export const KITCHEN_ACTION_LABELS = { start: "조리중 처리", finish: "조리완료 처리", return: "조리전 처리" } as const;
export type KitchenStage = (typeof KITCHEN_STAGES)[number];
export type KitchenStageAction = Exclude<KitchenAction, "check">;
export type KitchenMutation = { menuSiteId: string } & (
  // completeItemIds (one cooking order): 조리 완료 pressed before every flag — these menus are marked done first.
  // completeItems (several cooking orders, 2026-12-15): the same for 한꺼번에 조리 완료, each menu named with its order.
  | { orderIds: string[]; action: KitchenStageAction; completeItemIds?: string[]; completeItems?: Array<{ orderId: string; itemId: string }> }
  | { orderIds: [string]; action: "check"; itemId: string; checked: boolean }
);

export function canChangeKitchenStage(order: KitchenOrder, action: KitchenStageAction) {
  if (action === "finish") return canFinishKitchenOrder(order);
  if (action === "return") return order.status === "cooking" && order.items.every(item => !item.done);
  return getKitchenStage(order.status) === "before";
}

export type KitchenMenuGroup = {
  id: string;
  name: string;
  items: { key: string; name: string }[];
};

export function kitchenMenuKey(item: Pick<KitchenOrderItem, "name" | "menuSource">) {
  return item.menuSource ? `menu:${item.menuSource.id}` : `name:${item.name}`;
}

export function getKitchenMenuGroups(orders: readonly KitchenOrder[]): KitchenMenuGroup[] {
  const groups = new Map<string, {
    id: string;
    name: string;
    sortOrder: number;
    items: Map<string, { key: string; name: string; sortOrder: number }>;
  }>();
  for (const order of orders) {
    for (const item of order.items) {
      const category = item.menuSource?.category;
      const id = category?.id ?? "uncategorized";
      let group = groups.get(id);
      if (!group) {
        group = { id, name: category?.name ?? "분류 없음", sortOrder: category?.sortOrder ?? Infinity, items: new Map() };
        groups.set(id, group);
      }
      const key = kitchenMenuKey(item);
      if (!group.items.has(key)) group.items.set(key, { key, name: item.name, sortOrder: item.menuSource?.sortOrder ?? Infinity });
    }
  }
  const compare = (a: {sortOrder: number; name: string}, b: {sortOrder: number; name: string}) =>
    (a.sortOrder - b.sortOrder) || a.name.localeCompare(b.name, "ko");
  return [...groups.values()].sort(compare).map(group => ({
    id: group.id,
    name: group.name,
    items: [...group.items.values()].sort(compare).map(({ key, name }) => ({ key, name })),
  }));
}

/** 지금 만들 것 (renewal C, OpsSubC2 04): one row per menu across the orders still waiting or cooking. */
export type KitchenNowEntry = { orderId: string; itemId: string; tableLabel: string; stage: "before" | "cooking"; quantity: number; done: boolean; createdAt: string };
export type KitchenNowRow = {
  key: string;
  name: string;
  total: number;
  done: number;
  cooking: number;
  before: number;
  entries: KitchenNowEntry[];
  /** The line the row flag completes: the oldest cooking order's unfinished line of this menu. */
  next: KitchenNowEntry | null;
};

export function getKitchenNowRows(orders: readonly KitchenOrder[], menuFilter?: ReadonlySet<string> | null): KitchenNowRow[] {
  const rows = new Map<string, KitchenNowRow>();
  const sorted = [...orders].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.orderNumber - b.orderNumber);
  for (const order of sorted) {
    const stage = getKitchenStage(order.status);
    if (stage === "ready" || order.status === "served") continue;
    for (const item of order.items) {
      const key = kitchenMenuKey(item);
      if (menuFilter && !menuFilter.has(key)) continue;
      const name = item.priceNote ? `${item.name} (${item.priceNote})` : item.name;
      const row = rows.get(key) ?? { key, name, total: 0, done: 0, cooking: 0, before: 0, entries: [], next: null };
      const entry: KitchenNowEntry = { orderId: order.id, itemId: item.id, tableLabel: order.tableLabel, stage, quantity: item.quantity, done: item.done, createdAt: order.createdAt };
      row.total += item.quantity;
      if (item.done) row.done += item.quantity;
      else if (stage === "cooking") row.cooking += item.quantity;
      else row.before += item.quantity;
      if (!row.next && stage === "cooking" && !item.done) row.next = entry;
      row.entries.push(entry);
      rows.set(key, row);
    }
  }
  const rank = (row: KitchenNowRow) => row.cooking > 0 ? 0 : row.before > 0 ? 1 : 2;
  const first = (row: KitchenNowRow) => Date.parse(row.entries[0]?.createdAt ?? "");
  return [...rows.values()].sort((a, b) => rank(a) - rank(b) || first(a) - first(b) || a.name.localeCompare(b.name, "ko"));
}
