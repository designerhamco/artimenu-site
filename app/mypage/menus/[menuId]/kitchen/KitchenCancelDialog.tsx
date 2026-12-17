"use client";

import { useId, useState } from "react";
import { amButtonClass, AmNotice } from "@/components/renewal";
import { CardRefundCancelFields, CardRefundCancelNotices, cardRefundButtonLabel, useCardRefundCancel } from "@/components/mypage/CardRefundCancel";
import AmDialog from "@/components/renewal/AmDialog";
import type { KitchenOrder } from "@/lib/kitchen-order";

/** Quick reasons a kitchen gives most; 기타 asks for the words. Saved as the order's 취소 사유 like the order screen. */
export const KITCHEN_CANCEL_REASONS = ["재료가 떨어졌어요", "손님이 취소를 요청했어요", "잘못 들어온 주문이에요"] as const;

const clock = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hourCycle: "h23", hour: "2-digit", minute: "2-digit" });
/** "T7 · 트러플 파스타 2 · 19:41 주문": the one line under the title (OpsSubC3 11-2). */
function describe(order: KitchenOrder) {
  const first = order.items[0];
  const items = first ? `${first.name} ${first.quantity}${order.items.length > 1 ? ` 외 ${order.items.length - 1}` : ""}` : "";
  const time = Number.isNaN(Date.parse(order.createdAt)) ? "" : `${clock.format(new Date(order.createdAt))} 주문`;
  return [order.tableLabel, items, time].filter(Boolean).join(" · ");
}

/** Kitchen cancel popup (OpsSubC3 11-2): boxed reasons (the chosen one a 2px black edge), a gray refund note, 돌아가기 / 주문 취소. */
export default function KitchenCancelDialog({ menuSiteId, order, busy: saving, error, onClose, onConfirm }: {
  menuSiteId: string;
  order: KitchenOrder | undefined;
  busy: boolean;
  error?: string;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const prefix = useId();
  const [choice, setChoice] = useState<string>(KITCHEN_CANCEL_REASONS[0]);
  const [other, setOther] = useState("");
  const reason = choice === "other" ? other.trim() : choice;
  // Recorded as paid at the counter: the same popup becomes 환불 후 취소 (the store returns the money itself).
  // 손님이 휴대폰으로 낸 온라인 결제(paid)는 토스로 바로 환불된다.
  const online = order?.paymentStatus === "paid";
  const paid = order?.paymentStatus === "manual_paid" || online;
  // A card payment inside the ArtiMenu app: cancel the approval through the payment app before the refund is recorded.
  const card = useCardRefundCancel(menuSiteId, paid && !online ? order : undefined);
  const busy = saving || card.busy;
  const confirm = () => { void card.run().then(ok => { if (ok) onConfirm(reason); }); };
  return <AmDialog open={Boolean(order)} onOpenChange={open => { if (!open) onClose(); }} busy={busy} size="sm" surface="ops"
    title={order ? `#${order.orderNumber} 주문을 취소할까요?` : "주문을 취소할까요?"} subtitle={order ? describe(order) : undefined}
    footer={<>
      <button type="button" className={amButtonClass()} disabled={busy} onClick={onClose}>돌아가기</button>
      <button type="button" className={amButtonClass({ variant: "danger-fill" })} disabled={busy || !reason} aria-busy={busy}
        onClick={confirm}>{card.busy ? cardRefundButtonLabel(card, "") : saving ? "취소하는 중" : paid ? cardRefundButtonLabel(card, "환불 후 취소") : "주문 취소"}</button>
    </>}>
    <fieldset className="am-ops-kcancel">
      <legend className="sr-only">취소 사유</legend>
      {[...KITCHEN_CANCEL_REASONS, "other" as const].map(value => <label key={value} className="am-ops-kcancel-row" data-on={choice === value ? "" : undefined}>
        <input type="radio" name={`${prefix}-reason`} value={value} checked={choice === value} disabled={busy} onChange={() => setChoice(value)} />
        <span>{value === "other" ? "기타 (직접 쓰기)" : value}</span>
      </label>)}
      {choice === "other" ? <input className="am-input" aria-label="기타 취소 사유" value={other} maxLength={500} autoFocus disabled={busy}
        placeholder="취소 사유를 적어 주세요" onChange={event => setOther(event.target.value)} /> : null}
    </fieldset>
    {online ? <p className="am-ops-kcancel-note" data-paid=""><b>휴대폰으로 결제한 주문이에요 · {order ? order.totalAmount.toLocaleString("ko-KR") : 0}원을 토스로 바로 환불해요</b>
      <span>손님 카드로 전액 취소돼요(카드사에 따라 3~5일). 취소하면 오늘 매출에서 빠져요.</span></p>
    : paid && card.applies ? <>
      <p className="am-ops-kcancel-note" data-paid=""><b>카드로 결제한 주문이에요 · {order ? order.totalAmount.toLocaleString("ko-KR") : 0}원</b>
        <span>취소하면 환불로 기록되고 오늘 매출에서 빠져요.</span></p>
      <CardRefundCancelFields card={card} idPrefix={prefix} disabled={saving} />
    </>
    : paid ? <p className="am-ops-kcancel-note" data-paid=""><b>결제한 주문이에요 · {order ? order.totalAmount.toLocaleString("ko-KR") : 0}원을 손님에게 돌려 주세요</b>
      <span>아티메뉴는 돈을 옮기지 않아요. 취소하면 환불로 기록되고 오늘 매출에서 빠져요.</span></p>
    : <p className="am-ops-kcancel-note"><b>결제 전 주문이라 환불할 금액은 없어요</b>
      <span>취소하면 카운터와 픽업 요청에서도 빠지고, 주문 이력에 취소 사유가 남아요.</span></p>}
    <CardRefundCancelNotices card={card} recordFailed={Boolean(error)} retryLabel="환불 후 취소" />
    {error ? <AmNotice tone="error" role="alert">{error}</AmNotice> : null}
  </AmDialog>;
}
