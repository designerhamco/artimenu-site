import { AmImportantStar } from "@/components/renewal/AmImportantMark";
import { Link2 } from "@/app/components/ui/site-icon";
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
  if (status === "served") return { tone: "served", label: unpaid ? "서빙 완료 · 미결제" : "서빙 완료" } as const;
  return { tone: "served", label: "주문 취소" } as const;
}

/** Stage words of a floor tile without the payment part (the editorial tile shows 미결제 as its own gray dot). */
function tileStage(status: string | undefined, accept?: OrderAcceptStage) {
  if (accept === "waiting") return { tone: "new", label: "접수 전" } as const;
  if (status === "received" || status === "accepted") return { tone: "before", label: "조리 전" } as const;
  if (status === "cooking") return { tone: "cooking", label: "조리 중" } as const;
  if (status === "ready") return { tone: "ready", label: "서빙 대기" } as const;
  if (status === "served") return { tone: "served", label: "서빙 완료" } as const;
  return { tone: "cancelled", label: "주문 취소" } as const;
}

/** A floor cell lists at most this many menus, then "외 n개" (the drawer shows every line). */
const TILE_ITEM_LINES = 3;

export type OrderGridTileItem = { name: string; quantity: number; options?: string };

/** "17분" under an hour, "23:21" (hours:minutes) from an hour on; null when the time is unknown. */
export function shortTileElapsed(createdAt: string | null | undefined, now: number | null): string | null {
  if (!createdAt || now === null) return null;
  const minutes = Math.floor((now - Date.parse(createdAt)) / 60_000);
  if (!Number.isFinite(minutes) || minutes < 0) return null;
  if (minutes < 60) return `${minutes}분`;
  // A day or more reads in days (2026-12-15, user: "24시간 넘어가면 1일 지남"): "1일", "2일".
  if (minutes >= 24 * 60) return `${Math.floor(minutes / (24 * 60))}일`;
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
}

/**
 * Floor-plan tile (store operations editorial, 2026-12-15 counter canvas OpsCounterE 01 · 01-3 · 01-5): landscape —
 * the left column holds the name (★, NEW for an order this device has not opened), the stage and 미결제 as two dot
 * labels and the time ("n분 지남", a red "n분 늦음" box from 15 minutes); the right column holds the menus one per line
 * as "2 × 아메리카노" and the order number with the amount. 간단히 keeps the left column only.
 */
export function OrderGridTile({ pointLabel, order, records, items, now, accept, important, compact, fresh, freshCount = 0, groupNumber }: {
  /** Combined table: "결합 n" on the bottom line (it used to float over the time). */
  groupNumber?: number;
  /** The newest order this device has not opened (2026-12-13): a NEW tag after the name. */
  fresh?: { orderNumber: number; createdAt: string };
  freshCount?: number;
  pointLabel: string;
  important?: ImportantTableMark | null;
  accept?: OrderAcceptStage;
  order: OperationHistoryRecord;
  records: readonly OperationHistoryRecord[];
  /** The table's open orders, one line per menu. */
  items: readonly OrderGridTileItem[];
  now: number | null;
  compact: boolean;
}) {
  const elapsedFull = order.processing || order.unpaid ? formatElapsedMinutes(order.createdAt, now) : null;
  const late = Boolean(elapsedFull && order.processing && order.createdAt && isLateOrder(order.createdAt, now));
  // 2026-12-15 (user: "00:00 늦음 이렇게만 하면 덜 잘릴거아냐"): from an hour on the card says "H:MM" so it fits the
  // left column on one line; under an hour stays "n분". The full wording is the title.
  const elapsed = elapsedFull ? shortTileElapsed(order.createdAt, now) ?? elapsedFull : null;
  const stage = tileStage(order.orderStatus, accept);
  const unpaid = records.some(record => record.unpaid);
  const total = records.reduce((sum, record) => sum + (record.totalAmount ?? 0), 0);
  // 일부 결제 (2026-12-13): some of the table's orders are paid and some are not → say so and show what is left.
  const unpaidTotal = records.filter(record => record.unpaid).reduce((sum, record) => sum + (record.totalAmount ?? 0), 0);
  const partlyPaid = unpaid && records.some(record => !record.unpaid);
  const freshLabel = fresh ? `새 주문 #${fresh.orderNumber}${freshCount > 1 ? ` 외 ${freshCount - 1}` : ""}` : null;
  return <div className="am-ops-gt" data-compact={compact || undefined}>
    <span className="am-ops-gt-l">
      <b className="am-ops-gt-nm" title={pointLabel}><AmImportantStar mark={important} /><span className="am-ops-gt-nmtx">{pointLabel}</span>
        {freshLabel ? <span className="am-ops-gt-new" title={freshLabel}>NEW<span className="sr-only"> {freshLabel}</span></span> : null}</b>
      <span className="am-ops-gt-st" data-tone={stage.tone}><i aria-hidden="true" />{stage.label}</span>
      {unpaid ? <span className="am-ops-gt-st" data-tone="unpaid"><i aria-hidden="true" />미결제</span> : null}
      {/* Bottom line (canvas OpsCounterFit 04): NEW before the time on wide cells, the amount after it on narrow ones. */}
      <span className="am-ops-gt-bt">
        {freshLabel ? <span className="am-ops-gt-new2" aria-hidden="true">NEW</span> : null}
        {groupNumber ? <span className="am-ops-gt-grp" title={`결합 ${groupNumber}`}><Link2 size={14} aria-hidden="true" /><span className="am-ops-gt-grpw">결합 </span>{groupNumber}</span> : null}
        {elapsed ? late
          ? <span className="am-ops-gt-late" title={`${elapsedFull} 지났어요 (${LATE_ORDER_MINUTES}분이 넘었어요)`}>{elapsed} 늦음</span>
          : <span className="am-ops-gt-el" title={`${elapsedFull} 지났어요`}>{elapsed} 지남</span> : null}
        {!compact && total > 0 ? <span className="am-ops-gt-lam">{formatAmount(partlyPaid ? unpaidTotal : total)}</span> : null}
      </span>
    </span>
    {!compact ? <span className="am-ops-gt-r">
      {items.length ? <span className="am-ops-gt-it">
        {items.slice(0, TILE_ITEM_LINES).map((item, index) => <span key={index}><b>{item.quantity} ×</b>{item.name}{item.options ? <em>{item.options}</em> : null}</span>)}
        {items.length > TILE_ITEM_LINES ? <small className="am-ops-gt-more">외 {items.length - TILE_ITEM_LINES}개</small> : null}
      </span> : null}
      <span className="am-ops-gt-ft" data-long={formatAmount(partlyPaid ? unpaidTotal : total).length > 9 || undefined}>
        {order.orderNumber ? <small>#{order.orderNumber}{records.length > 1 ? ` 외 ${records.length - 1}건` : ""}</small> : null}
        {total > 0 ? <span className="am-ops-gt-am" title={partlyPaid ? `전체 ${formatAmount(total)} 중 결제 남은 금액` : undefined}>{partlyPaid ? <small>남은</small> : null}{formatAmount(partlyPaid ? unpaidTotal : total)}</span> : null}
      </span>
    </span> : null}
  </div>;
}
