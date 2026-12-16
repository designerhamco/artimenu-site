import type { ReactNode } from "react";
import { AmImportantStar } from "@/components/renewal/AmImportantMark";
import { AmCheck } from "@/components/renewal/AmOpsWork";
import { getKitchenOptionLabels, getKitchenStage, kitchenMenuKey, KITCHEN_STAGES, type KitchenOrder, type KitchenStage } from "@/lib/kitchen-order";
import { KitchenItemFlag } from "./KitchenFlag";
import { KitchenAssigneeMark } from "./KitchenAssignee";
import { KITCHEN_LATE_MINUTES, KitchenOrderActions, KitchenOrderClock, KitchenOrderMore, KitchenOrderPrint, kitchenElapsedLabel,
  kitchenElapsedMinutes, kitchenElapsedTitle, type KitchenAssignControls, type KitchenOrderControls } from "./KitchenOrderCard";

/* 주방 리스트 (2026-12-16, canvas OpsKitchenE2 05): its own table (am-kl-*, styled only in ops-kitchen.css) —
   테이블 · 주문번호 · 주문 시각 · 경과 · 메뉴 · 담당 · 깃발 · 진행 (n / m) · 할 일, rows grouped by stage. Each menu is one
   line "2× 메뉴 – 옵션" with its person and flag right after it, so a wide screen does not push the flags away. */
const GROUPS: Record<KitchenStage, string> = { before: "조리 전", cooking: "조리 중", ready: "조리 완료 · 서빙 대기" };

function KitchenOrderRow({ actions, now, room, selectionFull, menuFilter, print, assign }: {
  actions: KitchenOrderControls;
  now: number | null;
  room?: string;
  selectionFull: boolean;
  menuFilter: ReadonlySet<string> | null;
  print: (order: KitchenOrder) => void;
  assign?: KitchenAssignControls;
}) {
  const { order, selected, busy, select, check, canManage } = actions;
  const stage = getKitchenStage(order.status);
  const items = order.items.filter(item => !menuFilter || menuFilter.has(kitchenMenuKey(item)));
  const minutes = kitchenElapsedMinutes(order, now);
  const late = minutes !== null && minutes >= KITCHEN_LATE_MINUTES;
  const done = order.items.filter(item => item.done).length;
  const canFlag = canManage && stage === "cooking";
  const theirs = (who: string | null | undefined) => Boolean(assign?.mineOnly && who && who !== assign.mineOnly);
  const line = (key: string, quantity: number, name: string, extra: string, isDone: boolean, mark: ReactNode, flag: ReactNode, fresh: boolean) => (
    <li key={key} data-done={isDone || undefined} data-fresh={fresh || undefined}>
      <b className="am-kl-q">{quantity}×</b>
      <span className="am-kl-n">{name}{extra ? <small> – {extra}</small> : null}</span>
      {mark}{flag}
    </li>
  );
  return (
    <tr data-kitchen-order={order.id} data-selected={selected || undefined}>
      <td className="am-kl-check">
        <AmCheck label={`주문 #${order.orderNumber} 선택`} checked={selected} disabled={busy || (!selected && selectionFull)} onChange={select} />
      </td>
      <td>
        <b className="am-kl-tab"><AmImportantStar mark={order.important} />{order.tableLabel}</b>
        {room ? <small className="am-kl-sub">{room}</small> : null}
        {order.important?.memo ? <small className="am-kl-sub">{order.important.memo}</small> : null}
      </td>
      <td><span className="am-kl-no">#{order.orderNumber}<KitchenOrderPrint order={order} print={print} /></span></td>
      <td className="am-kl-num"><KitchenOrderClock short createdAt={order.createdAt} /></td>
      <td>{minutes === null ? <span className="am-kl-muted">–</span>
        : <span className="am-kl-el" data-late={late || undefined} title={kitchenElapsedTitle(minutes)}>{kitchenElapsedLabel(minutes)}{late ? " · 늦음" : ""}</span>}</td>
      <td className="am-kl-menu">
        {items.length ? <ul>
          {items.flatMap(item => {
            const options = getKitchenOptionLabels(item.options);
            const extra = [item.priceNote, options.price, options.product].filter(Boolean).join(" · ");
            if (assign && item.splits?.length) return item.splits.filter(split => !theirs(split.assignee)).map(split => line(split.id, split.quantity, `${item.name} · ${split.label}`, extra, split.done,
              <KitchenAssigneeMark title={`${item.name} ${split.label}`} assignee={split.assignee} canManage={canManage && stage !== "ready"} busy={busy} size={24}
                assign={{ people: assign.people, pick: userId => assign.pick(item.id, userId, split.id), split: () => assign.split(order.id, item.id) }} />,
              stage !== "before" ? <KitchenItemFlag name={`${item.name} ${split.label}`} done={split.done} busy={busy}
                change={canFlag ? value => assign.checkSplit(item.id, split.id, value) : undefined} /> : null,
              assign.fresh.has(split.id)));
            if (theirs(item.assignee)) return [];
            return [line(item.id, item.quantity, item.name, extra, item.done,
              assign ? <KitchenAssigneeMark title={item.name} assignee={item.assignee ?? null} manual={item.assigneeManual} canManage={canManage && stage !== "ready"} busy={busy} size={24}
                assign={{ people: assign.people, pick: userId => assign.pick(item.id, userId), reset: () => assign.reset(item.id),
                  ...(item.quantity >= 2 ? { split: () => assign.split(order.id, item.id) } : {}) }} /> : null,
              stage !== "before" ? <KitchenItemFlag name={item.name} done={item.done} busy={busy} change={canFlag ? value => check(item.id, value) : undefined} /> : null,
              Boolean(assign?.fresh.has(item.id)))];
          })}
        </ul> : <span className="am-kl-muted">–</span>}
        {order.requestText ? <p className="am-kl-req">요청 · {order.requestText}</p> : null}
      </td>
      <td className="am-kl-num"><span className="am-kl-prog" data-all={done === order.items.length || undefined}>{done} / {order.items.length}</span></td>
      <td className="am-kl-end"><span className="am-kl-todo"><KitchenOrderActions {...actions} /><KitchenOrderMore {...actions} /></span></td>
    </tr>
  );
}

