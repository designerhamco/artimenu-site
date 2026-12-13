"use client";

import { confirmUnsavedChanges } from "@/lib/unsaved-changes";
import { useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { amButtonClass, AmButton, AmField, AmInput, AmNotice } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { AmCheck } from "@/components/renewal/AmOpsWork";
import { orderPointDeletionBlock, type OrderPointDeletionSummary } from "@/lib/order-point-deletion";
import { previewOrderPointDeletionAction, deleteOrderPointAction } from "@/app/mypage/menus/[menuId]/tables/actions";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";

export default function DeleteOrderPoint({ menuSiteId, point, withHistory = false, disabled = false, compact = false }: {
  menuSiteId: string; point: { id: string; label: string; kind?: "table" | "kiosk" }; withHistory?: boolean; disabled?: boolean; compact?: boolean;
}) {
  const [open, setOpen] = useState(false), [summary, setSummary] = useState<OrderPointDeletionSummary | null>(null);
  const [error, setError] = useState(""), [label, setLabel] = useState(""), [accepted, setAccepted] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const [loading, load] = useTransition(), [pending, remove] = useTransition();
  const router = useRouter(), generation = useRef(0), id = useId();
  const noun = point.kind === "kiosk" ? "키오스크" : "테이블";
  const block = summary ? orderPointDeletionBlock(summary, withHistory) : null;
  function preview() {
    const current = ++generation.current;
    setSummary(null); setError(""); setLabel(""); setAccepted(false);
    load(async () => {
      const result = await previewOrderPointDeletionAction({ menuSiteId, tableId: point.id });
      if (current !== generation.current) return;
      if (result.status === "success") setSummary(result.summary);
      else setError(result.message);
    });
  }
  function confirm() {
    if (!summary || block || pending || (withHistory && (!accepted || label !== summary.label))) return;
    setError("");
    remove(async () => {
      const result = await deleteOrderPointAction({ menuSiteId, tableId: point.id, fingerprint: summary.fingerprint,
        confirmationLabel: withHistory ? label : summary.label, withHistory });
      if (result.status === "success") { setFeedback({ message: result.message, tone: "success" }); setOpen(false); router.refresh(); }
      else { setError(result.message); setSummary(null); }
    });
  }
  // Store-operations C (2026-12-13): the ops AmDialog with renewal parts; the same preview → confirm flow and checks.
  return <>
    <ActionFeedbackToast message={feedback?.message} tone={feedback?.tone} eventKey={feedback} />
    <button type="button" disabled={disabled} aria-label={compact ? `${point.label} 삭제` : undefined} className={amButtonClass({ variant: "danger", size: "sm" })}
      onClick={() => { void confirmUnsavedChanges().then(allowed => { if (allowed) { setOpen(true); preview(); } }); }}>{withHistory ? "관련 데이터까지 영구 삭제" : compact ? "삭제" : `${noun} 삭제`}</button>
    <AmDialog open={open} onOpenChange={next => { if (!next) { setOpen(false); generation.current++; } }} busy={pending} surface="ops"
      title={`${point.label}${withHistory ? " 및 관련 데이터를 영구 삭제할까요?" : " 등록을 삭제할까요?"}`}
      subtitle={withHistory ? "아래 범위의 데이터와 등록을 실제로 삭제하며 복원할 수 없습니다. 매출 집계에서도 제외됩니다." : "사용 이력이 없는 테이블·키오스크 등록만 삭제합니다. 사용 이력이 있으면 보관해 주세요."}
      footer={<>
        <AmButton disabled={pending} onClick={() => { generation.current++; setOpen(false); }}>취소</AmButton>
        {error ? <AmButton disabled={loading || pending} onClick={preview}>삭제 범위 다시 확인</AmButton> : null}
        <AmButton variant="danger-fill" disabled={!summary || !!block || loading || pending || (withHistory && (!accepted || label !== summary.label))} onClick={confirm}>{pending ? "삭제 중" : withHistory ? "영구 삭제" : "삭제"}</AmButton>
      </>}>
      <div className="am-ops-dlg" aria-busy={loading || pending}>
        {loading ? <p className="am-ops-dlg-copy" role="status">삭제할 데이터와 매출 영향을 확인하고 있습니다…</p> : null}
        {error ? <AmNotice tone="error" role="alert">{error}</AmNotice> : null}
        {summary ? <>
          <dl className="am-kv">
            {[["주문 내역", `${summary.orderCount}건`], ["호출 내역", `${summary.callCount}건`], ["주문 상품·옵션 기록", `${summary.itemCount}개 · ${summary.optionCount}개`], ["방문·기기 연결 기록", `${summary.visitCount}건 (매장 기기 ${summary.connectionCount}건 포함)`]].map(([term, detail]) => <div key={term}><dt>{term}</dt><dd>{detail}</dd></div>)}
          </dl>
          {withHistory ? <AmNotice tone="warning"><b>매출 집계에서 제외되는 결제 완료액</b><br />전체 {summary.collectedAmount.toLocaleString("ko-KR")}원 · 이번 달 {summary.monthCollectedAmount.toLocaleString("ko-KR")}원 · 오늘 {summary.todayCollectedAmount.toLocaleString("ko-KR")}원<br />주문 상품·옵션 기록과 방문·기기 연결, 테이블 QR 주소도 함께 사라집니다. 결제 취소·환불은 실행하지 않습니다. 삭제 실행자·시각과 집계 건수는 관리 기록으로 남습니다.</AmNotice> : null}
          {block ? <AmNotice tone="warning" role="status">{block}</AmNotice> : withHistory ? <fieldset className="am-ops-dlg am-ops-dlg-set" disabled={pending}>
            <AmField htmlFor={id} label={`확인을 위해 ‘${summary.label}’을 입력해 주세요.`}><AmInput id={id} value={label} autoComplete="off" onChange={event => setLabel(event.target.value)} /></AmField>
            <AmCheck checked={accepted} onChange={setAccepted}>표시된 데이터와 매출 집계에서 삭제되며 복원할 수 없음을 확인했습니다.</AmCheck>
          </fieldset> : null}
        </> : null}
      </div>
    </AmDialog>
  </>;
}
