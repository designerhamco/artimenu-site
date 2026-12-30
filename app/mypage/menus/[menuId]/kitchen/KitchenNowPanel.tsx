"use client";

import { useState } from "react";
import AmDialog from "@/components/renewal/AmDialog";
import { ChevronDown } from "@/app/components/ui/site-arrow";
import { X } from "@/app/components/ui/site-icon";
import OrderCookingFlag from "@/components/mypage/OrderCookingFlag";
import { formatKoreanClockTime } from "@/lib/korean-date-time";
import { KitchenAvatar } from "./KitchenAssignee";
import type { KitchenAssignee } from "@/lib/kitchen-assignee";
import { getKitchenNowRows, KITCHEN_STAGE_LABELS, type KitchenOrder } from "@/lib/kitchen-order";

/**
 * 지금 만들 것 (renewal C, OpsSubC2 04): every menu still to make, with a flag that completes the oldest cooking
 * order's line of that menu (the same flag as on the ticket). Unfolding a row shows each order's line and flag;
 * lines of orders not started yet stay dimmed. 오늘 서빙 완료 opens today's served orders, which left the board.
 */
export default function KitchenNowPanel({ orders, served, menuFilter, canManage, busy, check, close, people }: {
  /** 조리 담당 (2026-12-16): who makes the menus still open, shown as small marks beside the name. */
  people?: KitchenAssignee[] | null;
  orders: readonly KitchenOrder[];
  served: readonly KitchenOrder[];
  menuFilter: ReadonlySet<string> | null;
  canManage: boolean;
  busy: boolean;
  check: (orderId: string, itemId: string, checked: boolean) => void;
  close: () => void;
}) {
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());
  const [servedOpen, setServedOpen] = useState(false);
  const rows = getKitchenNowRows(orders, menuFilter);
  const toggle = (key: string) => setOpen(current => {
    const next = new Set(current);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });

  return (
    <aside className="am-kn" aria-label="지금 만들 것">
      <div className="am-kn-head">
        <p className="am-kn-title">지금 만들 것</p>
        <button type="button" className="am-kt-x" aria-label="지금 만들 것 닫기" onClick={close}><X aria-hidden="true" /></button>
      </div>
      {canManage && rows.length ? <p className="am-kn-lead">깃발을 누르면 먼저 들어온 주문부터 완성돼요</p> : null}
      {rows.length ? (
        <ul className="am-kn-list">
          {rows.map(row => {
            const left = row.total - row.done;
            const tables = [...new Set(row.entries.map(entry => entry.tableLabel))];
            const stages = new Set(row.entries.map(entry => entry.stage));
            const where = `${tables.slice(0, 3).join(" · ")}${tables.length > 3 ? ` 외 ${tables.length - 3}` : ""}${stages.size === 1 && left ? ` · ${KITCHEN_STAGE_LABELS[[...stages][0]]}` : ""}`;
            const expanded = open.has(row.key);
            const percent = (value: number) => `${Math.round(value / row.total * 100)}%`;
            return (
              <li key={row.key} className="am-kn-row" data-finished={left === 0 || undefined}>
                {row.next && canManage ? (
                  <button type="button" className="am-kt-flag" aria-label={`${row.name} 하나 완성`} aria-disabled={busy || undefined}
                    title="먼저 들어온 주문부터 완성으로 표시" onClick={() => { if (!busy && row.next) check(row.next.orderId, row.next.itemId, true); }}>
                    <OrderCookingFlag done={false} />
                  </button>
                ) : (
                  <span className="am-kt-flag" data-static="" role="img" aria-label={left === 0 ? `${row.name} 모두 완성` : `${row.name} 조리 시작 전`}
                    title={left === 0 ? undefined : "조리 시작 전이에요"} data-waiting={left > 0 || undefined}>
                    <OrderCookingFlag done={left === 0} />
                  </span>
                )}
                <span className="am-kn-name"><b>{row.name}{(() => {
                  if (!people || people.length < 2) return null;
                  const who = new Set<string>();
                  for (const entry of row.entries) {
                    if (entry.done) continue;
                    const item = orders.find(order => order.id === entry.orderId)?.items.find(line => line.id === entry.itemId);
                    for (const id of item?.splits?.length ? item.splits.filter(split => !split.done).map(split => split.assignee) : [item?.assignee ?? null]) if (id) who.add(id);
                  }
                  const marks = people.filter(person => who.has(person.userId));
                  return marks.length ? <span className="am-kt-stack am-kn-who" aria-label={`담당 ${marks.map(person => person.name).join(", ")}`}>
                    {marks.slice(0, 3).map(person => <KitchenAvatar key={person.userId} person={person} size={18} />)}</span> : null;
                })()}</b><small>{where}</small></span>
                <span className="am-kn-count"><b>{left}</b><small>남음 / {row.total}</small></span>
                <button type="button" className="am-kn-fold" aria-expanded={expanded} aria-label={`${row.name} 주문별로 보기`} onClick={() => toggle(row.key)}>
                  <ChevronDown aria-hidden="true" />
                </button>
                <span className="am-kn-meter" aria-hidden="true">
                  <i style={{ width: percent(row.done) }} data-part="done" />
                  <i style={{ width: percent(row.cooking) }} data-part="cooking" />
                  <i style={{ width: percent(row.before) }} data-part="before" />
                </span>
                {expanded ? (
                  <ul className="am-kn-sub">
                    {row.entries.map(entry => {
                      const label = `${entry.tableLabel} · ${KITCHEN_STAGE_LABELS[entry.stage]}`;
                      return (
                        <li key={entry.itemId} data-stage={entry.stage}>
                          <span>{label}</span>
                          <span className="am-kn-qty">{entry.quantity}개</span>
                          {canManage && entry.stage === "cooking" ? (
                            <button type="button" className="am-kt-flag" aria-pressed={entry.done} aria-disabled={busy || undefined}
                              aria-label={`${row.name} ${label} 완성`} title={entry.done ? "완성 되돌리기" : "완성으로 표시"}
                              onClick={() => { if (!busy) check(entry.orderId, entry.itemId, !entry.done); }}>
                              <OrderCookingFlag done={entry.done} />
                            </button>
                          ) : (
                            <span className="am-kt-flag" data-static="" role="img" aria-label={entry.done ? `${label} 완성` : `${label} 미완성`}
                              title={entry.stage === "before" ? "조리 시작 전이에요" : undefined} data-waiting={entry.stage === "before" || undefined}>
                              <OrderCookingFlag done={entry.done} />
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : <p className="am-kn-empty">만들 메뉴가 없어요</p>}
      <button type="button" className="am-kn-served" onClick={() => setServedOpen(true)} disabled={!served.length}>
        <span>오늘 서빙 완료</span><b>{served.length.toLocaleString("ko-KR")}건</b>
      </button>
      <AmDialog open={servedOpen} onOpenChange={setServedOpen} surface="ops" title="오늘 서빙 완료" subtitle={`${served.length.toLocaleString("ko-KR")}건 · 서빙까지 끝나 보드에서 빠진 주문이에요`}>
        <ul className="am-kn-served-list">
          {[...served].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).map(order => (
            <li key={order.id}>
              <b>#{order.orderNumber}</b>
              <span className="am-kn-served-table">{order.tableLabel}</span>
              <span className="am-kn-served-items">{order.items.map(item => `${item.quantity} × ${item.name}`).join(", ")}</span>
              <span className="am-ops-muted">{formatKoreanClockTime(order.createdAt)?.slice(0, 5)} 주문</span>
            </li>
          ))}
        </ul>
      </AmDialog>
    </aside>
  );
}
