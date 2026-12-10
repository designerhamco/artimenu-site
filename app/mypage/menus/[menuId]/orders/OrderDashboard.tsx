"use client";
import Link from "next/link";
import type { OrderAlimtalkAction } from "@/lib/order-ready-alimtalk";
import OrderAlimtalkCell from "./OrderAlimtalkCell";
import { createPortal } from "react-dom";
import type { OrderSettlementGroup } from "@/lib/order-settlement";
import type { ManualOrderActions } from "@/lib/manual-order";
import OrderTableWorkspace from "./OrderTableWorkspace";
import OrderHistoryFilters from "@/components/mypage/OrderHistoryFilters";
import {orderHistoryHref,isCurrentOrder} from "@/lib/order-history-query";
import { canRefundPaidOrder } from "@/lib/order-management";
import { useActionState, useEffect, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ContentPanel } from "@/app/components/ui/content-panel";
import { amButtonClass, AmNotice, AmSelect } from "@/components/renewal";
import { orderMatchesStage, type OrderStageFilter } from "@/lib/order-management-list";
import { AmOpsCard, AmOpsChip } from "@/components/renewal/AmOps";
import OrderStage from "@/components/mypage/OrderStage";
import OperationsHistoryTable from "@/components/mypage/OperationsHistoryTable";
import OrderHistoryTable from "@/components/mypage/OrderHistoryTable";
import { AmOpsTitlebarTools, AmOpsRefresh, AmOpsStageFilter } from "@/components/renewal/AmOpsWork";
import OperationalArrivalAlert from "@/components/mypage/OperationalArrivalAlert";
import OrderAcceptReminder from "@/components/mypage/OrderAcceptReminder";
import OperationsHistoryViews from "@/components/mypage/OperationsHistoryViews";
import { useLiveOrderStatuses } from "@/components/mypage/useLiveOrderStatuses";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import OrderReceipt, { STATUS_LABELS, PAYMENT_LABELS, formatAmount } from "@/components/mypage/OrderReceipt";
import { shouldRefreshArrivalDashboard } from "@/lib/dashboard-arrival-alerts";
import { formatKoreanDateTime } from "@/lib/korean-date-time";
import type { OperationsFloorPlan } from "@/lib/operations-history";
import type { OrderDashboardPageData } from "@/lib/server/order-management-service";
import type { OperationRecordSources, OperationArrivalGroup } from "@/lib/all-menu-operations";
import { initialOrderManagementActionState } from "./action-state";
import { mutateOrderAction } from "./actions";
type Order = OrderDashboardPageData["orders"][number];
function OrderItems({ order }: { order: Order }) {
  return (
    <div className="site-stack-block">
      {order.items.map((item) => (
        <div key={item.id} className="site-stack-copy">
          <p className="type-item-title break-words">
            {item.name} × {item.quantity}
          </p>
          {item.options.map((option, index) => (
            <p key={index} className="type-body-sm site-copy-muted break-words">
              {option.groupName}: {option.valueName}
              {option.priceDelta !== 0
                ? ` (${option.priceDelta > 0 ? "+" : ""}${formatAmount(option.priceDelta)})`
                : ""}
            </p>
          ))}
          <p className="type-body-sm">단가 {formatAmount(item.unitPrice)} · 상품 금액 {formatAmount(item.lineTotal)}</p>
        </div>
      ))}
    </div>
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
  askNotifications = false,
}: {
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
  const [refreshing, refresh] = useTransition();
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
  useEffect(() => {
    if (!printOrders.length) return;
    const clear = () => setPrintOrders([]);
    window.addEventListener("afterprint", clear, { once: true });
    const timer = window.setTimeout(() => window.print(), 0);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", clear);
    };
  }, [printOrders]);
  function detail(order: Order) {
    const source = recordSources?.[order.id];
    const recordMenuSiteId = source?.menuSiteId ?? menuSiteId;
    const recordPermissions = recordSources ? source?.permissions : permissions;
    return (
      <ContentPanel
        as="article"
        key={order.id}
        aria-label={`주문 #${order.orderNumber}`}
      >
        <div className="site-content-heading-row">
          <div className="site-stack-copy">
            {recordSources ? <p className="type-label break-words">{source?.menuSiteName ?? "확인 불가"}</p> : null}
            <h3 className="type-content-title">
              주문 #{order.orderNumber} · {order.tableLabel}
            </h3>
            <p className="type-caption site-copy-muted">
              {formatKoreanDateTime(order.createdAt)}
            </p>
            <div className="site-action-row">
              <OrderStage status={order.status} accept={order.acceptStage} />
              <AmOpsChip>
                {PAYMENT_LABELS[order.paymentStatus] ?? order.paymentStatus}
              </AmOpsChip>
            </div>
          </div>
          <p className="type-metric">{formatAmount(order.totalAmount)}</p>
        </div>
        <OrderItems order={order} />
        {order.alimtalk?.attempt && <OrderAlimtalkCell orderId={order.id} orderNumber={order.orderNumber}
          orderStatus={order.status} details={order.alimtalk} inOrderDetail />}
        {order.requestText ? (
          <p className="type-body-sm">요청사항: {order.requestText}</p>
        ) : null}
        {order.cancellationReason ? (
          <p className="type-body-sm">취소 사유: {order.cancellationReason}</p>
        ) : null}
        <button
          type="button"
          onClick={() => setPrintOrders([order])}
          className="site-button site-button-outline"
        >
          브라우저 영수증 인쇄
        </button>
        {recordPermissions?.canManage && order.nextStatus ? (
          <form
            action={action}
            className="site-stack-block site-content-divider"
          >
            <input type="hidden" name="menuSiteId" value={recordMenuSiteId} />
            <input type="hidden" name="orderId" value={order.id} />
            <input type="hidden" name="nextStatus" value={order.nextStatus} />
            {order.nextStatus !== "served" && <p className="type-label">
              다음 단계: {STATUS_LABELS[order.nextStatus]}
            </p>}
            <div className="site-action-row">
              <button
                name="intent"
                value="transition"
                disabled={pending}
                className="site-button site-button-primary"
              >
                {order.nextStatus === "served" ? "픽업·서빙 완료" : "상태 변경"}
              </button>
            </div>
          </form>
        ) : null}
        {recordPermissions?.canMarkManualPayment && order.canMarkManualPayment ? (
          <form
            action={action}
            className="site-stack-block site-content-divider"
          >
            <input type="hidden" name="menuSiteId" value={recordMenuSiteId} />
            <input type="hidden" name="orderId" value={order.id} />
            <label className="site-field-stack">
              <span className="type-label">외부 결제 완료</span>
              <select name="method" className="site-field w-full">
                <option value="manual_card">기존 카드 단말기</option>
                <option value="manual_cash">현금</option>
              </select>
            </label>
            <div className="site-action-row">
              <button
                name="intent"
                value="manual-payment"
                disabled={pending}
                className="site-button site-button-outline"
              >
                결제 완료 기록
              </button>
            </div>
          </form>
        ) : null}
        {recordPermissions?.canCancelUnpaid && order.canCancelUnpaid ? (
          <form
            action={action}
            className="site-stack-block site-content-divider"
          >
            <input type="hidden" name="menuSiteId" value={recordMenuSiteId} />
            <input type="hidden" name="orderId" value={order.id} />
            <label className="site-field-stack">
              <span className="type-label">미결제 주문 취소</span>
              <textarea
                name="reason"
                required
                maxLength={500}
                rows={2}
                placeholder="취소 사유"
                className="site-field w-full resize-none"
              />
            </label>
            <div className="site-action-row">
              <button
                name="intent"
                value="cancel"
                disabled={pending}
                className="site-button site-button-outline-danger"
              >
                주문 취소
              </button>
            </div>
          </form>
        ) : null}
        {recordPermissions?.canCancelUnpaid && recordPermissions.canMarkManualPayment && canRefundPaidOrder(order.status, order.paymentStatus) ? (
          <form
            action={action}
            className="site-stack-block site-content-divider"
          >
            <input type="hidden" name="menuSiteId" value={recordMenuSiteId} />
            <input type="hidden" name="orderId" value={order.id} />
            <label className="site-field-stack">
              <span className="type-label">환불 후 주문 취소</span>
              <textarea
                name="reason"
                required
                maxLength={500}
                rows={2}
                placeholder="환불 사유"
                className="site-field w-full resize-none"
              />
            </label>
            <p className="type-body-sm site-copy-muted">앱에서는 환불로 기록만 해요. 결제한 {formatAmount(order.totalAmount)}은 매장에서 직접 돌려주세요.</p>
            <div className="site-action-row">
              <button
                name="intent"
                value="refund"
                disabled={pending}
                className="site-button site-button-outline-danger"
              >
                환불하고 취소
              </button>
            </div>
          </form>
        ) : null}
      </ContentPanel>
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
              <td data-nowrap>{formatKoreanDateTime(order.createdAt)}</td>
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
        <div className="site-stack-group">
          {orders.filter(order => ids.includes(order.id)).map(detail)}
        </div>
      )}
    />
  );

  return (
    <>
      {printOrders.length > 0 && createPortal(
        <div className="hidden print:block" data-order-receipt-print>
          {printOrders.map(order => (
            <OrderReceipt key={order.id} order={order} menuSiteName={recordSources?.[order.id]?.menuSiteName ?? menuSiteName} />
          ))}
        </div>,
        document.body,
      )}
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
          <OrderTableWorkspace menuSiteId={menuSiteId} floorPlan={floorPlan} records={records} orders={orders}
            permissions={permissions} autoAccept={autoAccept} receptionControl={receptionControl} mutateAction={mutationAction}
            alimtalkAction={alimtalkAction}
            transitionAction={action} pending={pending} onPrint={setPrintOrders} manualOrderActions={manualOrderActions} moveAction={moveAction} settlementAction={settlementAction} settlementGroups={settlementGroups}
            refreshControl={<AmOpsRefresh busy={refreshing} onClick={() => refresh(() => router.refresh())} />} />
        )) : history ? (
          <>
            <AmOpsTitlebarTools>
              <span className="am-ops-titlebar-note">{view?.error ? "조회 조건을 확인해 주세요." : `${view?.filters.from === view?.filters.to ? view?.filters.from : `${view?.filters.from} ~ ${view?.filters.to}`} · 주문 ${(view?.totalCount ?? orders.length).toLocaleString("ko-KR")}건`}</span>
              <AmOpsRefresh busy={refreshing} onClick={() => refresh(() => router.refresh())} />
            </AmOpsTitlebarTools>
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
            tools={<AmOpsRefresh busy={refreshing} onClick={() => refresh(() => router.refresh())} />}>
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
