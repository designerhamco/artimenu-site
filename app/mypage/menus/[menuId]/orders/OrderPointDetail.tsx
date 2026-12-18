"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Check, Plus, PrinterFill, X } from "@/app/components/ui/site-icon";
import { AmImportantStar } from "@/components/renewal/AmImportantMark";
import { orderTileState } from "@/components/mypage/OrderCardSummary";
import OrderCookingFlag from "@/components/mypage/OrderCookingFlag";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import OrderStage from "@/components/mypage/OrderStage";
import { formatAmount, PAYMENT_LABELS } from "@/components/mypage/OrderReceipt";
import { getKitchenOptionLabels } from "@/lib/kitchen-order";
import { canRemoveOrderItem } from "@/lib/order-management";
import OrderItemRemoveDialog, { type OrderItemRemoval } from "./OrderItemRemoveDialog";
import { formatElapsedMinutes, formatKoreanClockTime, formatKoreanDateTime } from "@/lib/korean-date-time";
import type { OrderDashboardOrder, OrderDashboardPageData } from "@/lib/server/order-management-service";
import { initialOrderManagementActionState, type OrderManagementActionState } from "./action-state";
import OrderPointOperationDialog, { canPrintPointOrder, isPointOrderOperationAllowed, type PointOrderOperation, type PointOrderMutation } from "./OrderPointOperationDialog";
import type { OrderSettlementGroup, OrderSettlementIntent } from "@/lib/order-settlement";
import OrderSettlementDialog from "./OrderSettlementDialog";
import type { OrderAlimtalkAction } from "@/lib/order-ready-alimtalk";
import OrderAlimtalkCell from "./OrderAlimtalkCell";
import ImportantTableControl from "./ImportantTableControl";
import { isCurrentOrder } from "@/lib/order-history-query";
import { AmCheck } from "@/components/renewal/AmOpsWork";
import { AmOpsChip } from "@/components/renewal/AmOps";
import { amButtonClass } from "@/components/renewal";
import { CombinedAddOrder, CombinedHead, CombinedPayReason, CombinedSectionHead, CombinedSummary } from "./CombinedOrderParts";

type Order = OrderDashboardOrder;

