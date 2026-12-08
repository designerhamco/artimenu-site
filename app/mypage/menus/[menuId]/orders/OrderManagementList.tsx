"use client";

import { AmImportantStar } from "@/components/renewal/AmImportantMark";
import { Fragment, useState, type ReactNode } from "react";
import { Checkbox } from "@/app/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/app/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/app/components/ui/popover";
import { FilterFill, Link2, PrinterFill, Search } from "@/app/components/ui/site-icon";
import { amButtonClass } from "@/components/renewal";
import { AmCheck, AmOpsBar, AmOpsSpacer } from "@/components/renewal/AmOpsWork";
import OrderAlimtalkCell from "./OrderAlimtalkCell";
import type { OrderAlimtalkAction } from "@/lib/order-ready-alimtalk";
import OrderCookingFlag from "@/components/mypage/OrderCookingFlag";
import { formatAmount, PAYMENT_LABELS } from "@/components/mypage/OrderReceipt";
import OrderStage from "@/components/mypage/OrderStage";
import { isLateOrder } from "@/components/mypage/OrderCardSummary";
import InfoTooltip from "@/components/ui/InfoTooltip";
import { KITCHEN_STAGE_LABELS, getKitchenOptionLabels } from "@/lib/kitchen-order";
import { formatElapsedMinutes, formatKoreanClockTime, formatKoreanDateTime } from "@/lib/korean-date-time";
import { isCurrentOrder } from "@/lib/order-history-query";
import { getOrderListGroups, getOrderListPaymentFilter, type OrderListSearchField, type OrderListStatus } from "@/lib/order-management-list";
import type { OrderDashboardOrder, OrderDashboardPageData } from "@/lib/server/order-management-service";
import { canPrintPointOrder, isPointOrderOperationAllowed, type PointOrderOperation } from "./OrderPointOperationDialog";

import type { OrderSettlementIntent } from "@/lib/order-settlement";
import { SettlementButtons } from "./OrderSettlementDialog";
import type { OrderMoveSource } from "./OrderMoveDialog";

const searchLabels: Record<OrderListSearchField, string> = { number: "주문번호", menu: "메뉴명", point: "테이블·키오스크" };
const statusLabels: Record<OrderListStatus, string> = { all: "모든 상태", ...KITCHEN_STAGE_LABELS, served: "픽업·서빙 완료" };

type Order = OrderDashboardOrder;

function ColumnFilter({ label, options, selected, change }: {
  label: string;
  options: { id: string; label: string }[];
  selected: ReadonlySet<string> | null;
  change: (values: ReadonlySet<string> | null) => void;
}) {
  const picked = selected ? options.filter(option => selected.has(option.id)).length : options.length;
  const all = picked === options.length;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" className="am-ops-iconbtn" aria-label={label} disabled={!options.length} data-order-list-filter-active={!all || undefined}>
          <FilterFill aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label={label} className="site-order-list-filter">
        <p className="type-label">{label}</p>
        <label className="site-action-row type-label" data-wrap="nowrap">
          <Checkbox shape="circle" checked={all || (picked > 0 ? "indeterminate" : false)}
            onCheckedChange={() => change(all ? new Set() : null)} /> 전체
        </label>
        {options.map(option => (
          <label key={option.id} className="site-action-row type-body-sm" data-wrap="nowrap">
            <Checkbox shape="circle" checked={selected === null || selected.has(option.id)} onCheckedChange={checked => {
              const next = new Set(selected ?? options.map(item => item.id));
              if (checked) next.add(option.id);
              else next.delete(option.id);
              change(next.size === options.length ? null : next);
            }} />
            <span>{option.label}</span>
          </label>
        ))}
      </PopoverContent>
    </Popover>
  );
}

