"use client";

import { useId, useRef, useState, useTransition } from "react";
import { AmButton, AmField, AmNotice, AmSelect } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { STATUS_LABELS } from "@/components/mypage/OrderReceipt";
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
      title={showConfirmation && destination ? `${destination.label}이 비어 있는지 확인하셨나요?` : "주문(테이블) 이동"}
      footer={<>
        <AmButton disabled={pending} onClick={() => {
          if (showConfirmation) { setConfirming(false); setError(""); }
          else close();
        }}>{showConfirmation ? "다시 선택" : "취소"}</AmButton>
        <AmButton variant="primary" disabled={!destination || pending} onClick={handleMove}>
          {pending ? "이동 중…" : showConfirmation ? "확인하고 이동" : "이동"}
        </AmButton>
      </>}>
      <div className="am-ops-dlg" aria-busy={pending} data-order-move>
        {showConfirmation && destination ? (
          <p className="am-ops-dlg-copy">{source.label}에서 {destination.label}까지 현재 주문 {source.orderIds.length}건을 이동합니다.</p>
        ) : (
          <>
            <dl className="am-kv"><div><dt>선택한 테이블</dt><dd>{source.label} ({STATUS_LABELS[source.status] ?? source.status})</dd></div></dl>
            <AmField htmlFor={selectId} label="이동할 테이블">
              <AmSelect id={selectId} value={destination?.id ?? ""} disabled={!destinations.length} onChange={event => {
                setDestinationId(event.target.value);
                setConfirming(false);
                setError("");
                requestId.current = "";
              }}>
                <option value="" disabled>{destinations.length ? "이동할 테이블을 선택하세요" : "이동 가능한 테이블이 없습니다"}</option>
                {destinations.map(point => <option key={point.id} value={point.id}>{point.label}</option>)}
              </AmSelect>
            </AmField>
          </>
        )}
        {error ? <AmNotice tone="error" role="alert">{error}</AmNotice>
          : destinationId && !destination && <AmNotice tone="error" role="alert">선택한 테이블로 이동할 수 없어요. 다른 테이블을 선택해 주세요.</AmNotice>}
      </div>
    </AmDialog>
  );
}