function PointOrderItems({ order, onRemove }: { order: Order; onRemove?: (itemId: string, trigger: HTMLButtonElement) => void }) {
  return (
    <ul className="am-ops-ditems" aria-label={`주문내역 (${order.items.length}개)`}>
      {order.items.map(item => {
        const options = getKitchenOptionLabels(item.options);
        const trackCooking = ["cooking", "ready", "served"].includes(order.status);
        const done = order.status === "ready" || order.status === "served" || item.cookingDone === true;
        return (
          <li key={item.id}>
            <div className="am-ops-ditem-line">
              <span className="am-ops-ditem-q" aria-label={`${item.quantity}개`}>{item.quantity} ×</span>
              <span className="am-ops-ditem-n">
                {item.name}{item.priceNote ? ` (${item.priceNote})` : ""}
                {trackCooking && <span role="img" aria-label={done ? "조리 완료" : "조리 미완성"}>
                  <OrderCookingFlag done={done} />
                </span>}
                {options.product || options.price ? <small>{[options.product, options.price].filter(Boolean).join(" · ")}</small> : null}
              </span>
              <span className="am-ops-ditem-amount">
                {item.lineTotal.toLocaleString("ko-KR")}<span className="sr-only">원</span>
                {onRemove && <button type="button" className="am-ops-iconbtn" data-size="xs" aria-label={`${item.name} 부분 취소`} title="이 메뉴만 부분 취소"
                  onClick={event => onRemove(item.id, event.currentTarget)}><X aria-hidden="true" /></button>}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function OrderPointDetail({ onRelease, onAddOrderTo, pointLabel, menuSiteId, orders, permissions, onPrint, mutateAction, group, groupTableLabels, settlementAction, onGroupPaid, openOtherOrders, alimtalkAction, autoCheckAlimtalk, onAddOrder, drawer, onMove, freshIds }: {
  /** Orders that were new on this device when the table was opened: tagged 새 주문 (2026-12-13). */
  freshIds?: ReadonlySet<string>;
  /** 주문 서랍 (OpsSubC 01): the drawer draws its own big head (room · time, ★ name, state) and close button. */
  drawer?: { roomName?: string; onClose: () => void; /** 테이블 이동 under the orders (OpsSubC 01). */ onMove?: (button: HTMLButtonElement) => void };
  /** 테이블 이동 outside the drawer (the phone/tablet popup, 2026-12-14); the drawer passes its own. */
  onMove?: (button: HTMLButtonElement) => void;
  /** 결합 해제 from the combined drawer (2026-12-16, canvas OpsCounterCombine A). */
  onRelease?: (button: HTMLButtonElement) => void;
  /** 주문 추가 for a combined table: the table is picked first. */
  onAddOrderTo?: (tableId: string, button: HTMLButtonElement) => void;
  /** 주문 추가: opens 주문 받기 with this table already chosen (renewal C, OpsSubC4 13). */
  onAddOrder?: (button: HTMLButtonElement) => void;
  group?: OrderSettlementGroup;
  groupTableLabels?: string[];
  settlementAction?: PointOrderMutation;
  onGroupPaid?: (result: OrderManagementActionState) => void;
  openOtherOrders?: () => void;
  alimtalkAction?: OrderAlimtalkAction;
  autoCheckAlimtalk: boolean;
  pointLabel: string;
  menuSiteId: string;
  orders: Order[];
  permissions: OrderDashboardPageData["permissions"];
  onPrint: (orders: Order[]) => void;
  mutateAction: PointOrderMutation;
}) {
  const [groupPayment, setGroupPayment] = useState<OrderSettlementIntent>();
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string> | null>(null);
  const [operation, setOperation] = useState<PointOrderOperation | null>(null);
  const [removal, setRemoval] = useState<OrderItemRemoval | null>(null);
  const [completedOperation, setCompletedOperation] = useState<OrderManagementActionState>();
  const [now, setNow] = useState<number | null>(null);
  const operationTrigger = useRef<HTMLButtonElement | null>(null);
  const header = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setNow(Date.now()));
    const tick = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearInterval(tick);
    };
  }, []);

  const [pickupFeedback, submit, pending] = useActionState(async (previous: OrderManagementActionState, form: FormData): Promise<OrderManagementActionState> => {
    try {
      setCompletedOperation(undefined);
      return await mutateAction(previous, form);
    } catch {
      return { status: "error", orderId: String(form.get("orderId") ?? ""), message: "주문 처리를 저장하지 못했어요. 연결을 확인하고 다시 시도해 주세요." };
    }
  }, initialOrderManagementActionState);

  const feedback = completedOperation ?? pickupFeedback;
  const ordered = [...orders].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.orderNumber - a.orderNumber);
  // Head state and time follow the same order as the floor card (2026-12-13): the oldest still cooking, else the oldest unpaid.
  const oldestFirst = [...ordered].reverse();
  const lead = oldestFirst.find(order => order.status !== "served" && order.status !== "cancelled")
    ?? oldestFirst.find(order => order.paymentStatus === "unpaid" && order.status !== "cancelled") ?? ordered[0];
  const selected = ordered.filter(order => selectedIds === null || selectedIds.has(order.id));
  const allSelected = ordered.length > 0 && selected.length === ordered.length;
  const selectedOrder = selected.length === 1 ? selected[0] : undefined;
  const activeOrder = operation ? ordered.find(order => order.id === operation.orderId) : undefined;
  // 결제할 금액 (2026-12-13): only what is still to be collected; orders already paid are left out.
  const total = (group ? ordered : selected).filter(order => order.paymentStatus === "unpaid" && order.status !== "cancelled").reduce((amount, order) => amount + order.totalAmount, 0);
  const groupedOrders = group?.tableIds.map((id, index) => ({
    id, label: groupTableLabels?.[index] ?? "테이블", orders: ordered.filter(order => order.tableId === id),
  })) ?? [{ id: "ungrouped", label: pointLabel, orders: ordered }];
  const canPayGroup = Boolean(group && settlementAction && permissions.canMarkManualPayment
    && ordered.length && ordered.every(order => order.status === "served" && order.paymentStatus === "unpaid"));

  const leadState = lead ? orderTileState(lead.status, lead.paymentStatus === "unpaid", lead.acceptStage) : null;
  const leadElapsed = lead && (lead.status !== "served" || lead.paymentStatus === "unpaid") && lead.status !== "cancelled" ? formatElapsedMinutes(lead.createdAt, now) : null;
  const canCancel = isPointOrderOperationAllowed(selectedOrder, permissions, "cancel");
  const canRefund = isPointOrderOperationAllowed(selectedOrder, permissions, "refund");
  // 한 번에 결제 (2026-12-13): every picked order must be served and unpaid.
  // 한 번에 결제: pays the picked orders that can be paid now (served and unpaid); the rest are left as they are.
  const payable = selected.filter(order => isPointOrderOperationAllowed(order, permissions, "payment"));
  const canPay = payable.length > 0;
  const selectedUnpaid = selected.filter(order => order.paymentStatus === "unpaid" && order.status !== "cancelled");
  const payReason = canPay ? undefined
    : !selectedUnpaid.length ? "고른 주문은 모두 결제가 끝났어요."
      : "아직 서빙이 끝나지 않았어요. 서빙 완료한 뒤에 결제할 수 있어요.";
  const payLabel = canPay && (payable.length < selected.length || payable.length > 1) ? `${payable.length}건 결제하기` : "결제하기";

  function selectOrder(id: string, checked: boolean) {
    setSelectedIds(previous => {
      const next = new Set(previous ?? ordered.map(order => order.id));
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  return (
    <>
      <ActionFeedbackToast message={feedback.status === "success" ? feedback.message : undefined} eventKey={feedback} />
      <div className="am-ops-detail">
        {group ? (
          <CombinedHead sections={groupedOrders} ordered={ordered} roomName={drawer?.roomName} onClose={drawer?.onClose} headRef={header} />
        ) : drawer ? (
          <div className="am-ops-dr-h">
            <div className="am-ops-dr-k">
              <span>{[drawer.roomName, lead && !group ? `첫 주문 ${formatKoreanClockTime(ordered.reduce((first, order) => order.createdAt < first ? order.createdAt : first, lead.createdAt))?.slice(0, 5)}` : group ? `테이블 ${groupedOrders.length}곳 · 주문 ${ordered.length}건` : null].filter(Boolean).join(" · ")}</span>
              <button type="button" className="am-ops-iconbtn" aria-label={`${pointLabel} 주문 서랍 닫기`} onClick={drawer.onClose}><X aria-hidden="true" /></button>
            </div>
            <h3 ref={header} tabIndex={-1}>
              {!group ? <AmImportantStar mark={ordered.find(order => order.important)?.important} /> : null}{group ? "결합 주문" : pointLabel}
              {leadState && !group ? <small>{leadState.label}{leadElapsed ? ` · ${leadElapsed} 지남` : ""}</small> : null}
            </h3>
            {!group && ordered.length > 0 && !ordered[0].serviceMode && <ImportantTableControl key={ordered[0].tableId} menuSiteId={menuSiteId} tableId={ordered[0].tableId}
          mark={ordered.find(order => order.important)?.important ?? null} canManage={permissions.canManage}
          hasOpenOrders={ordered.some(order => isCurrentOrder({ status: order.status, paymentStatus: order.paymentStatus }))} />}
          </div>
        ) : (
          <div className="am-ops-detail-head">
            <h3 ref={header} tabIndex={-1} className="sr-only">{group ? "결합 주문 내역" : `${pointLabel} 주문 내역`}</h3>
            <p>{lead && !group ? <>주문번호 #{lead.orderNumber} <OrderStage status={lead.status} accept={lead.acceptStage} /></> : `주문 총 ${ordered.length}건`}</p>
            {ordered.length > 1 && (
              <AmCheck disabled={pending} checked={allSelected} indeterminate={selected.length > 0}
                onChange={() => setSelectedIds(allSelected ? new Set() : null)}>전체 선택</AmCheck>
            )}
          </div>
        )}
        {!drawer ? <>
        {!group && ordered.length > 0 && !ordered[0].serviceMode && <ImportantTableControl key={ordered[0].tableId} menuSiteId={menuSiteId} tableId={ordered[0].tableId}
          mark={ordered.find(order => order.important)?.important ?? null} canManage={permissions.canManage}
          hasOpenOrders={ordered.some(order => isCurrentOrder({ status: order.status, paymentStatus: order.paymentStatus }))} />}
        </> : null}
        {openOtherOrders && !group && <div className="am-ops-actions"><button type="button" className="am-ops-link" onClick={openOtherOrders}>이 테이블의 추가 주문 보기</button></div>}
        {!ordered.length ? (
          <>
            {feedback.status === "error" && feedback.message && <p role="alert" className="am-ops-alert">{feedback.message}</p>}
            {/* An empty table says so and offers 직접 주문 받기 for it (2026-12-14 카운터 검토). */}
            <div className="am-ops-empty am-ops-dempty">
              <p>지금 이 테이블에 주문이 없어요</p>
              {onAddOrder ? <button type="button" className={amButtonClass({ variant: "primary" })} disabled={pending} onClick={event => onAddOrder(event.currentTarget)}><Plus aria-hidden="true" />이 테이블에 직접 주문 받기</button> : null}
            </div>
          </>
        ) : (
          <div className="am-ops-detail-orders" role="region" aria-label="주문 목록" data-combined={group ? "" : undefined}>
            {group ? <CombinedSummary sections={groupedOrders} jump={id => document.getElementById(`am-cg-${id}`)?.scrollIntoView({ block: "start", behavior: "smooth" })} /> : null}
            {groupedOrders.map(section => (
              <section key={section.id} id={group ? `am-cg-${section.id}` : undefined} className="am-ops-detail-group">
                {group && <CombinedSectionHead section={section} />}
                {section.orders.map(order => (
                  <article key={order.id} className="am-ops-dorder" aria-label={`주문 #${order.orderNumber}`}>
                    <div className="am-ops-dorder-head">
                      <h3>#{order.orderNumber}</h3>
                      {freshIds?.has(order.id) ? <span className="am-ops-freshtag">새 주문</span> : null}
                      <time dateTime={order.createdAt} title={formatKoreanDateTime(order.createdAt)}>{formatKoreanClockTime(order.createdAt)?.slice(0, 5)}</time>
                      <OrderStage status={order.status} accept={order.acceptStage} />
                      {!group || order.paymentStatus !== "unpaid" ? <AmOpsChip>{PAYMENT_LABELS[order.paymentStatus] ?? order.paymentStatus}</AmOpsChip> : null}
                      <div className="am-ops-actions">
                        {(order.status === "ready" || order.status === "served") && (
                          <OrderAlimtalkCell orderId={order.id} orderNumber={order.orderNumber} orderStatus={order.status}
                            details={order.alimtalk} action={alimtalkAction} inOrderDetail autoCheck={autoCheckAlimtalk} />
                        )}
                        <button type="button" className="am-ops-iconbtn"
                          disabled={!canPrintPointOrder(order) || pending} aria-label={`주문 #${order.orderNumber} 청구서 인쇄`}
                          title={canPrintPointOrder(order) ? "청구서 인쇄" : "접수한 뒤 인쇄할 수 있어요."} onClick={() => onPrint([order])}><PrinterFill aria-hidden="true" /></button>
                        {ordered.length > 1 && !group && <AmCheck label={`주문 #${order.orderNumber} 선택`} disabled={pending}
                          checked={selectedIds === null || selectedIds.has(order.id)}
                          onChange={checked => selectOrder(order.id, checked)} />}
                      </div>
                    </div>
                    <PointOrderItems order={order} onRemove={permissions.canCancelUnpaid && !pending && canRemoveOrderItem(order)
                      ? (itemId, trigger) => { operationTrigger.current = trigger; setRemoval({ orderId: order.id, itemId }); } : undefined} />
                    {order.cancellationReason && <p className="am-ops-note">취소 사유 · {order.cancellationReason}</p>}
                    {ordered.length > 1 && !group ? <div className="am-ops-dtotal"><span>합계</span><b>{formatAmount(order.totalAmount)}</b></div> : null}
                    {permissions.canManage && order.acceptStage === "waiting" && (
                      <form action={submit} className="am-ops-acc">
                        <input type="hidden" name="menuSiteId" value={menuSiteId} />
                        <input type="hidden" name="orderId" value={order.id} />
                        <input type="hidden" name="nextStatus" value="accepted" />
                        <div className="am-ops-acc-row">
                          {(() => {
                            // 접수 전에도 휴대폰으로 결제한 주문은 '환불 후 취소' (토스 전액 취소).
                            const kind = isPointOrderOperationAllowed(order, permissions, "cancel") ? "cancel"
                              : order.paymentStatus === "paid" && isPointOrderOperationAllowed(order, permissions, "refund") ? "refund" : null;
                            return kind ? <button type="button" className={amButtonClass()} disabled={pending} data-danger
                              onClick={event => { operationTrigger.current = event.currentTarget; setOperation({ kind, orderId: order.id }); }}>{kind === "refund" ? "환불 후 취소" : "주문 취소"}</button> : null;
                          })()}
                          <button type="submit" name="intent" value="transition" className={`${amButtonClass()} am-ops-btn-accent`} disabled={pending}>
                            <Check aria-hidden="true" />접수하기
                          </button>
                        </div>
                        <p>접수하면 주방 ‘조리 전’에 들어가요. 품절이면 취소하면서 사유를 골라요.</p>
                      </form>
                    )}
                    {permissions.canManage && order.nextStatus === "served" && (
                      <form action={submit} className="am-ops-acc">
                        <input type="hidden" name="menuSiteId" value={menuSiteId} />
                        <input type="hidden" name="orderId" value={order.id} />
                        <input type="hidden" name="nextStatus" value="served" />
                        <button type="submit" name="intent" value="transition" className={amButtonClass({ variant: "primary" })} disabled={pending}>
                          픽업·서빙 완료
                        </button>
                      </form>
                    )}
                  </article>
                ))}
              </section>
            ))}
          </div>
        )}
      </div>
      {ordered.length > 0 && group && (
        <div className="am-cg-f">
          <div className="am-cg-amt" aria-live="polite">
            <span>결합 결제할 금액 · {groupedOrders.length}곳 · {ordered.filter(order => order.status !== "cancelled").length}건</span>
            <b>{formatAmount(total)}</b>
          </div>
          {permissions.canMarkManualPayment ? <CombinedPayReason sections={groupedOrders} ordered={ordered} ready={canPayGroup} /> : null}
          {feedback.status === "error" && feedback.message && !operation && <p role="alert" className="am-ops-alert">{feedback.message}</p>}
          {permissions.canMarkManualPayment && <button type="button" className={`${amButtonClass({ variant: "primary" })} am-cg-pay`} disabled={pending || !canPayGroup}
            onClick={event => {
              if (!canPayGroup) return;
              operationTrigger.current = event.currentTarget;
              setGroupPayment({ action: "pay", groupId: group.id, tableIds: group.tableIds,
                tableLabels: groupedOrders.map(section => section.label), orderIds: ordered.map(order => order.id), total });
            }}>결합 결제하기</button>}
          <div className="am-cg-links">
            <button type="button" className="am-cg-link" disabled={pending || !ordered.some(canPrintPointOrder)}
              onClick={() => onPrint(ordered.filter(canPrintPointOrder))}>청구서</button>
            {onAddOrderTo ? <CombinedAddOrder sections={groupedOrders} disabled={pending} onAdd={onAddOrderTo} /> : null}
            {openOtherOrders ? <button type="button" className="am-cg-link" onClick={openOtherOrders}>이 테이블의 추가 주문</button> : null}
            {onRelease ? <button type="button" className="am-cg-link" data-danger="" disabled={pending} onClick={event => onRelease(event.currentTarget)}>결합 해제</button> : null}
          </div>
        </div>
      )}
      {ordered.length > 0 && !group && (
        <div className="am-ops-dfoot">
          <div className="am-ops-dtotal" aria-live="polite">
            <span>결제할 금액{selectedUnpaid.length > 0 ? <span className="am-ops-muted"> · 미결제 {selectedUnpaid.length}건</span> : null}</span>
            <b>{formatAmount(total)}</b>
          </div>
          {feedback.status === "error" && feedback.message && !operation && <p role="alert" className="am-ops-alert">{feedback.message}</p>}
          <div className="am-ops-dfoot-row">
            <button type="button" className={amButtonClass()} disabled={pending || !selected.some(canPrintPointOrder)}
              title={selected.some(canPrintPointOrder) ? undefined : "접수한 주문만 인쇄할 수 있어요"} onClick={() => onPrint(selected.filter(canPrintPointOrder))}><PrinterFill aria-hidden="true" /> 청구서</button>
            {onAddOrder ? <button type="button" className={amButtonClass()} disabled={pending} onClick={event => onAddOrder(event.currentTarget)}><Plus aria-hidden="true" />주문 추가</button> : null}
            {permissions.canMarkManualPayment && ordered.some(order => order.paymentStatus === "unpaid") && (
              <button type="button" className={`${amButtonClass({ variant: "primary" })} am-ops-dfoot-main`} disabled={pending || !canPay}
                title={payReason}
                onClick={event => {
                  if (!canPay) return;
                  operationTrigger.current = event.currentTarget;
                  setOperation({ kind: "payment", orderId: payable[0].id, orderIds: payable.map(order => order.id) });
                }}>{payLabel}</button>
            )}
          </div>
          {permissions.canMarkManualPayment && payReason && ordered.some(order => order.paymentStatus === "unpaid") ? <p className="am-ops-dfoot-why">{payReason}</p> : null}
          {(drawer?.onMove ?? onMove) ? <div className="am-ops-dlinks">
          <button type="button" className="am-ops-dlink" disabled={pending} onClick={event => (drawer?.onMove ?? onMove)?.(event.currentTarget)}>테이블 이동</button>
        </div> : null}
          {permissions.canCancelUnpaid && (canCancel || canRefund) && selectedOrder?.acceptStage !== "waiting" && (
            <button type="button" className="am-ops-dfoot-cancel" disabled={pending}
              onClick={event => {
                if (!selectedOrder) return;
                operationTrigger.current = event.currentTarget;
                setOperation({ kind: canRefund ? "refund" : "cancel", orderId: selectedOrder.id });
              }}>{canRefund ? "환불 후 취소" : "주문 취소"}</button>
          )}
        </div>
      )}
      {groupPayment && settlementAction && <OrderSettlementDialog intent={groupPayment} menuSiteId={menuSiteId}
        mutateAction={settlementAction} close={() => setGroupPayment(undefined)}
        onSuccess={result => { setGroupPayment(undefined); onGroupPaid?.(result); }}
        onCloseAutoFocus={event => {
          event.preventDefault();
          if (operationTrigger.current?.isConnected && !operationTrigger.current.disabled) operationTrigger.current.focus();
          else header.current?.focus();
        }} />}
      {removal && (
        <OrderItemRemoveDialog key={`${removal.orderId}:${removal.itemId}`} removal={removal}
          order={ordered.find(order => order.id === removal.orderId)} pointLabel={pointLabel} menuSiteId={menuSiteId}
          mutateAction={mutateAction} close={() => setRemoval(null)} onSuccess={setCompletedOperation}
          onCloseAutoFocus={event => {
            event.preventDefault();
            if (operationTrigger.current?.isConnected && !operationTrigger.current.disabled) operationTrigger.current.focus();
            else header.current?.focus();
          }} />
      )}
      {operation && (
        <OrderPointOperationDialog key={operation.orderId} operation={operation} order={activeOrder}
          orders={operation.orderIds ? ordered.filter(order => operation.orderIds?.includes(order.id)) : undefined}
          pointLabel={pointLabel} menuSiteId={menuSiteId} permissions={permissions} mutateAction={mutateAction}
          close={() => setOperation(null)} onSuccess={setCompletedOperation} onCloseAutoFocus={event => {
            event.preventDefault();
            const trigger = operationTrigger.current;
            if (trigger?.isConnected && !trigger.disabled) trigger.focus();
            else header.current?.focus();
          }} />
      )}
    </>
  );
}
