"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { reviewApplication } from "@/app/admin/purchase-applications/actions";
import { AmButton, AmNotice, AmTextarea } from "@/components/renewal";
import "@/components/renewal/apply.css";
import AmDialog from "@/components/renewal/AmDialog";
import { APPLICATION_REJECT_REASONS, APPLICATION_REJECT_REASON_MAX } from "@/lib/purchase-application";

const OTHER = "other";

/** 네 가지를 모두 확인해야 승인할 수 있다. 대표자 본인이 낸 신청은 위임장 항목이 없다. */
export default function ApplicationReview({ id, self }: { id: string; self: boolean }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [checked, setChecked] = useState<string[]>([]);
  const [rejecting, setRejecting] = useState(false);
  const [choice, setChoice] = useState<string>(self ? APPLICATION_REJECT_REASONS[1] : APPLICATION_REJECT_REASONS[0]);
  const [other, setOther] = useState("");
  const [error, setError] = useState("");
  const checks = [
    "등록증의 번호 · 상호 · 대표자가 신청 내용과 같아요",
    ...(self ? ["신분증의 이름이 대표자와 같아요"] : [
      "위임장에 신청한 사람 이름이 있어요",
      "위임장에 대표자 서명이나 도장이 있어요",
      "신분증의 이름 · 생년월일이 위임장의 대표자와 같아요",
    ]),
  ];
  const reasons = self ? APPLICATION_REJECT_REASONS.slice(1) : APPLICATION_REJECT_REASONS;
  const reason = choice === OTHER ? other.trim() : choice;

  function decide(decision: { approve: true } | { approve: false; reason: string }) {
    setError("");
    start(async () => {
      try {
        const result = await reviewApplication(id, decision);
        if (result.error) { setError(result.error); return; }
        router.push(`/admin/purchase-applications?done=${decision.approve ? "approved" : "rejected"}${result.emailed ? "" : "&email=failed"}`);
      } catch {
        setError("처리 결과를 확인하지 못했어요. 새로고침해서 상태를 확인해 주세요.");
      }
    });
  }

  return (
    <>
      <div className="am-pa-checks">
        {checks.map(label => (
          <div key={label} className="am-apply-check">
            <label><input type="checkbox" checked={checked.includes(label)} onChange={event => setChecked(current => event.target.checked ? [...current, label] : current.filter(item => item !== label))} /><span>{label}</span></label>
          </div>
        ))}
      </div>
      <div className="am-pa-decide">
        <AmButton size="lg" disabled={busy} onClick={() => setRejecting(true)}>반려</AmButton>
        <AmButton variant="primary" size="lg" disabled={busy || checked.length < checks.length} onClick={() => decide({ approve: true })}>{busy ? "처리 중..." : "승인"}</AmButton>
      </div>
      {error && !rejecting ? <AmNotice tone="error" role="alert">{error}</AmNotice> : null}
      <AmNotice>결과는 구매자에게 바로 알려 줘요. 승인하면 서류를 지우고, 반려하면 다시 보낼 때까지만 남겨 둬요.</AmNotice>

      <AmDialog open={rejecting} onOpenChange={setRejecting} busy={busy} title="왜 반려하나요?" subtitle="고른 이유가 구매자에게 그대로 보여요"
        footer={<>
          <AmButton disabled={busy} onClick={() => setRejecting(false)}>취소</AmButton>
          <AmButton variant="primary" disabled={busy || !reason} onClick={() => decide({ approve: false, reason })}>{busy ? "처리 중..." : "반려하기"}</AmButton>
        </>}>
        <div className="am-pa-stack">
          {error ? <AmNotice tone="error" role="alert">{error}</AmNotice> : null}
          <div role="radiogroup" aria-label="반려 이유">
            {[...reasons, OTHER].map(value => (
              <label key={value} className="am-pa-radio"><input type="radio" name="reject-reason" value={value} checked={choice === value} onChange={() => setChoice(value)} />{value === OTHER ? "직접 쓰기" : value}</label>
            ))}
          </div>
          {choice === OTHER ? <AmTextarea aria-label="반려 이유 직접 쓰기" rows={3} maxLength={APPLICATION_REJECT_REASON_MAX} value={other} onChange={event => setOther(event.target.value)} /> : null}
        </div>
      </AmDialog>
    </>
  );
}
