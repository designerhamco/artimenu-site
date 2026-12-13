"use client";

import { useEffect, useEffectEvent, useState, useTransition } from "react";
import { MessageCircle } from "@/app/components/ui/site-icon";
import { amButtonClass, AmButton, AmNotice } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import type { OrderAlimtalkAction, OrderAlimtalkDetails, OrderAlimtalkRequest } from "@/lib/order-ready-alimtalk";

const labels = { pending: "발송 결과 확인 중", sent: "발송 완료", failed: "발송 실패" };

export default function OrderAlimtalkCell({ details, orderId, orderNumber, orderStatus, action, inOrderDetail = false, autoCheck = true }: {
  details?: OrderAlimtalkDetails;
  orderId: string;
  orderNumber: number;
  orderStatus: string;
  action?: OrderAlimtalkAction;
  inOrderDetail?: boolean;
  autoCheck?: boolean;
}) {
  const [error, setError] = useState<string>();
  const [confirm, setConfirm] = useState(false);
  const [working, start] = useTransition();
  const attempt = details?.attempt;
  const pendingId = attempt?.status === "pending" ? attempt.id : undefined;

  function update(intent: OrderAlimtalkRequest["intent"]) {
    if (!action || working) return;
    setError(undefined);
    start(async () => {
      try {
        const result = await action({ orderId, intent, expectedAttemptId: attempt?.id ?? null });
        if (result.error) {
          setError(result.error);
        } else if (intent === "send") {
          setConfirm(false);
        }
      } catch {
        setError("알림톡 결과를 불러오지 못했습니다. 다시 시도해 주세요.");
      }
    });
  }

  const checkResult = useEffectEvent(() => update("check"));
  const canCheck = Boolean(action && pendingId);
  useEffect(() => {
    if (!canCheck || !autoCheck || working || error) return;
    const timer = window.setTimeout(checkResult, 3_000);
    return () => window.clearTimeout(timer);
  }, [autoCheck, canCheck, pendingId, working, error]);

  // 2026-12-13 (user: "엉망진창"): a store without a working 알림톡 channel shows nothing here — no "사용 불가" words in
  // the list and no grey 알림톡 button in the order panel. A message already tried still shows its result.
  if (!attempt && (!details || !details.sendingEnabled) && details?.blocked !== "balance") return null;

  const canSend = Boolean(action && details?.sendingEnabled && details.maskedPhone && orderStatus === "ready" && !pendingId);
  const sendLabel = attempt ? "재발송" : "발송";
  const unavailableReason = !details || !details.sendingEnabled ? "알림톡 발송 설정이 필요해요."
    : !details.maskedPhone ? "연락처 없음"
    : orderStatus !== "ready" ? "조리완료 주문만 발송할 수 있어요."
    : "알림톡 발송 권한이 필요해요.";

  const small = amButtonClass({ size: "sm" });
  // Store-operations C (2026-12-13): renewal buttons and the ops dialog; same states, labels and actions.
  return (
    <div className="am-ops-atalk" data-layout={inOrderDetail ? "row" : "stack"}>
      {!attempt && details?.blocked === "balance" ? <span role="status" className="am-ops-nosend">못 보냄 · 잔액 부족</span> : null}
      {(!inOrderDetail || attempt) && (
        <span role="status" className="am-ops-atalk-state" data-muted={inOrderDetail || !attempt ? "" : undefined}>
          {attempt ? labels[attempt.status]
            : !details?.sendingEnabled ? "사용 불가"
            : !details?.maskedPhone ? "연락처 없음"
            : orderStatus === "ready" ? "발송 전" : "—"}
        </span>
      )}
      {inOrderDetail && !attempt && !canSend && (
        <button type="button" className={small} disabled title={unavailableReason}
          aria-label={`알림톡 · ${unavailableReason}`}><MessageCircle aria-hidden="true" /> 알림톡</button>
      )}
      {canCheck && (
        <button type="button" className={small} disabled={working}
          aria-label={`주문 #${orderNumber} 알림톡 결과 확인`} onClick={() => update("check")}>결과 확인</button>
      )}
      {canSend && (
        <>
          <button type="button" className={small} aria-label={`주문 #${orderNumber} 알림톡 ${sendLabel}`}
            onClick={() => { setError(undefined); setConfirm(true); }}>
            {inOrderDetail && <MessageCircle aria-hidden="true" />}
            {inOrderDetail && !attempt ? "알림톡" : sendLabel}
          </button>
          <AmDialog open={confirm} onOpenChange={open => { setError(undefined); setConfirm(open); }} busy={working} size="sm" surface="ops"
            title={`조리완료 알림톡 ${sendLabel}`}
            subtitle={<>주문 #{orderNumber} · {details?.maskedPhone}{attempt ? ` · 이전 ${labels[attempt.status]}` : ""}</>}
            footer={<>
              <AmButton disabled={working} onClick={() => setConfirm(false)}>닫기</AmButton>
              <AmButton variant="primary" disabled={working} aria-busy={working} onClick={() => update("send")}>{working ? "발송 요청 중" : sendLabel}</AmButton>
            </>}>
            {error ? <AmNotice tone="error" role="alert">{error}</AmNotice>
              : <p className="am-ops-dlg-copy">손님 휴대폰으로 조리 완료 알림톡을 보내요.</p>}
          </AmDialog>
        </>
      )}
      {error && !confirm && <span className="am-ops-atalk-state" role="alert">{error}</span>}
    </div>
  );
}
