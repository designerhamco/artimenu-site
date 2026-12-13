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

/** State line of a floor-plan tile (OpsSubC 01): dot colour + words, from the shown order. */
export function orderTileState(status: string | undefined, unpaid: boolean, accept?: OrderAcceptStage) {
  if (accept === "waiting") return { tone: "new", label: "새 주문 · 접수 전" } as const;
  if (status === "received" || status === "accepted") return { tone: "before", label: "조리 전" } as const;
  if (status === "cooking") return { tone: "cooking", label: "조리 중" } as const;
  if (status === "ready") return { tone: "ready", label: "서빙 대기" } as const;
  if (status === "served") return { tone: "served", label: unpaid ? "식사 중 · 미결제" : "식사 중" } as const;
  return { tone: "served", label: "주문 취소" } as const;
}

/**
 * Floor-plan tile (renewal C, OpsSubC 01 / 01-2): name with ★ and the elapsed time (red "n분 · 늦음" from 15 minutes),
 * the state as dot + words, then — only in 자세히 — the menu line and the amount.
 */
export function OrderGridTile({ pointLabel, order, records, items, now, accept, important, compact, fresh, freshCount = 0 }: {
  /** The newest order this device has not opened (2026-12-13): "+ 새 주문 #n · n분 전" under the name. */
  fresh?: { orderNumber: number; createdAt: string };
  freshCount?: number;
  pointLabel: string;
  important?: ImportantTableMark | null;
  accept?: OrderAcceptStage;
  order: OperationHistoryRecord;
  records: readonly OperationHistoryRecord[];
  /** "아메리카노 2 · 크루아상 1" for the table's open orders. */
  items: string;
  now: number | null;
  compact: boolean;
}) {
  const elapsed = order.processing || order.unpaid ? formatElapsedMinutes(order.createdAt, now) : null;
  const late = Boolean(elapsed && order.processing && order.createdAt && isLateOrder(order.createdAt, now));
  const state = orderTileState(order.orderStatus, Boolean(order.unpaid), accept);
  const total = records.reduce((sum, record) => sum + (record.totalAmount ?? 0), 0);
  // 일부 결제 (2026-12-13): some of the table's orders are paid and some are not → say so and show what is left.
  const unpaidTotal = records.filter(record => record.unpaid).reduce((sum, record) => sum + (record.totalAmount ?? 0), 0);
  const partlyPaid = records.some(record => record.unpaid) && records.some(record => !record.unpaid);
  return <div className="am-ops-gt">
    <span className="am-ops-gt-hd">
      <b><AmImportantStar mark={important} />{pointLabel}</b>
      {elapsed ? late
        ? <span className="am-ops-gt-late" title={`${LATE_ORDER_MINUTES}분이 지났어요`}>{elapsed} · 늦음</span>
        : <span className="am-ops-gt-el">{elapsed}</span> : null}
    </span>
    <span className="am-ops-gt-st" data-tone={state.tone}><i aria-hidden="true" />{state.label}{partlyPaid ? " · 일부 결제" : ""}</span>
    {fresh ? <span className="am-ops-gt-fresh">+ 새 주문 #{fresh.orderNumber}{freshCount > 1 ? ` 외 ${freshCount - 1}` : ""} · {(() => { const e = formatElapsedMinutes(fresh.createdAt, now); return !e || e === "0분" ? "방금" : `${e} 전`; })()}</span> : null}
    {!compact && items ? <span className="am-ops-gt-it">{items.split(" · ").map((item, index) => <span key={index}>{item}</span>)}</span> : null}
    {!compact && total > 0 ? <span className="am-ops-gt-am" title={partlyPaid ? `전체 ${formatAmount(total)} 중 결제 남은 금액` : undefined}>{partlyPaid ? <small>남은</small> : null}{formatAmount(partlyPaid ? unpaidTotal : total)}</span> : null}
  </div>;
}
