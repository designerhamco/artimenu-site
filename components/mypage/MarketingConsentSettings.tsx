"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { toast } from "sonner";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { CheckCircle2 } from "@/app/components/ui/site-icon";
import { AmSectionTitle } from "@/components/renewal/account";
import InfoTooltip from "@/components/ui/InfoTooltip";

type MarketingConsentSettingsProps = {
  initialAccepted: boolean;
  consentedAt?: string | null;
  withdrawnAt?: string | null;
};

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

function formatDateTime(value?: string | null) {
  if (!value) return null;
  const date = new Date(value);
  const timestamp = date.getTime();
  if (!Number.isFinite(timestamp)) return null;

  const kstDate = new Date(timestamp + KST_OFFSET_MS);
  const year = kstDate.getUTCFullYear();
  const month = kstDate.getUTCMonth() + 1;
  const day = kstDate.getUTCDate();
  const hour24 = kstDate.getUTCHours();
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const period = hour24 < 12 ? "오전" : "오후";
  const minute = String(kstDate.getUTCMinutes()).padStart(2, "0");

  return `${year}. ${month}. ${day}. ${period} ${hour12}:${minute}`;
}

export default function MarketingConsentSettings({
  initialAccepted,
  consentedAt,
  withdrawnAt,
}: MarketingConsentSettingsProps) {
  const router = useRouter();
  const switchId = useId();
  const [accepted, setAccepted] = useState(initialAccepted);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function updateConsent(nextAccepted: boolean) {
    setAccepted(nextAccepted);
    setIsSaving(true);
    setError(null);

    try {
      const response = await fetch("/api/account/marketing-consent", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ marketingAccepted: nextAccepted }),
      });
      const result = (await response.json().catch(() => ({}))) as { ok?: boolean; message?: string };

      if (!response.ok || !result.ok) {
        throw new Error(result.message || "마케팅 수신 설정 저장에 실패했습니다.");
      }

      const message = result.message || "마케팅 수신 설정이 저장되었습니다.";
      toast.success(message);
      router.refresh();
    } catch (updateError) {
      setAccepted(!nextAccepted);
      const message = updateError instanceof Error ? updateError.message : "마케팅 수신 설정 저장에 실패했습니다.";
      setError(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  }

  const dateLabel = accepted ? formatDateTime(consentedAt) : formatDateTime(withdrawnAt);
  return (
    <section className="am-card" aria-labelledby={`${switchId}-title`}>
      <div className="am-acc-head">
        <span className="am-inline">
          <AmSectionTitle id={`${switchId}-title`}>광고성 정보 수신</AmSectionTitle>
          <InfoTooltip label="광고성 정보 수신 안내">결제 완료, 정기결제 예정·실패, 구독 만료, 데이터 삭제 예정, 약관·정책 변경, 서비스 장애, 보안 안내 같은 필수 고지는 동의와 관계없이 보내 드려요.</InfoTooltip>
        </span>
        <SwitchPrimitive.Root id={switchId} className="am-switch" checked={accepted} disabled={isSaving} aria-busy={isSaving}
          aria-labelledby={`${switchId}-title`} aria-describedby={`${switchId}-state`}
          onCheckedChange={nextAccepted => void updateConsent(nextAccepted)}>
          <SwitchPrimitive.Thumb className="am-switch-thumb" />
        </SwitchPrimitive.Root>
      </div>
      <p className="am-acc-lead">이벤트, 할인, 새 템플릿과 기능 소식을 이메일·문자·카카오톡으로 받아요. 받지 않아도 서비스 이용에는 영향이 없어요.</p>
      <p id={`${switchId}-state`} className="am-acc-consent" data-accepted={accepted || undefined}>
        {isSaving ? "저장 중..." : accepted
          ? <><CheckCircle2 aria-hidden="true" />{dateLabel ? `${dateLabel}에 동의했어요` : "동의했어요"}</>
          : dateLabel ? `${dateLabel}에 수신을 거부했어요` : "받지 않고 있어요"}
      </p>
      {error ? <p className="am-error" role="alert">{error}</p> : null}
    </section>
  );
}
