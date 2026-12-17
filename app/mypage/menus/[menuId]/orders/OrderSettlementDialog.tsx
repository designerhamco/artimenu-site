"use client";

import { useId, useRef, useState, useTransition } from "react";
import { Link2 } from "@/app/components/ui/site-icon";
import { formatAmount } from "@/components/mypage/OrderReceipt";
import type { OrderSettlementIntent } from "@/lib/order-settlement";
import { initialOrderManagementActionState, type OrderManagementActionState } from "./action-state";
import { amButtonClass, AmButton, AmNotice } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { useNativeCardTerminal } from "@/components/mypage/useNativeCardTerminal";
import CardPayHint from "@/components/mypage/CardPayHint";
import { CardInstallmentSelect, canChooseCardInstallment } from "@/components/mypage/CardInstallmentSelect";
import { payWithNativeCardTerminal, rememberCardApproval, type NativeCardApproval, withRoParticle } from "@/lib/native-app";
import { PaymentMethodChoice, type PointOrderMutation } from "./OrderPointOperationDialog";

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
  // 결합 결제 through the ArtiMenu app's payment app (2026-12-17, as the single-table payment): with 카드 chosen the
  // button opens the payment app for the combined total first and records the payment only after it approves. The
  // same request id and approval are reused on a retry, so a failed record never charges the card twice.
  const { terminal } = useNativeCardTerminal();
  const [method, setMethod] = useState("manual_card");
  const [installment, setInstallment] = useState(0);
  const [card, setCard] = useState<{ pending: boolean; approval?: NativeCardApproval; error?: string }>({ pending: false });
  const approvalRef = useRef<NativeCardApproval | null>(null);
  const viaTerminal = paying && terminal !== null && method === "manual_card" && !card.approval;
  const busy = pending || card.pending;

  function submit(input: FormData) {
    if (busy) return;
    setError("");
    if (viaTerminal && !approvalRef.current) {
      setCard({ pending: true });
      payWithNativeCardTerminal(intent.total, installment).then(approval => {
        approvalRef.current = approval;
        setCard({ pending: false, approval });
        record(input);
      }, (cause: unknown) => {
        setCard({ pending: false, error: cause instanceof Error ? cause.message : "카드 결제를 하지 못했어요." });
      });
      return;
    }
    record(input);
  }

  function record(input: FormData) {
    request.current ||= crypto.randomUUID();
    input.set("requestId", request.current);
    input.set("intent", intent.action);
    input.set("menuSiteId", menuSiteId);
    input.set("expectedTotal", String(intent.total));
    if (intent.groupId) input.set("groupId", intent.groupId);
    intent.tableIds.forEach(id => input.append("tableIds", id));
    intent.orderIds.forEach(id => input.append("orderIds", id));
    const approval = approvalRef.current;
    if (approval) {
      input.set("method", "manual_card");
      input.set("cardApprovalNo", approval.approvalNo);
      input.set("cardApprovalDate", approval.approvalDate);
      input.set("cardApprovalAmount", String(approval.amount));
    }
    startTransition(async () => {
      try {
        const result = await mutateAction(initialOrderManagementActionState, input);
        if (result.status === "success") {
          // Keep the approval on this device too, so 환불 후 취소 can fill it in even before the server copy is read.
          if (approval) rememberCardApproval(intent.orderIds, approval);
          onSuccess(result);
        }
        else setError(result.message);
      } catch {
        setError("저장 결과를 확인하지 못했어요. 같은 내용으로 다시 시도해 주세요.");
      }
    });
  }
  return (
    <AmDialog open onOpenChange={open => { if (!open) close(); }} busy={busy} size="sm" surface="ops" onCloseAutoFocus={onCloseAutoFocus}
      title={titles[intent.action]}
      footer={<>
        <AmButton disabled={busy} onClick={close}>취소</AmButton>
        <AmButton type="submit" form={formId} variant="primary" disabled={busy} data-ops-key={paying || undefined}>
          {!paying ? titles[intent.action] : card.pending ? "결제 앱에서 결제 중…" : viaTerminal ? "카드 단말기로 결제" : "결제했어요"}
        </AmButton>
      </>}>
      <form id={formId} action={submit} className="am-pp-form" aria-busy={busy} data-order-settlement-dialog>
        <ul className="am-pp-tags" aria-label="선택한 테이블">
          {intent.tableLabels.map((label, index) => <li key={intent.tableIds[index]}>{label}</li>)}
        </ul>
        {intent.action === "combine" && <p className="am-pp-note">두 테이블 주문을 한 번에 결제해요. 나중에 결합 해제할 수 있어요.</p>}
        {intent.action !== "release" && <dl className="am-kv"><div className="am-kv-total">
          <dt>합계 · 주문 {intent.orderIds.length}건</dt><dd>{formatAmount(intent.total)}</dd>
        </div></dl>}
        {paying && <PaymentMethodChoice onMethodChange={setMethod} locked={Boolean(card.approval) || card.pending} />}
        {paying && <CardInstallmentSelect id={`${formId}-installment`} value={installment} onChange={setInstallment}
          show={viaTerminal && canChooseCardInstallment(terminal, intent.total)} disabled={busy} />}
        {viaTerminal && terminal && !card.error && <AmNotice tone="info">카드는 {withRoParticle(terminal.name)} 결제해요{terminal.testMode ? " (시험 서버)" : ""}. 승인되면 결제 완료로 기록해요.</AmNotice>}
        {paying && !terminal && method === "manual_card" && <CardPayHint menuSiteId={menuSiteId} amount={intent.total} />}
        {card.error && <AmNotice tone="error" role="alert">{card.error}</AmNotice>}
        {card.approval && <AmNotice tone={error ? "warning" : "success"} role="status">
          카드 승인 완료 · {card.approval.cardName ? `${card.approval.cardName} · ` : ""}승인번호 {card.approval.approvalNo}
          {error && ". 결제 기록만 남지 않았어요. ‘결제했어요’를 다시 눌러 기록해 주세요."}
        </AmNotice>}
        {error && <AmNotice tone="error" role="alert">{error}</AmNotice>}
      </form>
    </AmDialog>
  );
}
