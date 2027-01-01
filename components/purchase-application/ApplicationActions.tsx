"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { AmButton, AmNotice } from "@/components/renewal";
import { ApplicationSteps } from "@/components/renewal/AmPurchaseApplication";
import { useAmAsk } from "@/components/renewal/AmAsk";
import AmDialog from "@/components/renewal/AmDialog";
import { BUSINESS_DOCUMENT_LABELS, type BusinessDocumentKind } from "@/lib/purchase-application";
import { formatApplicationDate, type PurchaseApplicationView } from "@/lib/purchase-application-view";
import DocumentsDialog, { type DocumentsSubmission } from "./DocumentsDialog";
import PayDialog, { takeCardReturn, type CardReturn, type PurchasePayment } from "./PayDialog";

type SentDocument = { kind: BusinessDocumentKind; name: string; size: number; url: string | null };
type Result = { ok?: boolean; message?: string; documents?: SentDocument[] };

async function request(init?: RequestInit) {
  const response = await fetch(init ? "/api/purchase-application" : "/api/purchase-application?documents=1", init);
  const result = await response.json().catch(() => null) as Result | null;
  if (!response.ok || !result?.ok) throw new Error(result?.message ?? "잠시 후 다시 시도해 주세요.");
  return result;
}

/** 신청 상태마다 할 수 있는 일. 내 메뉴판 카드와 계정 정보가 함께 쓴다. */
export default function ApplicationActions({ application, payment, place }: {
  application: PurchaseApplicationView;
  /** 확인이 끝난 신청을 결제할 때만 쓴다. */
  payment?: PurchasePayment;
  place: "card" | "account";
}) {
  const router = useRouter();
  const { ask, dialog } = useAmAsk();
  const [view, setView] = useState<"progress" | "documents" | "resend" | "pay" | null>(null);
  const [documents, setDocuments] = useState<SentDocument[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cardReturn, setCardReturn] = useState<CardReturn | null>(null);
  const { status } = application;
  const payingUserId = place === "card" && status === "approved" ? payment?.userId : undefined;

  // 휴대폰에서 카드 등록 화면에 다녀오면 결제 창을 다시 열어 이어 간다.
  useEffect(() => {
    if (!payingUserId) return;
    let isActive = true;
    queueMicrotask(() => {
      const result = isActive ? takeCardReturn(payingUserId) : null;
      if (!result) return;
      setCardReturn(result);
      setView("pay");
    });
    return () => { isActive = false; };
  }, [payingUserId]);

  async function openWithDocuments(next: "documents" | "resend") {
    setBusy(true);
    setError("");
    try {
      // 서류 주소는 5분만 열리므로 볼 때마다 새로 받는다.
      setDocuments((await request()).documents ?? []);
      setView(next);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "서류를 불러오지 못했어요.");
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    setView(null);
    const accepted = await ask({ title: "신청을 취소할까요?", message: "보낸 서류를 지우고, 맡아 둔 메뉴판 주소도 놓아 드려요.", confirmLabel: "신청 취소", cancelLabel: "돌아가기", tone: "danger" });
    if (!accepted) return;
    setBusy(true);
    setError("");
    try {
      await request({ method: "DELETE" });
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "신청을 취소하지 못했어요.");
    } finally {
      setBusy(false);
    }
  }

  async function resend(submission: DocumentsSubmission) {
    await request({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(submission) });
    setView(null);
    router.refresh();
  }

  const subtitle = `${application.menuName} · ${application.templateName}`;
  const close = (open: boolean) => { if (!open) { setView(null); setCardReturn(null); } };
  return (
    <>
      {place === "card" ? (
        <div className="am-pa-card-actions">
          {status === "reviewing" ? <AmButton block onClick={() => setView("progress")}>진행 상태 보기</AmButton> : <AmButton disabled={busy} onClick={cancel}>신청 취소</AmButton>}
          {status === "rejected" ? <AmButton variant="primary" disabled={busy} onClick={() => openWithDocuments("resend")}>서류 다시 보내기</AmButton> : null}
          {status === "approved" ? <AmButton variant="primary" disabled={!payment} onClick={() => setView("pay")}>결제하기</AmButton> : null}
        </div>
      ) : status === "reviewing" ? <AmButton size="sm" disabled={busy} onClick={() => openWithDocuments("documents")}>보낸 서류 보기</AmButton>
        : status === "rejected" ? <AmButton size="sm" variant="primary" disabled={busy} onClick={() => openWithDocuments("resend")}>서류 다시 보내기</AmButton> : null}
      {error ? <span className="am"><AmNotice tone="error" role="alert">{error}</AmNotice></span> : null}

      <AmDialog open={view === "progress"} onOpenChange={close} title="진행 상태" subtitle={subtitle} footer={<AmButton onClick={() => setView(null)}>닫기</AmButton>}>
        <div className="am-pa-stack">
          <ApplicationSteps receivedAt={formatApplicationDate(application.submittedAt, true)} />
          <div className="am-pa-links">
            <button type="button" className="am-pa-link" disabled={busy} onClick={() => openWithDocuments("documents")}>보낸 서류 보기</button>
            <button type="button" className="am-pa-link" data-quiet="" disabled={busy} onClick={cancel}>신청 취소</button>
          </div>
        </div>
      </AmDialog>

      <AmDialog open={view === "documents"} onOpenChange={close} onBack={place === "card" ? () => setView("progress") : undefined} title="보낸 서류" subtitle={subtitle}
        footer={<AmButton onClick={() => setView(null)}>닫기</AmButton>}>
        <ul className="am-pa-docs">
          {(documents ?? []).map(document => (
            <li key={document.kind}>
              <span>{BUSINESS_DOCUMENT_LABELS[document.kind]}</span>
              {document.url ? <a className="am-btn am-btn-sm" href={document.url} target="_blank" rel="noopener noreferrer" aria-label={`${BUSINESS_DOCUMENT_LABELS[document.kind]} 새 창에서 보기`}>보기</a> : <span>열 수 없어요</span>}
            </li>
          ))}
        </ul>
      </AmDialog>

      {view === "resend" ? (
        <DocumentsDialog open onOpenChange={close} subtitle={subtitle} order={application.order} onSubmit={resend}
          resend={{ relation: application.relation, reason: application.rejectReason, kept: documents ?? [] }} />
      ) : null}
      {view === "pay" && payment ? <PayDialog open onOpenChange={close} application={application} payment={payment} cardReturn={cardReturn} /> : null}
      {dialog}
    </>
  );
}
