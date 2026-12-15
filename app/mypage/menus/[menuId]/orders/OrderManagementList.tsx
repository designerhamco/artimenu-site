"use client";

import { AmImportantStar } from "@/components/renewal/AmImportantMark";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Link2, PrinterFill, Search, X } from "@/app/components/ui/site-icon";
import { amButtonClass } from "@/components/renewal";
import { AmCheck } from "@/components/renewal/AmOpsWork";
import OrderAlimtalkCell from "./OrderAlimtalkCell";
import type { OrderAlimtalkAction } from "@/lib/order-ready-alimtalk";
import { formatAmount, PAYMENT_LABELS } from "@/components/mypage/OrderReceipt";
import OrderStage from "@/components/mypage/OrderStage";
import { isLateOrder } from "@/components/mypage/OrderCardSummary";
import { formatElapsedMinutes, formatKoreanClockTime, formatKoreanDateTime } from "@/lib/korean-date-time";
import { shortTileElapsed } from "@/components/mypage/OrderCardSummary";
import { isCurrentOrder } from "@/lib/order-history-query";
import { getOrderListGroups, type OrderListSearchField } from "@/lib/order-management-list";
import type { OrderDashboardOrder, OrderDashboardPageData } from "@/lib/server/order-management-service";
import { canPrintPointOrder, isPointOrderOperationAllowed, type PointOrderOperation } from "./OrderPointOperationDialog";

import type { OrderSettlementIntent } from "@/lib/order-settlement";
import { SettlementButtons } from "./OrderSettlementDialog";
import type { OrderMoveSource } from "./OrderMoveDialog";

const searchLabels: Record<OrderListSearchField, string> = { number: "주문번호", menu: "메뉴명", point: "테이블·키오스크" };

type Order = OrderDashboardOrder;

/** 급한 순서 (OpsSubC 02): 접수 기다리는 주문 → 주방에서 만드는 중 → 서빙 대기 → 서빙 완료 · 미결제, then finished ones. */
const SECTIONS = [
  { id: "waiting", label: "접수 전" },
  { id: "kitchen", label: "조리 중" },
  { id: "ready", label: "서빙 대기" },
  { id: "unpaid", label: "서빙 완료 · 미결제" },
  { id: "done", label: "끝난 주문" },
] as const;

function orderSection(order: Order): (typeof SECTIONS)[number]["id"] {
  if (!isCurrentOrder(order)) return "done";
  if (order.acceptStage === "waiting") return "waiting";
  if (order.status === "ready") return "ready";
  if (order.status === "served") return "unpaid";
  return "kitchen";
}

