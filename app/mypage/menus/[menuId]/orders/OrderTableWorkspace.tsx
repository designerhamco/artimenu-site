"use client";

import { floorGridCell, floorRoomGrid } from "@/lib/menu-floor-plan";
import type { MenuStoreType } from "@/lib/store-type";
import type { OrderAlimtalkAction } from "@/lib/order-ready-alimtalk";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { useFreshOrders } from "@/lib/order-fresh";
import { FloorPlanCanvas, FloorPlanObject } from "@/app/components/ui/floor-plan-canvas";
import { FloorPlanViewport } from "@/app/components/ui/floor-plan-viewport";
import { Check, Grid2X2, Link2, List, Plus, PrinterFill, Timer, X } from "@/app/components/ui/site-icon";
import { amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { AmOpsCard } from "@/components/renewal/AmOps";
import { AmOpsWideToggle } from "@/components/renewal/AmOpsWideToggle";
import { AmCheck, AmOpsSidePanel, AmOpsStageFilter, AmOpsTitlebarTools, AmRoomTabs, AmViewSwitch, useAmMinWidth } from "@/components/renewal/AmOpsWork";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import { OrderGridTile } from "@/components/mypage/OrderCardSummary";
import { FLOOR_ORDER_DENSITY, floorMemberships, readableFloorDocument, type FloorOrderDensity } from "@/lib/menu-floor-plan";
import { formatElapsedMinutes } from "@/lib/korean-date-time";
import { isCurrentOrder } from "@/lib/order-history-query";
import { orderMatchesStage, type OrderStageFilter as Stage } from "@/lib/order-management-list";
import { getHistoryPlacements, groupOperationHistory, representativeOperationOrder, type OperationHistoryRecord, type OperationsFloorPlan } from "@/lib/operations-history";
import type { OrderDashboardOrder, OrderDashboardPageData } from "@/lib/server/order-management-service";
import type { ManualOrderActions } from "@/lib/manual-order";
import ManualOrderDialog from "./ManualOrderDialog";
import OrderManagementList from "./OrderManagementList";
import OrderMoveDialog, { type OrderMoveSource } from "./OrderMoveDialog";
import type { OrderSettlementGroup, OrderSettlementIntent } from "@/lib/order-settlement";
import OrderSettlementDialog, { SettlementButtons } from "./OrderSettlementDialog";
import OrderPointDetail from "./OrderPointDetail";
import type { OrderManagementActionState } from "./action-state";
import OrderPointOperationDialog, { canPrintPointOrder, isPointOrderOperationAllowed, type PointOrderMutation, type PointOrderOperation } from "./OrderPointOperationDialog";

type Point = { id: string; label: string };
type TableSelection = { kind: "single"; id: string } | { kind: "checked"; ids: ReadonlySet<string> };
type Order = OrderDashboardOrder;

const DENSITY_KEY = "artimenu:order-floor-density";
const DENSITY_EVENT = "artimenu:order-floor-density";
function subscribeDensity(callback: () => void) {
  window.addEventListener(DENSITY_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => { window.removeEventListener(DENSITY_EVENT, callback); window.removeEventListener("storage", callback); };
}
function readDensity(): FloorOrderDensity {
  try { return window.localStorage.getItem(DENSITY_KEY) === "compact" ? "compact" : "detail"; } catch { return "detail"; }
}
function useFloorDensity() {
  const density = useSyncExternalStore(subscribeDensity, readDensity, () => "detail" as const);
  const set = (value: FloorOrderDensity) => {
    try { window.localStorage.setItem(DENSITY_KEY, value); } catch { /* storage blocked: this view only */ }
    window.dispatchEvent(new Event(DENSITY_EVENT));
  };
  return [density, set] as const;
}

const COUNTER_ROOM = "__counter";

export default function OrderTableWorkspace({ initialStage = "all", initialView, storeType, autoAccept = true, menuSiteId, floorPlan, records, orders, permissions, receptionControl, mutateAction, transitionAction, pending, onPrint, manualOrderActions, moveAction, settlementGroups, settlementAction, alimtalkAction }: {
  /** ?stage=unpaid (매출's "아직 결제 안 됨" link) opens the counter on that stage. */
  initialStage?: Stage;
  /** 카운터 매장 (2026-12-18): open as the list. */
  initialView?: "list";
  /** 매장 유형 (2026-12-18): 직접 주문 받기 starts a counter store on 매장 · 자리 미정. */
  storeType?: MenuStoreType;
  menuSiteId: string;
  floorPlan: OperationsFloorPlan;
  records: OperationHistoryRecord[];
  orders: Order[];
  permissions: OrderDashboardPageData["permissions"];
  autoAccept?: boolean;
  receptionControl?: ReactNode;
  mutateAction: PointOrderMutation;
  settlementGroups: OrderSettlementGroup[];
  settlementAction?: PointOrderMutation;
  moveAction?: PointOrderMutation;
  manualOrderActions?: ManualOrderActions;
  alimtalkAction?: OrderAlimtalkAction;
  onPrint: (orders: Order[]) => void;
  transitionAction: (form: FormData) => void;
  pending: boolean;
}) {
  const [view, setView] = useState<string>(initialView ?? "map");
  const [stage, setStage] = useState<Stage>(initialStage);
  const [roomId, setRoomId] = useState("");
  const [listRoomId, setListRoomId] = useState("all");
  const [selection, setSelection] = useState<TableSelection>();
  // 자세히 / 간단히 (renewal C step 3-3): how much each floor cell shows; remembered in this browser.
  const [density, setDensity] = useFloorDensity();
  const [listToolsSlot, setListToolsSlot] = useState<HTMLElement | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const [detail, setDetail] = useState<Point & { orderId?: string; groupId?: string; freshIds?: ReadonlySet<string> }>();
  const [feedback, setFeedback] = useState<OrderManagementActionState>();
  const [settlement, setSettlement] = useState<OrderSettlementIntent>();
  const [moveOrder, setMoveOrder] = useState<OrderMoveSource>();
  const [manualOrder, setManualOrder] = useState<{ pointId?: string }>();
  const [operation, setOperation] = useState<(PointOrderOperation & { point: Point })>();
  const trigger = useRef<HTMLButtonElement>(null);
  const viewSwitch = useRef<HTMLSpanElement>(null);
  const wide = useAmMinWidth(1280);
  const panelId = useId();

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setNow(Date.now()));
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearInterval(timer);
    };
  }, []);

  const floor = readableFloorDocument(floorPlan.document);
  const room = floor.rooms.find(room => room.id === roomId) ?? floor.rooms[0];
  const activeListRoom = floorPlan.available && floor.rooms.some(room => room.id === listRoomId) ? listRoomId : "all";
  const roomsById = new Map(floor.rooms.map(room => [room.id, room.name]));
  const roomByPoint = new Map(floorPlan.available ? floorMemberships(floor).map(member => [member.pointId, member.roomId]) : []);
  const listRoomNames = new Map([...roomByPoint].flatMap(([pointId, id]) => {
    const name = roomsById.get(id);
    return name ? [[pointId, name] as const] : [];
  }));
  const pointsById = new Map(floorPlan.points.map(point => [point.id, point]));
  const settlementByTable = new Map(settlementGroups.flatMap(group => group.tableIds.map(id => [id, group] as const)));
  const tableLabel = (id: string) => pointsById.get(id)?.label ?? orders.find(order => order.tableId === id)?.tableLabel ?? "테이블";
  const settlementNumbers = new Map(settlementGroups.map((group, index) => [group.id, index + 1]));
  const groupsInRoom = new Set(settlementGroups.filter(group => group.tableIds.some(id => roomByPoint.get(id) === activeListRoom)).map(group => group.id));
  const roomOrders = activeListRoom === "all" ? orders : orders.filter(order =>
    roomByPoint.get(order.tableId) === activeListRoom || Boolean(order.settlementGroupId && groupsInRoom.has(order.settlementGroupId)));
  const listOrders = stage === "all" ? roomOrders : roomOrders.filter(order => isCurrentOrder(order) && orderMatchesStage(order, stage));

  const placements = getHistoryPlacements({ ...floorPlan, document: floor });
  const activePoints = permissions.canManage
    ? new Map(floorPlan.points.filter(point => point.status === "active").map(point => {
        const roomName = listRoomNames.get(point.id);
        return [point.id, { id: point.id, label: roomName ? `${roomName} · ${point.label}` : point.label }];
      }))
    : undefined;
  const manualPoints = manualOrderActions ? activePoints : undefined;
  const roomPoints = placements.flatMap(placement => {
    const point = pointsById.get(placement.pointId);
    return placement.roomId === room?.id && point ? [{ placement, point }] : [];
  });
  const placed = new Set(placements.map(placement => placement.pointId));
  const activeOrders = orders.filter(isCurrentOrder);
  // 새 주문 (2026-12-13): customer orders this device has not opened yet; opening the table clears them.
  const { fresh, markSeen } = useFreshOrders(menuSiteId, activeOrders);
  const freshByTable = new Map<string, Order[]>();
  for (const order of [...activeOrders].sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
    if (fresh.has(order.id)) freshByTable.set(order.tableId, [...(freshByTable.get(order.tableId) ?? []), order]);
  }
  const groups = groupOperationHistory(records.filter(record => record.attention));
  // 포장 · 매장 (2026-12-18, canvas TakeoutE; user: "테이블 배치 화면이랑 같게"): orders without a table sit on the hidden
  // counter point; in the floor view they get their own tab after the rooms, one card per order, newest last.
  const counterOrders = activeOrders.filter(order => order.serviceMode).sort((a, b) => a.orderNumber - b.orderNumber);
  const counterPointIds = new Set(orders.filter(order => order.serviceMode).map(order => order.tableId));
  const showCounterTab = counterOrders.length > 0 || (storeType !== undefined && storeType !== "table");
  const counterOpen = view === "map" && showCounterTab && (roomId === COUNTER_ROOM || !floor.rooms.length);
  const ordersById = new Map(orders.map(order => [order.id, order]));
  const combineSources = new Map<string, Order[]>();
  const moveSources = new Map<string, OrderMoveSource>();
  const moveDestinations: Point[] = [];
  for (const [id, point] of activePoints ?? []) {
    if (pointsById.get(id)?.kind === "kiosk" || settlementByTable.has(id)) continue;
    const pointRecords = groups.get(id) ?? [];
    const pointOrders = pointRecords.flatMap(record => ordersById.get(record.id) ?? []);
    if (!pointOrders.length) {
      if (moveAction) moveDestinations.push(point);
    } else if (pointOrders.every(order => order.paymentStatus === "unpaid")) {
      if (settlementAction) combineSources.set(id, pointOrders);
      if (moveAction) {
        const representative = representativeOperationOrder(pointRecords);
        moveSources.set(id, { ...point, orderIds: pointOrders.map(order => order.id),
          status: representative?.orderStatus ?? pointOrders[0].status });
      }
    }
  }
  const unplaced = [...groups].filter(([id]) => !placed.has(id) && !counterPointIds.has(id));
  const availableIds = roomPoints.filter(({ point }) => point.status === "active").map(({ point }) => point.id);
  const selectedHere = availableIds.filter(id => selection?.kind === "single" ? selection.id === id : selection?.ids.has(id));
  const selectedPointIds = new Set(selectedHere.flatMap(id => settlementByTable.get(id)?.tableIds ?? [id]));
  const manualTarget = selection?.kind === "single" && selectedPointIds.has(selection.id)
    ? manualPoints?.get(selection.id)
    : undefined;
  const moveTarget = selection?.kind === "single" && selectedPointIds.has(selection.id)
    ? moveSources.get(selection.id)
    : undefined;
  const detailGroup = detail?.groupId ? settlementGroups.find(group => group.id === detail.groupId) : undefined;
  const allChecked = selection?.kind === "checked" && availableIds.length > 0 && selectedHere.length === availableIds.length;
  const selectedOrders = activeOrders.filter(order => selectedPointIds.has(order.tableId));
  const refundOrder = selectedOrders.length === 1 && isPointOrderOperationAllowed(selectedOrders[0], permissions, "refund") ? selectedOrders[0] : undefined;
  const cancelOrder = refundOrder ?? (selectedOrders.length === 1 && isPointOrderOperationAllowed(selectedOrders[0], permissions, "cancel") ? selectedOrders[0] : undefined);
  const canPrintSelection = selectedOrders.some(canPrintPointOrder);

  function settlementIntent(ids: ReadonlySet<string>): OrderSettlementIntent | undefined {
    if (!permissions.canManage || !settlementAction || !ids.size) return;
    const tableIds = [...ids];
    const group = settlementByTable.get(tableIds[0]);
    if (group && tableIds.every(id => group.tableIds.includes(id))) {
      return { action: "release", groupId: group.id, tableIds: group.tableIds,
        tableLabels: group.tableIds.map(tableLabel),
        orderIds: [], total: 0 };
    }
    if (tableIds.length < 2 || !tableIds.every(id => combineSources.has(id))) return;
    const members = tableIds.flatMap(id => combineSources.get(id) ?? []);
    return { action: "combine", tableIds, tableLabels: tableIds.map(id => activePoints?.get(id)?.label ?? "테이블"),
      orderIds: members.map(order => order.id), total: members.reduce((sum, order) => sum + order.totalAmount, 0) };
  }

  // Why 주문 결합 is off for the ticked tables (2026-12-13, user: "회색 버튼에 이유").
  function combineBlockReason(ids: ReadonlySet<string>) {
    if (!permissions.canManage || !settlementAction) return "주문 결합 권한이 없어요.";
    if (ids.size < 2) return "합칠 테이블을 2곳 이상 골라 주세요.";
    for (const id of ids) {
      const label = tableLabel(id);
      if (pointsById.get(id)?.kind === "kiosk") return `${label}: 키오스크 주문은 합칠 수 없어요.`;
      if (settlementByTable.has(id)) return `${label}: 이미 다른 테이블과 결합돼 있어요.`;
      const open = (groups.get(id) ?? []).flatMap(record => ordersById.get(record.id) ?? []);
      if (!open.length) return `${label}: 합칠 주문이 없어요.`;
      if (open.some(order => order.paymentStatus !== "unpaid")) return `${label}: 이미 결제한 주문이 있어서 합칠 수 없어요.`;
    }
    return undefined;
  }

  function selectSingle(id: string) {
    setSelection(previous => previous?.kind === "single" && selectedPointIds.has(id) ? undefined : { kind: "single", id });
  }

  function checkPoint(id: string, checked: boolean) {
    setSelection(previous => {
      const ids = new Set(previous?.kind === "checked" ? previous.ids : []);
      for (const member of settlementByTable.get(id)?.tableIds ?? [id]) {
        if (checked) ids.add(member);
        else ids.delete(member);
      }
      return ids.size > 0 ? { kind: "checked", ids } : undefined;
    });
  }

  function restoreFocus(event: Event) {
    event.preventDefault();
    const button = trigger.current;
    if (button?.isConnected && !button.disabled) button.focus();
    else viewSwitch.current?.querySelector<HTMLButtonElement>("button")?.focus();
  }

  function openDetail(point: Point, button: HTMLButtonElement, orderId?: string) {
    trigger.current = button;
    const groupId = orderId ? ordersById.get(orderId)?.settlementGroupId : settlementByTable.get(point.id)?.id;
    const tableIds = groupId ? settlementGroups.find(group => group.id === groupId)?.tableIds ?? [point.id] : [point.id];
    const freshHere = tableIds.flatMap(id => freshByTable.get(id) ?? []).map(order => order.id);
    markSeen(freshHere);
    setDetail({ ...point, orderId, groupId, freshIds: new Set(freshHere) });
  }

  function openOperation(kind: PointOrderOperation["kind"], order: Order, point: Point, button: HTMLButtonElement) {
    trigger.current = button;
    setOperation({ kind, orderId: order.id, point });
  }

  function openManualOrder(point: Point | undefined, button: HTMLButtonElement) {
    trigger.current = button;
    setManualOrder({ pointId: point?.id });
  }

  function openSettlement(intent: OrderSettlementIntent, button: HTMLButtonElement) {
    trigger.current = button;
    setSettlement(intent);
  }

  function openMoveOrder(source: OrderMoveSource, button: HTMLButtonElement) {
    trigger.current = button;
    setMoveOrder(source);
  }

  // One table's cell content (name, state, menu, amount, choice box), shared by the canvas grid and old free rooms.
  function tileParts(point: (typeof roomPoints)[number]["point"]) {
    const pointRecords = groups.get(point.id) ?? [];
    const representative = representativeOperationOrder(pointRecords);
    const current = pointRecords.flatMap(record => {
      const order = ordersById.get(record.id);
      return order ? [order] : [];
    });
    const group = settlementByTable.get(point.id);
    const groupNumber = group && settlementNumbers.get(group.id);
    const disabled = point.status !== "active";
    const selected = selection?.kind === "single" && selectedPointIds.has(point.id);
    const checked = selection?.kind === "checked" && selectedPointIds.has(point.id);
    const label = disabled ? `${point.label} · 비활성` : point.label;
    const dim = stage !== "all" && !current.some(order => orderMatchesStage(order, stage));
    const attributes = { "data-order-table-card": true, "data-checked": checked || undefined, "data-order-settlement": groupNumber || undefined,
      "data-order-empty": !representative && !group ? true : undefined, "data-order-dim": dim || undefined,
      "data-order-fresh": freshByTable.has(point.id) || undefined,
      "data-order-open": detail && (detail.id === point.id || (detail.groupId && group?.id === detail.groupId)) || undefined,
      "data-order-new": representative ? (ordersById.get(representative.id)?.acceptStage ? ordersById.get(representative.id)?.acceptStage === "waiting" : !autoAccept && representative.orderStatus === "received") || undefined : undefined };
    const body = <>
                <button type="button" className="am-ocard-select" disabled={disabled}
                  aria-label={`${point.label} 주문 보기`} aria-pressed={selected} onClick={event => {
                    const closing = selection?.kind === "single" && selectedPointIds.has(point.id);
                    selectSingle(point.id);
                    if (closing) setDetail(undefined);
                    else openDetail(point, event.currentTarget);
                  }} />
                {/* A table without orders has nothing to tick (2026-12-14 카운터 검토); a ticked one keeps its box. */}
                {representative || group || checked ? <div className="am-ocard-choice">
                  <AmCheck label={`${point.label} 선택`} checked={checked} disabled={disabled}
                    onChange={value => checkPoint(point.id, value)} />
                </div> : null}
                {representative ? (
                  <OrderGridTile pointLabel={label} important={current.find(order => order.important)?.important} order={representative}
                    records={pointRecords} now={now} accept={ordersById.get(representative.id)?.acceptStage} compact={density === "compact"} groupNumber={groupNumber || undefined}
                    fresh={freshByTable.get(point.id)?.[0]} freshCount={freshByTable.get(point.id)?.length}
                    items={current.flatMap(order => order.items).map(item => ({ name: item.name, quantity: item.quantity, options: item.options.map(option => option.valueName).join(" · ") || undefined }))} />
                ) : (
                  <div className="am-ops-gt" data-empty>
                    <span className="am-ops-gt-l"><b className="am-ops-gt-nm"><span className="am-ops-gt-nmtx">{label}</span></b>
                      {!disabled ? <span className="am-ops-gt-st" data-tone="empty">{group ? "결합 주문" : density === "compact" ? "비어 있음" : "처리할 주문이 없어요"}</span> : null}</span>
                  </div>
                )}
                {groupNumber && !representative ? <span className="am-ops-group-tag"><Link2 size={14} aria-hidden="true" /> 결합 {groupNumber}</span> : null}
                {/* Phones (OpsSubC2 09): a 접수 전 order is accepted or cancelled on its card. Hidden from 640px by CSS. */}
                {(() => {
                  const waiting = representative && permissions.canManage ? ordersById.get(representative.id) : undefined;
                  if (!waiting || waiting.acceptStage !== "waiting") return null;
                  return <div className="am-ops-gt-quick" data-order-quick>
                    {(() => {
                      const kind = isPointOrderOperationAllowed(waiting, permissions, "cancel") ? "cancel"
                        : waiting.paymentStatus === "paid" && isPointOrderOperationAllowed(waiting, permissions, "refund") ? "refund" : null;
                      return kind ? <button type="button" className={btn()} disabled={pending}
                        onClick={event => openOperation(kind, waiting, point, event.currentTarget)}>{kind === "refund" ? "환불 후 취소" : "취소"}</button> : null;
                    })()}
                    <form action={transitionAction}>
                      <input type="hidden" name="menuSiteId" value={menuSiteId} />
                      <input type="hidden" name="orderIds" value={waiting.id} />
                      <button type="submit" className="am-btn am-ops-selbar-accent" name="intent" value="accept-batch" disabled={pending}>접수하기</button>
                    </form>
                  </div>;
                })()}
              
    </>;
    return { attributes, body, disabled, selected };
  }

  // Every cell of a gridded room in reading order: a placed point keeps its saved cell, the rest are empty slots.
  const roomGrid = room && !counterOpen ? floorRoomGrid(room) : undefined;
  const counterColumns = Math.max(3, Math.min(6, (floor.rooms[0] ? floorRoomGrid(floor.rooms[0])?.columns : undefined) ?? 4));
  // 직접 주문 받기 lists tables as the board shows them (2026-12-15, user: "어떻게 정렬해야하지?"): room order, then
  // top to bottom and left to right on the floor plan; tables not placed come after, by name (테이블2 before 테이블10).
  function manualPointOrder() {
    const roomIndex = new Map(floor.rooms.map((room, index) => [room.id, index]));
    const placed = new Map(floor.placements.map(placement => [placement.pointId, placement]));
    const byName = new Intl.Collator("ko", { numeric: true });
    const key = (id: string) => {
      const placement = placed.get(id);
      return [roomIndex.get(roomByPoint.get(id) ?? "") ?? floor.rooms.length, placement ? 0 : 1,
        placement ? Math.round(placement.y) : 0, placement ? Math.round(placement.x) : 0] as const;
    };
    return [...(manualPoints?.values() ?? [])].sort((a, b) => {
      const ka = key(a.id), kb = key(b.id);
      for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
      return byName.compare(pointsById.get(a.id)?.label ?? a.label, pointsById.get(b.id)?.label ?? b.label);
    });
  }
  function gridCells(grid: NonNullable<typeof roomGrid>) {
    const taken = new Map<string, (typeof roomPoints)[number]["point"]>();
    for (const { placement, point } of roomPoints) {
      const { column, row } = floorGridCell(grid, placement);
      const key = `${column}:${row}`;
      if (!taken.has(key)) taken.set(key, point);
    }
    // The whole grid is drawn (2026-12-15, user: "그리드가 5x5라는건 눈으로 보여주고싶어서"): empty places are faint
    // dashed slots, so the room's size reads the same as on 테이블 배치.
    return Array.from({ length: grid.rows * grid.columns }, (_, index) => {
      const column = index % grid.columns, row = Math.floor(index / grid.columns);
      const point = taken.get(`${column}:${row}`);
      return { key: point?.id ?? `empty-${column}-${row}`, point, style: { gridColumn: column + 1, gridRow: row + 1 } };
    });
  }

  const stageCount = (value: Stage) => activeOrders.filter(order => orderMatchesStage(order, value)).length;
  // 여러 건 한꺼번에 접수하기: with 접수 전 chosen, every waiting order of the room in view is accepted at once.
  const waitingInView = permissions.canManage && stage === "before" ? roomOrders.filter(order => isCurrentOrder(order) && order.acceptStage === "waiting") : [];
  const roomCounts = new Map<string, number>(), roomFresh = new Map<string, number>();
  for (const placement of placements) {
    if (placement.roomId && pointsById.get(placement.pointId)?.status === "active") roomCounts.set(placement.roomId, (roomCounts.get(placement.roomId) ?? 0) + 1);
    const freshHere = placement.roomId ? freshByTable.get(placement.pointId)?.length ?? 0 : 0;
    if (freshHere) roomFresh.set(placement.roomId!, (roomFresh.get(placement.roomId!) ?? 0) + freshHere);
  }
  const allFresh = [...freshByTable.values()].reduce((sum, list) => sum + list.length, 0);
  const btn = (variant?: "primary" | "danger" | "danger-fill") => amButtonClass({ variant, size: "sm" });

  const detailTitle = detail ? (detail.groupId ? `${(detailGroup?.tableIds.map(tableLabel) ?? []).join(" + ") || "결합"} 결합 주문` : `${detail.label} 주문 내역`) : "";
  const detailBody = detail && <OrderPointDetail key={detail.groupId ?? detail.id} pointLabel={detail.label} menuSiteId={menuSiteId} freshIds={detail.freshIds}
    group={detailGroup}
    onRelease={detailGroup ? button => { const intent = settlementIntent(new Set(detailGroup.tableIds)); if (intent) openSettlement(intent, button); } : undefined}
    onAddOrderTo={detailGroup && manualPoints ? (tableId, button) => {
      const point = manualPoints.get(tableId);
      if (!point) return;
      setDetail(undefined);
      openManualOrder(point, button);
    } : undefined}
    groupTableLabels={detailGroup?.tableIds.map(tableLabel)}
    settlementAction={settlementAction}
    onAddOrder={!detail.groupId && manualPoints?.get(detail.id) ? button => {
      const point = manualPoints.get(detail.id);
      setDetail(undefined);
      openManualOrder(point, button);
    } : undefined}
    onGroupPaid={result => { setDetail(undefined); setSelection(undefined); setFeedback(result); }}
    openOtherOrders={detailGroup && activeOrders.some(order => order.tableId === detail.id && !order.settlementGroupId)
      ? () => setDetail({ id: detail.id, label: detail.label }) : undefined}
    orders={detail.groupId ? activeOrders.filter(order => order.settlementGroupId === detail.groupId)
      : detail.orderId ? orders.filter(order => order.id === detail.orderId)
        : activeOrders.filter(order => order.tableId === detail.id && !order.settlementGroupId)}
    permissions={permissions} onPrint={onPrint} mutateAction={mutateAction}
    alimtalkAction={alimtalkAction} autoCheckAlimtalk={view !== "list"}
    drawer={wide ? { roomName: detail.groupId ? undefined : listRoomNames.get(detail.id), onClose: () => { setDetail(undefined); setSelection(undefined); },
      onMove: !detail.groupId && moveSources.get(detail.id) ? button => { const source = moveSources.get(detail.id); if (source) openMoveOrder(source, button); } : undefined } : undefined}
    // Below 1280px the table opens in a popup: 테이블 이동 closes it first so the move dialog never stacks on it.
    onMove={!wide && !detail.groupId && moveSources.get(detail.id) ? button => { const source = moveSources.get(detail.id); if (!source) return; setDetail(undefined); openMoveOrder(source, button); } : undefined} />;

  // 접수 기다리는 주문 (OpsSubC 01): the orange note in the work bar while customer orders wait for the counter.
  const waitingAll = activeOrders.filter(order => order.acceptStage === "waiting");
  const oldestWaiting = waitingAll.reduce<string | undefined>((oldest, order) => !oldest || order.createdAt < oldest ? order.createdAt : oldest, undefined);
  const oldestWaitingLabel = oldestWaiting ? formatElapsedMinutes(oldestWaiting, now) : null;
  const densitySwitch = view === "map" && room && floorRoomGrid(room) ? <AmViewSwitch label="배치도 칸 정보량" value={density} onChange={setDensity}
    items={[{ value: "detail", label: "자세히" }, { value: "compact", label: "간단히" }]} /> : null;
  const titleTools = (
    <AmOpsTitlebarTools>
      {waitingAll.length > 0 && <span className="am-ops-waitnote" role="status">
        <Timer aria-hidden="true" />접수 기다리는 주문 {waitingAll.length}{oldestWaitingLabel ? ` · 가장 오래된 ${oldestWaitingLabel}` : ""}
      </span>}
      {receptionControl}
      {densitySwitch}
      <span ref={viewSwitch}>
        <AmViewSwitch label="주문 보기 방식" value={view === "list" ? "list" : "map"} onChange={value => { setView(value); setDetail(undefined); setSelection(previous => previous?.kind === "single" ? undefined : previous); }}
          items={[{ value: "map", label: "배치도", icon: <Grid2X2 aria-hidden="true" /> }, { value: "list", label: "리스트", icon: <List aria-hidden="true" /> }]} />
      </span>
      {manualPoints ? <button type="button" className={amButtonClass({ variant: "primary" })} data-pos-open disabled={pending}
        onClick={event => openManualOrder(manualTarget, event.currentTarget)}><Plus aria-hidden="true" />직접 주문 받기</button> : null}
    </AmOpsTitlebarTools>
  );

  const stages = (
    <div className="am-ops-stagebar">
      <AmOpsStageFilter label="주문 단계로 보기" value={stage} onChange={value => { setStage(value as Stage); setSelection(undefined); }} items={[
        { value: "all", label: "전체", count: activeOrders.length },
        { value: "before", label: autoAccept ? "조리 전" : "접수 전", count: stageCount("before"), tone: "accent",
          hint: autoAccept ? "자동 접수가 켜져 있어서 손님 주문은 바로 조리 전으로 가요. 접수하기를 쓰려면 설정 › 주문 받는 방식에서 자동 접수를 꺼 주세요. 직접 받은 주문은 늘 바로 조리 전이에요." : undefined },
        ...(!autoAccept ? [{ value: "accepted", label: "조리 전", count: stageCount("accepted"), tone: "neutral" as const }] : []),
        { value: "cooking", label: "조리 중", count: stageCount("cooking"), tone: "info" },
        { value: "ready", label: "서빙 대기", count: stageCount("ready"), tone: "success" },
        { value: "unpaid", label: "미결제", count: stageCount("unpaid"), tone: "neutral" },
      ]} />
      {waitingInView.length > 0 && <form action={transitionAction}>
        <input type="hidden" name="menuSiteId" value={menuSiteId} />
        {waitingInView.map(order => <input key={order.id} type="hidden" name="orderIds" value={order.id} />)}
        <button type="submit" className={btn("primary")} name="intent" value="accept-batch" data-order-accept-all disabled={pending}>
          {waitingInView.length}건 모두 접수하기
        </button>
      </form>}
    </div>
  );


  // 여러 개 골라 한꺼번에 처리 (OpsSubC 01-3): the black band under the grid while tables are chosen.
  const selectedWaiting = permissions.canManage ? selectedOrders.filter(order => order.acceptStage === "waiting") : [];
  // OpsSubC 01 · 01-3: one table opened in the drawer shows no band (the drawer has its actions); the band appears for
  // tables ticked with their boxes and below 1280px.
  // The combined drawer has its own 결합 해제 since 2026-12-16 (canvas OpsCounterCombine A), so no band for it either.
  const drawerHasActions = wide && selection?.kind === "single" && Boolean(detail);
  const selbar = selectedPointIds.size > 0 && !drawerHasActions && (
    <div className="am-ops-selbar" role="toolbar" aria-label="고른 테이블 처리">
      <span className="am-ops-selbar-count" role="status">{selectedPointIds.size}곳 선택</span>
      <button type="button" className="am-ops-selbar-link" disabled={!availableIds.length || allChecked}
        onClick={() => setSelection({ kind: "checked", ids: new Set(availableIds) })}>전체 선택</button>
      {selectedPointIds.size > 1 && !settlementIntent(selectedPointIds) && combineBlockReason(selectedPointIds)
        ? <span className="am-ops-selbar-why">결합 불가 · {combineBlockReason(selectedPointIds)}</span> : null}
      <span className="am-ops-spacer" aria-hidden="true" />
      {selectedWaiting.length > 0 && <form action={transitionAction}>
        <input type="hidden" name="menuSiteId" value={menuSiteId} />
        {selectedWaiting.map(order => <input key={order.id} type="hidden" name="orderIds" value={order.id} />)}
        <button type="submit" className="am-btn am-btn-sm am-ops-selbar-accent" name="intent" value="accept-batch" disabled={pending}>
          <Check aria-hidden="true" />접수하기 <small>{selectedWaiting.length}건</small>
        </button>
      </form>}
      {manualTarget ? <button type="button" className={btn()} disabled={pending}
        onClick={event => openManualOrder(manualTarget, event.currentTarget)}>직접 주문 받기</button> : null}
      <button type="button" className={`${btn()} am-ops-selbar-print`} disabled={!canPrintSelection}
        title={!canPrintSelection ? "접수한 주문만 인쇄할 수 있어요." : undefined}
        onClick={() => onPrint(selectedOrders.filter(canPrintPointOrder))}><PrinterFill aria-hidden="true" /> 청구서 인쇄</button>
      {moveTarget ? <button type="button" className={btn()} disabled={pending}
        onClick={event => openMoveOrder(moveTarget, event.currentTarget)}>테이블 이동</button> : null}
      {cancelOrder ? <button type="button" className={btn("danger")} data-order-table-cancel
        onClick={event => {
          const point = pointsById.get(cancelOrder.tableId);
          if (point) openOperation(refundOrder ? "refund" : "cancel", cancelOrder, point, event.currentTarget);
        }}>{refundOrder ? "환불 후 취소" : "주문 취소"}</button> : null}
      <SettlementButtons disabled={pending} intent={settlementIntent(selectedPointIds)} open={openSettlement} reason={combineBlockReason(selectedPointIds)} />
      <button type="button" className="am-ops-iconbtn" aria-label="선택 해제" onClick={() => setSelection(undefined)}><X aria-hidden="true" /></button>
    </div>
  );

  const shell = (
    <section className="am-ops-card" data-order-table-workspace data-view={view === "list" ? "list" : "map"} aria-label="주문 관리 작업 영역">
      <div id={panelId}>
        {view === "list" ? (
          <OrderManagementList key={activeListRoom} toolsSlot={listToolsSlot} orders={listOrders} roomNames={listRoomNames} menuSiteId={menuSiteId}
            permissions={permissions} now={now} pending={pending} alimtalkAction={alimtalkAction} transitionAction={transitionAction}
            onPrint={onPrint} manualPoints={manualPoints} openManualOrder={openManualOrder}
            moveSources={moveSources} openMoveOrder={openMoveOrder}
            settlementNumbers={settlementNumbers} settlementIntent={settlementIntent} openSettlement={openSettlement}
            openDetail={(order, button) => openDetail({ id: order.tableId, label: order.tableLabel }, button, order.id)}
            openOperation={(kind, order, button) => openOperation(kind, order, { id: order.tableId, label: order.tableLabel }, button)} />
        ) : counterOpen ? (
          <div className="am-ops-floor" data-order-density={density}>
            {counterOrders.length ? <div className="am-ops-ogrid" role="group" aria-label="포장 · 매장 주문" data-mobile-cards="true" data-counter=""
              style={{ "--og-cols": counterColumns, "--og-rows": Math.max(1, Math.ceil(counterOrders.length / counterColumns)) } as CSSProperties}>
              {counterOrders.map(order => {
                const label = `#${order.orderNumber} ${order.tableLabel}`;
                const records = (groups.get(order.tableId) ?? []).filter(record => record.id === order.id);
                const representative = representativeOperationOrder(records);
                const open = detail?.orderId === order.id;
                const dim = stage !== "all" && !orderMatchesStage(order, stage);
                return <div key={order.id} className="am-ops-ocell" role="group" aria-label={label} data-order-table-card=""
                  data-order-open={open || undefined} data-order-dim={dim || undefined} data-order-fresh={fresh.has(order.id) || undefined}
                  data-order-new={order.acceptStage === "waiting" || undefined}>
                  <button type="button" className="am-ocard-select" aria-label={`${label} 주문 보기`} aria-pressed={open}
                    onClick={event => { if (open) setDetail(undefined); else openDetail({ id: order.tableId, label }, event.currentTarget, order.id); }} />
                  {representative ? <OrderGridTile pointLabel={label} order={representative} records={records} now={now} accept={order.acceptStage}
                    compact={density === "compact"} fresh={fresh.has(order.id) ? order : undefined} freshCount={fresh.has(order.id) ? 1 : 0}
                    items={order.items.map(item => ({ name: item.name, quantity: item.quantity, options: item.options.map(option => option.valueName).join(" · ") || undefined }))} /> : null}
                </div>;
              })}
            </div> : <p role="status" className="am-ops-floor-empty">지금 처리할 포장 · 매장 주문이 없어요</p>}
          </div>
        ) : !floorPlan.available || !room ? (
          <p role="status" className="am-ops-floor-empty">{floorPlan.available ? "저장된 룸 배치도가 없어요." : floorPlan.unavailableMessage}</p>
        ) : (
          roomGrid ? (
          // 배치도 (OpsSubC 01 · 01-2): the room's columns × rows fill the space left under the bars; a cell never goes
          // below 160×140 (자세히) or 120×88 (간단히), so a narrow screen scrolls inside the board instead of shrinking.
          <div className="am-ops-floor" data-order-density={density}>
            <div className="am-ops-ogrid" role="group" aria-label={`${room.name} 배치도`} data-mobile-cards="true"
              style={{ "--og-cols": roomGrid.columns, "--og-rows": roomGrid.rows } as CSSProperties} data-trimmed=""
              onClick={event => {
                if (event.target === event.currentTarget) setSelection(previous => previous?.kind === "single" ? undefined : previous);
              }}>
              {gridCells(roomGrid).map(cell => {
                if (!cell.point) return <div key={cell.key} className="am-ops-ocell-empty" aria-hidden="true" style={cell.style} />;
                const tile = tileParts(cell.point);
                return <div key={cell.key} className="am-ops-ocell" role="group" aria-label={cell.point.label} style={cell.style}
                  data-selected={tile.selected} data-disabled={tile.disabled} data-point-kind={cell.point.kind ?? "table"} {...tile.attributes}>{tile.body}</div>;
              })}
            </div>
            {/* Phones hide empty tables, so with no order at all the list would be blank (2026-12-14 카운터 검토). */}
            <p className="am-ops-phone-empty" role="status">지금 처리할 주문이 없어요</p>
          </div>
          ) : (
          <div className="am-ops-floor am-floor-ws-canvas" data-order-density={density}>
            <FloorPlanViewport key={room.id} name={room.name} fit={Boolean(floorRoomGrid(room))}>
              <FloorPlanCanvas name={room.name} grid={floorRoomGrid(room)} cell={FLOOR_ORDER_DENSITY[density]}
                data-mobile-cards="true"
                onClick={event => {
                  if (event.target === event.currentTarget) {
                    setSelection(previous => previous?.kind === "single" ? undefined : previous);
                  }
                }}>
                {roomPoints.map(({ placement, point }) => {
                  const tile = tileParts(point);
                  return <FloorPlanObject key={point.id} rect={placement} label={point.label} disabled={tile.disabled}
                    selected={tile.selected} {...tile.attributes} pointKind={point.kind ?? "table"}>{tile.body}</FloorPlanObject>;
                })}
              </FloorPlanCanvas>
            </FloorPlanViewport>
          </div>
          )
        )}
      </div>
      {view === "map" ? selbar : null}
    </section>
  );

  const work = (
    <div className="am-ops-page">
      {shell}
      {view === "map" && unplaced.length > 0 && (
        <AmOpsCard title="배치되지 않은 주문 내역">
          <div className="am-ops-actions">
            {unplaced.map(([id, pointOrders]) => (
              <button key={id} type="button" className={btn()} onClick={event => openDetail({ id, label: pointOrders[0].pointLabel }, event.currentTarget)}>
                {pointOrders[0].pointLabel} · {pointOrders.length}건
              </button>
            ))}
          </div>
        </AmOpsCard>
      )}
    </div>
  );

  // 주문 서랍 (OpsSubC 01): from 1280px a right column holds the chosen table's orders; with nothing chosen the board takes the full width (01-2).
  const drawer = wide && detail
    ? <AmOpsSidePanel bare title={detailTitle} onClose={() => { setDetail(undefined); setSelection(undefined); }}>{detailBody}</AmOpsSidePanel>
    : null;

  /** OpsCounterE: rooms and stages share one filter row; the new-order line sits in the gray work area above the board. */
  const roomRow = Boolean(room && floorPlan.available && floor.rooms.length);
  const freshBar = freshByTable.size > 0 ? <div className="am-ops-freshbar" role="status">
            <span className="am-ops-freshbar-title"><i aria-hidden="true" />새 주문이 들어온 테이블</span>
            {[...freshByTable].map(([tableId, list]) => {
              const point = pointsById.get(tableId);
              if (!point) return null;
              return <button key={tableId} type="button" className="am-ops-freshchip" onClick={event => {
                const target = roomByPoint.get(tableId);
                if (view === "map" && target) setRoomId(target);
                setSelection({ kind: "single", id: tableId });
                openDetail(point, event.currentTarget);
              }}><b>{listRoomNames.get(tableId) ? `${listRoomNames.get(tableId)} · ` : ""}{point.label}</b> #{list[0].orderNumber}{list.length > 1 ? ` 외 ${list.length - 1}건` : ""}</button>;
            })}
          </div> : null;

  return (
    <section className="am-ops-page" aria-label="주문 테이블·리스트 보기">
      <ActionFeedbackToast message={feedback?.message} tone="success" eventKey={feedback} />
      {titleTools}
      <div className="am-ops-orderbody" data-drawer={Boolean(drawer) || undefined} data-fill={view === "map" && Boolean(roomGrid) || undefined}>
        <div className="am-ops-gwrap">
          {roomRow ? null : stages}
          {roomRow ? null : freshBar}
          {room && floorPlan.available ? (
            <AmRoomTabs label="주문 내역 룸" rooms={[...floor.rooms.map(item => ({ ...item, count: roomCounts.get(item.id) ?? 0, fresh: roomFresh.get(item.id) })),
              ...(showCounterTab && view === "map" ? [{ id: COUNTER_ROOM, name: "포장 · 매장", count: counterOrders.length, fresh: counterOrders.filter(order => fresh.has(order.id)).length || undefined }] : [])]}
              includeAll={view === "list"} allFresh={allFresh} value={view === "list" ? activeListRoom : counterOpen ? COUNTER_ROOM : room.id}
              after={roomRow ? <><span className="am-ops-filter-sep" aria-hidden="true" />{stages}</> : undefined}
              trailing={view === "list" ? <span className="am-ops-listtools-slot" ref={setListToolsSlot} /> : <span className="am-ops-widetools">
                {/* 크게 보기 hides the page head, so 직접 주문 받기 comes down here while it is on. */}
                {manualPoints ? <button type="button" className={`${amButtonClass({ variant: "primary" })} am-ops-wide-only`} disabled={pending}
                  onClick={event => openManualOrder(manualTarget, event.currentTarget)}><Plus aria-hidden="true" />직접 주문 받기</button> : null}
                <AmOpsWideToggle />
              </span>} onValueChange={id => {
              if (view === "list") {
                setListRoomId(id);
                return;
              }
              setRoomId(id);
              setSelection(undefined);
              if (detail?.orderId && (id === COUNTER_ROOM) !== counterPointIds.has(detail.id)) setDetail(undefined);
            }}>
              {freshBar}
              {work}
            </AmRoomTabs>
          ) : work}
        </div>
        {drawer}
      </div>
      <AmDialog open={detail !== undefined && !wide} onOpenChange={open => { if (!open) setDetail(undefined); }}
        title={detailTitle} size="lg" surface="ops" onCloseAutoFocus={restoreFocus}>
        {!wide ? detailBody : null}
      </AmDialog>
      {settlement && settlementAction && <OrderSettlementDialog intent={settlement} menuSiteId={menuSiteId}
        mutateAction={settlementAction} close={() => setSettlement(undefined)} onCloseAutoFocus={restoreFocus}
        onSuccess={result => { setSettlement(undefined); setSelection(undefined); setFeedback(result); }} />}
      {moveOrder && moveAction && <OrderMoveDialog source={moveOrder} destinations={moveDestinations} menuSiteId={menuSiteId}
        mutateAction={moveAction} close={() => setMoveOrder(undefined)} onCloseAutoFocus={restoreFocus}
        onSuccess={result => {
          setMoveOrder(undefined);
          setSelection(undefined);
          setFeedback(result);
        }} />}
      {manualOrder && manualOrderActions && (
        <ManualOrderDialog actions={manualOrderActions} points={manualPointOrder()} initialPointId={manualOrder.pointId}
          counter={{ menuSiteId, defaultMode: storeType === "counter" || !manualPoints?.size ? "here" : "table" }}
          canPayNow={permissions.canMarkManualPayment}
          cardPayment={permissions.canMarkManualPayment ? { menuSiteId, record: mutateAction } : undefined}
          close={() => setManualOrder(undefined)} onCloseAutoFocus={restoreFocus}
          onSuccess={({ orderId, label, paid, paymentError }) => {
            setManualOrder(undefined);
            setFeedback(paymentError
              ? { status: "error", orderId, message: `${label}에 주문을 넣었어요. 결제 완료는 기록하지 못했어요: ${paymentError}` }
              : { status: "success", orderId, message: `${label}에 주문을 넣었어요. 주방 ‘조리 전’에 들어갔어요.${paid ? " 결제 완료로 기록했어요." : ""}` });
          }} />
      )}
      {operation && <OrderPointOperationDialog key={operation.orderId} operation={operation} order={ordersById.get(operation.orderId)}
        pointLabel={operation.point.label} menuSiteId={menuSiteId} permissions={permissions} mutateAction={mutateAction}
        close={() => setOperation(undefined)} onSuccess={setFeedback} onCloseAutoFocus={restoreFocus} />}
    </section>
  );
}
