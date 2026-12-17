import "@/components/renewal/ops-prepay.css";
import { amButtonClass } from "@/components/renewal";
import { AmOpsCard, AmOpsChip, AmOpsSettingRow } from "@/components/renewal/AmOps";
import { Lock } from "@/app/components/ui/site-icon";
import NativeCardTerminalCard from "@/components/mypage/NativeCardTerminalCard";

/**
 * 후결제 설정 (canvas OpsPrepay 10-5): a placeholder for connecting the store's card reader / POS, so 결제하기 can send
 * the amount to the terminal. A web page cannot reach a card reader directly; it needs a VAN partnership and a connector
 * program on the store PC or tablet. Until then the store pays on its own terminal and records it under 결제하기.
 */
export default function PostpayTerminalSettings() {
  // One card on the 결제 tab (2026-12-17, user: 설정 메뉴 정리 — 후결제 설정 메뉴 대신 카드 하나).
  return <div className="am-ops-page am-ops-prepay" data-compact>
    <div className="am-ops-prepay-main">
      <NativeCardTerminalCard />
      <AmOpsCard flush title="카드 단말기 연결" meta={<AmOpsChip><Lock aria-hidden="true" />준비 중</AmOpsChip>}>
        <AmOpsSettingRow label="매장 카드 단말기 · 포스" description="결제하기를 누르면 금액이 단말기로 가는 기능을 준비하고 있어요. 지금은 쓰던 단말기로 결제하고, 카운터의 ‘결제하기’에서 현금 · 카드로 기록해요.">
          <button type="button" className={amButtonClass({ size: "sm" })} disabled>연결하기</button>
        </AmOpsSettingRow>
      </AmOpsCard>
    </div>
  </div>;
}
