"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { AmNotice, amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { Check } from "@/app/components/ui/site-icon";
import { SERVICE_TIERS, SERVICE_TIER_LABELS, SERVICE_TIER_PLAN_COPY, type ServiceTier } from "@/lib/service-tiers";
import type { ServiceTierChangeDetail } from "@/lib/server/service-tier-change-service";

/*
 * 이용 범위 바꾸기 (2026-12-10, PlanChange 시안 04).
 * 올리기 = 차액 결제 후 바로 열림, 내리기 = 다음 결제일 예약, 체험 중 = 결제 없이 바로.
 */

const won = (value: number) => `${value.toLocaleString("ko-KR")}원`;

function kstDateLabel(iso: string | null) {
  if (!iso) return "다음 결제일";
  const date = new Date(iso);
  return new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" }).format(date);
}

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; detail: ServiceTierChangeDetail };

export default function ServiceTierChangeDialog({ menuSiteId, open, onOpenChange, initialTier }: {
  menuSiteId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTier?: ServiceTier | null;
}) {
  const router = useRouter();
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [selected, setSelected] = useState<ServiceTier | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDetail = useCallback(async (): Promise<LoadState> => {
    try {
      const response = await fetch(`/api/business-subscriptions/service-tier?menuSiteId=${encodeURIComponent(menuSiteId)}`, { cache: "no-store" });
      const body = await response.json().catch(() => null) as { ok?: boolean; message?: string; detail?: ServiceTierChangeDetail } | null;
      if (!response.ok || !body?.ok || !body.detail) return { status: "error", message: body?.message ?? "이용 범위를 불러오지 못했어요." };
      return { status: "ready", detail: body.detail };
    } catch {
      return { status: "error", message: "이용 범위를 불러오지 못했어요. 연결을 확인해 주세요." };
    }
  }, [menuSiteId]);

  const apply = useCallback((next: LoadState) => {
    setState(next);
    if (next.status === "ready") setSelected(current => current ?? initialTier ?? next.detail.scheduledTier ?? next.detail.currentTier);
  }, [initialTier]);

  const load = useCallback(() => {
    setState({ status: "loading" });
    void fetchDetail().then(apply);
  }, [fetchDetail, apply]);

  // 열 때마다 새로 그린다(부모가 key를 바꾼다), 그래서 여기서는 불러오기만 한다.
  useEffect(() => {
    if (!open) return;
    let alive = true;
    void fetchDetail().then(next => { if (alive) apply(next); });
    return () => { alive = false; };
  }, [open, fetchDetail, apply]);

  const detail = state.status === "ready" ? state.detail : null;
  const option = detail?.options.find(item => item.tier === selected) ?? null;
  const scheduledLabel = detail ? kstDateLabel(detail.scheduledAt ?? detail.periodEnd) : "";
  const nextLabel = detail ? kstDateLabel(detail.periodEnd) : "";

  async function submit() {
    if (!detail || !option) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/business-subscriptions/service-tier", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ menuSiteId, tier: option.tier, expectedCharge: option.chargeToday }),
      });
      const body = await response.json().catch(() => null) as { ok?: boolean; message?: string; result?: string } | null;
      if (!response.ok || !body?.ok) {
        setError(body?.message ?? "이용 범위를 바꾸지 못했어요.");
        if (response.status === 409) load();
        return;
      }
      const name = SERVICE_TIER_LABELS[option.tier].short;
      toast.success(
        body.result === "scheduled" ? `${scheduledLabel}부터 ${name}(으)로 바뀌어요.`
          : body.result === "schedule_canceled" ? "범위 변경 예약을 취소했어요."
            : `${name}(으)로 바꿨어요.`,
      );
      onOpenChange(false);
      router.refresh();
    } catch {
      setError("연결이 끊겼어요. 결제내역에서 결과를 확인한 뒤 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  const isCurrent = option?.kind === "current";
  const cancelsSchedule = Boolean(isCurrent && detail?.scheduledTier);
  const actionLabel = !option || !detail ? "바꾸기"
    : cancelsSchedule ? "예약 취소하기"
      : detail.inTrial ? "바로 바꾸기"
        : option.kind === "upgrade" ? (option.chargeToday > 0 ? `${won(option.chargeToday)} 결제하고 바꾸기` : "바로 바꾸기")
          : `${scheduledLabel}부터 바꾸기`;

  return (
    <AmDialog
      open={open}
      onOpenChange={next => { if (!busy) onOpenChange(next); }}
      title="이용 범위 바꾸기"
      subtitle={detail ? `${detail.menuName} · ${detail.serviceLabel}` : undefined}
      busy={busy}
      footer={(
        <>
          <button type="button" className={amButtonClass()} disabled={busy} onClick={() => onOpenChange(false)}>닫기</button>
          <button
            type="button"
            className={amButtonClass({ variant: "primary" })}
            disabled={busy || !option || (isCurrent && !cancelsSchedule)}
            onClick={() => void submit()}
          >
            {busy ? "처리 중..." : actionLabel}
          </button>
        </>
      )}
    >
      {state.status === "loading" ? <p className="am-tierchg-loading">불러오는 중...</p> : null}
      {state.status === "error" ? <AmNotice tone="error" role="alert">{state.message}</AmNotice> : null}
      {detail ? (
        <>
          <div className="am-tierchg-list" role="radiogroup" aria-label="이용 범위">
            {SERVICE_TIERS.map(tier => {
              const item = detail.options.find(entry => entry.tier === tier);
              if (!item) return null;
              const on = selected === tier;
              return (
                <button key={tier} type="button" role="radio" aria-checked={on} className="am-tierchg-row" data-on={on ? "" : undefined} onClick={() => { setSelected(tier); setError(null); }}>
                  <span className="am-tierchg-radio" aria-hidden="true" />
                  <span className="am-tierchg-copy">
                    <span className="am-tierchg-name">
                      {SERVICE_TIER_LABELS[tier].short}
                      {item.kind === "current" ? <span className="am-tierchg-tag">지금 쓰는 중</span> : null}
                      {detail.scheduledTier === tier ? <span className="am-tierchg-tag" data-tone="accent">{scheduledLabel}부터</span> : null}
                    </span>
                    <span className="am-tierchg-desc">{SERVICE_TIER_PLAN_COPY[tier].description}</span>
                  </span>
                  <span className="am-tierchg-price">{won(item.monthlyPrice)}<small> / 월</small></span>
                </button>
              );
            })}
          </div>

          {option && detail.scheduledTier && isCurrent ? (
            <div className="am-tierchg-box">
              <strong>{SERVICE_TIER_LABELS[detail.currentTier].short} → {SERVICE_TIER_LABELS[detail.scheduledTier].short} · {scheduledLabel}부터</strong>
              <p>예약을 취소하면 지금 범위 그대로 이어서 써요.</p>
            </div>
          ) : null}

          {option && !isCurrent && detail.inTrial ? (
            <div className="am-tierchg-box" data-tone="success">
              <strong><Check aria-hidden="true" />무료 체험 중이라 바로 바뀌어요</strong>
              <p>체험이 끝날 때까지 모든 기능을 쓸 수 있어요. 첫 결제부터 매달 {won(option.monthlyPrice)}이 결제돼요.</p>
            </div>
          ) : null}

          {option && option.kind === "upgrade" && !detail.inTrial ? (
            <div className="am-tierchg-box" data-tone="success">
              <strong><Check aria-hidden="true" />결제하면 바로 열려요</strong>
              <dl className="am-tierchg-kv">
                <div><dt>{nextLabel}부터</dt><dd>매달 {won(option.monthlyPrice)}</dd></div>
                <div><dt>결제 수단</dt><dd>등록된 카드</dd></div>
              </dl>
              <div className="am-tierchg-total">
                <span>오늘 결제할 차액</span>
                <b>{won(option.chargeToday)}</b>
              </div>
              {detail.periodDays > 0 ? (
                <p className="am-tierchg-formula">
                  ({won(option.monthlyPrice)} − {won(detail.currentMonthlyPrice)}) × 남은 {detail.remainingDays}일 ÷ {detail.periodDays}일, 원 단위 아래는 버려요.
                </p>
              ) : null}
            </div>
          ) : null}

          {option && option.kind === "downgrade" && !detail.inTrial ? (
            <div className="am-tierchg-box" data-tone="warning">
              <strong>{scheduledLabel}부터 바뀌어요</strong>
              <ul>
                <li>{scheduledLabel} 전까지는 지금 기능을 그대로 써요.</li>
                {SERVICE_TIER_PLAN_COPY[option.tier].items.filter(entry => entry.kind === "no").length > 0 ? (
                  <li>그 뒤에는 {SERVICE_TIER_PLAN_COPY[option.tier].items.filter(entry => entry.kind === "no").map(entry => entry.text).join(", ")}이 잠기고 손님 화면의 버튼도 사라져요.</li>
                ) : null}
                <li>테이블 · 주문 · 호출 기록은 지우지 않아요. 알림톡 충전금도 남아 있어요.</li>
              </ul>
              <div className="am-tierchg-total">
                <span>{scheduledLabel}부터</span>
                <b>매달 {won(option.monthlyPrice)}</b>
              </div>
            </div>
          ) : null}

          {error ? <AmNotice tone="error" role="alert">{error}</AmNotice> : null}
        </>
      ) : null}
    </AmDialog>
  );
}
