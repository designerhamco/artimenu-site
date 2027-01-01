"use client";

import { useId, useState } from "react";

import { FileText, Upload, X } from "@/app/components/ui/site-icon";
import { AmButton, AmInput, AmNotice, AmSelect } from "@/components/renewal";
import "@/components/renewal/apply.css";
import AmDialog from "@/components/renewal/AmDialog";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { getDelegationFormValues, saveDelegationFormValues } from "@/lib/delegation-form";
import {
  APPLICANT_RELATION_LABELS,
  BUSINESS_DOCUMENT_ACCEPT,
  BUSINESS_DOCUMENT_BUCKET,
  BUSINESS_DOCUMENT_LABELS,
  getRequiredDocuments,
  isValidBirthDate,
  validateBusinessDocumentFile,
  type ApplicantRelation,
  type BusinessDocument,
  type BusinessDocumentKind,
} from "@/lib/purchase-application";
import { createClient } from "@/lib/supabase/client";
import "@/components/renewal/purchase-application.css";

type Picked = { state: "uploading" | "done" | "kept"; name: string; size: number; document?: BusinessDocument };
type Slots = Partial<Record<BusinessDocumentKind, Picked>>;
/** 다시 보낼 때는 이름과 생년월일을 비워 보내고, 서버가 전에 적은 값을 쓴다. */
export type DocumentsSubmission = { applicantRelation: ApplicantRelation; applicantName?: string; applicantBirthDate?: string; documents: BusinessDocument[] };

const CONSENT = [
  "수집 항목: 신청하는 사람의 이름과 생년월일, 사업자등록증 · 위임장 · 대표자 신분증에 적힌 상호, 사업자등록번호, 이름, 생년월일, 연락처",
  "이용 목적: 대표자가 신청했거나 대표자가 맡긴 신청인지 확인",
  "보관 기간: 서류는 승인되거나 신청이 끝나면 지워요. 반려되면 다시 보낼 때까지, 길어도 30일까지만 보관해요.",
  "동의하지 않을 수 있어요. 그러면 서류로 확인받을 수 없어요.",
];

