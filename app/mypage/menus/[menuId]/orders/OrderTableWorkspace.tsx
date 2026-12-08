"use client";

import { floorRoomGrid } from "@/lib/menu-floor-plan";
import type { OrderAlimtalkAction } from "@/lib/order-ready-alimtalk";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { FloorPlanCanvas, FloorPlanObject } from "@/app/components/ui/floor-plan-canvas";
import { FloorPlanViewport } from "@/app/components/ui/floor-plan-viewport";
import { FilterFill, Grid2X2, Link2, List, Plus, PrinterFill } from "@/app/components/ui/site-icon";
import { amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { AmOpsCard } from "@/components/renewal/AmOps";
import { AmCheck, AmOpsBar, AmOpsSidePanel, AmOpsSpacer, AmOpsStageFilter, AmRoomTabs, AmViewSwitch, useAmMinWidth } from "@/components/renewal/AmOpsWork";
import HelpTooltip from "@/components/ui/HelpTooltip";
import { Switch } from "@/app/components/ui/switch";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import OrderCardSummary, { DEFAULT_ORDER_CARD_FIELDS, ORDER_CARD_FIELDS, type OrderCardField } from "@/components/mypage/OrderCardSummary";
import { FLOOR_ORDER_DENSITY, floorMemberships, readableFloorDocument, type FloorOrderDensity } from "@/lib/menu-floor-plan";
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

const COMPACT_CARD_FIELDS: ReadonlySet<OrderCardField> = new Set<OrderCardField>(["elapsed", "status"]);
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

export default function OrderTableWorkspace({ menuSiteId, floorPlan, records, orders, permissions, receptionControl, refreshControl, mutateAction, transitionAction, pending, onPrint, manualOrderActions, moveAction, settlementGroups, settlementAction, alimtalkAction }: {
  menuSiteId: string;
  floorPlan: OperationsFloorPlan;
  records: OperationHistoryRecord[];
  orders: Order[];
  permissions: OrderDashboardPageData["permissions"];
  receptionControl?: ReactNode;
  refreshControl: ReactNode;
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
  const [view, setView] = useState("map");
  const [stage, setStage] = useState<Stage>("all");
  const [roomId, setRoomId] = useState("");
  const [listRoomId, setListRoomId] = useState("all");
  const [selection, setSelection] = useState<TableSelection>();
  const [fields, setFields] = useState<ReadonlySet<OrderCardField>>(() => new Set(DEFAULT_ORDER_CARD_FIELDS));
  // 자세히 / 간단히 (renewal C step 3-3): how much each floor cell shows; remembered in this browser.
  const [density, setDensity] = useFloorDensity();
  const cardFields = density === "compact" ? COMPACT_CARD_FIELDS : fields;
  const [now, setNow] = useState<number | null>(null);
  const [detail, setDetail] = useState<Point & { orderId?: string; groupId?: string }>();
  const [feedback, setFeedback] = useState<OrderManagementActionState>();
  const [settlement, setSettlement] = useState<OrderSettlementIntent>();
  const [moveOrder, setMoveOrder] = useState<OrderMoveSource>();
  const [manualOrder, setManualOrder] = useState<{ pointId?: string }>();
  const [operation, setOperation] = useState<(PointOrderOperation & { point: Point })>();
  const trigger = useRef<HTMLButtonElement>(null);
  const viewSwitch = useRef<HTMLSpanElement>(null);
  const wide = useAmMinWidth(1280);
  const panelId = useId();
  const receptionHelp = useId();
  const trackingElapsed = view === "list" || fields.has("elapsed");

  useEffect(() => {
    if (!trackingElapsed) return;
    const frame = window.requestAnimationFrame(() => setNow(Date.now()));
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearInterval(timer);
    };
  }, [trackingElapsed]);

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
  const groups = groupOperationHistory(records.filter(record => record.attention));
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
  const unplaced = [...groups].filter(([id]) => !placed.has(id));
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
  const canPrintSelection = selectedOrders.length > 0 && selectedOrders.every(canPrintPointOrder);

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
    setDetail({ ...point, orderId, groupId });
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

  const stageCount = (value: Stage) => activeOrders.filter(order => orderMatchesStage(order, value)).length;
  // 여러 건 한꺼번에 접수하기: with 접수 전 chosen, every waiting order of the room in view is accepted at once.
  const waitingInView = permissions.canManage && stage === "before" ? roomOrders.filter(order => isCurrentOrder(order) && order.acceptStage === "waiting") : [];
  const roomCounts = new Map<string, number>();
  for (const placement of placements) {
    if (placement.roomId && pointsById.get(placement.pointId)?.status === "active") roomCounts.set(placement.roomId, (roomCounts.get(placement.roomId) ?? 0) + 1);
  }
  const btn = (variant?: "primary" | "danger" | "danger-fill") => amButtonClass({ variant, size: "sm" });

  const detailTitle = detail ? (detail.groupId ? "결합 주문 내역" : `${detail.label} 주문 내역`) : "";
  const detailBody = detail && <OrderPointDetail key={detail.groupId ?? detail.id} pointLabel={detail.label} menuSiteId={menuSiteId}
    group={detailGroup}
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
    alimtalkAction={alimtalkAction} autoCheckAlimtalk={view !== "list"} />;

  const tools = (
    <AmOpsBar label="주문 보기 도구">
      <AmOpsStageFilter label="주문 단계로 보기" value={stage} onChange={value => { setStage(value as Stage); setSelection(undefined); }} items={[
        { value: "all", label: "전체", count: activeOrders.length },
        { value: "before", label: "접수 전", count: stageCount("before"), tone: "accent" },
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
      <AmOpsSpacer />
      {manualPoints?.size ? <button type="button" className={btn("primary")} data-pos-open disabled={pending}
        onClick={event => openManualOrder(manualTarget, event.currentTarget)}><Plus aria-hidden="true" />주문 받기</button> : null}
      {receptionControl}
      {!alimtalkAction && !orders.some(order => order.alimtalk) && <span className="am-ops-actions">
        <label className="am-ops-check" data-disabled>
          알림톡 <Switch size="sm" disabled checked={false} aria-label="알림톡" aria-describedby={receptionHelp} />
        </label>
        <span id={receptionHelp} className="sr-only">알림톡 연동 준비 중</span>
        <HelpTooltip label="알림톡 도움말" side="bottom" align="end" hover><p>알림톡은 연동 준비 중입니다.</p></HelpTooltip>
      </span>}
      {refreshControl}
      <span ref={viewSwitch}>
        <AmViewSwitch label="주문 보기 방식" value={view === "list" ? "list" : "map"} onChange={setView}
          items={[{ value: "map", label: "배치도", icon: <Grid2X2 aria-hidden="true" /> }, { value: "list", label: "리스트", icon: <List aria-hidden="true" /> }]} />
      </span>
    </AmOpsBar>
  );

  const mapTools = (
    <div className="am-ops-card-head">
      <div className="am-ops-actions" role="group" aria-label="보기필터" data-disabled={density === "compact" || undefined}>
        <span className="am-ops-actions-label" aria-hidden="true"><FilterFill /> 보기필터</span>
        {ORDER_CARD_FIELDS.map(({ id, label }) => (
          <AmCheck key={id} checked={cardFields.has(id)} disabled={density === "compact"} onChange={checked => setFields(previous => {
            const next = new Set(previous);
            if (checked) next.add(id);
            else next.delete(id);
            return next;
          })}>{label}</AmCheck>
        ))}
      </div>
      <div className="am-ops-actions am-ops-card-tools">
        {room && floorRoomGrid(room) ? <AmViewSwitch label="배치도 칸 정보량" value={density} onChange={setDensity}
          items={[{ value: "detail", label: "자세히" }, { value: "compact", label: "간단히" }]} /> : null}
        {selectedPointIds.size > 0 && <span className="am-ops-selected" role="status">{selectedPointIds.size}곳 선택</span>}
        <button type="button" className={btn()} disabled={!availableIds.length || allChecked}
          onClick={() => setSelection({ kind: "checked", ids: new Set(availableIds) })}>전체선택</button>
        <button type="button" className={btn()} disabled={!selectedPointIds.size}
          onClick={() => setSelection(undefined)}>선택해제</button>
      </div>
    </div>
  );

  const shell = (
    <section className="am-ops-card" data-order-table-workspace aria-label="주문 관리 작업 영역">
      {view === "map" ? mapTools : null}
      <div id={panelId}>
        {view === "list" ? (
          <OrderManagementList key={activeListRoom} orders={listOrders} roomNames={listRoomNames} menuSiteId={menuSiteId}
            permissions={permissions} now={now} pending={pending} alimtalkAction={alimtalkAction} transitionAction={transitionAction}
            onPrint={onPrint} manualPoints={manualPoints} openManualOrder={openManualOrder}
            moveSources={moveSources} openMoveOrder={openMoveOrder}
            settlementNumbers={settlementNumbers} settlementIntent={settlementIntent} openSettlement={openSettlement}
            openDetail={(order, button) => openDetail({ id: order.tableId, label: order.tableLabel }, button, order.id)}
            openOperation={(kind, order, button) => openOperation(kind, order, { id: order.tableId, label: order.tableLabel }, button)} />
        ) : !floorPlan.available || !room ? (
          <p role="status" className="am-ops-floor-empty">{floorPlan.available ? "저장된 룸 배치도가 없습니다." : floorPlan.unavailableMessage}</p>
        ) : (
          <div className="am-ops-floor site-floor-workspace-canvas" data-order-density={density}>
            <FloorPlanViewport key={room.id} name={room.name} fit={Boolean(floorRoomGrid(room))}>
              <FloorPlanCanvas name={room.name} grid={floorRoomGrid(room)} cell={FLOOR_ORDER_DENSITY[density]}
                data-mobile-cards="true"
                onClick={event => {
                  if (event.target === event.currentTarget) {
                    setSelection(previous => previous?.kind === "single" ? undefined : previous);
                  }
                }}>
                {roomPoints.map(({ placement, point }) => {
                  const pointRecords = groups.get(point.id) ?? [];
                  const representative = representativeOperationOrder(pointRecords);
                  const current = pointRecords.flatMap(record => {
                    const order = ordersById.get(record.id);
                    return order ? [order] : [];
                  });
                  const group = settlementByTable.get(point.id);
                  const groupNumber = group && settlementNumbers.get(group.id);
                  const combined = group ? activeOrders.filter(order => order.settlementGroupId === group.id) : [];
                  const printable = (group ? combined : current).filter(canPrintPointOrder);
                  const canPayCombined = group && settlementAction && permissions.canMarkManualPayment && combined.length > 0
                    && combined.every(order => order.status === "served" && order.paymentStatus === "unpaid");
                  const due = current.filter(order => order.paymentStatus === "unpaid");
                  const payable = due.length === 1 && current.every(order => order.status === "served")
                    && isPointOrderOperationAllowed(due[0], permissions, "payment") ? due[0] : undefined;
                  const showPayment = !group && current.length > 0 && current.every(order => order.status === "served") && due.length > 0;
                  const showRefund = current.length > 0 && current.every(order => order.status === "served" && ["paid", "manual_paid"].includes(order.paymentStatus));
                  const disabled = point.status !== "active";
                  const selected = selection?.kind === "single" && selectedPointIds.has(point.id);
                  const checked = selection?.kind === "checked" && selectedPointIds.has(point.id);
                  const label = disabled ? `${point.label} · 비활성` : point.label;
                  const dim = stage !== "all" && !current.some(order => orderMatchesStage(order, stage));
                  return (
                    <FloorPlanObject key={point.id} rect={placement} label={point.label} disabled={disabled}
                      selected={selected} data-checked={checked || undefined} data-order-settlement={groupNumber || undefined}
                      data-order-table-card data-order-empty={!representative && !group ? true : undefined} data-order-dim={dim || undefined} data-order-new={representative ? (ordersById.get(representative.id)?.acceptStage ? ordersById.get(representative.id)?.acceptStage === "waiting" : representative.orderStatus === "received") || undefined : undefined} pointKind={point.kind ?? "table"}>
                      <button type="button" className="site-order-table-card-select" disabled={disabled}
                        aria-label={`${point.label} 개별 선택`} aria-pressed={selected} onClick={() => selectSingle(point.id)} />
                      <div className="site-order-table-card-choice">
                        <AmCheck label={`${point.label} 선택`} checked={checked} disabled={disabled}
                          onChange={value => checkPoint(point.id, value)} />
                        {groupNumber && <span className="am-ops-group-tag"><Link2 size={14} aria-hidden="true" /> 결합 {groupNumber}</span>}
                      </div>
                      {representative ? (
                        <>
                          <div className="site-floor-object-summary">
                            <OrderCardSummary pointLabel={label} important={current.find(order => order.important)?.important} order={representative} records={pointRecords} fields={cardFields} now={now} accept={ordersById.get(representative.id)?.acceptStage} />
                          </div>
                          <div className="am-ops-actions site-order-table-card-actions">
                            {printable.length > 0 && (
                              <button type="button" className="am-ops-iconbtn" aria-label={`${point.label} 청구서 인쇄`}
                                title="청구서 인쇄" onClick={() => onPrint(printable)}><PrinterFill aria-hidden="true" /></button>
                            )}
                            {canPayCombined && (
                              <button type="button" className={btn("primary")} disabled={pending}
                                onClick={event => openSettlement({ action: "pay", groupId: group.id, tableIds: group.tableIds,
                                  tableLabels: group.tableIds.map(tableLabel), orderIds: combined.map(order => order.id),
                                  total: combined.reduce((sum, order) => sum + order.totalAmount, 0) }, event.currentTarget)}>결제하기</button>
                            )}
                            {showPayment && (
                              <button type="button" className={btn("primary")} disabled={!payable}
                                title={!payable ? "상세 화면에서 결제할 주문을 선택해 주세요." : undefined}
                                onClick={event => { if (payable) openOperation("payment", payable, point, event.currentTarget); }}>결제하기</button>
                            )}
                            {showRefund && <button type="button" className={btn()} disabled title="환불취소 연동 준비 중">환불취소</button>}
                            <button type="button" className={btn()} onClick={event => openDetail(point, event.currentTarget)}>상세·처리</button>
                          </div>
                        </>
                      ) : <>
                        <strong className="am-ops-ocard-head site-order-table-card-empty"><b>{label}</b>{!group && !disabled ? <span className="am-ops-ocard-empty">비어 있음</span> : null}</strong>
                        {group && <div className="am-ops-actions site-order-table-card-actions">
                          <button type="button" className={btn()} onClick={event => openDetail(point, event.currentTarget)}>상세·처리</button>
                        </div>}
                      </>}
                    </FloorPlanObject>
                  );
                })}
              </FloorPlanCanvas>
            </FloorPlanViewport>
          </div>
        )}
      </div>
      {view === "map" && (
        <div className="am-ops-footbar">
          <button type="button" className={btn()} disabled={!manualTarget || pending}
            onClick={event => { if (manualTarget) openManualOrder(manualTarget, event.currentTarget); }}>
            주문 받기
          </button>
          <button type="button" className={btn()} disabled={!canPrintSelection}
            title={!canPrintSelection ? "조리가 시작된 주문만 인쇄할 수 있습니다." : undefined}
            onClick={() => onPrint(selectedOrders)}><PrinterFill aria-hidden="true" /> 청구서 인쇄</button>
          <button type="button" className={btn()} disabled={!moveTarget || pending}
            onClick={event => { if (moveTarget) openMoveOrder(moveTarget, event.currentTarget); }}>주문(테이블) 이동</button>
          <button type="button" className={btn("danger")} disabled={!cancelOrder} data-order-table-cancel
            title={!cancelOrder ? "조리전 미결제 주문이나 결제 완료한 주문 한 건을 선택해 주세요." : undefined}
            onClick={event => {
              if (!cancelOrder) return;
              const point = pointsById.get(cancelOrder.tableId);
              if (point) openOperation(refundOrder ? "refund" : "cancel", cancelOrder, point, event.currentTarget);
            }}>{refundOrder ? "환불 후 취소" : "주문 취소"}</button>
          <SettlementButtons disabled={pending} intent={settlementIntent(selectedPointIds)} open={openSettlement} />
        </div>
      )}
    </section>
  );

  const work = (
    <div className="am-ops-work" data-panel={Boolean(detail && wide)}>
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
      {detail && wide ? <AmOpsSidePanel title={detailTitle} onClose={() => setDetail(undefined)}>{detailBody}</AmOpsSidePanel> : null}
    </div>
  );

  return (
    <section className="am-ops-page" aria-label="주문 테이블·리스트 보기">
      <ActionFeedbackToast message={feedback?.message} tone="success" eventKey={feedback} />
      {tools}
      {room && floorPlan.available ? (
        <AmRoomTabs label="주문 내역 룸" rooms={floor.rooms.map(item => ({ ...item, count: roomCounts.get(item.id) ?? 0 }))} includeAll={view === "list"} value={view === "list" ? activeListRoom : room.id} onValueChange={id => {
          if (view === "list") {
            setListRoomId(id);
            return;
          }
          setRoomId(id);
          setSelection(undefined);
        }}>
          {work}
        </AmRoomTabs>
      ) : work}
      <AmDialog open={detail !== undefined && !wide} onOpenChange={open => { if (!open) setDetail(undefined); }}
        title={detailTitle} size="lg" onCloseAutoFocus={restoreFocus}>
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
        <ManualOrderDialog actions={manualOrderActions} points={[...(manualPoints?.values() ?? [])]} initialPointId={manualOrder.pointId}
          canPayNow={permissions.canMarkManualPayment}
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
