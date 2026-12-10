"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Star } from "@/app/components/ui/site-icon";
import { amButtonClass } from "@/components/renewal";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import { IMPORTANT_MEMO_MAX, type ImportantTableMark } from "@/lib/important-table";
import { setImportantTableAction, type ImportantTableActionState } from "./important-table-actions";

const idle: ImportantTableActionState = { status: "idle", message: "" };

/**
 * 중요 테이블 in the order detail (store-operations renewal C): off = white button with an empty star,
 * on = black button with a filled star and a one-line memo (20 characters). Clears itself when the
 * table's orders are all done, so it can only be turned on while the table has a current order.
 */
export default function ImportantTableControl({ menuSiteId, tableId, mark, canManage, hasOpenOrders }: {
  menuSiteId: string; tableId: string; mark: ImportantTableMark | null; canManage: boolean; hasOpenOrders: boolean;
}) {
  const router = useRouter();
  const on = Boolean(mark);
  const [memo, setMemo] = useState(mark?.memo ?? "");
  const [state, submit, pending] = useActionState(setImportantTableAction, idle);
  useEffect(() => { if (state.status === "success") router.refresh(); }, [state, router]);
  const saved = mark?.memo ?? "";
  // OpsSubC 01: a saved memo reads as one black-edged line with 수정; the field opens only to write or change it.
  const [editingFor, setEditingFor] = useState<string | null>(null);
  const editing = !saved || editingFor === saved;
  const length = [...memo.trim()].length;
  if (!canManage) {
    return on ? <p className="am-ops-important" data-on="true"><Star filled size={16} aria-hidden="true" /><b>중요 테이블</b>{mark?.memo ? <span>{mark.memo}</span> : null}</p> : null;
  }
  const hidden = <><input type="hidden" name="menuSiteId" value={menuSiteId} /><input type="hidden" name="tableId" value={tableId} /></>;
  const blocked = !on && !hasOpenOrders;
  return (
    <div className="am-ops-important" data-on={on || undefined} aria-busy={pending}>
      <ActionFeedbackToast message={state.status === "success" ? state.message : undefined} eventKey={state} />
      <form action={submit}>
        {hidden}
        <input type="hidden" name="important" value={on ? "off" : "on"} />
        <input type="hidden" name="memo" value={memo} />
        <button type="submit" className="am-ops-important-toggle" aria-pressed={on} disabled={pending || blocked}
          title={blocked ? "처리할 주문이 있을 때만 켤 수 있어요" : on ? "중요 표시 끄기" : "중요 테이블로 표시"}>
          <Star filled={on} size={16} aria-hidden="true" />중요 테이블
        </button>
      </form>
      {on && !editing && (
        <p className="am-ops-tmemo"><Star filled size={14} aria-hidden="true" /><span>{saved}</span>
          <button type="button" className="am-ops-tmemo-edit" onClick={() => { setMemo(saved); setEditingFor(saved); }}>수정</button></p>
      )}
      {on && editing && (
        <form action={submit} className="am-ops-important-memo">
          {hidden}
          <input type="hidden" name="important" value="on" />
          <label className="sr-only" htmlFor={`important-memo-${tableId}`}>중요 테이블 메모</label>
          <input id={`important-memo-${tableId}`} name="memo" className="am-input" value={memo} maxLength={IMPORTANT_MEMO_MAX * 2}
            placeholder="한 줄 메모 (예: 알레르기 · 단골)" aria-invalid={length > IMPORTANT_MEMO_MAX || undefined}
            onChange={event => setMemo(event.target.value)} disabled={pending} />
          <span className="am-ops-important-count" data-over={length > IMPORTANT_MEMO_MAX || undefined}>{length}/{IMPORTANT_MEMO_MAX}</span>
          <button type="submit" className={amButtonClass({ size: "sm" })} disabled={pending || memo.trim() === saved || length > IMPORTANT_MEMO_MAX}>저장</button>
        </form>
      )}
      {state.status === "error" && <p role="alert" className="am-ops-alert">{state.message}</p>}
    </div>
  );
}
