"use client";

import { AmImportantMemo, AmImportantStar } from "@/components/renewal/AmImportantMark";
import { Clock, MoreHorizontal, PrinterFill, X } from "@/app/components/ui/site-icon";
import { Undo2 } from "@/app/components/ui/site-arrow";
import { ArrowRight } from "@/app/components/ui/site-arrow";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/app/components/ui/dropdown-menu";
import { amButtonClass } from "@/components/renewal";
import { AmCheck, AmOpsSpacer } from "@/components/renewal/AmOpsWork";
import { formatKoreanDateTime } from "@/lib/korean-date-time";
import { canChangeKitchenStage, getKitchenOptionLabels, getKitchenStage, kitchenMenuKey, type KitchenOrder, type KitchenStageAction } from "@/lib/kitchen-order";
import { KitchenItemFlag } from "./KitchenFlag";
import { KitchenAssigneeMark } from "./KitchenAssignee";
import type { KitchenAssignee } from "@/lib/kitchen-assignee";

/** 조리 담당 on the ticket (2026-12-16); missing while the feature is off. */
export type KitchenAssignControls = {
  people: KitchenAssignee[];
  /** 내 것만 보기: lines of other people fold into one note (unassigned lines stay). */
  mineOnly: string | null;
  /** Lines newly given to this person: a light orange row for 10 seconds. */
  fresh: ReadonlySet<string>;
  pick: (itemId: string, userId: string | null, splitId?: string) => void;
  reset: (itemId: string) => void;
  split: (orderId: string, itemId: string) => void;
  checkSplit: (itemId: string, splitId: string, checked: boolean) => void;
};

// Renewal B (OpsSubB frame 09): moving an order forward is the black primary action; going back is an outline action.
// Used by the batch bar; on the card itself renewal C (OpsSubC frame 04) keeps the next step a quiet outline button
// until every item of a cooking order is done, then 조리 완료 turns black.
export const kitchenActionVariants = { return: "outline", start: "primary", finish: "primary" } as const;
/** An order still waiting or cooking this long is shown as late (red chip). */
export const KITCHEN_LATE_MINUTES = 15;

export type KitchenOrderControls = {
  order: KitchenOrder;
  canManage: boolean;
  busy: boolean;
  selected: boolean;
  select: (checked: boolean) => void;
  check: (itemId: string, checked: boolean) => void;
  move: (action: KitchenStageAction) => void;
  /** 조리 완료 before every flag is pressed: marks the remaining menus done, then finishes the order. */
  finishAll?: () => void;
  /** 주방에서 조리 전 취소: set for a 조리 전 order this person may cancel: unpaid (주문 취소) or recorded as paid (환불 후 취소). */
  cancel?: () => void;
};

