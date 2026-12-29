"use client";

import ProfileAvatar from "@/components/account/ProfileAvatar";
import { formatAmount } from "@/components/mypage/OrderReceipt";
import { orderTileState } from "@/components/mypage/OrderCardSummary";
import { getOperationHistoryRows, type OperationsFloorPlan } from "@/lib/operations-history";
import type { OrderDashboardOrder } from "@/lib/server/order-management-service";

const METHODS: Record<string, string> = { manual_card: "카드", manual_cash: "현금", pg: "온라인 결제", other: "기타" };

const kstDay = (value: string) => new Date(Date.parse(value) + 9 * 3_600_000).toISOString().slice(0, 10);

/** "14:38"; "12.14 14:38" when the list spans more than one day; "2025.12.30 14:38" when it crosses a year (KST).
    The date is its own span so phones can put it on the line above the time. */
const shortTime = (value: string, withDate = false, withYear = false) => {
  const date = new Date(Date.parse(value) + 9 * 3_600_000);
  if (!Number.isFinite(date.getTime())) return "–";
  const pad = (n: number) => String(n).padStart(2, "0");
  const time = `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
  const day = `${pad(date.getUTCMonth() + 1)}.${pad(date.getUTCDate())}`;
  if (!withDate && !withYear) return time;
  return <><span>{withYear ? `${date.getUTCFullYear()}.${day}` : day}</span> <span>{time}</span></>;
};

/** One chip per order (OpsSubC 02-2): 완료 · 진행 중 · {단계} · 취소 · {사유} · 환불 · {사유}. */
export function orderHistoryState(order: OrderDashboardOrder): { tone: "done" | "open" | "cancel" | "refund"; label: string } {
  const reason = order.cancellationReason?.trim();
  const short = reason ? ` · ${reason.length > 12 ? `${reason.slice(0, 12)}…` : reason}` : "";
  if (order.status === "cancelled") return order.paymentStatus === "refunded"
    ? { tone: "refund", label: `환불${short}` } : { tone: "cancel", label: `취소${short}` };
  if (order.status === "served" && order.paymentStatus !== "unpaid") return { tone: "done", label: "완료" };
  const tile = orderTileState(order.status, order.paymentStatus === "unpaid", order.acceptStage);
  const step = tile.tone === "new" ? "접수 전" : tile.tone === "served" ? "결제 남음" : tile.label;
  return { tone: "open", label: `진행 중 · ${step}` };
}

/** Dot colour of the editorial state label (OpsCounterHistE): stage colours while open, green done, red cancel. */
function historyDot(order: OrderDashboardOrder, tone: ReturnType<typeof orderHistoryState>["tone"]) {
  if (tone !== "open") return tone;
  return orderTileState(order.status, order.paymentStatus === "unpaid", order.acceptStage).tone;
}

/**
 * Order history (editorial, 2026-12-15 OpsCounterHistE): 주문 시각 · 주문번호 · 룸 · 테이블 · 메뉴 · 결제 · 상태 (dot + words) ·
 * 처리한 사람 · 금액 (cancelled and refunded struck through in gray) · 상세.
 */
export default function OrderHistoryTable({ orders, floorPlan, open }: {
  orders: OrderDashboardOrder[];
  floorPlan: OperationsFloorPlan;
  open: (orderId: string) => void;
}) {
  const days = new Set(orders.flatMap(order => Number.isFinite(Date.parse(order.createdAt)) ? [kstDay(order.createdAt)] : []));
  const manyDays = days.size > 1, manyYears = new Set([...days].map(day => day.slice(0, 4))).size > 1;
  const rooms = new Map(getOperationHistoryRows(floorPlan, orders).flatMap(row => row.record ? [[row.record.id, row.roomName] as const] : []));
  return (
    <div className="am-ops-tablewrap">
      <table className="am-ops-otable" data-history data-dates={manyYears ? "year" : manyDays ? "day" : undefined} aria-label="주문 이력">
        <thead><tr><th>주문 시각</th><th>주문번호</th><th>룸</th><th>테이블</th><th>메뉴</th><th>결제</th><th>상태</th><th>처리한 사람</th><th data-align="end">금액</th><th data-align="end"><span className="sr-only">상세</span></th></tr></thead>
        <tbody>
          {orders.length ? orders.map(order => {
            const state = orderHistoryState(order);
            const struck = state.tone === "cancel" || state.tone === "refund";
            const label = state.tone === "open" ? state.label.replace(/^진행 중 · /, "") : state.label;
            return (
              <tr key={order.id} data-row={struck ? "done" : undefined}>
                <td data-nowrap className="am-ops-otable-muted"><time dateTime={order.createdAt}>{shortTime(order.createdAt, manyDays, manyYears)}</time></td>
                <td data-nowrap><b>#{order.orderNumber}</b></td>
                <td className="am-ops-otable-muted">{rooms.get(order.id) ?? "–"}</td>
                <td data-nowrap><b>{order.tableLabel}</b></td>
                <td className="am-ops-otable-menu">{order.items.map(item => `${item.quantity} × ${item.name}`).join(" · ") || "–"}</td>
                <td data-nowrap className="am-ops-otable-muted">{order.paymentStatus === "unpaid" ? "미결제" : order.paymentMethod ? METHODS[order.paymentMethod] ?? "기타" : "—"}</td>
                <td data-nowrap><span className="am-ops-hstate" data-tone={state.tone} data-dot={historyDot(order, state.tone)}
                  title={label}>{label}</span></td>
                <td>{order.handler ? <span className="am-ops-handler">
                  {order.statusUpdatedBy || order.paymentCompletedBy ? <ProfileAvatar userId={(order.statusUpdatedBy ?? order.paymentCompletedBy)!} name={order.handler.name} owner={order.handler.owner} /> : null}
                  {order.handler.name}
                </span> : <span className="am-ops-otable-muted">—</span>}</td>
                <td data-align="end" data-nowrap>{struck ? <s className="am-ops-otable-muted">{formatAmount(order.totalAmount)}</s> : <b>{formatAmount(order.totalAmount)}</b>}</td>
                <td data-align="end"><button type="button" className="am-btn am-btn-sm" aria-label={`주문 #${order.orderNumber} ${state.label} · 상세 보기`}
                  onClick={() => open(order.id)}>상세</button></td>
              </tr>
            );
          }) : <tr><td colSpan={10}><p className="am-ops-muted am-ops-tempty" role="status">조건에 맞는 주문이 없어요</p></td></tr>}
        </tbody>
      </table>
    </div>
  );
}
