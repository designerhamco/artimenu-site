import type { ReactNode } from "react";
import { AmImportantStar } from "@/components/renewal/AmImportantMark";
import { AmCheck } from "@/components/renewal/AmOpsWork";
import { AmOpsChip, amStageTone } from "@/components/renewal/AmOps";
import { getKitchenOptionLabels, getKitchenStage, kitchenMenuKey, KITCHEN_STAGE_LABELS, type KitchenOrder } from "@/lib/kitchen-order";
import { KitchenItemFlag } from "./KitchenFlag";
import { KitchenOrderActions, KitchenOrderClock, KitchenOrderElapsed, KitchenOrderMore, KitchenOrderPrint, type KitchenOrderControls } from "./KitchenOrderCard";

function KitchenOrderRows({ actions, now, room, selectionFull, menuFilter, print }: {
  actions: KitchenOrderControls;
  now: number | null;
  room?: string;
  selectionFull: boolean;
  menuFilter: ReadonlySet<string> | null;
  print: (order: KitchenOrder) => void;
}) {
  const { order, selected, busy, select, check, canManage } = actions;
  const stage = getKitchenStage(order.status);
  const items = order.items.map((item, index) => ({ item, index }))
    .filter(({ item }) => !menuFilter || menuFilter.has(kitchenMenuKey(item)));
  const rows = items.length ? items : [{ item: null, index: 0 }];
  return (
    <tbody data-group data-kitchen-order={order.id}>
      {rows.map(({ item, index }, rowIndex) => {
        const first = rowIndex === 0;
        const span = rows.length;
        const options = item ? getKitchenOptionLabels(item.options) : null;
        return (
          <tr key={item?.id ?? order.id}>
            {first && (
              <>
                <td rowSpan={span} data-align="center">
                  <AmCheck label={`주문 #${order.orderNumber} 선택`} checked={selected}
                    disabled={busy || (!selected && selectionFull)} onChange={select} />
                </td>
                <td rowSpan={span}>{room ?? "–"}</td>
                <td rowSpan={span}><AmImportantStar mark={order.important} />{order.tableLabel}{order.important?.memo ? <span className="am-ops-important-inline"> · {order.important.memo}</span> : null}</td>
                <td rowSpan={span}>
                  <span className="am-ops-actions">
                    <b>#{order.orderNumber}</b>
                    <KitchenOrderPrint order={order} print={print} />
                  </span>
                </td>
                <td rowSpan={span}><KitchenOrderClock createdAt={order.createdAt} /></td>
                <td rowSpan={span}><KitchenOrderElapsed order={order} now={now} /></td>
              </>
            )}
            <td>
              {item ? (
                <div className="am-ops-actions">
                  <span>{menuFilter ? `${index + 1}) ` : null}{item.name}{item.priceNote ? ` (${item.priceNote})` : ""}</span>
                  {stage !== "before" && <KitchenItemFlag name={item.name} done={item.done} busy={busy}
                    change={canManage && stage === "cooking" ? done => check(item.id, done) : undefined} />}
                </div>
              ) : "–"}
            </td>
            <td>{options?.product || "–"}</td>
            <td>{options?.price || "–"}</td>
            <td data-align="center">{item?.quantity ?? "–"}</td>
            {first && (
              <>
                <td rowSpan={span}>
                  <AmOpsChip tone={amStageTone(stage === "before" ? "received" : stage)}>{KITCHEN_STAGE_LABELS[stage]}</AmOpsChip>
                </td>
                <td rowSpan={span}><span className="am-ops-actions"><KitchenOrderActions {...actions} /><KitchenOrderMore {...actions} /></span></td>
              </>
            )}
          </tr>
        );
      })}
    </tbody>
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
  return (
    <div className="am-ops-tablewrap">
    <table className="am-ops-table" data-density="dense" aria-label="주방 주문 리스트">
      <thead>
        <tr>
          <th data-align="center">
            <AmCheck label="리스트 주문 전체 선택" disabled={busy || !orders.length}
              checked={allSelected} indeterminate={selectedCount > 0}
              onChange={() => selectAll(!allSelected && !selectionFull)} />
          </th>
          <th>룸</th>
          <th>테이블/키오스크</th>
          <th>주문번호</th>
          <th>주문시각</th>
          <th>경과시간</th>
          <th><span className="am-ops-th">메뉴명 {menuFilterControl}</span></th>
          <th>상품옵션</th>
          <th>가격옵션</th>
          <th data-align="center">수량</th>
          <th><span className="am-ops-th">상태 {stageFilterControl}</span></th>
          <th data-align="center">처리</th>
        </tr>
      </thead>
      {orders.map(order => (
        <KitchenOrderRows key={order.id} actions={controls(order)} now={now} room={roomName(order)}
          menuFilter={menuFilter} selectionFull={selectionFull} print={print} />
      ))}
      {!orders.length && <tbody><tr><td colSpan={12}><p className="am-ops-muted" role="status">주문이 없습니다.</p></td></tr></tbody>}
    </table>
    </div>
  );
}