/** ⋯ on a 조리 전 order: the red 주문 취소 (renewal C). Nothing is shown when the order cannot be cancelled here. */
export function KitchenOrderMore({ order, cancel, busy }: Pick<KitchenOrderControls, "order" | "cancel" | "busy">) {
  if (!cancel) return null;
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button type="button" className="am-ops-iconbtn" aria-label={`주문 #${order.orderNumber} 더 보기`} title="더 보기" disabled={busy}>
          <MoreHorizontal aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="am-kt-menu">
        <DropdownMenuItem variant="destructive" onSelect={cancel}><X aria-hidden="true" /> {order.paymentStatus === "manual_paid" || order.paymentStatus === "paid" ? "환불 후 취소" : "주문 취소"}</DropdownMenuItem>
        <p className="am-kt-menu-hint">조리 전 주문만 여기서 취소해요. 조리 중부터는 카운터에서 취소해요.</p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** ⋯ on a kitchen ticket (OpsSubC 04): 주방 영수증 인쇄, 조리 전으로 되돌리기 and 주문 취소 live here instead of on the card. */
function KitchenCardMenu({ order, canManage, busy, move, cancel, print }: Pick<KitchenOrderControls, "order" | "canManage" | "busy" | "move" | "cancel"> & { print: (order: KitchenOrder, variant?: "bill" | "kitchen") => void }) {
  const stage = getKitchenStage(order.status);
  const canReturn = canManage && stage === "cooking" && canChangeKitchenStage(order, "return");
  // A cooking order with a pressed flag cannot go back; say so instead of hiding the step.
  const returnLocked = canManage && stage === "cooking" && !canReturn;
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button type="button" className="am-kt-more" aria-label={`주문 #${order.orderNumber} 더 보기`} title="더 보기" disabled={busy}>
          <MoreHorizontal aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="am-kt-menu">
        {/* 주방 영수증 (no prices) on every stage, 조리 전 included (2026-12-15, user note). */}
        <DropdownMenuItem onSelect={() => print(order, "kitchen")}><PrinterFill aria-hidden="true" /> 주방 영수증 인쇄</DropdownMenuItem>
        {canReturn ? <DropdownMenuItem onSelect={() => move("return")}><Undo2 aria-hidden="true" /> 조리 전으로 되돌리기</DropdownMenuItem> : null}
        {returnLocked ? <><DropdownMenuItem disabled><Undo2 aria-hidden="true" /> 조리 전으로 되돌리기</DropdownMenuItem>
          <p className="am-kt-menu-hint">완성 깃발을 누른 주문은 조리 전으로 되돌릴 수 없어요.</p></> : null}
        {cancel ? <><DropdownMenuItem variant="destructive" onSelect={cancel}><X aria-hidden="true" /> {order.paymentStatus === "manual_paid" || order.paymentStatus === "paid" ? "환불 후 취소" : "주문 취소"}</DropdownMenuItem>
          <p className="am-kt-menu-hint">조리 전 주문만 여기서 취소해요. 조리 중부터는 카운터에서 취소해요.</p></> : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const shortClock = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hourCycle: "h23", hour: "2-digit", minute: "2-digit" });

const orderClock = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul", hourCycle: "h23", hour: "2-digit", minute: "2-digit", second: "2-digit",
});

export function KitchenOrderClock({ createdAt, short }: { createdAt: string; short?: boolean }) {
  const date = formatKoreanDateTime(createdAt);
  const clock = date === "-" ? date : orderClock.format(new Date(createdAt));
  return <time dateTime={createdAt} title={date}>{short && clock !== "-" ? clock.slice(0, 5) : clock}</time>;
}

export function kitchenElapsedMinutes(order: KitchenOrder, now: number | null) {
  if (getKitchenStage(order.status) === "ready" || now === null) return null;
  const minutes = Math.max(0, Math.floor((now - Date.parse(order.createdAt)) / 60_000));
  return Number.isFinite(minutes) ? minutes : null;
}

export function KitchenOrderElapsed({ order, now }: { order: KitchenOrder; now: number | null }) {
  const minutes = kitchenElapsedMinutes(order, now);
  if (minutes === null) return "–";
  return kitchenElapsedLabel(minutes);
}

/** 경과 like the counter cards (2026-12-16, user: "21:10 늦음으로 표기"): 9분 · 1:05 · 2일, the full wording in the title. */
export function kitchenElapsedLabel(minutes: number) {
  if (minutes < 60) return `${minutes}분`;
  if (minutes >= 24 * 60) return `${Math.floor(minutes / (24 * 60))}일`;
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
}

export function kitchenElapsedTitle(minutes: number) {
  return minutes >= 60 ? `${Math.floor(minutes / 60)}시간 ${minutes % 60}분 지남` : `${minutes}분 지남`;
}

export function KitchenOrderPrint({ order, print }: { order: KitchenOrder; print: (order: KitchenOrder, variant?: "bill" | "kitchen") => void }) {
  // The kitchen prints only the kitchen receipt (no prices); the customer bill is printed at the counter (2026-12-16).
  return (
    <button type="button" className="am-ops-iconbtn" aria-label={`주문 #${order.orderNumber} 주방 영수증 인쇄`}
      title="주방 영수증 인쇄" onClick={() => print(order, "kitchen")}><PrinterFill aria-hidden="true" /></button>
  );
}