export default function KitchenOrderList({ orders, controls, now, roomName, menuFilter, menuFilterControl, stageFilterControl,
  selectedCount, selectionFull, busy, selectAll, print, assign }: {
  orders: KitchenOrder[];
  controls: (order: KitchenOrder) => KitchenOrderControls;
  now: number | null;
  roomName: (order: KitchenOrder) => string | undefined;
  menuFilter: ReadonlySet<string> | null;
  menuFilterControl: ReactNode;
  stageFilterControl: ReactNode;
  selectedCount: number;
  selectionFull: boolean;
  busy: boolean;
  selectAll: (checked: boolean) => void;
  print: (order: KitchenOrder) => void;
  assign?: KitchenAssignControls;
}) {
  const allSelected = orders.length > 0 && selectedCount === orders.length;
  const groups = KITCHEN_STAGES.map(stage => ({ stage, orders: orders.filter(order => getKitchenStage(order.status) === stage) }))
    .filter(group => group.orders.length > 0);
  return (
    <div className="am-kl">
      <table className="am-kl-table" aria-label="주방 주문 리스트">
        <colgroup>
          <col className="am-kl-c-check" /><col className="am-kl-c-tab" /><col className="am-kl-c-no" /><col className="am-kl-c-time" />
          <col className="am-kl-c-el" /><col /><col className="am-kl-c-prog" /><col className="am-kl-c-todo" />
        </colgroup>
        <thead>
          <tr>
            <th className="am-kl-check">
              <AmCheck label="리스트 주문 전체 선택" disabled={busy || !orders.length}
                checked={allSelected} indeterminate={selectedCount > 0}
                onChange={() => selectAll(!allSelected && !selectionFull)} />
            </th>
            <th>테이블</th>
            <th>주문번호</th>
            <th>주문 시각</th>
            <th>경과</th>
            <th><span className="am-kl-th">{assign ? "메뉴 · 담당 · 깃발" : "메뉴 · 깃발"} {menuFilterControl}</span></th>
            <th><span className="am-kl-th">진행 {stageFilterControl}</span></th>
            <th className="am-kl-end">할 일</th>
          </tr>
        </thead>
        {groups.map(group => (
          <tbody key={group.stage} data-section={group.stage}>
            <tr className="am-kl-grp"><td colSpan={8}>{GROUPS[group.stage]} <i>{group.orders.length}</i></td></tr>
            {group.orders.map(order => (
              <KitchenOrderRow key={order.id} actions={controls(order)} now={now} room={roomName(order)} assign={assign}
                menuFilter={menuFilter} selectionFull={selectionFull} print={print} />
            ))}
          </tbody>
        ))}
        {!orders.length && <tbody><tr><td colSpan={8}><p className="am-kl-empty" role="status">조건에 맞는 주문이 없어요</p></td></tr></tbody>}
      </table>
    </div>
  );
}
