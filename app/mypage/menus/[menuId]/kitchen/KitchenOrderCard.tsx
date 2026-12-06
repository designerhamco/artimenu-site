"use client";

import { Clock, PrinterFill } from "@/app/components/ui/site-icon";
import { amButtonClass } from "@/components/renewal";
import { AmCheck, AmOpsSpacer } from "@/components/renewal/AmOpsWork";
import { formatKoreanDateTime } from "@/lib/korean-date-time";
import { canChangeKitchenStage, getKitchenOptionLabels, getKitchenStage, kitchenMenuKey, KITCHEN_ACTION_LABELS, type KitchenOrder, type KitchenStageAction } from "@/lib/kitchen-order";
import { KitchenItemFlag } from "./KitchenFlag";

// Renewal B (OpsSubB frame 09): moving an order forward is the black primary action; going back is an outline action.
export const kitchenActionVariants = { return: "outline", start: "primary", finish: "primary" } as const;
/** An order still waiting or cooking this long is shown as late (orange). */
export const KITCHEN_LATE_MINUTES = 15;

export type KitchenOrderControls = {
  order: KitchenOrder;
  canManage: boolean;
  busy: boolean;
  selected: boolean;
  select: (checked: boolean) => void;
  check: (itemId: string, checked: boolean) => void;
  move: (action: KitchenStageAction) => void;
};

const orderClock = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul", hourCycle: "h23", hour: "2-digit", minute: "2-digit", second: "2-digit",
});

export function KitchenOrderClock({ createdAt }: { createdAt: string }) {
  const date = formatKoreanDateTime(createdAt);
  return <time dateTime={createdAt} title={date}>{date === "-" ? date : orderClock.format(new Date(createdAt))}</time>;
}

export function kitchenElapsedMinutes(order: KitchenOrder, now: number | null) {
  if (getKitchenStage(order.status) === "ready" || now === null) return null;
  const minutes = Math.max(0, Math.floor((now - Date.parse(order.createdAt)) / 60_000));
  return Number.isFinite(minutes) ? minutes : null;
}

export function KitchenOrderElapsed({ order, now }: { order: KitchenOrder; now: number | null }) {
  const minutes = kitchenElapsedMinutes(order, now);
  if (minutes === null) return "–";
  return minutes >= 60 ? `${Math.floor(minutes / 60)}시간 ${minutes % 60}분` : `${minutes}분`;
}

export function KitchenOrderPrint({ order, print }: { order: KitchenOrder; print: (order: KitchenOrder) => void }) {
  if (getKitchenStage(order.status) === "before") return null;
  return (
    <button type="button" className="am-ops-iconbtn" aria-label={`주문 #${order.orderNumber} 청구서 인쇄`}
      title="청구서 인쇄" onClick={() => print(order)}><PrinterFill aria-hidden="true" /></button>
  );
}

export function KitchenOrderActions({ order, canManage, busy, move, size = "compact" }: Pick<KitchenOrderControls, "order" | "canManage" | "busy" | "move"> & { size?: "compact" | "lg" }) {
  const stage = getKitchenStage(order.status);
  if (stage === "ready") return <span className="am-ops-kstate">{order.status === "served" ? "픽업·서빙 완료" : "픽업·서빙 대기"}</span>;
  if (!canManage) return null;
  const canFinish = canChangeKitchenStage(order, "finish");
  return (
    <span className="am-ops-actions" data-size={size}>
      {stage === "before" ? (
        <button type="button" className={amButtonClass({ variant: "primary", size: "sm" })} disabled={busy} onClick={() => move("start")}>{KITCHEN_ACTION_LABELS.start}</button>
      ) : (
        <>
          {!canFinish && <button type="button" className={amButtonClass({ size: "sm" })} disabled={busy || !canChangeKitchenStage(order, "return")} onClick={() => move("return")}>{KITCHEN_ACTION_LABELS.return}</button>}
          <button type="button" className={amButtonClass({ variant: "primary", size: "sm" })} disabled={busy || !canFinish} onClick={() => move("finish")}>{KITCHEN_ACTION_LABELS.finish}</button>
        </>
      )}
    </span>
  );
}

export default function KitchenOrderCard({ controls, now, roomName, onDrag, onDragEnd, selectionFull, menuFilter, print }: {
  controls: KitchenOrderControls;
  now: number | null;
  roomName?: string;
  onDrag: (orderId: string) => void;
  onDragEnd: () => void;
  selectionFull: boolean;
  menuFilter: ReadonlySet<string> | null;
  print: (order: KitchenOrder) => void;
}) {
  const { order, selected, select, canManage, busy, check } = controls;
  const stage = getKitchenStage(order.status);
  const draggable = canManage && !busy && stage !== "ready";
  const elapsed = kitchenElapsedMinutes(order, now);
  const late = elapsed !== null && elapsed >= KITCHEN_LATE_MINUTES;
  return (
    <article aria-label={`주문 #${order.orderNumber}`} className="am-ops-kcard" draggable={draggable}
      data-kitchen-order={order.id} data-kitchen-draggable={draggable || undefined} data-kitchen-stage={stage} data-kitchen-late={late || undefined}
      onDragStart={event => {
        if (!draggable) return;
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(order.orderNumber));
        onDrag(order.id);
      }}
      onDragEnd={onDragEnd}>
      <div className="am-ops-kcard-head">
        <AmCheck label={`주문 #${order.orderNumber} 선택`} checked={selected} disabled={busy || (!selected && selectionFull)} onChange={select} />
        <b className="am-ops-kcard-no">#{order.orderNumber}</b>
        <span className="am-ops-kcard-table">{[roomName, order.tableLabel].filter(Boolean).join(" · ")}</span>
        <AmOpsSpacer />
        <span className="am-ops-elapsed" data-late={late || undefined} data-kitchen-elapsed="" title="경과시간">
          <Clock aria-hidden="true" /><span className="sr-only">경과시간 </span><KitchenOrderElapsed order={order} now={now} />
        </span>
      </div>
      <ul className="am-ops-kitems" aria-label={`주문내역 (${order.items.length})`}>
        {order.items.map((item, index) => {
          if (menuFilter && !menuFilter.has(kitchenMenuKey(item))) return null;
          const options = getKitchenOptionLabels(item.options);
          return (
            <li key={item.id} data-done={item.done || undefined}>
              <span className="am-ops-kitem-copy">
                <span>{menuFilter ? `${index + 1}) ` : null}{item.name}{item.priceNote ? ` (${item.priceNote})` : ""}</span>
                {options.price && <em>가격옵션 · {options.price}</em>}
                {options.product && <em>상품옵션 · {options.product}</em>}
              </span>
              <b>×{item.quantity}</b>
              {stage !== "before" && <KitchenItemFlag name={item.name} done={item.done} busy={busy}
                change={canManage && stage === "cooking" ? done => check(item.id, done) : undefined} />}
            </li>
          );
        })}
      </ul>
      <div className="am-ops-kcard-foot">
        <span className="am-ops-muted">주문시각 <KitchenOrderClock createdAt={order.createdAt} /></span>
        <AmOpsSpacer />
        <KitchenOrderPrint order={order} print={print} />
        <KitchenOrderActions {...controls} />
      </div>
    </article>
  );
}
