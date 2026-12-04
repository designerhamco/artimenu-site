"use client";

import { AI_CREDIT_BALANCE_UPDATED_EVENT } from "@/lib/menu-editor-events";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { AmNotice, amButtonClass } from "@/components/renewal";
import { AmBalance, AmStat } from "@/components/renewal/account";
import InfoTooltip from "@/components/ui/InfoTooltip";
import AiCreditPurchaseModal from "@/components/ai/AiCreditPurchaseModal";
import { formatAiCredits, type AiCreditBalance, type AiCreditPackKey } from "@/lib/ai-credits";

type AiCreditRechargePanelProps = {
  menuSiteId: string;
  menuName: string;
  userId: string;
  userEmail?: string | null;
  storeId?: string;
  channelKey?: string;
  initialBalance: AiCreditBalance | null;
  compact?: boolean;
  inline?: boolean;
  /** Text link for the editor header: "AI 크레딧 N · 충전". Opens the same purchase dialog. */
  link?: boolean;
  accountSummaryOnly?: boolean;
};


type AiCreditBalanceUpdatedEventDetail = {
  usedCredits: number;
  totalCredits: number;
};

export default function AiCreditRechargePanel({
  menuSiteId,
  menuName,
  userId,
  userEmail,
  storeId,
  channelKey,
  initialBalance,
  compact = false,
  inline = false,
  link = false,
  accountSummaryOnly = false,
}: AiCreditRechargePanelProps) {
  const router = useRouter();
  const [balance, setBalance] = useState(initialBalance);
  const [isOpen, setIsOpen] = useState(false);
  const [pendingProductKey, setPendingProductKey] = useState<AiCreditPackKey | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    function handleBalanceUpdated(event: Event) {
      const detail = (event as CustomEvent<AiCreditBalanceUpdatedEventDetail>).detail;
      if (!detail || !Number.isFinite(detail.usedCredits) || !Number.isFinite(detail.totalCredits)) return;

      setBalance((currentBalance) => {
        const totalCredits = Math.max(0, Math.floor(detail.totalCredits));
        const usedCredits = Math.max(0, Math.floor(detail.usedCredits));
        const remainingCredits = Math.max(0, totalCredits - usedCredits);

        if (!currentBalance) {
          return {
            accountGrantedCredits: totalCredits,
            accountPurchasedCredits: 0,
            accountUsedCredits: usedCredits,
            accountRemainingCredits: remainingCredits,
            totalRemainingCredits: remainingCredits,
            includedCredits: totalCredits,
            purchasedCredits: 0,
            usedCredits,
            remainingCredits,
          };
        }

        return {
          ...currentBalance,
          accountUsedCredits: usedCredits,
          accountRemainingCredits: remainingCredits,
          totalRemainingCredits: remainingCredits,
          usedCredits,
          remainingCredits,
        };
      });
    }

    window.addEventListener(AI_CREDIT_BALANCE_UPDATED_EVENT, handleBalanceUpdated);
    return () => window.removeEventListener(AI_CREDIT_BALANCE_UPDATED_EVENT, handleBalanceUpdated);
  }, []);

  const totalRemainingCredits = balance?.totalRemainingCredits ?? 0;
  const totalGrantedCredits = balance?.accountGrantedCredits ?? 0;
  const totalPurchasedCredits = balance?.accountPurchasedCredits ?? 0;
  const totalUsedCredits = balance?.accountUsedCredits ?? 0;
  const totalCredits = totalGrantedCredits + totalPurchasedCredits;
  const wrapperClassName = compact
      ? "site-section mt-4 p-4"
      : "site-section mt-6 p-4";

  const purchaseModal = (<AiCreditPurchaseModal
        open={isOpen}
        onClose={() => setIsOpen(false)}
        menuSiteId={menuSiteId}
        menuName={menuName}
        userId={userId}
        userEmail={userEmail}
        storeId={storeId}
        channelKey={channelKey}
        pendingProductKey={pendingProductKey}
        setPendingProductKey={setPendingProductKey}
        onPurchased={(nextBalance, nextMessage) => {
          setBalance(nextBalance);
          setMessage(nextMessage);
          router.refresh();
        }}
        onError={(nextMessage) => setMessage(nextMessage || null)}
      />);

  if (link) {
    const remaining = Math.max(0, Math.floor(totalRemainingCredits)).toLocaleString("ko-KR");
    return (
      <>
        <button type="button" onClick={() => setIsOpen(true)} className="site-editor-credit-link type-body-sm" aria-label={`AI 크레딧 ${remaining}개 보유, 충전하기`}>
          <span>AI 크레딧 <strong>{remaining}</strong></span><span className="site-editor-credit-charge">충전</span>
        </button>
        {message && <p className="type-body-sm site-editor-credit-message" role="status">{message}</p>}
        {purchaseModal}
      </>
    );
  }

  if (inline) {
    return (
      <div className="site-stack-copy">
        <div className="site-action-row">
          <span className="type-body-sm">보유 AI 크레딧 <strong>{formatAiCredits(totalRemainingCredits)}</strong></span>
          <button type="button" onClick={() => setIsOpen(true)} className="site-button site-button-outline site-button-compact" aria-label="AI 크레딧 충전">충전</button>
        </div>
        {message && <p className="type-body-sm" role="status">{message}</p>}
        {purchaseModal}
      </div>
    );
  }

  if (accountSummaryOnly) {
    // 2026-12-04 renewal (구독/결제 canvas): balance figure, charge button, three figures, rules behind ⓘ.
    return (
      <section className="am-card">
        <div className="am-row-between">
          <AmBalance
            label={<>보유 AI 크레딧<InfoTooltip label="AI 크레딧 안내">
              <p>AI 크레딧은 아티메뉴 AI 기능 이용을 위한 통합 단위입니다. 계정의 첫 메뉴판 생성이 완료되면 웰컴 크레딧 6개를 계정당 1회 제공합니다.</p>
              <p>차감 기준: AI 설명 작성 1크레딧 · 부분 자동 번역 1크레딧 · AI 메뉴 정리 3크레딧 · 전체 자동 번역 3크레딧</p>
              <p>AI 웰컴 크레딧은 현금성 가치가 없으며 환불, 현금 교환 또는 양도 대상이 아닙니다.</p>
              <p>AI 결과물은 참고용 초안이므로 공개 전 실제 메뉴 정보와 일치하는지 직접 확인해주세요.</p>
            </InfoTooltip></>}
            value={Math.max(0, Math.floor(totalRemainingCredits)).toLocaleString("ko-KR")}
            unit="개"
          />
          <button type="button" onClick={() => setIsOpen(true)} className={amButtonClass({ variant: "primary" })} aria-haspopup="dialog">AI 크레딧 충전하기</button>
        </div>
        <div className="am-stats">
          <AmStat label="혜택 지급" value={totalGrantedCredits.toLocaleString("ko-KR")} unit="개" />
          <AmStat label="추가 충전" value={totalPurchasedCredits.toLocaleString("ko-KR")} unit="개" />
          <AmStat label="사용" value={totalUsedCredits.toLocaleString("ko-KR")} unit="개" />
        </div>
        {message ? <AmNotice tone="info" role="status">{message}</AmNotice> : null}
        {purchaseModal}
      </section>
    );
  }

  return (
    <div className={wrapperClassName}>
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
        <div>
          <h4 className={`type-item-title ${compact ? " " : " "} text-zinc-950`}>
            {`보유 AI 크레딧 ${formatAiCredits(totalRemainingCredits)}`}
          </h4>
          <p className="mt-2 break-keep text-support font-normal leading-relaxed text-zinc-600">
            {compact
                ? "이 크레딧은 내 계정의 모든 메뉴판에서 사용할 수 있습니다."
                : `혜택 지급 ${formatAiCredits(totalGrantedCredits)} · 추가 충전 ${formatAiCredits(totalPurchasedCredits)} · 사용 ${formatAiCredits(totalUsedCredits)}`}
          </p>
          {balance && totalCredits > 0 ? (
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
              <div
                className="h-full rounded-full bg-zinc-950"
                style={{ width: `${Math.min(100, Math.max(0, (balance.totalRemainingCredits / totalCredits) * 100))}%` }}
              />
            </div>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="site-button site-button-outline inline-flex items-center justify-center"
        >
          {compact ? "충전하기" : "AI 크레딧 충전하기"}
        </button>
      </div>

      {!compact ? (
        <div className="mt-3 space-y-1 break-keep text-support font-medium leading-relaxed text-zinc-600">
          <p>AI 크레딧은 아티메뉴 AI 기능 이용을 위한 통합 단위입니다. 보유 AI 크레딧은 내 계정의 모든 메뉴판에서 사용할 수 있습니다.</p>
          <p>계정의 첫 메뉴판 생성 완료 시 웰컴 크레딧 6개를 계정당 1회 제공합니다.</p>
          <p>AI 설명 작성 1크레딧 · 부분 자동 번역 1크레딧 · AI 메뉴 정리 3크레딧 · 전체 자동 번역 3크레딧</p>
          <p>요금제에 포함된 AI 크레딧은 현금성 가치가 없으며 환불, 현금 교환 또는 양도 대상이 아닙니다.</p>
          <p>AI가 생성한 문구와 번역은 참고용 초안입니다. 공개 전 실제 메뉴 정보와 일치하는지 직접 확인해주세요.</p>
          <p>주민등록번호, 카드번호, 계좌번호, 민감정보, 제3자의 개인정보는 AI 입력창에 입력하지 마세요.</p>
        </div>
      ) : null}

      {message ? <p className="mt-3 break-keep text-support font-normal leading-relaxed text-zinc-700">{message}</p> : null}
      {purchaseModal}
    </div>
  );
}
