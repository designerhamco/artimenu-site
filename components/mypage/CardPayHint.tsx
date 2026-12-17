import Link from "next/link";
import { AmNotice } from "@/components/renewal";
import { formatAmount } from "@/components/mypage/OrderReceipt";

/**
 * Counter 결제 with 카드 on a device without a connected card terminal (2026-12-17, canvas CardTerminal 03): how to
 * pay on the store's own terminal, and a link to 설정 › 결제 › 카드 단말기 연결.
 */
export default function CardPayHint({ menuSiteId, amount }: { menuSiteId: string; amount: number }) {
  return <AmNotice tone="info">
    단말기에 {formatAmount(amount)}을 입력해 결제한 뒤 ‘결제했어요’를 눌러 주세요. 카드 단말기를 연결하면 금액이 자동으로 넘어가요.{" "}
    <Link href={`/mypage/menus/${menuSiteId}/orders/settings?tab=pay`} className="am-st-ct-link">연결 방법 보기</Link>
  </AmNotice>;
}