export function KitchenOrderActions({ order, canManage, busy, move, finishAll, size = "compact" }: Pick<KitchenOrderControls, "order" | "canManage" | "busy" | "move" | "finishAll"> & { size?: "compact" | "lg" }) {
  const stage = getKitchenStage(order.status);
  if (stage === "ready") return <span className="am-ops-kstate">{order.status === "served" ? "서빙 완료" : "서빙 기다리는 중"}</span>;
  if (!canManage) return null;
  // Same words as the ticket (OpsSubC2 04): 조리 시작 / 조리 완료; 조리 전으로 되돌리기 lives in ⋯.
  const canFinish = canChangeKitchenStage(order, "finish");
  return (
    <span className="am-ops-actions" data-size={size}>
      {stage === "before" ? (
        <button type="button" className={amButtonClass({ size: "sm" })} data-kitchen-next disabled={busy} onClick={() => move("start")}>조리 시작</button>
      ) : (
        <>
          <button type="button" className={amButtonClass({ variant: canFinish ? "primary" : undefined, size: "sm" })} data-kitchen-next disabled={busy || (!canFinish && (!finishAll || order.items.length === 0))} onClick={() => canFinish ? move("finish") : finishAll?.()}>조리 완료</button>
        </>
      )}
    </span>
  );
}

