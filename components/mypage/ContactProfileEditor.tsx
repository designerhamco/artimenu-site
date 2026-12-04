"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { EditIcon } from "@/app/components/ui/edit-icon";
import { AmInput, AmNotice, amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";

import {
  normalizeContactProfileInput,
  normalizeKoreanPhoneNumber,
  validateContactName,
  validateContactProfileInput,
  validateKoreanPhoneNumber,
  validateNotificationEmail,
} from "@/lib/contact-profile";

export type ContactProfileEditorProps = {
  contactName: string;
  contactPhone: string;
  notificationEmail: string;
};

type ApiResult = {
  ok?: boolean;
  message?: string;
  debugCode?: string;
  safeDebug?: {
    step?: string;
    supabaseCode?: string;
    supabaseMessage?: string;
    supabaseDetails?: string;
    supabaseHint?: string;
  };
};

type FieldState = {
  helperText: string;
  errorText: string | null;
};

function formatSafeDebug(result: ApiResult) {
  const debugParts = [
    result.debugCode,
    result.safeDebug?.step,
    result.safeDebug?.supabaseCode,
    result.safeDebug?.supabaseMessage,
    result.safeDebug?.supabaseDetails,
    result.safeDebug?.supabaseHint,
  ].filter(Boolean);

  return debugParts.length > 0 ? debugParts.join(" · ") : null;
}

function getFieldStates({
  contactName,
  contactPhone,
  notificationEmail,
}: ContactProfileEditorProps): {
  name: FieldState;
  phone: FieldState;
  email: FieldState;
} {
  const trimmedName = contactName.trim();
  const normalizedPhone = normalizeKoreanPhoneNumber(contactPhone);
  const trimmedEmail = notificationEmail.trim();
  const nameError = validateContactName(trimmedName);
  const phoneError = validateKoreanPhoneNumber(normalizedPhone ?? contactPhone.trim());
  const emailError = validateNotificationEmail(trimmedEmail);

  return {
    name: {
      helperText: "2~20자, 한글/영문/숫자/공백과 -, _, ., · 기호만 사용할 수 있습니다.",
      errorText: nameError,
    },
    phone: {
      helperText: "선택 항목입니다. 휴대폰, 지역번호, 대표번호 형식으로 입력해주세요.",
      errorText: phoneError,
    },
    email: {
      helperText: "문의 답변, 서비스 안내, 결제/구독 안내를 받을 이메일입니다. 최대 100자입니다.",
      errorText: emailError,
    },
  };
}

function FieldHelper({ id, state }: { id: string; state: FieldState }) {
  return state.errorText
    ? <p id={id} className="am-error">{state.errorText}</p>
    : <p id={id} className="am-caption">{state.helperText}</p>;
}

function ContactField({ id, label, counter, state, children }: { id: string; label: string; counter?: string; state: FieldState; children: ReactNode }) {
  return (
    <div className="am-field">
      <div className="am-label-row">
        <span className="am-label"><label htmlFor={id}>{label}</label></span>
        {counter ? <span className="am-counter">{counter}</span> : null}
      </div>
      {children}
      <FieldHelper id={`${id}-helper`} state={state} />
    </div>
  );
}

export default function ContactProfileEditor({
  contactName,
  contactPhone,
  notificationEmail,
}: ContactProfileEditorProps) {
  const router = useRouter();
  const formId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [nameValue, setNameValue] = useState(contactName);
  const [phoneValue, setPhoneValue] = useState(contactPhone);
  const [emailValue, setEmailValue] = useState(notificationEmail);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<string | null>(null);
  const fieldStates = getFieldStates({
    contactName: nameValue,
    contactPhone: phoneValue,
    notificationEmail: emailValue,
  });

  function openModal() {
    setNameValue(contactName);
    setPhoneValue(contactPhone);
    setEmailValue(notificationEmail);
    setError(null);
    setDebugInfo(null);
    setIsOpen(true);
  }

  function closeWithoutSaving() {
    setIsOpen(false);
    setError(null);
    setDebugInfo(null);
  }

  function updatePhoneValue(value: string) {
    if (/^[0-9\-\s]*$/.test(value)) {
      const digits = value.replace(/\D/g, "");
      const normalizedPhone = normalizeKoreanPhoneNumber(digits);
      setPhoneValue(normalizedPhone ?? value);
      return;
    }

    setPhoneValue(value);
  }

  async function submitContactProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextProfile = normalizeContactProfileInput({
      contactName: nameValue,
      contactPhone: phoneValue,
      notificationEmail: emailValue,
    });
    const validationError = validateContactProfileInput(nextProfile);

    if (validationError) {
      setError(validationError);
      setDebugInfo(null);
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setDebugInfo(null);

    try {
      const response = await fetch("/api/account/contact-profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextProfile),
      });
      const result = (await response.json().catch(() => ({}))) as ApiResult;

      if (!response.ok || !result.ok) {
        setDebugInfo(formatSafeDebug(result));
        throw new Error(result.message || "담당자 정보 저장에 실패했습니다.");
      }

      setIsOpen(false);
      toast.success(result.message || "담당자 정보가 저장되었습니다.");
      router.refresh();
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "담당자 정보 저장에 실패했습니다.";
      setError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <button type="button" onClick={openModal} className={amButtonClass({ size: "sm" })} aria-haspopup="dialog">
        <EditIcon />수정
      </button>
      <AmDialog
        open={isOpen}
        onOpenChange={next => { if (next) setIsOpen(true); else closeWithoutSaving(); }}
        title="담당자 정보 수정"
        subtitle="문의 답변과 서비스 안내를 받을 분이에요."
        busy={isSubmitting}
        footer={<>
          <button type="button" onClick={closeWithoutSaving} disabled={isSubmitting} className={amButtonClass()}>취소</button>
          <button type="submit" form={formId} disabled={isSubmitting} className={amButtonClass({ variant: "primary" })}>{isSubmitting ? "저장 중..." : "저장"}</button>
        </>}
      >
        <form id={formId} onSubmit={submitContactProfile} aria-busy={isSubmitting} style={{ display: "contents" }}>
          <ContactField id={`${formId}-name`} label="담당자명" counter={`${nameValue.length} / 20`} state={fieldStates.name}>
            <AmInput id={`${formId}-name`} value={nameValue} onChange={(event) => setNameValue(event.target.value)} maxLength={20} required
              placeholder="예: 홍길동" aria-invalid={Boolean(fieldStates.name.errorText)} aria-describedby={`${formId}-name-helper`} />
          </ContactField>
          <ContactField id={`${formId}-phone`} label="연락처" state={fieldStates.phone}>
            <AmInput id={`${formId}-phone`} value={phoneValue} onChange={(event) => updatePhoneValue(event.target.value)} maxLength={13} inputMode="tel"
              placeholder="010-1234-5678" aria-invalid={Boolean(fieldStates.phone.errorText)} aria-describedby={`${formId}-phone-helper`} />
          </ContactField>
          <ContactField id={`${formId}-email`} label="문의·알림 받을 이메일" state={fieldStates.email}>
            <AmInput id={`${formId}-email`} type="email" value={emailValue} onChange={(event) => setEmailValue(event.target.value)} maxLength={100} required
              placeholder="name@example.com" aria-invalid={Boolean(fieldStates.email.errorText)} aria-describedby={`${formId}-email-helper`} />
          </ContactField>
          {error ? (
            <AmNotice tone="error" role="alert">
              {error}
              {debugInfo ? <span className="am-acc-debug">확인 정보: {debugInfo}</span> : null}
            </AmNotice>
          ) : null}
        </form>
      </AmDialog>
    </>
  );
}