const fileSize = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)}MB` : `${Math.max(1, Math.round(bytes / 1024))}KB`);

async function uploadDocument(kind: BusinessDocumentKind, file: File): Promise<BusinessDocument> {
  const response = await fetch("/api/purchase-application/documents", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: file.type, size: file.size }),
  });
  const result = await response.json().catch(() => null) as { path?: string; token?: string; message?: string } | null;
  if (!response.ok || !result?.path || !result.token) throw new Error(result?.message ?? "서류를 올리지 못했어요. 다시 시도해 주세요.");
  const { error } = await createClient().storage.from(BUSINESS_DOCUMENT_BUCKET).uploadToSignedUrl(result.path, result.token, file, { contentType: file.type });
  if (error) throw new Error("서류를 올리지 못했어요. 다시 시도해 주세요.");
  return { kind, path: result.path, name: file.name, size: file.size, type: file.type };
}

/** 서류로 확인받기 · 서류 다시 보내기. 다시 보낼 때는 바꾼 서류만 보낸다. */
export default function DocumentsDialog({ open, onOpenChange, subtitle, resend, order, onSubmit }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subtitle: string;
  resend?: { relation: ApplicantRelation; reason: string | null; kept: { kind: BusinessDocumentKind; name: string; size: number }[] };
  /** 위임장 양식에 미리 채울 신청 내용 */
  order: Record<string, unknown>;
  onSubmit: (submission: DocumentsSubmission) => Promise<void>;
}) {
  const id = useId();
  const [relation, setRelation] = useState<ApplicantRelation>(resend?.relation ?? "employee");
  const [name, setName] = useState(typeof order.buyerName === "string" ? order.buyerName : "");
  const [birthDate, setBirthDate] = useState("");
  const [slots, setSlots] = useState<Slots>(() => Object.fromEntries((resend?.kept ?? []).map(({ kind, name, size }) => [kind, { state: "kept", name, size }])));
  const [problems, setProblems] = useState<Partial<Record<BusinessDocumentKind, string>>>({});
  const [agreed, setAgreed] = useState(false);
  const [showConsent, setShowConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const required = getRequiredDocuments(relation);
  const fresh = required.flatMap(kind => slots[kind]?.document ?? []);
  const asksApplicant = !resend && relation !== "self";
  const birthDateWrong = birthDate.length >= 10 && !isValidBirthDate(birthDate);
  const ready = agreed && fresh.length > 0
    && required.every(kind => slots[kind] && slots[kind]?.state !== "uploading")
    && (!asksApplicant || (Boolean(name.trim()) && isValidBirthDate(birthDate)));

  async function pick(kind: BusinessDocumentKind, file: File | undefined) {
    if (!file) return;
    const problem = validateBusinessDocumentFile(file);
    setProblems(current => ({ ...current, [kind]: problem ?? undefined }));
    if (problem) return;
    const picked: Picked = { state: "uploading", name: file.name, size: file.size };
    setSlots(current => ({ ...current, [kind]: picked }));
    try {
      const document = await uploadDocument(kind, file);
      // 그사이 빼거나 다른 파일을 골랐으면 그쪽을 둔다.
      setSlots(current => current[kind] === picked ? { ...current, [kind]: { ...picked, state: "done", document } } : current);
    } catch (reason) {
      setSlots(current => current[kind] === picked ? { ...current, [kind]: undefined } : current);
      setProblems(current => ({ ...current, [kind]: reason instanceof Error ? reason.message : "서류를 올리지 못했어요." }));
    }
  }

  async function send() {
    setSending(true);
    setError("");
    try {
      await onSubmit({ applicantRelation: relation, ...(asksApplicant ? { applicantName: name.trim(), applicantBirthDate: birthDate } : {}), documents: fresh });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "서류를 보내지 못했어요. 다시 시도해 주세요.");
    } finally {
      setSending(false);
    }
  }

  function openForm() {
    saveDelegationFormValues(getDelegationFormValues(order, { relation, name, birthDate: isValidBirthDate(birthDate) ? birthDate : "" }));
    window.open("/delegation-form", "_blank");
  }

  return (
    <AmDialog open={open} onOpenChange={onOpenChange} busy={sending} title={resend ? "서류 다시 보내기" : "서류로 확인받기"} subtitle={subtitle}
      footer={<>
        <AmButton onClick={() => onOpenChange(false)} disabled={sending}>취소</AmButton>
        <AmButton variant="primary" onClick={send} disabled={!ready || sending}>{sending ? "보내는 중..." : "보내기"}</AmButton>
      </>}>
      <div className="am-pa-stack">
        {error ? <AmNotice tone="error" role="alert">{error}</AmNotice> : null}
        {resend?.reason ? <AmNotice tone="error"><strong>{resend.reason}</strong><br />문제가 있는 서류만 바꿔서 보내면 돼요.</AmNotice> : null}
        {resend ? null : (
          <div className="am-apply-field">
            <label className="am-apply-label" htmlFor={`${id}-relation`}>신청하는 사람<b aria-hidden="true">*</b></label>
            <AmSelect id={`${id}-relation`} value={relation} onChange={event => setRelation(event.target.value as ApplicantRelation)}>
              {Object.entries(APPLICANT_RELATION_LABELS).map(([value, label]) => <option key={value} value={value}>{value === "self" ? `${label} (휴대폰 인증이 안 돼요)` : label}</option>)}
            </AmSelect>
          </div>
        )}
        {asksApplicant ? (
          <div className="am-pa-pair">
            <div className="am-apply-field">
              <label className="am-apply-label" htmlFor={`${id}-name`}>신청하는 사람 이름<b aria-hidden="true">*</b></label>
              <AmInput id={`${id}-name`} value={name} maxLength={30} autoComplete="name" onChange={event => setName(event.target.value)} />
            </div>
            <div className="am-apply-field">
              <label className="am-apply-label" htmlFor={`${id}-birth`}>생년월일<b aria-hidden="true">*</b></label>
              <AmInput id={`${id}-birth`} value={birthDate} inputMode="numeric" maxLength={10} placeholder="1990-01-15" aria-invalid={birthDateWrong}
                onChange={event => setBirthDate(event.target.value.replace(/\D/g, "").slice(0, 8).replace(/^(\d{4})(\d)/, "$1-$2").replace(/^(\d{4}-\d{2})(\d)/, "$1-$2"))} />
              {birthDateWrong ? <p className="am-apply-hint" data-tone="error" role="alert">생년월일을 다시 확인해 주세요.</p> : null}
            </div>
          </div>
        ) : null}
        {required.map(kind => {
          const slot = slots[kind];
          const label = BUSINESS_DOCUMENT_LABELS[kind];
          const inputId = `${id}-${kind}`;
          return (
            <div key={kind} className="am-apply-field">
              <div className="am-pa-label">
                <span className="am-apply-label">{label}<b aria-hidden="true">*</b></span>
                {kind === "delegation" ? <button type="button" className="am-pa-link" onClick={openForm}>양식 받기</button> : null}
              </div>
              <div className="am-pa-file" data-on={slot ? "" : undefined} data-error={problems[kind] ? "" : undefined}>
                {slot?.state === "uploading" ? <LoadingSpinner className="h-5 w-5" /> : slot ? <FileText aria-hidden="true" /> : <Upload aria-hidden="true" />}
                <div>
                  <span>{slot?.name ?? "파일 올리기"}</span>
                  <small role={problems[kind] ? "alert" : undefined}>{problems[kind] ?? (slot ? slot.state === "uploading" ? "올리는 중..." : slot.state === "kept" ? "전에 보낸 서류" : fileSize(slot.size) : "JPG · PNG · PDF, 10MB까지")}</small>
                </div>
                {slot
                  ? <AmButton variant="ghost" size="icon" aria-label={`${label} 빼기`} disabled={sending} onClick={() => setSlots(current => ({ ...current, [kind]: undefined }))}><X aria-hidden="true" /></AmButton>
                  : <AmButton size="sm" aria-label={`${label} 파일 고르기`} disabled={sending} onClick={() => document.getElementById(inputId)?.click()}>고르기</AmButton>}
                <input id={inputId} type="file" accept={BUSINESS_DOCUMENT_ACCEPT} hidden onChange={event => { void pick(kind, event.target.files?.[0]); event.target.value = ""; }} />
              </div>
            </div>
          );
        })}
        <AmNotice>신분증의 주민등록번호 뒷자리와 주소는 가려 주세요. 서류는 확인에만 쓰고, 확인이 끝나면 지워요.</AmNotice>
        <div className="am-apply-check">
          <label><input type="checkbox" checked={agreed} onChange={event => setAgreed(event.target.checked)} /><span><em>필수</em>서류 확인을 위한 개인정보 수집·이용에 동의합니다.</span></label>
          <button type="button" aria-expanded={showConsent} onClick={() => setShowConsent(current => !current)}>{showConsent ? "접기" : "보기"}</button>
        </div>
        {showConsent ? <AmNotice>{CONSENT.map(line => <p key={line}>{line}</p>)}</AmNotice> : null}
      </div>
    </AmDialog>
  );
}
