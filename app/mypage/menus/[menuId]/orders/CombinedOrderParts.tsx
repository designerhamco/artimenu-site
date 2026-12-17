"use client";

import { useRef, useState } from "react";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/app/components/ui/popover";
import { CaretDown } from "@/app/components/ui/site-arrow";
import { Check, CircleAlert, Link2, X } from "@/app/components/ui/site-icon";
import { formatAmount } from "@/components/mypage/OrderReceipt";
import { orderTileState } from "@/components/mypage/OrderCardSummary";
import type { OrderDashboardOrder } from "@/lib/server/order-management-service";

/*
 * 결합 주문 서랍 (2026-12-16, canvas OpsCounterCombine A; user: "A안으로"): the title names the combined tables
 * ("T1 + T2 + T5"), a summary row per table (progress and amount; press = jump to that table), table groups with one
 * amount each, and one amount to collect at the bottom with the reason 결합 결제하기 is still off. Styles: ops-combine.css.
 */

type Order = OrderDashboardOrder;
export type CombinedSection = { id: string; label: string; orders: Order[] };

const live = (order: Order) => order.status !== "cancelled";
export const sectionAmount = (section: CombinedSection) => section.orders.filter(live).reduce((sum, order) => sum + order.totalAmount, 0);

export function CombinedHead({ sections, ordered, roomName, onClose, headRef }: {
  sections: CombinedSection[];
  ordered: Order[];
  roomName?: string;
  onClose?: () => void;
  headRef: React.Ref<HTMLHeadingElement>;
}) {
  const first = ordered.reduce<string | null>((min, order) => !min || order.createdAt < min ? order.createdAt : min, null);
  const clock = first ? new Intl.DateTimeFormat("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Seoul" }).format(new Date(first)) : null;
  const names = sections.map(section => section.label).join(" + ");
  return (
    <div className="am-cg-h" data-popup={onClose ? undefined : ""}>
      <div className="am-cg-k">
        <span>{[roomName, "결합", clock ? `첫 주문 ${clock}` : null].filter(Boolean).join(" · ")}</span>
        {onClose ? <button type="button" className="am-ops-iconbtn" aria-label={`${names} 주문 서랍 닫기`} onClick={onClose}><X aria-hidden="true" /></button> : null}
      </div>
      {/* In the popup (no close button here) the dialog title already names the tables. */}
      <h3 ref={headRef} tabIndex={-1} className={onClose ? "am-cg-t" : "sr-only"}><Link2 aria-hidden="true" /><span>{names}</span></h3>
      <p className="am-cg-m">테이블 {sections.length}곳 · 주문 {ordered.filter(live).length}건</p>
    </div>
  );
}

export function CombinedSummary({ sections, jump }: { sections: CombinedSection[]; jump: (id: string) => void }) {
  return (
    <ul className="am-cg-sum" aria-label="테이블별 요약">
      {sections.map(section => {
        const orders = section.orders.filter(live);
        const served = orders.filter(order => order.status === "served").length;
        const open = orders.filter(order => order.status !== "served");
        const lead = open[open.length - 1] ?? open[0];
        const state = lead ? orderTileState(lead.status, false, lead.acceptStage) : null;
        return (
          <li key={section.id}>
            <button type="button" onClick={() => jump(section.id)}>
              <b>{section.label}</b>
              <span>
                <span className="am-cg-dot" data-tone={state?.tone ?? "served"}>{state ? state.label : "서빙 완료"} {served} / {orders.length}</span>
                <small>주문 {orders.length}건{open.length ? ` · ${open.map(order => `#${order.orderNumber}`).join(", ")} 남음` : ""}</small>
              </span>
              <em>{sectionAmount(section).toLocaleString("ko-KR")}</em>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Why 결합 결제하기 cannot be pressed yet, naming the first table and order still on its way. */
export function CombinedPayReason({ sections, ordered, ready }: { sections: CombinedSection[]; ordered: Order[]; ready: boolean }) {
  const orders = ordered.filter(live);
  const served = orders.filter(order => order.status === "served").length;
  if (ready) return <p className="am-cg-why" data-ok=""><Check aria-hidden="true" />모두 서빙 완료 · 한 번에 결제할 수 있어요</p>;
  const open = sections.flatMap(section => section.orders.filter(live).filter(order => order.status !== "served").map(order => ({ section, order })));
  if (!open.length) return null;
  const [{ section, order }] = open;
  const state = orderTileState(order.status, false, order.acceptStage).label;
  return (
    <p className="am-cg-why"><CircleAlert aria-hidden="true" />
      <span><b>{section.label} #{order.orderNumber}</b>{open.length > 1 ? ` 외 ${open.length - 1}건이 아직 서빙 전이에요.` : ` ${state}이에요.`} 다 서빙되면 결합 결제할 수 있어요 · 서빙 완료 {served} / {orders.length}</span>
    </p>
  );
}

/**
 * 주문 추가 for a combined table: pick which table first. The list opens beside the whole drawer foot (2026-12-17,
 * user: it covered the "모두 서빙…" line): to its left when the drawer is a side column (from 1280px), above it otherwise,
 * so it never covers the amount, the reason line or the pay button.
 */
export function CombinedAddOrder({ sections, disabled, onAdd }: { sections: CombinedSection[]; disabled: boolean; onAdd: (tableId: string, button: HTMLButtonElement) => void }) {
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState<"left" | "top">("top");
  const footRef = useRef<HTMLElement | null>(null);
  const onOpenChange = (next: boolean) => {
    if (next) setSide(window.matchMedia("(min-width: 1280px)").matches ? "left" : "top");
    setOpen(next);
  };
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverAnchor virtualRef={footRef as React.RefObject<HTMLElement>} />
      <PopoverTrigger asChild>
        <button type="button" className="am-cg-link" disabled={disabled} ref={node => { footRef.current = node?.closest<HTMLElement>(".am-cg-f") ?? node; }}>주문 추가<CaretDown aria-hidden="true" /></button>
      </PopoverTrigger>
      <PopoverContent className="am-cg-pick" side={side} align={side === "left" ? "end" : "start"} alignOffset={side === "left" ? 0 : 24} sideOffset={8} collisionPadding={12}>
        <p className="am-cg-pick-h">어느 테이블에 받을까요?</p>
        {sections.map(section => (
          <button key={section.id} type="button" onClick={event => { setOpen(false); onAdd(section.id, event.currentTarget); }}>
            <span>{section.label}</span><small>주문 {section.orders.filter(live).length}건</small>
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}

export function CombinedSectionHead({ section }: { section: CombinedSection }) {
  return (
    <div className="am-cg-sh">
      <h4>{section.label}<small>주문 {section.orders.filter(live).length}건</small></h4>
      <b>{formatAmount(sectionAmount(section))}</b>
    </div>
  );
}
