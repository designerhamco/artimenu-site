"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";

import { AmInput, AmNotice, amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { useStepUp } from "@/components/renewal/AmStepUp";
import { AmPoints } from "@/components/renewal/account";

import { createClient } from "@/lib/supabase/client";

type AccountDeletionPanelProps = {
  hasActiveBusinessSubscription: boolean;
  hasAnyMenuSite: boolean;
};

export default function AccountDeletionPanel({
  hasActiveBusinessSubscription,
  hasAnyMenuSite,
}: AccountDeletionPanelProps) {
  const router = useRouter();
  const stepUp = useStepUp();
  const inputId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [confirmationText, setConfirmationText] = useState("");
  const [acceptedPolicy, setAcceptedPolicy] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const canSubmit = acceptedPolicy && confirmationText.trim() === "회원탈퇴" && !isSubmitting;

  const submitDeletionRequest = async () => {
    if (!canSubmit) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/account/delete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          confirmationText,
          acceptedPolicy,
        }),
      });

      const data = await response.json().catch(() => null) as { message?: string } | null;

      if (!response.ok) {
        setErrorMessage(data?.message ?? "회원탈퇴 신청을 처리하지 못했습니다.");
        setIsSubmitting(false);
        return;
      }

      const supabase = createClient();
      await supabase.auth.signOut();
      router.replace("/sign-in?error=" + encodeURIComponent("회원탈퇴 신청이 접수되어 계정 이용이 중단되었습니다."));
      router.refresh();
    } catch {
      setErrorMessage("회원탈퇴 신청 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
      setIsSubmitting(false);
    }
  };

  function close() {
    if (isSubmitting) return;
    setIsOpen(false);
    setErrorMessage(null);
  }

  return (
    <>
      <section className="am-acc-quiet" aria-labelledby="account-delete-title">
        <span className="am-acc-quiet-copy">
          <b id="account-delete-title">회원탈퇴</b>
          <span>탈퇴하면 메뉴판 편집·공개·QR·AI 기능을 쓸 수 없게 돼요.</span>
        </span>
        <button type="button" onClick={async () => { if (await stepUp.ensure("회원 탈퇴")) setIsOpen(true); }} className={amButtonClass({ variant: "danger" })} aria-haspopup="dialog">회원탈퇴 신청</button>
      </section>

      {stepUp.dialog}
      <AmDialog
        open={isOpen}
        onOpenChange={next => { if (next) setIsOpen(true); else close(); }}
        title="회원탈퇴를 신청할까요?"
        subtitle="신청하는 즉시 메뉴판 편집·공개·QR·AI 기능을 쓸 수 없어요."
        busy={isSubmitting}
        footer={<>
          <button type="button" onClick={close} disabled={isSubmitting} className={amButtonClass()}>취소</button>
          <button type="button" onClick={submitDeletionRequest} disabled={!canSubmit} className={amButtonClass({ variant: "danger-fill" })}>
            {isSubmitting ? "처리 중..." : "회원탈퇴 신청"}
          </button>
        </>}
      >
        {hasActiveBusinessSubscription ? (
          <AmNotice tone="warning">이용 중인 유료 서비스가 있어요. 메뉴판이 바로 비공개되고 남은 기간도 쓸 수 없어요. 자동 갱신은 멈추고, 환불은 환불 정책을 따라요.</AmNotice>
        ) : null}
        <AmPoints>
          {hasAnyMenuSite ? <li>가진 메뉴판은 비공개 후 삭제 예정 상태가 돼요. 데이터와 이미지는 보관 기간이 지나면 정책에 따라 삭제돼요.</li> : null}
          <li>결제·정산·분쟁 대응에 필요한 기록은 관계 법령에 따라 정해진 기간 동안 따로 보관될 수 있어요.</li>
        </AmPoints>
        <label className="am-acc-agree">
          <input type="checkbox" checked={acceptedPolicy} onChange={(event) => setAcceptedPolicy(event.target.checked)} disabled={isSubmitting} />
          <span>위 내용을 확인했어요.</span>
        </label>
        <div className="am-field">
          <label className="am-label am-acc-type-label" htmlFor={inputId}>확인을 위해 <b>회원탈퇴</b>를 입력해 주세요</label>
          <AmInput id={inputId} value={confirmationText} onChange={(event) => setConfirmationText(event.target.value)} placeholder="회원탈퇴" disabled={isSubmitting} autoComplete="off" />
        </div>
        {errorMessage ? <AmNotice tone="error" role="alert">{errorMessage}</AmNotice> : null}
      </AmDialog>
    </>
  );
}