export default function KitchenOrderCard({ controls, now, roomName, onDrag, onDragEnd, selectionFull, menuFilter, print, assign }: {
  assign?: KitchenAssignControls;
  controls: KitchenOrderControls;
  now: number | null;
  /** Shown before the table on the chip while every room is in view (2026-12-16, user: "모든 룸꺼를 한번에"). */
  roomName?: string;
  onDrag: (orderId: string) => void;
  onDragEnd: () => void;
  selectionFull: boolean;
  menuFilter: ReadonlySet<string> | null;
  print: (order: KitchenOrder, variant?: "bill" | "kitchen") => void;
}) {
  const { order, selected, select, canManage, busy, check } = controls;
  const stage = getKitchenStage(order.status);
  const draggable = canManage && !busy && stage !== "ready";
  const elapsed = kitchenElapsedMinutes(order, now);
  const late = elapsed !== null && elapsed >= KITCHEN_LATE_MINUTES;
  const allDone = order.items.length > 0 && order.items.every(item => item.done);
  return (
    <article aria-label={`주문 #${order.orderNumber}`} className="am-kt" draggable={draggable}
      data-kitchen-order={order.id} data-kitchen-draggable={draggable || undefined} data-kitchen-stage={stage} data-kitchen-late={late || undefined}
      onDragStart={event => {
        if (!draggable) return;
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(order.orderNumber));
        onDrag(order.id);
      }}
      onDragEnd={onDragEnd}>
      <div className="am-kt-h">
        {stage !== "ready" ? <AmCheck label={`주문 #${order.orderNumber} 선택`} checked={selected} disabled={busy || (!selected && selectionFull)} onChange={select} /> : null}
        <b className="am-kt-no">#{order.orderNumber}</b>
        <span className="am-kt-tab" title={roomName ? `${roomName} · ${order.tableLabel}` : order.tableLabel}><AmImportantStar mark={order.important} size={14} />{roomName ? <span className="am-kt-room">{roomName} ·</span> : null}<span className="am-kt-tno">{order.tableLabel}</span></span>
        <AmOpsSpacer />
        {elapsed !== null ? <span className="am-kt-el" data-late={late || undefined} data-kitchen-elapsed="" title={kitchenElapsedTitle(elapsed)}>
          {late ? <Clock aria-hidden="true" /> : null}<span className="sr-only">경과시간 </span><KitchenOrderElapsed order={order} now={now} />{late ? " · 늦음" : null}
        </span> : null}
        <KitchenCardMenu {...controls} print={print} />
      </div>
      <AmImportantMemo mark={order.important} />
      <ul className="am-kt-items" aria-label={`주문내역 (${order.items.length})`}>
        {order.items.map((item, index) => {
          if (menuFilter && !menuFilter.has(kitchenMenuKey(item))) return null;
          const options = getKitchenOptionLabels(item.options);
          const copy = (tag?: string) => <span className="am-kt-n">
            <span>{menuFilter ? `${index + 1}) ` : null}{item.name}{item.priceNote ? ` (${item.priceNote})` : ""}{tag ? <span className="am-kt-tag">{tag}</span> : null}</span>
            {options.price && <em><span className="sr-only">가격옵션 </span>– {options.price}</em>}
            {options.product && <em><span className="sr-only">상품옵션 </span>– {options.product}</em>}
          </span>;
          const canFlag = canManage && stage === "cooking";
          const theirs = (who: string | null | undefined) => Boolean(assign?.mineOnly && who && who !== assign.mineOnly);
          // 나눠서 배정: each part is its own row (quantity, A/B tag, person, flag); the order line stays whole elsewhere.
          if (assign && item.splits?.length) return item.splits.map(split => theirs(split.assignee) ? null : (
            <li key={split.id} data-done={split.done || undefined} data-fresh={assign.fresh.has(split.id) || undefined}>
              <b className="am-kt-q">{split.quantity}×</b>
              {copy(split.label)}
              <KitchenAssigneeMark title={`${item.name} ${split.label}`} assignee={split.assignee} canManage={canManage && stage !== "ready"} busy={busy}
                assign={{ people: assign.people, pick: userId => assign.pick(item.id, userId, split.id), split: () => assign.split(order.id, item.id) }} />
              {stage !== "before" && <KitchenItemFlag name={`${item.name} ${split.label}`} done={split.done} busy={busy}
                change={canFlag ? done => assign.checkSplit(item.id, split.id, done) : undefined} />}
            </li>
          ));
          if (theirs(item.assignee)) return null;
          return (
            <li key={item.id} data-done={item.done || undefined} data-fresh={assign?.fresh.has(item.id) || undefined}>
              <b className="am-kt-q">{item.quantity}×</b>
              {copy()}
              {assign ? <KitchenAssigneeMark title={item.name} assignee={item.assignee ?? null} manual={item.assigneeManual} canManage={canManage && stage !== "ready"} busy={busy}
                assign={{ people: assign.people, pick: userId => assign.pick(item.id, userId), reset: () => assign.reset(item.id),
                  ...(item.quantity >= 2 ? { split: () => assign.split(order.id, item.id) } : {}) }} /> : null}
              {stage !== "before" && <KitchenItemFlag name={item.name} done={item.done} busy={busy}
                change={canFlag ? done => check(item.id, done) : undefined} />}
            </li>
          );
        })}
        {(() => {
          if (!assign?.mineOnly) return null;
          const hidden = order.items.flatMap(item => item.splits?.length ? item.splits.map(split => split.assignee) : [item.assignee])
            .filter(who => who && who !== assign.mineOnly).length;
          return hidden ? <li className="am-kt-hidden">다른 담당 {hidden}줄은 접혀 있어요</li> : null;
        })()}
      </ul>
      {order.requestText ? <p className="am-kt-req"><b>요청사항</b>{order.requestText}</p> : null}
      <div className="am-kt-f">
        <span className="am-ops-muted"><time dateTime={order.createdAt} title={formatKoreanDateTime(order.createdAt)}>{shortClock.format(new Date(order.createdAt))}</time> 주문
          {stage === "cooking" && allDone ? <> · <b>모두 완성</b></> : null}</span>
        <AmOpsSpacer />
        {stage === "ready" ? <span className="am-kt-wait">{order.status === "served" ? "픽업·서빙 완료" : "서빙 기다리는 중"}</span>
          : canManage ? <button type="button" className="am-kt-next" data-kitchen-next data-ready={stage === "cooking" && allDone || undefined}
            disabled={busy || (stage === "cooking" && !canChangeKitchenStage(order, "finish") && (!controls.finishAll || order.items.length === 0))}
            title={stage === "cooking" && !allDone ? "남은 메뉴도 함께 완료로 처리해요" : undefined}
            onClick={() => stage === "before" ? controls.move("start") : canChangeKitchenStage(order, "finish") ? controls.move("finish") : controls.finishAll?.()}>
            {stage === "before" ? "조리 시작" : "조리 완료"}<ArrowRight aria-hidden="true" />
          </button> : null}
      </div>
    </article>
  );
}
