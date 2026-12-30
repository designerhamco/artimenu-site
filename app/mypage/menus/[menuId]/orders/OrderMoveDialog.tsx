"use client";

import { josa } from "@/lib/korean-particle";
import { useId, useRef, useState, useTransition } from "react";
import { AmButton, AmField, AmNotice, AmSelect } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { orderTileState } from "@/components/mypage/OrderCardSummary";
import { initialOrderManagementActionState, type OrderManagementActionState } from "./action-state";
import type { PointOrderMutation } from "./OrderPointOperationDialog";

type Point = { id: string; label: string };
export type OrderMoveSource = Point & { orderIds: string[]; status: string };

export default function OrderMoveDialog({ source, destinations, menuSiteId, mutateAction, close, onSuccess, onCloseAutoFocus }: {
  source: OrderMoveSource;
  destinations: Point[];
  menuSiteId: string;
  mutateAction: PointOrderMutation;
  close: () => void;
  onSuccess: (result: OrderManagementActionState) => void;
  onCloseAutoFocus: (event: Event) => void;
}) {
  const [destinationId, setDestinationId] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const requestId = useRef("");
  const selectId = useId();
  const destination = destinations.find(point => point.id === destinationId);
  const showConfirmation = confirming && destination !== undefined;

  function handleMove() {
    if (!destination || pending) return;
    if (!confirming) {
      setConfirming(true);
      return;
    }
    requestId.current ||= crypto.randomUUID();
    const input = new FormData();
    input.set("intent", "move-table");
    input.set("menuSiteId", menuSiteId);
    input.set("sourceTableId", source.id);
    input.set("destinationTableId", destination.id);
    input.set("requestId", requestId.current);
    source.orderIds.forEach(id => input.append("orderIds", id));
    startTransition(async () => {
      setError("");
      try {
        const result = await mutateAction(initialOrderManagementActionState, input);
        if (result.status === "success") onSuccess(result);
        else setError(result.message);
      } catch {
        setError("이동 결과를 확인하지 못했어요. 같은 내용으로 다시 시도해 주세요.");
      }
    });
  }

  return (
    <AmDialog open onOpenChange={open => { if (!open) close(); }} busy={pending} size="sm" surface="ops" onCloseAutoFocus={onCloseAutoFocus}
      title={showConfirmation && destination ? `${josa(destination.label, "이")} 비어 있는지 확인하셨나요?` : "테이블 이동"}
      subtitle={showConfirmation ? undefined : `${source.label} · ${orderTileState(source.status, true).label}`}
      footer={<>
        <AmButton disabled={pending} onClick={() => {
          if (showConfirmation) { setConfirming(false); setError(""); }
          else close();
        }}>{showConfirmation ? "다시 선택" : "취소"}</AmButton>
        <AmButton variant="primary" disabled={!destination || pending} onClick={handleMove}>
          {pending ? "이동 중…" : showConfirmation ? "확인하고 이동" : destination ? `${destination.label}로 옮기기` : "이동"}
        </AmButton>
      </>}>
      <div className="am-pp-form" aria-busy={pending} data-order-move>
        {showConfirmation && destination ? (
          <p className="am-pp-copy">{source.label}에서 {destination.label}까지 지금 주문 {source.orderIds.length}건을 옮겨요.</p>
        ) : (
          <>
            <AmField htmlFor={selectId} label="옮길 테이블">
              <AmSelect id={selectId} value={destination?.id ?? ""} disabled={!destinations.length} onChange={event => {
                setDestinationId(event.target.value);
                setConfirming(false);
                setError("");
                requestId.current = "";
              }}>
                <option value="" disabled>{destinations.length ? "옮길 테이블을 골라 주세요" : "옮길 수 있는 빈 테이블이 없어요"}</option>
                {destinations.map(point => <option key={point.id} value={point.id}>{point.label}</option>)}
              </AmSelect>
            </AmField>
            {destination ? <p className="am-pp-note">{source.label}의 처리할 주문 {source.orderIds.length}건을 {destination.label}로 옮겨요. 결제 기록은 그대로예요.</p> : null}
          </>
        )}
        {error ? <AmNotice tone="error" role="alert">{error}</AmNotice>
          : destinationId && !destination && <AmNotice tone="error" role="alert">선택한 테이블로 이동할 수 없어요. 다른 테이블을 선택해 주세요.</AmNotice>}
      </div>
    </AmDialog>
  );
}
