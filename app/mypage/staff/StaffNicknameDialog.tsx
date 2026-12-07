"use client";

import { useActionState, useId, useState } from "react";

import { Pencil } from "@/app/components/ui/site-icon";
import { AmInput, AmNotice, amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import { STAFF_NICKNAME_MAX_LENGTH } from "@/lib/staff-nickname";
import { updateStaffNicknameAction, type StaffNicknameActionState } from "./actions";

const initialState: StaffNicknameActionState = { status: "idle", message: "" };

/**
 * 별명 수정 (2026-12-07): a small pencil beside the staff name opens one field. The name applies to the person on
 * every menu of this owner (or to every row of a pending invitation). Empty clears it, so the e-mail shows again.
 */
export default function StaffNicknameDialog({ userId, inviteBatchId, email, nickname }: {
  userId?: string;
  inviteBatchId?: string;
  email: string;
  nickname: string | null;
}) {
  const formId = useId();
  const [state, formAction, pending] = useActionState(updateStaffNicknameAction, initialState);
  const [open, setOpen] = useState(false);
  const [handledState, setHandledState] = useState(state);
  if (state !== handledState) {
    setHandledState(state);
    if (state.status === "success") setOpen(false);
  }

  return (
    <>
      <ActionFeedbackToast message={state.status === "success" ? state.message : undefined} tone="success" eventKey={state} />
      <button type="button" className="am-name-edit" aria-haspopup="dialog" aria-label={`${nickname ?? email} 별명 ${nickname ? "수정" : "추가"}`}
        title={nickname ? "별명 수정" : "별명 추가"} onClick={() => setOpen(true)}>
        <Pencil aria-hidden="true" />
      </button>
      <AmDialog
        open={open}
        onOpenChange={setOpen}
        title={nickname ? "별명 수정" : "별명 추가"}
        subtitle={email}
        size="sm"
        busy={pending}
        footer={<>
          <button type="button" className={amButtonClass()} disabled={pending} onClick={() => setOpen(false)}>취소</button>
          <button type="submit" form={formId} className={amButtonClass({ variant: "primary" })} disabled={pending}>{pending ? "저장 중..." : "저장"}</button>
        </>}
      >
        <form id={formId} action={formAction} aria-busy={pending} style={{ display: "contents" }}>
          {userId ? <input type="hidden" name="userId" value={userId} /> : <input type="hidden" name="inviteBatchId" value={inviteBatchId ?? ""} />}
          <div className="am-field">
            <span className="am-label"><label htmlFor={`${formId}-name`}>별명</label></span>
            <AmInput id={`${formId}-name`} name="displayName" defaultValue={nickname ?? ""} maxLength={STAFF_NICKNAME_MAX_LENGTH}
              autoComplete="off" placeholder="예: 홀 민지" disabled={pending} autoFocus />
            <p className="am-fine">사장님만 보는 이름이에요. 비우면 이메일로 보여요.</p>
          </div>
          {state.status === "error" && state.message ? <AmNotice tone="error" role="alert">{state.message}</AmNotice> : null}
        </form>
      </AmDialog>
    </>
  );
}