export default function OrderManagementList({ toolsSlot, orders, roomNames, menuSiteId, permissions, now, pending, transitionAction, onPrint, openDetail, openOperation, manualPoints, openManualOrder, moveSources, openMoveOrder, settlementNumbers, settlementIntent, openSettlement, alimtalkAction }: {
  /** The room row's right end: the search·sort pills render there (one row less above the table). */
  toolsSlot?: HTMLElement | null;
  orders: Order[];
  roomNames: ReadonlyMap<string, string>;
  menuSiteId: string;
  permissions: OrderDashboardPageData["permissions"];
  now: number | null;
  alimtalkAction?: OrderAlimtalkAction;
  pending: boolean;
  transitionAction: (form: FormData) => void;
  onPrint: (orders: Order[]) => void;
  openDetail: (order: Order, trigger: HTMLButtonElement) => void;
  manualPoints?: ReadonlyMap<string, { id: string; label: string }>;
  openManualOrder: (point: { id: string; label: string }, trigger: HTMLButtonElement) => void;
  settlementNumbers: ReadonlyMap<string, number>;
  settlementIntent: (ids: ReadonlySet<string>) => OrderSettlementIntent | undefined;
  openSettlement: (intent: OrderSettlementIntent, trigger: HTMLButtonElement) => void;
  moveSources: ReadonlyMap<string, OrderMoveSource>;
  openMoveOrder: (source: OrderMoveSource, trigger: HTMLButtonElement) => void;
  openOperation: (kind: PointOrderOperation["kind"], order: Order, trigger: HTMLButtonElement) => void;
}) {
  const [searchField, setSearchField] = useState<OrderListSearchField>("number");
  const [query, setQuery] = useState("");
  const [oldestFirst, setOldestFirst] = useState(true);
  const [selection, setSelection] = useState<ReadonlySet<string>>(() => new Set());
  const visibleOrders = getOrderListGroups(orders, { query, searchField, status: "all", oldestFirst, menus: null, payments: null })
    .flatMap(group => group.orders.map(row => row.order));
  const sections = SECTIONS.map(section => ({ ...section, orders: visibleOrders.filter(order => orderSection(order) === section.id) }))
    .filter(section => section.orders.length > 0);
  const selectedVisible = visibleOrders.filter(order => selection.has(order.id));
  const selectedVisibleIds = new Set(selectedVisible.map(order => order.id));
  const selectedGroups = new Set(selectedVisible.flatMap(order =>
    order.settlementGroupId && isCurrentOrder(order) ? [order.settlementGroupId] : []));
  const selectedOrders = orders.filter(order => selectedVisibleIds.has(order.id)
    || Boolean(order.settlementGroupId && selectedGroups.has(order.settlementGroupId) && isCurrentOrder(order)));
  const selectedTableIds = new Set(selectedOrders.map(order => order.tableId));
  const [pointId, otherPoint] = selectedTableIds;
  const manualTarget = pointId && !otherPoint && !selectedOrders.some(order => order.settlementGroupId) ? manualPoints?.get(pointId) : undefined;
  const moveTarget = pointId && !otherPoint ? moveSources.get(pointId) : undefined;
  const all = visibleOrders.length > 0 && visibleOrders.length === selectedVisible.length;
  // 여러 건 한꺼번에 접수하기: only orders still waiting for the counter.
  const toAccept = permissions.canManage ? selectedOrders.filter(order => order.acceptStage === "waiting") : [];
  const cancel = selectedOrders.length === 1 && isPointOrderOperationAllowed(selectedOrders[0], permissions, "cancel") ? selectedOrders[0] : undefined;
  const refund = selectedOrders.length === 1 && isPointOrderOperationAllowed(selectedOrders[0], permissions, "refund") ? selectedOrders[0] : undefined;
  const print = selectedOrders.some(canPrintPointOrder);

  function toggle(id: string) {
    setSelection(previous => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const small = (variant?: "primary" | "danger") => amButtonClass({ variant, size: "sm" });
  const btn = (variant?: "primary" | "danger") => amButtonClass({ variant, size: "sm" });

  const listTools = (
        <div className="am-ops-listtools" role="group" aria-label="주문 검색·정렬">
          <select className="am-select" value={searchField} aria-label="검색 기준" onChange={event => {
            setSearchField(event.target.value as OrderListSearchField);
            setQuery("");
            setSelection(new Set());
          }}>
            {Object.entries(searchLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <label className="am-ops-search">
            <Search aria-hidden="true" />
            <span className="sr-only">{`${searchLabels[searchField]} 검색`}</span>
            <input type="search" className="am-input" placeholder={`${searchLabels[searchField]} 검색`}
              value={query} onChange={event => { setQuery(event.target.value); setSelection(new Set()); }} />
          </label>
          <select className="am-select" value={oldestFirst ? "oldest" : "latest"} aria-label="주문 정렬"
            onChange={event => setOldestFirst(event.target.value === "oldest")}>
            <option value="oldest">오래된 주문부터</option><option value="latest">최근 주문부터</option>
          </select>
        </div>
  );

  return (
    <div className="am-ops-olist">
      {toolsSlot ? createPortal(listTools, toolsSlot) : listTools}
      <div className="am-ops-tablewrap">
        <table className="am-ops-otable" aria-label="현재 주문 리스트" data-hall-order-list>
          <thead>
            <tr>
              <th className="am-ops-otable-check">
                <AmCheck label="표시된 주문 전체 선택" checked={all} indeterminate={selectedVisible.length > 0}
                  disabled={!visibleOrders.length || pending} onChange={() => setSelection(new Set(all ? [] : visibleOrders.map(order => order.id)))} />
              </th>
              <th>테이블</th>
              <th>주문번호</th>
              <th>주문 시각</th>
              <th>메뉴</th>
              <th>단계</th>
              <th>결제</th>
              <th data-align="end">금액</th>
              <th data-align="end">할 일</th>
            </tr>
          </thead>
          {sections.map(section => (
            <tbody key={section.id} data-section={section.id}>
              <tr className="am-ops-otable-grp"><td colSpan={9}>{section.label} <i>{section.orders.length}</i></td></tr>
              {section.orders.map(order => {
                const clock = formatKoreanClockTime(order.createdAt)?.slice(0, 5);
                const open = isCurrentOrder(order);
                const elapsed = open ? formatElapsedMinutes(order.createdAt, now) : null;
                const late = Boolean(elapsed && order.status !== "served" && isLateOrder(order.createdAt, now));
                const canPay = isPointOrderOperationAllowed(order, permissions, "payment");
                const canCancel = isPointOrderOperationAllowed(order, permissions, "cancel");
                const canRefundWaiting = !canCancel && order.paymentStatus === "paid" && isPointOrderOperationAllowed(order, permissions, "refund");
                const groupNumber = order.settlementGroupId ? settlementNumbers.get(order.settlementGroupId) : undefined;
                const room = roomNames.get(order.tableId);
                return (
                  <tr key={order.id} data-row={section.id === "done" ? "done" : undefined} data-selected={selection.has(order.id) || undefined}>
                    <td className="am-ops-otable-check">
                      <AmCheck label={`${order.tableLabel} #${order.orderNumber} 선택`} disabled={pending}
                        checked={selection.has(order.id)} onChange={() => toggle(order.id)} />
                    </td>
                    <td>
                      <span className="am-ops-otable-point">
                        <b><AmImportantStar mark={order.important} />{order.tableLabel}</b>
                        {room ? <small>{room}</small> : null}
                        {groupNumber ? <span className="am-ops-group-tag"><Link2 size={14} aria-hidden="true" /> 결합 {groupNumber}</span> : null}
                      </span>
                    </td>
                    <td data-nowrap>
                      <span className="am-ops-otable-no">
                        <button type="button" className="am-ops-link" aria-label={`주문 #${order.orderNumber} 상세`}
                          onClick={event => openDetail(order, event.currentTarget)}>#{order.orderNumber}</button>
                        {canPrintPointOrder(order) && <button type="button" className="am-ops-iconbtn" data-size="xs" aria-label={`주문 #${order.orderNumber} 청구서 인쇄`}
                          onClick={() => onPrint([order])}><PrinterFill aria-hidden="true" /></button>}
                      </span>
                    </td>
                    <td data-nowrap>
                      {clock ? <time dateTime={order.createdAt} title={formatKoreanDateTime(order.createdAt)}>{clock}</time> : "–"}
                      {elapsed && late ? <> <span className="am-ops-gt-late" title={`${elapsed} 지났어요`}>{shortTileElapsed(order.createdAt, now) ?? elapsed} 늦음</span></> : null}
                    </td>
                    <td className="am-ops-otable-menu">{order.items.map(item => `${item.quantity} × ${item.name}${item.priceNote ? ` (${item.priceNote})` : ""}`).join(" · ") || "–"}</td>
                    <td><OrderStage status={order.status} accept={order.acceptStage} /></td>
                    <td><span className="am-ops-otable-pay" data-paid={order.paymentStatus !== "unpaid" || undefined}>{PAYMENT_LABELS[order.paymentStatus] ?? order.paymentStatus}</span></td>
                    <td data-align="end" data-nowrap><b>{formatAmount(order.totalAmount)}</b></td>
                    <td data-align="end">
                      <span className="am-ops-otable-todo">
                        {(order.status === "ready" || order.status === "served") && (
                          <OrderAlimtalkCell orderId={order.id} orderNumber={order.orderNumber}
                            orderStatus={order.status} details={order.alimtalk} action={alimtalkAction} />
                        )}
                        {order.acceptStage === "waiting" && permissions.canManage ? <>
                          {canCancel || canRefundWaiting ? <button type="button" className={small()} disabled={pending}
                            onClick={event => openOperation(canRefundWaiting ? "refund" : "cancel", order, event.currentTarget)}>{canRefundWaiting ? "환불 후 취소" : "취소"}</button> : null}
                          <form action={transitionAction}>
                            <input type="hidden" name="menuSiteId" value={menuSiteId} />
                            <input type="hidden" name="orderId" value={order.id} />
                            <input type="hidden" name="nextStatus" value="accepted" />
                            <button type="submit" className={`${small()} am-ops-btn-accent`} name="intent" value="transition" disabled={pending}>접수하기</button>
                          </form>
                        </> : order.nextStatus === "served" && permissions.canManage ? (
                          <form action={transitionAction}>
                            <input type="hidden" name="menuSiteId" value={menuSiteId} />
                            <input type="hidden" name="orderId" value={order.id} />
                            <input type="hidden" name="nextStatus" value="served" />
                            <button type="submit" className={small()} name="intent" value="transition" disabled={pending}>서빙 완료</button>
                          </form>
                        ) : canPay ? (
                          <button type="button" className={small()} disabled={pending}
                            onClick={event => openOperation("payment", order, event.currentTarget)}>결제하기</button>
                        ) : ["received", "accepted", "cooking"].includes(order.status) ? <button type="button" className={small()} onClick={event => openDetail(order, event.currentTarget)}>상세</button> : null}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          ))}
          {!sections.length && <tbody><tr><td colSpan={9}><p className="am-ops-muted am-ops-tempty" role="status">조건에 맞는 주문이 없어요</p></td></tr></tbody>}
        </table>
      </div>
      {selectedOrders.length > 0 && (
        <div className="am-ops-selbar" role="toolbar" aria-label="고른 주문 처리">
          <span className="am-ops-selbar-count" role="status">{selectedOrders.length}건 선택</span>
          <button type="button" className="am-ops-selbar-link" disabled={all}
            onClick={() => setSelection(new Set(visibleOrders.map(order => order.id)))}>전체 선택</button>
          <span className="am-ops-spacer" aria-hidden="true" />
          {manualTarget ? <button type="button" className={btn()} disabled={pending}
            onClick={event => openManualOrder(manualTarget, event.currentTarget)}>직접 주문 받기</button> : null}
          <button type="button" className={`${btn()} am-ops-selbar-print`} disabled={!print || pending} onClick={() => onPrint(selectedOrders.filter(canPrintPointOrder))}><PrinterFill aria-hidden="true" />청구서 인쇄</button>
          {moveTarget ? <button type="button" className={btn()} disabled={pending}
            onClick={event => openMoveOrder(moveTarget, event.currentTarget)}>테이블 이동</button> : null}
          {cancel || refund ? <button type="button" className={btn("danger")} data-order-table-cancel disabled={pending}
            onClick={event => {
              if (refund) openOperation("refund", refund, event.currentTarget);
              else if (cancel) openOperation("cancel", cancel, event.currentTarget);
            }}>{refund ? "환불 후 취소" : "주문 취소"}</button> : null}
          <SettlementButtons disabled={pending} intent={settlementIntent(selectedTableIds)} open={openSettlement} />
          {toAccept.length > 0 && <form action={transitionAction}>
            <input type="hidden" name="menuSiteId" value={menuSiteId} />
            {toAccept.map(order => <input key={order.id} type="hidden" name="orderIds" value={order.id} />)}
            <button type="submit" className="am-btn am-btn-sm am-ops-selbar-accent" name="intent" value="accept-batch" data-order-accept-batch
              disabled={pending} aria-label={`선택한 ${toAccept.length}건 접수하기`}>{toAccept.length}건 접수하기</button>
          </form>}
          <button type="button" className="am-ops-iconbtn" aria-label="선택 해제" onClick={() => setSelection(new Set())}><X aria-hidden="true" /></button>
        </div>
      )}
    </div>
  );
}
