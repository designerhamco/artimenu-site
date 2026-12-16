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
  return <div className="am-ops-page am-ops-prepay">
    <div className="am-ops-prepay-main">
      <NativeCardTerminalCard />
      <AmOpsCard flush title="후결제 설정" meta={<AmOpsChip><Lock aria-hidden="true" />준비 중</AmOpsChip>}>
        <p className="am-ops-prepay-lead">카드 리더기 · POS와 연결하는 기능을 준비하고 있어요. 열리면 여기서 결제기를 연결해요.</p>
      </AmOpsCard>
      <div className="am-ops-prepay-dim" aria-disabled="true">
        <AmOpsCard flush title="연결하면 이렇게 돼요">
          <AmOpsSettingRow label="결제기 연결" description="매장에서 쓰는 카드 리더기 · POS를 고르고 연결해요">
            <button type="button" className={amButtonClass({ size: "sm" })} disabled>연결하기</button>
          </AmOpsSettingRow>
          <AmOpsSettingRow label="결제하기를 누르면 금액이 결제기로" description="주문 화면에서 금액을 다시 입력하지 않아도 돼요"><span /></AmOpsSettingRow>
          <AmOpsSettingRow label="승인 번호 자동 기록" description="결제 내역에 카드 · 승인 번호가 남고, 취소도 결제기로 해요"><span /></AmOpsSettingRow>
        </AmOpsCard>
      </div>
      <AmOpsCard flush title="지금은 이렇게 해요">
        <AmOpsSettingRow label="쓰던 단말기로 결제" description="손님이 카운터에서 결제하면, 주문 화면의 ‘결제하기’에서 현금 · 카드로 기록해요">
          <AmOpsChip>사용 중</AmOpsChip>
        </AmOpsSettingRow>
      </AmOpsCard>
    </div>
    <aside className="am-ops-prepay-aside">
      <AmOpsCard flush title="왜 준비 중인가요?">
        <ul className="am-ops-prepay-help"><li>웹 화면은 카드 리더기에 바로 연결할 수 없어요</li><li>결제 대행사(VAN) 제휴와 매장 PC · 태블릿의 연결 프로그램이 필요해요</li><li>선결제(QR 메뉴에서 손님이 결제)는 ‘선결제 설정’에서 따로 연결해요</li></ul>
      </AmOpsCard>
    </aside>
  </div>;
}
