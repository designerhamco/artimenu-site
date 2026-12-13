"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { ACCOUNT_NAME_MAX_LENGTH, normalizeAccountName, validateAccountName } from "@/lib/account-name";
import { AmInput, AmNotice, amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";

/**
 * 계정 정보 › 로그인 정보의 계정 이름 줄 (2026-12-13). 이름 + 바꾸기 버튼, 누르면 작은 팝업에서 바꾼다.
 * 직원 계정은 가게 화면에서 사장님이 붙인 별명이 먼저 보인다는 안내를 덧붙인다.
 */
export default function AccountNameEditor({ name, staffOnly }: { name: string | null; staffOnly: boolean }) {
  const router = useRouter();
  const formId = useId();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(name ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const issue = validateAccountName(normalizeAccountName(value));

  function openDialog() {
    setValue(name ?? "");
    setError(null);
    setOpen(true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = normalizeAccountName(value);
    const problem = validateAccountName(next);
    if (problem) { setError(problem); return; }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/account/name", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: next }),
      });
      const result = await response.json().catch(() => ({})) as { ok?: boolean; message?: string };
      if (!response.ok || !result.ok) throw new Error(result.message || "계정 이름을 저장하지 못했어요.");
      setOpen(false);
      toast.success("계정 이름을 바꿨어요.");
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "계정 이름을 저장하지 못했어요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {name ?? <span className="am-acc-muted">이름을 정해 주세요</span>}
      <button type="button" onClick={openDialog} className={amButtonClass({ size: "sm" })} aria-haspopup="dialog">바꾸기</button>
      <AmDialog
        open={open}
        onOpenChange={next => { if (!busy) setOpen(next); }}
        title="계정 이름 바꾸기"
        subtitle={staffOnly ? "가게 화면에서는 사장님이 붙인 별명이 먼저 보여요." : "내 계정 카드와 머리글에 보이는 이름이에요."}
        busy={busy}
        footer={<>
          <button type="button" onClick={() => setOpen(false)} disabled={busy} className={amButtonClass()}>취소</button>
          <button type="submit" form={formId} disabled={busy || Boolean(issue)} className={amButtonClass({ variant: "primary" })}>{busy ? "저장 중..." : "저장"}</button>
        </>}
      >
        <form id={formId} onSubmit={submit} aria-busy={busy} style={{ display: "contents" }}>
          <div className="am-field">
            <div className="am-label-row">
              <span className="am-label"><label htmlFor={`${formId}-name`}>계정 이름</label></span>
              <span className="am-counter">{[...value].length} / {ACCOUNT_NAME_MAX_LENGTH}</span>
            </div>
            <AmInput id={`${formId}-name`} value={value} onChange={event => setValue(event.target.value)} maxLength={ACCOUNT_NAME_MAX_LENGTH} required autoFocus
              placeholder="예: 햄코" aria-invalid={Boolean(error)} aria-describedby={error ? `${formId}-error` : undefined} />
          </div>
          {error ? <AmNotice tone="error" role="alert"><span id={`${formId}-error`}>{error}</span></AmNotice> : null}
        </form>
      </AmDialog>
    </>
  );
}
