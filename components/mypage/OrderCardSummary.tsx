import { AmImportantStar } from "@/components/renewal/AmImportantMark";
import type { ImportantTableMark } from "@/lib/important-table";
import { AmOpsChip } from "@/components/renewal/AmOps";
import { formatElapsedMinutes, formatKoreanClockTime, formatKoreanDateTime } from "@/lib/korean-date-time";
import type { OperationHistoryRecord } from "@/lib/operations-history";
import { formatAmount } from "./OrderReceipt";
import OrderStage from "./OrderStage";
import type { OrderAcceptStage } from "@/lib/order-accept";

export const ORDER_CARD_FIELDS = [
  { id: "time", label: "주문시각" },
  { id: "elapsed", label: "경과시간" },
  { id: "orders", label: "주문수량" },
  { id: "items", label: "메뉴수량" },
  { id: "status", label: "상태" },
  { id: "number", label: "주문번호" },
  { id: "total", label: "합계" },
] as const;

export type OrderCardField = (typeof ORDER_CARD_FIELDS)[number]["id"];
export const DEFAULT_ORDER_CARD_FIELDS: readonly OrderCardField[] = ["elapsed", "orders", "items", "status"];

/** Minutes after which a still-open order is shown in the accent colour (OpsSubB frame 09, user-approved 2026-12-06). */
export const LATE_ORDER_MINUTES = 15;

export function isLateOrder(createdAt: string, now: number | null) {
  if (now === null) return false;
  const created = Date.parse(createdAt);
  return Number.isFinite(created) && now - created >= LATE_ORDER_MINUTES * 60_000;
}

/** Order card on the floor plan (renewal B, OpsSubB frame 06): name + state chips, small facts, total. */
export default function OrderCardSummary({ pointLabel, order, records, fields, now, accept, important }: {
  pointLabel: string;
  /** 중요 테이블 (renewal C): ★ before the name. */
  important?: ImportantTableMark | null;
  /** Counter acceptance of the shown order (renewal C step 2). */
  accept?: OrderAcceptStage;
  order: OperationHistoryRecord;
  records: readonly OperationHistoryRecord[];
  fields: ReadonlySet<OrderCardField>;
  now: number | null;
}) {
  const time = formatKoreanClockTime(order.createdAt);
  const elapsed = order.processing ? formatElapsedMinutes(order.createdAt, now) : null;
  const late = Boolean(elapsed && order.processing && order.createdAt && isLateOrder(order.createdAt, now));
  return <div className="am-ops-ocard">
    {fields.has("number") && <span data-order-card="number" className="am-ops-ocard-number">#{order.orderNumber}</span>}
    <div className="am-ops-ocard-head">
      <b><AmImportantStar mark={important} />{pointLabel}</b>
      {fields.has("status") && order.orderStatus && (
        <span data-order-card="status" className="am-ops-ocard-head">
          <OrderStage status={order.orderStatus} accept={accept} />
          {order.orderStatus === "served" && order.unpaid && <AmOpsChip>미결제</AmOpsChip>}
        </span>
      )}
    </div>
    <div className="am-ops-ocard-facts">
      {fields.has("time") && <span data-order-card="time">주문시각 {time
        ? <time dateTime={order.createdAt} title={formatKoreanDateTime(order.createdAt)}>{time}</time>
        : "–"}</span>}
      {fields.has("elapsed") && elapsed && <span data-order-card="elapsed" className="am-ops-elapsed" data-late={late || undefined}>주문 후 {elapsed}</span>}
      {fields.has("orders") && <span data-order-card="orders">주문 총 {records.length}건</span>}
      {fields.has("items") && <span data-order-card="items">메뉴 총 {records.reduce((sum, record) => sum + (record.itemCount ?? 0), 0)}개</span>}
    </div>
    {fields.has("total") && <span data-order-card="total" className="am-ops-ocard-total">합계 {formatAmount(records.reduce((sum, record) => sum + (record.totalAmount ?? 0), 0))}</span>}
  </div>;
}
