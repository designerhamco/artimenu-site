"use client";

import { useId, useRef, useState, useTransition } from "react";
import { Link2 } from "@/app/components/ui/site-icon";
import { formatAmount } from "@/components/mypage/OrderReceipt";
import type { OrderSettlementIntent } from "@/lib/order-settlement";
import { initialOrderManagementActionState, type OrderManagementActionState } from "./action-state";
import { amButtonClass, AmButton, AmField, AmNotice, AmSelect } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import type { PointOrderMutation } from "./OrderPointOperationDialog";

export function SettlementButtons({ intent, disabled, open, reason }: {
  intent: OrderSettlementIntent | undefined; disabled: boolean;
  open: (intent: OrderSettlementIntent, button: HTMLButtonElement) => void;
  /** Why 주문 결합 cannot be pressed (2026-12-13): shown on the button. */
  reason?: string;
}) {
  // 결합 해제 shows only for a combined table; otherwise 주문 결합 says why it is off.
  if (intent?.action === "release") return <button type="button" className={amButtonClass({ size: "sm" })} disabled={disabled}
    onClick={event => open(intent, event.currentTarget)}>결합 해제</button>;
  const off = disabled || intent?.action !== "combine";
  return <button type="button" className={amButtonClass({ size: "sm" })} disabled={off} aria-disabled={off || undefined}
    title={off ? reason ?? "결제 전 주문이 있는 테이블을 2곳 이상 골라 주세요." : undefined}
    onClick={event => { if (intent) open(intent, event.currentTarget); }}>주문 결합 <Link2 aria-hidden="true" /></button>;
}

const titles = { combine: "주문 결합", release: "결합 해제", pay: "결합 결제하기" };

export default function OrderSettlementDialog({ intent, menuSiteId, mutateAction, close, onSuccess, onCloseAutoFocus }: {
  intent: OrderSettlementIntent;
  menuSiteId: string;
  mutateAction: PointOrderMutation;
  close: () => void;
  onSuccess: (result: OrderManagementActionState) => void;
  onCloseAutoFocus: (event: Event) => void;
}) {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const request = useRef("");
  const paying = intent.action === "pay";
  const formId = useId();

  function submit(input: FormData) {
    if (pending) return;
    setError("");
    request.current ||= crypto.randomUUID();
    input.set("requestId", request.current);
    input.set("intent", intent.action);
    input.set("menuSiteId", menuSiteId);
    input.set("expectedTotal", String(intent.total));
    if (intent.groupId) input.set("groupId", intent.groupId);
    intent.tableIds.forEach(id => input.append("tableIds", id));
    intent.orderIds.forEach(id => input.append("orderIds", id));
    startTransition(async () => {
      try {
        const result = await mutateAction(initialOrderManagementActionState, input);
        if (result.status === "success") onSuccess(result);
        else setError(result.message);
      } catch {
        setError("저장 결과를 확인하지 못했어요. 같은 내용으로 다시 시도해 주세요.");
      }
    });
  }
  return (
    <AmDialog open onOpenChange={open => { if (!open) close(); }} busy={pending} size="sm" surface="ops" onCloseAutoFocus={onCloseAutoFocus}
      title={titles[intent.action]}
      footer={<>
        <AmButton disabled={pending} onClick={close}>취소</AmButton>
        <AmButton type="submit" form={formId} variant="primary" disabled={pending}>{paying ? "결제 완료 기록" : titles[intent.action]}</AmButton>
      </>}>
      <form id={formId} action={submit} className="am-ops-dlg" aria-busy={pending} data-order-settlement-dialog>
        <ul className="am-ops-dlg-tags" aria-label="선택한 테이블">
          {intent.tableLabels.map((label, index) => <li key={intent.tableIds[index]}>{label}</li>)}
        </ul>
        {intent.action === "combine" && <p className="am-ops-dlg-note">두 테이블 주문을 한 번에 결제해요. 나중에 결합 해제할 수 있어요.</p>}
        {intent.action !== "release" && <dl className="am-kv"><div className="am-kv-total">
          <dt>합계 · 주문 {intent.orderIds.length}건</dt><dd>{formatAmount(intent.total)}</dd>
        </div></dl>}
        {paying && <AmField htmlFor={`${formId}-method`} label="외부에서 결제한 방법">
          <AmSelect id={`${formId}-method`} name="method" disabled={pending}>
            <option value="manual_card">기존 카드 단말기</option>
            <option value="manual_cash">현금</option>
          </AmSelect>
        </AmField>}
        {error && <AmNotice tone="error" role="alert">{error}</AmNotice>}
      </form>
    </AmDialog>
  );
}
