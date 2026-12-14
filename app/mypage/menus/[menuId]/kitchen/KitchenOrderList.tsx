import type { ReactNode } from "react";
import { AmImportantStar } from "@/components/renewal/AmImportantMark";
import { AmCheck } from "@/components/renewal/AmOpsWork";
import { AmOpsChip } from "@/components/renewal/AmOps";
import { getKitchenOptionLabels, getKitchenStage, kitchenMenuKey, KITCHEN_STAGES, type KitchenOrder, type KitchenStage } from "@/lib/kitchen-order";
import { KitchenItemFlag } from "./KitchenFlag";
import { KITCHEN_LATE_MINUTES, KitchenOrderActions, KitchenOrderClock, KitchenOrderElapsed, KitchenOrderMore, KitchenOrderPrint, kitchenElapsedMinutes, type KitchenOrderControls } from "./KitchenOrderCard";

/* 주방 리스트 (2026-12-13, user: "매거진 스타일 … 시안으로 맞추면 됨"): the same table as the current-orders list
   (OpsSubC 02) — one row per order grouped by stage, the menus as "수량 × 메뉴" lines with options in grey and the
   done flag, the stage as a pill and the next step on the right. */
const GROUPS: Record<KitchenStage, string> = { before: "조리 전", cooking: "조리 중", ready: "조리 완료 · 서빙 대기" };
const CHIPS: Record<KitchenStage, { label: string; tone: "neutral" | "info" | "success" }> = {
  before: { label: "조리 전", tone: "neutral" },
  cooking: { label: "조리 중", tone: "info" },
  ready: { label: "조리 완료", tone: "success" },
};

function KitchenOrderRow({ actions, now, room, selectionFull, menuFilter, print }: {
  actions: KitchenOrderControls;
  now: number | null;
  room?: string;
  selectionFull: boolean;
  menuFilter: ReadonlySet<string> | null;
  print: (order: KitchenOrder) => void;
}) {
  const { order, selected, busy, select, check, canManage } = actions;
  const stage = getKitchenStage(order.status);
  const items = order.items.filter(item => !menuFilter || menuFilter.has(kitchenMenuKey(item)));
  const chip = CHIPS[stage];
  return (
    <tr data-kitchen-order={order.id} data-selected={selected || undefined}>
      <td className="am-ops-otable-check">
        <AmCheck label={`주문 #${order.orderNumber} 선택`} checked={selected} disabled={busy || (!selected && selectionFull)} onChange={select} />
      </td>
      <td>
        <span className="am-ops-otable-point">
          <b><AmImportantStar mark={order.important} />{order.tableLabel}</b>
          {room ? <small>{room}</small> : null}
        </span>
        {order.important?.memo ? <span className="am-ops-klist-memo">{order.important.memo}</span> : null}
      </td>
      <td data-nowrap>
        <span className="am-ops-otable-no"><b>#{order.orderNumber}</b><KitchenOrderPrint order={order} print={print} /></span>
      </td>
      <td data-nowrap><KitchenOrderClock short createdAt={order.createdAt} />{(() => {
        // 경과: only while the order is open; 15분 넘으면 the red "n분 · 늦음" pill like the board and the order list.
        const minutes = stage === "ready" ? null : kitchenElapsedMinutes(order, now);
        if (minutes === null) return null;
        const text = <KitchenOrderElapsed order={order} now={now} />;
        return <> · {minutes >= KITCHEN_LATE_MINUTES ? <span className="am-ops-gt-late">{text} · 늦음</span> : text}</>;
      })()}</td>
      <td className="am-ops-klist-menu">
        {items.length ? <ul>
          {items.map(item => {
            const options = getKitchenOptionLabels(item.options);
            const extra = [item.priceNote, options.price, options.product].filter(Boolean).join(" · ");
            return <li key={item.id} data-done={item.done || undefined}>
              <span className="am-ops-klist-qty">{item.quantity}×</span>
              <span className="am-ops-klist-name">{item.name}{extra ? <small>{extra}</small> : null}</span>
              {stage !== "before" && <KitchenItemFlag name={item.name} done={item.done} busy={busy}
                change={canManage && stage === "cooking" ? done => check(item.id, done) : undefined} />}
            </li>;
          })}
        </ul> : "–"}
        {order.requestText ? <p className="am-ops-klist-req">요청 · {order.requestText}</p> : null}
      </td>
      <td><AmOpsChip tone={chip.tone}>{chip.label}</AmOpsChip></td>
      <td data-align="end"><span className="am-ops-otable-todo"><KitchenOrderActions {...actions} /><KitchenOrderMore {...actions} /></span></td>
    </tr>
  );
}

export default function KitchenOrderList({ orders, controls, now, roomName, menuFilter, menuFilterControl, stageFilterControl,
  selectedCount, selectionFull, busy, selectAll, print }: {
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
}) {
  const allSelected = orders.length > 0 && selectedCount === orders.length;
  const groups = KITCHEN_STAGES.map(stage => ({ stage, orders: orders.filter(order => getKitchenStage(order.status) === stage) }))
    .filter(group => group.orders.length > 0);
  return (
    <div className="am-ops-tablewrap am-ops-klist">
      <table className="am-ops-otable" aria-label="주방 주문 리스트">
        <thead>
          <tr>
            <th className="am-ops-otable-check">
              <AmCheck label="리스트 주문 전체 선택" disabled={busy || !orders.length}
                checked={allSelected} indeterminate={selectedCount > 0}
                onChange={() => selectAll(!allSelected && !selectionFull)} />
            </th>
            <th>테이블</th>
            <th>주문번호</th>
            <th>주문 시각 · 경과</th>
            <th><span className="am-ops-th">메뉴 {menuFilterControl}</span></th>
            <th><span className="am-ops-th">진행 {stageFilterControl}</span></th>
            <th data-align="end">할 일</th>
          </tr>
        </thead>
        {groups.map(group => (
          <tbody key={group.stage} data-section={group.stage}>
            <tr className="am-ops-otable-grp"><td colSpan={7}>{GROUPS[group.stage]} · {group.orders.length}</td></tr>
            {group.orders.map(order => (
              <KitchenOrderRow key={order.id} actions={controls(order)} now={now} room={roomName(order)}
                menuFilter={menuFilter} selectionFull={selectionFull} print={print} />
            ))}
          </tbody>
        ))}
        {!orders.length && <tbody><tr><td colSpan={7}><p className="am-ops-tempty" role="status">조건에 맞는 주문이 없어요</p></td></tr></tbody>}
      </table>
    </div>
  );
}