export default function OrderManagementList({ orders, roomNames, menuSiteId, permissions, now, pending, transitionAction, onPrint, openDetail, openOperation, manualPoints, openManualOrder, moveSources, openMoveOrder, settlementNumbers, settlementIntent, openSettlement, alimtalkAction }: {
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
  const [status, setStatus] = useState<OrderListStatus>("all");
  const [oldestFirst, setOldestFirst] = useState(false);
  const [menus, setMenus] = useState<ReadonlySet<string> | null>(null);
  const [payments, setPayments] = useState<ReadonlySet<string> | null>(null);
  const [selection, setSelection] = useState<ReadonlySet<string>>(() => new Set());
  const groups = getOrderListGroups(orders, { query, searchField, status, oldestFirst, menus, payments });
  const visibleOrders = groups.flatMap(group => group.orders.map(row => row.order));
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
  // 여러 건 한꺼번에 접수하기: only orders still waiting for the counter, and only when 자동 접수 left some waiting.
  const anyWaiting = permissions.canManage && visibleOrders.some(order => order.acceptStage === "waiting");
  const toAccept = selectedOrders.filter(order => order.acceptStage === "waiting");
  const cancel = selectedOrders.length === 1 && isPointOrderOperationAllowed(selectedOrders[0], permissions, "cancel") ? selectedOrders[0] : undefined;
  const refund = selectedOrders.length === 1 && isPointOrderOperationAllowed(selectedOrders[0], permissions, "refund") ? selectedOrders[0] : undefined;
  const print = selectedOrders.length > 0 && selectedOrders.every(canPrintPointOrder);
  const menuOptions = [...new Set(orders.flatMap(order => order.items.map(item => item.name)))]
    .sort((a, b) => a.localeCompare(b, "ko")).map(name => ({ id: name, label: name }));
  const paymentOptions = [...new Set(["unpaid", "completed", ...orders.map(order => getOrderListPaymentFilter(order.paymentStatus))])]
    .map(value => ({ id: value, label: value === "completed" ? "결제 완료" : (PAYMENT_LABELS[value] ?? value) }));

  function clearSelection() {
    setSelection(new Set());
  }

  const btn = (variant?: "primary" | "danger") => amButtonClass({ variant, size: "sm" });
  const th = (label: string, extra?: ReactNode) => <span className="am-ops-th">{label}{extra}</span>;

  return (
    <>
      <AmOpsBar label="주문 검색·정렬">
        <select className="am-select" value={searchField} aria-label="검색 기준" onChange={event => {
          setSearchField(event.target.value as OrderListSearchField);
          setQuery("");
          clearSelection();
        }}>
          {Object.entries(searchLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <label className="am-ops-search">
          <Search aria-hidden="true" />
          <span className="sr-only">{`${searchLabels[searchField]} 검색`}</span>
          <input type="search" className="am-input" placeholder={`${searchLabels[searchField]} 검색`}
            value={query} onChange={event => { setQuery(event.target.value); clearSelection(); }} />
        </label>
        <AmOpsSpacer />
        <select className="am-select" value={oldestFirst ? "oldest" : "latest"} aria-label="주문 정렬"
          onChange={event => setOldestFirst(event.target.value === "oldest")}>
          <option value="latest">최근 주문순</option><option value="oldest">오래된 주문순</option>
        </select>
      </AmOpsBar>
      <div className="am-ops-tablewrap">
      <table className="am-ops-table" data-density="dense" aria-label="현재 주문 리스트" data-hall-order-list>
        <thead>
          <tr>
            <th data-align="center">
              <AmCheck label="표시된 주문 전체 선택" checked={all} indeterminate={selectedVisible.length > 0}
                disabled={!visibleOrders.length || pending} onChange={() => setSelection(new Set(all ? [] : visibleOrders.map(order => order.id)))} />
            </th>
            <th>룸</th>
            <th>테이블·키오스크</th>
            <th>주문번호</th>
            <th>주문시각</th>
            <th>경과시간</th>
            <th>{th("메뉴명", <ColumnFilter label="메뉴 필터" options={menuOptions} selected={menus}
              change={next => { setMenus(next); clearSelection(); }} />)}</th>
            <th>상품옵션</th>
            <th>가격옵션</th>
            <th data-align="center">수량</th>
            <th data-align="end">가격</th>
            <th data-align="end">합계</th>
            <th>{th("상태", <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <button type="button" className="am-ops-iconbtn" aria-label="주문 상태 필터"
                  data-order-list-filter-active={status !== "all" || undefined}>
                  <FilterFill aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" aria-label="주문 상태 필터">
                <DropdownMenuRadioGroup value={status} onValueChange={value => {
                  setStatus(value as OrderListStatus);
                  clearSelection();
                }}>
                  {Object.entries(statusLabels).map(([value, label]) => (
                    <DropdownMenuRadioItem key={value} value={value}>{label}</DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>)}</th>
            <th>{th("알림톡", <InfoTooltip label="알림톡 안내"><p>연락처가 있는 조리완료 주문에 발송할 수 있어요. 음식을 건넨 뒤 픽업·서빙 완료를 따로 눌러 주세요.</p></InfoTooltip>)}</th>
            <th>{th("결제여부", <ColumnFilter label="결제 필터" options={paymentOptions} selected={payments}
              change={next => { setPayments(next); clearSelection(); }} />)}</th>
          </tr>
        </thead>
        {groups.map(group => {
          const first = group.orders[0].order;
          const pointLabel = first.tableLabel;
          const groupNumber = group.settlementGroupId ? settlementNumbers.get(group.settlementGroupId) : undefined;
          const selectionLabel = groupNumber ? `결합 ${groupNumber} 주문 선택`
            : group.completed ? `완료 주문 #${first.orderNumber} 선택` : `${pointLabel} 주문 선택`;
          const groupCount = group.orders.filter(({ order }) => selection.has(order.id)).length;
          const groupChecked = groupCount === group.orders.length;
          return (
            <tbody key={group.key} data-group data-hall-order-group data-settlement={groupNumber ? true : undefined} data-order-settlement={groupNumber ?? undefined}>
              {group.orders.map(({ order, items }, orderIndex) => {
                const clock = formatKoreanClockTime(order.createdAt);
                const elapsed = order.status === "served" ? null : formatElapsedMinutes(order.createdAt, now);
                const late = Boolean(elapsed && order.createdAt && isLateOrder(order.createdAt, now));
                const canPay = isPointOrderOperationAllowed(order, permissions, "payment");
                return (
                  <Fragment key={order.id}>
                    {(items.length ? items : [null]).map((item, index) => {
                      const span = Math.max(items.length, 1);
                      const options = item ? getKitchenOptionLabels(item.options) : null;
                      const printOrder = canPrintPointOrder(order);
                      return (
                        <tr key={item?.id ?? order.id} data-first-order-row={!index || undefined} data-row={group.completed ? "done" : undefined}>
                          {orderIndex === 0 && index === 0 && <>
                            <td rowSpan={group.rowCount} data-align="center">
                              <AmCheck label={selectionLabel} disabled={pending}
                                checked={groupChecked} indeterminate={groupCount > 0}
                                onChange={() => setSelection(previous => {
                                  const next = new Set(previous);
                                  for (const { order } of group.orders) {
                                    if (groupChecked) next.delete(order.id);
                                    else next.add(order.id);
                                  }
                                  return next;
                                })} />
                            </td>
                          </>}
                          {index === 0 && (group.settlementGroupId || orderIndex === 0) && <>
                            <td rowSpan={group.settlementGroupId ? span : group.rowCount}>
                              {roomNames.get(order.tableId) ?? "–"}
                            </td>
                            <td rowSpan={group.settlementGroupId ? span : group.rowCount}>
                              <span className="am-ops-cellstack">
                                <b><AmImportantStar mark={order.important} />{order.tableLabel}</b>
                                {groupNumber && <span className="am-ops-group-tag"><Link2 size={14} aria-hidden="true" /> 결합 {groupNumber}</span>}
                              </span>
                            </td>
                          </>}
                          {index === 0 && <>
                            <td rowSpan={span} data-nowrap><span className="am-ops-actions">
                              <button type="button" className="am-ops-link" aria-label={`주문 #${order.orderNumber} 상세`}
                                onClick={event => openDetail(order, event.currentTarget)}>#{order.orderNumber}</button>
                              {printOrder && <button type="button" className="am-ops-iconbtn" aria-label={`주문 #${order.orderNumber} 청구서 인쇄`}
                                onClick={() => onPrint([order])}><PrinterFill aria-hidden="true" /></button>}
                            </span></td>
                            <td rowSpan={span} data-nowrap>{clock ? <time dateTime={order.createdAt} title={formatKoreanDateTime(order.createdAt)}>{clock}</time> : "–"}</td>
                            <td rowSpan={span} data-nowrap>{elapsed ? <span className="am-ops-elapsed" data-late={late || undefined}>{elapsed}</span> : "–"}</td>
                          </>}
                          <td>{item ? <span className="am-ops-actions">
                            <span>{item.name}{item.priceNote && <span className="am-ops-muted"> ({item.priceNote})</span>}</span>
                            {printOrder && <span role="img" aria-label={item.cookingDone || order.status === "ready" || order.status === "served" ? "조리 완료" : "조리 미완성"}>
                              <OrderCookingFlag done={Boolean(item.cookingDone || order.status === "ready" || order.status === "served")} />
                            </span>}
                          </span> : "–"}</td>
                          <td>{options?.product || "–"}</td>
                          <td>{options?.price || "–"}</td>
                          <td data-align="center">{item?.quantity ?? "–"}</td>
                          <td data-align="end" data-nowrap>{item ? formatAmount(item.unitPrice) : "–"}</td>
                          {index === 0 && <>
                            <td rowSpan={span} data-align="end" data-nowrap>
                              <strong>{formatAmount(order.totalAmount)}</strong>
                              {items.length < order.items.length && <p className="am-ops-muted">{order.items.length}개 중 {items.length}개 표시</p>}
                            </td>
                            <td rowSpan={span}>
                              <div className="am-ops-cellstack">
                                <OrderStage status={order.status} accept={order.acceptStage} />
                                {order.acceptStage === "waiting" && permissions.canManage && (
                                  <form action={transitionAction}>
                                    <input type="hidden" name="menuSiteId" value={menuSiteId} />
                                    <input type="hidden" name="orderId" value={order.id} />
                                    <input type="hidden" name="nextStatus" value="accepted" />
                                    <button type="submit" className={btn("primary")} name="intent" value="transition" disabled={pending}>접수하기</button>
                                  </form>
                                )}
                                {order.nextStatus === "served" && permissions.canManage && (
                                  <form action={transitionAction}>
                                    <input type="hidden" name="menuSiteId" value={menuSiteId} />
                                    <input type="hidden" name="orderId" value={order.id} />
                                    <input type="hidden" name="nextStatus" value="served" />
                                    <button type="submit" className={btn("primary")} name="intent" value="transition" disabled={pending}>픽업·서빙 완료</button>
                                  </form>
                                )}
                              </div>
                            </td>
                            <td rowSpan={span}>
                              <OrderAlimtalkCell orderId={order.id} orderNumber={order.orderNumber}
                                orderStatus={order.status} details={order.alimtalk} action={alimtalkAction} />
                            </td>
                            <td rowSpan={span}>
                              <div className="am-ops-cellstack">
                                <span>{PAYMENT_LABELS[order.paymentStatus] ?? order.paymentStatus}</span>
                                {canPay && <button type="button" className={btn()} disabled={pending}
                                  onClick={event => openOperation("payment", order, event.currentTarget)}>결제하기</button>}
                              </div>
                            </td>
                          </>}
                        </tr>
                      );
                    })}
                  </Fragment>
                );
              })}
            </tbody>
          );
        })}
        {!groups.length && <tbody><tr><td colSpan={15}><p className="am-ops-muted" role="status">조건에 맞는 주문이 없습니다.</p></td></tr></tbody>}
      </table>
      </div>
      <div className="am-ops-footbar">
        <div className="am-ops-actions" role="group" aria-label="일반 주문 처리">
          <span className="am-ops-actions-label">일반</span>
          {anyWaiting && <form action={transitionAction}>
            <input type="hidden" name="menuSiteId" value={menuSiteId} />
            {toAccept.map(order => <input key={order.id} type="hidden" name="orderIds" value={order.id} />)}
            <button type="submit" className={btn("primary")} name="intent" value="accept-batch" data-order-accept-batch
              disabled={!toAccept.length || pending}>{toAccept.length ? `선택한 ${toAccept.length}건 접수하기` : "골라서 접수하기"}</button>
          </form>}
          <button type="button" className={btn()} disabled={!manualTarget || pending}
            onClick={event => { if (manualTarget) openManualOrder(manualTarget, event.currentTarget); }}>
            주문 받기
          </button>
          <button type="button" className={btn()} disabled={!print || pending} onClick={() => onPrint(selectedOrders)}><PrinterFill aria-hidden="true" /> 청구서 인쇄</button>
          <button type="button" className={btn()} disabled={!moveTarget || pending}
            onClick={event => { if (moveTarget) openMoveOrder(moveTarget, event.currentTarget); }}>주문(테이블) 이동</button>
          <button type="button" className={btn("danger")} data-order-table-cancel disabled={(!cancel && !refund) || pending}
            onClick={event => {
              if (refund) openOperation("refund", refund, event.currentTarget);
              else if (cancel) openOperation("cancel", cancel, event.currentTarget);
            }}>{refund ? "환불 후 취소" : "주문 취소"}</button>
        </div>
        <div className="am-ops-actions" role="group" aria-label="단체손님 주문 처리">
          <span className="am-ops-actions-label">단체손님용</span>
          <SettlementButtons disabled={pending} intent={settlementIntent(selectedTableIds)} open={openSettlement} />
        </div>
      </div>
    </>
  );
}
