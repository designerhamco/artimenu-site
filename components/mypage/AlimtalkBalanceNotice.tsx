import Link from "next/link";
import { amButtonClass, AmNotice } from "@/components/renewal";
import type { OrderAlimtalkStatus } from "@/lib/order-ready-alimtalk";

/**
 * 알림톡 잔액 안내 (renewal C step 4-4), above the order and pickup lists and in 조리완료 알림톡 settings:
 * red when not even one message can be paid for, the orange accent band when the store's 잔액 알림 is reached.
 * Only for a connected channel. 충전하기 is the owner's (the wallet is the owner's).
 */
export function alimtalkBalanceMessage(status: OrderAlimtalkStatus | null | undefined) {
  if (!status?.connected || !status.balance) return null;
  if (status.balance.insufficient) {
    return { tone: "error" as const, text: status.auto
      ? "알림톡 잔액이 없어 조리 완료 알림톡을 못 보내고 있어요. 손님은 대기판으로 불러 주세요."
      : "알림톡 잔액이 없어 조리 완료 알림톡을 보낼 수 없어요." };
  }
  if (status.balance.low) return { tone: "warning" as const, text: `알림톡이 ${status.balance.remaining.toLocaleString("ko-KR")}건 남았어요.` };
  return null;
}

export default function AlimtalkBalanceNotice({ status, menuId, canCharge, onSettings = false }: {
  status: OrderAlimtalkStatus | null | undefined;
  menuId: string;
  canCharge: boolean;
  /** Already on 조리완료 알림톡 settings, where the wallet card sits right below. */
  onSettings?: boolean;
}) {
  const message = alimtalkBalanceMessage(status);
  if (!message) return null;
  return <div className="am-ops-atk-balance" data-tone={message.tone}>
    <AmNotice tone={message.tone} role={message.tone === "error" ? "alert" : "status"}>
      <span>{message.text}{canCharge ? null : " 사장님께 충전을 부탁해 주세요."}</span>
      {canCharge && !onSettings ? <Link href={`/mypage/menus/${menuId}/orders/settings?tab=ready`}
        className={amButtonClass({ variant: message.tone === "error" ? "primary" : "outline", size: "sm" })}>충전하기</Link> : null}
    </AmNotice>
  </div>;
}
