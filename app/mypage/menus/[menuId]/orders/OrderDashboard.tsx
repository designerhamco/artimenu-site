"use client";
import Link from "next/link";
import type { OrderAlimtalkAction } from "@/lib/order-ready-alimtalk";
import OrderAlimtalkCell from "./OrderAlimtalkCell";
import type { OrderSettlementGroup } from "@/lib/order-settlement";
import type { ManualOrderActions } from "@/lib/manual-order";
import OrderTableWorkspace from "./OrderTableWorkspace";
import OrderHistoryFilters from "@/components/mypage/OrderHistoryFilters";
import {orderHistoryHref,isCurrentOrder} from "@/lib/order-history-query";
import { canRefundPaidOrder } from "@/lib/order-management";
import { useActionState, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { CardRefundCancelFields, CardRefundCancelNotices, cardRefundButtonLabel, useCardRefundCancel } from "@/components/mypage/CardRefundCancel";
import { useRouter } from "next/navigation";
import { PrinterFill } from "@/app/components/ui/site-icon";
import { amButtonClass, AmField, AmNotice, AmSelect, AmTextarea } from "@/components/renewal";
import { orderMatchesStage, type OrderStageFilter } from "@/lib/order-management-list";
import { AmOpsCard, AmOpsChip } from "@/components/renewal/AmOps";
import OrderStage from "@/components/mypage/OrderStage";
import OperationsHistoryTable from "@/components/mypage/OperationsHistoryTable";
import OrderHistoryTable from "@/components/mypage/OrderHistoryTable";
import { AmOpsStageFilter } from "@/components/renewal/AmOpsWork";
import OperationalArrivalAlert from "@/components/mypage/OperationalArrivalAlert";
import OrderAcceptReminder from "@/components/mypage/OrderAcceptReminder";
import OperationsHistoryViews from "@/components/mypage/OperationsHistoryViews";
import { useLiveOrderStatuses } from "@/components/mypage/useLiveOrderStatuses";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import { STATUS_LABELS, PAYMENT_LABELS, formatAmount } from "@/components/mypage/OrderReceipt";
import ReceiptPrintSheet from "@/components/mypage/ReceiptPrintSheet";
import { useReceiptPrint } from "@/components/mypage/useReceiptPrint";
import { shouldRefreshArrivalDashboard } from "@/lib/dashboard-arrival-alerts";
import { formatKoreanDateTime, formatKoreanShortDateTime } from "@/lib/korean-date-time";

/** 주문 상세의 한 단계 버튼: the button names the step it takes (2026-12-14), not "상태 변경". */
const NEXT_STEP_BUTTONS: Record<string, string> = { accepted: "접수하기", cooking: "조리 시작", ready: "조리 완료", served: "서빙 완료" };
import type { OperationsFloorPlan } from "@/lib/operations-history";
import type { OrderDashboardPageData } from "@/lib/server/order-management-service";
import type { OperationRecordSources, OperationArrivalGroup } from "@/lib/all-menu-operations";
import { initialOrderManagementActionState } from "./action-state";
import { mutateOrderAction } from "./actions";
type Order = OrderDashboardPageData["orders"][number];
function OrderItems({ order }: { order: Order }) {
  return (
    <ul className="am-ops-oitems">
      {order.items.map((item) => (
        <li key={item.id}>
          <b>{item.name} × {item.quantity}</b>
          {item.options.map((option, index) => (
            <span key={index}>
              {option.groupName}: {option.valueName}
              {option.priceDelta !== 0
                ? ` (${option.priceDelta > 0 ? "+" : ""}${formatAmount(option.priceDelta)})`
                : ""}
            </span>
          ))}
          <span>단가 {formatAmount(item.unitPrice)} · 상품 금액 {formatAmount(item.lineTotal)}</span>
        </li>
      ))}
    </ul>
  );
}
export default function OrderDashboard({
  menuSiteId,
  menuSiteName,
  alimtalkAction,
  orders: serverOrders,
  permissions,
  floorPlan, view, onHistoryFilterApply, autoRefresh = true,
  recordSources, arrivalGroups, historyPath, receptionControl, manualOrderActions, moveAction, settlementAction, settlementGroups = [], mutationAction = mutateOrderAction,
  acceptReminderMinutes = 0, autoAccept = true,
  askNotifications = false, initialStage, initialView, storeType,
}: {
  storeType?: import("@/lib/store-type").MenuStoreType;
  /** 매장 유형 카운터 매장 (2026-12-18): open the counter as the list. */
  initialView?: "list";
  /** Counter stage to open with (매출 → 미결제). */
  initialStage?: "unpaid";
  /** 사장님 · 매니저: ask once (in-app card first) for notifications in other windows. */
  askNotifications?: boolean;
  /** 접수 안 된 주문 다시 알리기 (minutes, 0 = 끔); only passed while 자동 접수 is off. */
  acceptReminderMinutes?: number;
  /** 자동 접수 on: the first stage button reads 조리 전 (nothing waits at the counter). */
  autoAccept?: boolean;
  manualOrderActions?: ManualOrderActions;
  alimtalkAction?: OrderAlimtalkAction;
  settlementAction?: typeof mutateOrderAction;
  settlementGroups?: OrderSettlementGroup[];
  moveAction?: typeof mutateOrderAction;
  mutationAction?: typeof mutateOrderAction;
  receptionControl?: ReactNode;
  recordSources?: OperationRecordSources;
  arrivalGroups?: OperationArrivalGroup[];
  historyPath?: string;
  view?: OrderDashboardPageData["view"];
  onHistoryFilterApply?: (filters: import("@/lib/order-history-query").OrderHistoryFilters)=>void; autoRefresh?:boolean;
  menuSiteId: string;
  menuSiteName: string;
  orders: Order[];
  permissions: OrderDashboardPageData["permissions"];
  floorPlan: OperationsFloorPlan;
}) {
  const history=view?.kind === "history";
  const tableWorkspace = !history && !recordSources;
  const orders = useLiveOrderStatuses(serverOrders, menuSiteId, recordSources, history);
  const path = historyPath ?? `/mypage/menus/${menuSiteId}/orders`;
  const router = useRouter();
  const [state, action, pending] = useActionState(
    mutationAction,
    initialOrderManagementActionState,
  );
  const [printOrders, setPrintOrders] = useState<Order[]>([]);
  // 전체 메뉴판 (OpsSubC7 17-2): look at one stage or one menu; nothing is saved.
  const [allStage, setAllStage] = useState<OrderStageFilter>("all");
  const [allMenu, setAllMenu] = useState("all");
  const allMenus = recordSources && !history ? [...new Map(orders.map(order => recordSources[order.id]).filter(Boolean).map(source => [source.menuSiteId, source.menuSiteName])).entries()] : [];
  const menuOrders = recordSources && !history && allMenu !== "all" && allMenus.some(([id]) => id === allMenu) ? orders.filter(order => recordSources[order.id]?.menuSiteId === allMenu) : orders;
  const listedOrders = recordSources && !history && allStage !== "all" ? menuOrders.filter(order => isCurrentOrder(order) && orderMatchesStage(order, allStage)) : menuOrders;
  const allStageCount = (value: OrderStageFilter) => menuOrders.filter(order => isCurrentOrder(order) && orderMatchesStage(order, value)).length;
  const [backgroundPollingEnabled, setBackgroundPollingEnabled] =
    useState(false);
  useEffect(() => {
    if(history||!autoRefresh)return;
    const timer = window.setInterval(() => {
      if (
        shouldRefreshArrivalDashboard({
          pageVisible: document.visibilityState === "visible",
          browserNotificationsEnabled: backgroundPollingEnabled,
          mutationPending: pending,
        })
      )
        router.refresh();
    }, 15_000);
    return () => window.clearInterval(timer);
  }, [backgroundPollingEnabled, pending, router, history, autoRefresh]);
  const printEntries = useMemo(() => printOrders.map(order => ({ key: order.id, order, menuSiteName: recordSources?.[order.id]?.menuSiteName ?? menuSiteName })), [printOrders, recordSources, menuSiteName]);
  useReceiptPrint(printEntries, () => setPrintOrders([]));
  function detail(order: Order) {
    const source = recordSources?.[order.id];
    const recordMenuSiteId = source?.menuSiteId ?? menuSiteId;
    const recordPermissions = recordSources ? source?.permissions : permissions;
    const field = `order-${order.id}`;
    // Store-operations C (2026-12-13): renewal parts only; the same forms, field names, intents and permissions.
    return (
      <article key={order.id} className="am-ops-odetail" aria-label={`주문 #${order.orderNumber}`}>
        <header className="am-ops-odetail-head">
          <div>
            {recordSources ? <p className="am-ops-odetail-menu">{source?.menuSiteName ?? "확인 불가"}</p> : null}
            <h3>주문 #{order.orderNumber} · {order.tableLabel}</h3>
            <p className="am-ops-odetail-time">{formatKoreanShortDateTime(order.createdAt)}</p>
            <div className="am-ops-odetail-chips">
              <OrderStage status={order.status} accept={order.acceptStage} />
              <AmOpsChip>
                {PAYMENT_LABELS[order.paymentStatus] ?? order.paymentStatus}
              </AmOpsChip>
            </div>
          </div>
          <p className="am-ops-odetail-total">{formatAmount(order.totalAmount)}</p>
        </header>
        <OrderItems order={order} />
        {order.alimtalk?.attempt && <OrderAlimtalkCell orderId={order.id} orderNumber={order.orderNumber}
          orderStatus={order.status} details={order.alimtalk} inOrderDetail />}
        {order.requestText ? (
          <p className="am-ops-odetail-note">요청사항: {order.requestText}</p>
        ) : null}
        {order.cancellationReason ? (
          <p className="am-ops-odetail-note">취소 사유: {order.cancellationReason}</p>
        ) : null}
        <div className="am-ops-odetail-actions">
          <button type="button" onClick={() => setPrintOrders([order])} className={amButtonClass()}>
            <PrinterFill aria-hidden="true" /> 영수증 인쇄
          </button>
        </div>
        {recordPermissions?.canManage && order.nextStatus ? (
          <form action={action} className="am-ops-odetail-form">
            <input type="hidden" name="menuSiteId" value={recordMenuSiteId} />
            <input type="hidden" name="orderId" value={order.id} />
            <input type="hidden" name="nextStatus" value={order.nextStatus} />
            <div className="am-ops-odetail-actions">
              <button name="intent" value="transition" disabled={pending} className={amButtonClass({ variant: "primary" })}>
                {NEXT_STEP_BUTTONS[order.nextStatus] ?? STATUS_LABELS[order.nextStatus] ?? "다음 단계로"}
              </button>
            </div>
          </form>
        ) : null}
        {recordPermissions?.canMarkManualPayment && order.canMarkManualPayment ? (
          <form action={action} className="am-ops-odetail-form">
            <input type="hidden" name="menuSiteId" value={recordMenuSiteId} />
            <input type="hidden" name="orderId" value={order.id} />
            <AmField htmlFor={`${field}-method`} label="결제 기록">
              <AmSelect id={`${field}-method`} name="method">
                <option value="manual_card">카드</option>
                <option value="manual_cash">현금</option>
              </AmSelect>
            </AmField>
            <div className="am-ops-odetail-actions">
              <button name="intent" value="manual-payment" disabled={pending} className={amButtonClass()}>
                결제했어요
              </button>
            </div>
          </form>
        ) : null}
        {recordPermissions?.canCancelUnpaid && order.canCancelUnpaid ? (
          <form action={action} className="am-ops-odetail-form">
            <input type="hidden" name="menuSiteId" value={recordMenuSiteId} />
            <input type="hidden" name="orderId" value={order.id} />
            <AmField htmlFor={`${field}-cancel`} label="주문 취소">
              <AmTextarea id={`${field}-cancel`} name="reason" required maxLength={500} rows={2} placeholder="취소 사유" />
            </AmField>
            <div className="am-ops-odetail-actions">
              <button name="intent" value="cancel" disabled={pending} className={amButtonClass({ variant: "danger" })}>
                주문 취소
              </button>
            </div>
          </form>
        ) : null}
        {recordPermissions?.canCancelUnpaid && recordPermissions.canMarkManualPayment && canRefundPaidOrder(order.status, order.paymentStatus) ? (
          <HistoryRefundForm order={order} menuSiteId={recordMenuSiteId} field={field} action={action} pending={pending}
            recordFailed={state.status === "error" && state.orderId === order.id} />
        ) : null}
      </article>
    );
  }
  const records = orders.map(order => ({
    id: order.id,
    pointId: order.tableId,
    pointLabel: order.tableLabel,
    summary: order.items.map(item => `${item.name} × ${item.quantity}`).join(", "),
    time: formatKoreanDateTime(order.createdAt),
    status: `${STATUS_LABELS[order.status] ?? order.status} · ${PAYMENT_LABELS[order.paymentStatus] ?? order.paymentStatus}`,
    attention: isCurrentOrder(order),
    orderStatus: order.status,
    orderNumber: order.orderNumber,
    createdAt: order.createdAt,
    totalAmount: order.totalAmount,
    itemCount: order.items.reduce((count, item) => count + item.quantity, 0),
    processing: order.status !== "served" && order.status !== "cancelled",
    unpaid: order.paymentStatus === "unpaid" && order.status !== "cancelled",
  }));
  const list = (
    <OperationsHistoryViews
      listOnly
      noun="주문"
      floorPlan={floorPlan}
      records={records}
      renderList={open => history ? <OrderHistoryTable orders={orders} floorPlan={floorPlan} open={open} /> : (
        <OperationsHistoryTable noun="주문" floorPlan={floorPlan} records={listedOrders} recordSources={recordSources}
          includeEmptyPoints={!history && !recordSources} rowState={order => isCurrentOrder(order) ? "attention" : order.status === "served" || order.status === "cancelled" ? "done" : undefined} renderRecord={order => (
            <>
              <td data-nowrap><b>#{order.orderNumber}</b></td>
              <td><OrderItems order={order} /></td>
              <td data-nowrap>{formatKoreanShortDateTime(order.createdAt)}</td>
              <td>
                <div className="am-ops-cellstack">
                  <OrderStage status={order.status} accept={order.acceptStage} />
                  <AmOpsChip tone={order.paymentStatus === "unpaid" && order.status !== "cancelled" ? "accent" : "neutral"}>{PAYMENT_LABELS[order.paymentStatus] ?? order.paymentStatus}</AmOpsChip>
                  <b>{formatAmount(order.totalAmount)}</b>
                  {order.alimtalk?.attempt && <OrderAlimtalkCell orderId={order.id} orderNumber={order.orderNumber}
                    orderStatus={order.status} details={order.alimtalk} inOrderDetail />}
                </div>
              </td>
              <td>
                <button type="button" className={amButtonClass({ size: "sm" })} aria-label={`주문 #${order.orderNumber} 상세·처리`}
                  onClick={() => open(order.id)}>상세·처리</button>
              </td>
            </>
          )} />
      )}
      renderDetail={ids => (
        <div className="am-ops-odetails">
          {orders.filter(order => ids.includes(order.id)).map(detail)}
        </div>
      )}
    />
  );

  return (
    <>
      <ReceiptPrintSheet receipts={printEntries} />
      <div className="am-ops-page print:hidden">
        <ActionFeedbackToast
          message={state.message}
          tone={state.status === "success" ? "success" : "error"}
          eventKey={state}
        />
        {!history && autoRefresh ? <OperationalArrivalAlert
          menuSiteId={menuSiteId}
          arrivalGroups={arrivalGroups}
          kind="orders"
          arrivalIds={orders
            .filter(order => isCurrentOrder(order))
            .map((order) => order.id)}
          onBackgroundPollingChange={setBackgroundPollingEnabled}
          askNotifications={askNotifications}
        /> : null}
        {!history && autoRefresh && acceptReminderMinutes ? <OrderAcceptReminder menuSiteId={menuSiteId} minutes={acceptReminderMinutes}
          waitingSince={orders.filter(order => order.acceptStage === "waiting").map(order => order.createdAt)} /> : null}
        {history && view ? <OrderHistoryFilters key={JSON.stringify(view.filters)} path={path} filters={view.filters} tables={view.tables} rooms={view.rooms} handlers={view.handlers} groupCounts={view.groupCounts} error={view.error} onApply={onHistoryFilterApply}/> : null}
        {state.status === "error" && state.message ? (
          <AmNotice tone="error" role="alert">{state.message}</AmNotice>
        ) : null}
        {tableWorkspace ? (!view?.error && (
          <OrderTableWorkspace initialStage={initialStage} initialView={initialView} storeType={storeType} menuSiteId={menuSiteId} floorPlan={floorPlan} records={records} orders={orders}
            permissions={permissions} autoAccept={autoAccept} receptionControl={receptionControl} mutateAction={mutationAction}
            alimtalkAction={alimtalkAction}
            transitionAction={action} pending={pending} onPrint={setPrintOrders} manualOrderActions={manualOrderActions} moveAction={moveAction} settlementAction={settlementAction} settlementGroups={settlementGroups} />
        )) : history ? (
          <>
            {/* Editorial (OpsCounterHistE): the day and count sit on their own line above the table, with 매출 보기. */}
            <div className="am-ops-hday">
              {view?.error ? <span>조회 조건을 확인해 주세요.</span> : <>
                <b>{view?.filters.from === view?.filters.to ? historyDay(view?.filters.from) : `${historyDay(view?.filters.from)} ~ ${historyDay(view?.filters.to)}`}</b>
                <span>주문 {(view?.totalCount ?? orders.length).toLocaleString("ko-KR")}건</span>
              </>}
              {!historyPath ? <Link className="am-ops-hday-link" href={`/mypage/menus/${menuSiteId}/sales`}>매출 보기</Link> : null}
            </div>
            {!view?.error && <section className="am-ops-hpanel" aria-label={`주문 이력 · 현재 페이지 ${orders.length}건`}>{list}</section>}
            {view && !view.error && (view.newerCursor || view.olderCursor) ? <nav className="am-ops-pager" aria-label="주문 이력 페이지 이동">
              {view.newerCursor ? <Link className={amButtonClass({ size: "sm" })} href={orderHistoryHref(path,view.filters,{cursor:view.newerCursor,direction:"newer"})}>이전 페이지</Link> : null}
              {view.olderCursor ? <Link className={amButtonClass({ size: "sm" })} href={orderHistoryHref(path,view.filters,{cursor:view.olderCursor,direction:"older"})}>다음 페이지</Link> : null}
              <Link className={amButtonClass({ size: "sm" })} href={orderHistoryHref(path,view.filters)}>처음 페이지</Link>
            </nav> : null}
          </>
        ) : (<>
          {recordSources && !view?.error ? <div className="am-ops-stagebar" data-all-menus>
            <AmOpsStageFilter label="주문 단계로 보기" value={allStage} onChange={value => setAllStage(value as OrderStageFilter)} items={[
              { value: "all", label: "전체", count: menuOrders.length },
              { value: "before", label: menuOrders.some(order => order.acceptStage) ? "접수 전" : "조리 전", count: allStageCount("before"), tone: "accent" },
              ...(menuOrders.some(order => order.acceptStage) ? [{ value: "accepted", label: "조리 전", count: allStageCount("accepted"), tone: "neutral" as const }] : []),
        { value: "cooking", label: "조리 중", count: allStageCount("cooking"), tone: "info" },
              { value: "ready", label: "서빙 대기", count: allStageCount("ready"), tone: "success" },
              { value: "unpaid", label: "미결제", count: allStageCount("unpaid"), tone: "neutral" },
            ]} />
            {allMenus.length > 1 ? <AmSelect aria-label="메뉴판 고르기" value={allMenu} onChange={event => setAllMenu(event.target.value)}>
              <option value="all">모든 메뉴판</option>
              {allMenus.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </AmSelect> : null}
          </div> : null}
          <AmOpsCard flush
            title={`${view?.error ? "조회 조건을 확인해 주세요." : history ? "주문 이력" : "현재 주문"}${!view?.error ? ` ${history ? (view?.totalCount ?? orders.length).toLocaleString("ko-KR") : listedOrders.length.toLocaleString("ko-KR")}건` : ""}`}
            meta={history && !view?.error ? `${view?.filters.from} ~ ${view?.filters.to} · 한국 시간 기준 · 현재 페이지 ${orders.length}건` : undefined}
            >
            {!view?.error && list}
            {history && view && !view.error && (view.newerCursor || view.olderCursor) ? <nav className="am-ops-pager" aria-label="주문 이력 페이지 이동">
              {view.newerCursor ? <Link className={amButtonClass({ size: "sm" })} href={orderHistoryHref(path,view.filters,{cursor:view.newerCursor,direction:"newer"})}>이전 페이지</Link> : null}
              {view.olderCursor ? <Link className={amButtonClass({ size: "sm" })} href={orderHistoryHref(path,view.filters,{cursor:view.olderCursor,direction:"older"})}>다음 페이지</Link> : null}
              <Link className={amButtonClass({ size: "sm" })} href={orderHistoryHref(path,view.filters)}>처음 페이지</Link>
            </nav> : null}
          </AmOpsCard>
        </>)}
      </div>
    </>
  );
}

/** "2026-12-14" → "12월 14일 (월)", like the other store-operations dates (2026-12-14 카운터 검토). */
function historyDay(value: string | undefined) {
  const match = value && /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value ?? "";
  const weekday = new Intl.DateTimeFormat("ko-KR", { weekday: "short", timeZone: "Asia/Seoul" }).format(new Date(`${value}T12:00:00+09:00`));
  return `${Number(match[2])}월 ${Number(match[3])}일 (${weekday})`;
}

/** 주문 이력 상세 › 환불 후 주문 취소. Inside the ArtiMenu app a card payment's approval is cancelled through the payment
 *  app before the refund is recorded (components/mypage/CardRefundCancel.tsx); otherwise the same record-only form. */
function HistoryRefundForm({ order, menuSiteId, field, action, pending, recordFailed }: {
  order: Order;
  menuSiteId: string;
  field: string;
  action: (form: FormData) => void;
  pending: boolean;
  recordFailed: boolean;
}) {
  const card = useCardRefundCancel(menuSiteId, order);
  // Kept in state so a failed save (the form resets after its action) does not empty the reason before a retry.
  const [reason, setReason] = useState("");
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (!card.needsCancel || card.isDone()) return;
    event.preventDefault();
    const form = event.currentTarget;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    if (!form.reportValidity()) return;
    void card.run().then(ok => { if (ok) form.requestSubmit(submitter instanceof HTMLElement ? submitter : undefined); });
  };
  const busy = pending || card.busy;
  return (
    <form action={action} onSubmit={onSubmit} className="am-ops-odetail-form">
      <input type="hidden" name="menuSiteId" value={menuSiteId} />
      <input type="hidden" name="orderId" value={order.id} />
      {card.applies ? <CardRefundCancelFields card={card} idPrefix={`${field}-card`} disabled={pending} /> : null}
      <AmField htmlFor={`${field}-refund`} label="환불 후 주문 취소"
        hint={order.paymentStatus === "paid"
          ? `손님이 휴대폰으로 결제한 주문이에요. 취소하면 ${formatAmount(order.totalAmount)}이 토스로 전액 환불돼요.`
          : card.applies ? `${formatAmount(order.totalAmount)}을 환불로 기록하고 주문을 취소해요.`
          : `앱에서는 환불로 기록만 해요. 결제한 ${formatAmount(order.totalAmount)}은 매장에서 직접 돌려주세요.`}>
        <AmTextarea id={`${field}-refund`} name="reason" required maxLength={500} rows={2} placeholder="환불 사유"
          value={reason} onChange={event => setReason(event.target.value)} />
      </AmField>
      <CardRefundCancelNotices card={card} recordFailed={recordFailed} retryLabel="환불하고 취소" />
      <div className="am-ops-odetail-actions">
        <button name="intent" value="refund" disabled={busy} className={amButtonClass({ variant: "danger" })}>
          {cardRefundButtonLabel(card, "환불하고 취소")}
        </button>
      </div>
    </form>
  );
}
