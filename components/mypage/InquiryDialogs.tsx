"use client";

import { useId, useState, useTransition, type FormEvent, type ReactNode } from "react";

import { EditIcon } from "@/app/components/ui/edit-icon";
import { Plus } from "@/app/components/ui/site-icon";
import { createInquiryAction, updateInquiryAction } from "@/app/mypage/inquiries/actions";
import { AmInput, AmSelect, AmTextarea, amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { inquiryCategoryOptions, normalizeInquiryCategory, type InquiryCategory } from "@/lib/inquiries";
import type { InquiryAttachmentView } from "@/lib/inquiry-attachments";

import InquiryAttachmentField from "./InquiryAttachmentField";

const TITLE_MAX = 120;

type EditedInquiry = {
  id: string;
  title: string;
  message: string;
  category?: InquiryCategory | null;
  attachments?: InquiryAttachmentView[];
  createdLabel: string;
};

/**
 * 문의하기 / 문의 수정 (2026-12-04 renewal, Inq canvas ①②). The same fields, names and server actions as the old
 * inline forms; the action redirects back to `returnTo` with its result, and the dialog closes either way.
 */
function InquiryFormDialog({ mode, returnTo, inquiry, defaultOpen = false, triggerClassName, triggerLabel }: {
  mode: "create" | "edit";
  returnTo: string;
  inquiry?: EditedInquiry;
  defaultOpen?: boolean;
  triggerClassName: string;
  triggerLabel: ReactNode;
}) {
  const formId = useId();
  const [open, setOpen] = useState(defaultOpen);
  const [titleLength, setTitleLength] = useState(inquiry?.title.length ?? 0);
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const isEdit = mode === "edit";

  function openDialog() {
    setTitleLength(inquiry?.title.length ?? 0);
    setOpen(true);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || uploading) return;
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      try {
        await (isEdit ? updateInquiryAction(formData) : createInquiryAction(formData));
      } finally {
        setOpen(false);
      }
    });
  }

  return (
    <>
      <button type="button" className={triggerClassName} aria-haspopup="dialog" onClick={openDialog}>{triggerLabel}</button>
      <AmDialog
        open={open}
        onOpenChange={setOpen}
        title={isEdit ? "문의 수정" : "문의하기"}
        subtitle={isEdit ? `${inquiry?.createdLabel} 작성` : "답변은 이 화면에서 확인할 수 있어요."}
        size="md"
        busy={pending}
        footer={<>
          <button type="button" className={amButtonClass()} disabled={pending} onClick={() => setOpen(false)}>취소</button>
          <button type="submit" form={formId} className={amButtonClass({ variant: "primary" })} disabled={pending || uploading}>
            {pending ? "저장 중..." : uploading ? "사진 올리는 중..." : isEdit ? "수정 저장" : "문의 등록"}
          </button>
        </>}
      >
        <form id={formId} onSubmit={submit} aria-busy={pending} style={{ display: "contents" }}>
          <input type="hidden" name="returnTo" value={returnTo} />
          {isEdit && inquiry ? <input type="hidden" name="inquiryId" value={inquiry.id} /> : null}
          <div className="am-field">
            <span className="am-label"><label htmlFor={`${formId}-category`}>문의 유형</label></span>
            <AmSelect id={`${formId}-category`} name="category" required disabled={pending} defaultValue={normalizeInquiryCategory(inquiry?.category)}>
              {inquiryCategoryOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </AmSelect>
          </div>
          <div className="am-field">
            <div className="am-label-row">
              <span className="am-label"><label htmlFor={`${formId}-title`}>제목</label></span>
              <span className="am-counter">{titleLength} / {TITLE_MAX}</span>
            </div>
            <AmInput id={`${formId}-title`} name="title" type="text" required maxLength={TITLE_MAX} disabled={pending}
              defaultValue={inquiry?.title} placeholder="예: 공개 메뉴판 주소 변경 문의" onChange={event => setTitleLength(event.target.value.length)} />
          </div>
          <div className="am-field">
            <span className="am-label"><label htmlFor={`${formId}-message`}>문의 내용</label></span>
            <AmTextarea id={`${formId}-message`} name="message" required rows={7} disabled={pending} defaultValue={inquiry?.message}
              placeholder="어떤 메뉴판에서, 무엇을 하다가 생긴 일인지 적어 주시면 더 빨리 답변드릴 수 있어요." />
          </div>
          <InquiryAttachmentField id={`${formId}-attach`} initial={inquiry?.attachments} disabled={pending} onBusyChange={setUploading} />
        </form>
      </AmDialog>
    </>
  );
}

/** "+ 문의하기" (page header or the empty list). `defaultOpen` opens it on arrival from a "1:1 문의" link. */
export function InquiryCreateDialog({ returnTo, defaultOpen = false, size = "md" }: { returnTo: string; defaultOpen?: boolean; size?: "md" | "sm" }) {
  return (
    <span className="am am-inline-scope">
      <InquiryFormDialog mode="create" returnTo={returnTo} defaultOpen={defaultOpen}
        triggerClassName={amButtonClass({ variant: "primary", size })} triggerLabel={<><Plus aria-hidden="true" />문의하기</>} />
    </span>
  );
}

/** "수정" inside an opened inquiry. */
export function InquiryEditDialog({ returnTo, inquiry }: { returnTo: string; inquiry: EditedInquiry }) {
  return (
    <InquiryFormDialog mode="edit" returnTo={returnTo} inquiry={inquiry}
      triggerClassName={amButtonClass({ size: "sm" })} triggerLabel={<><EditIcon />수정</>} />
  );
}
