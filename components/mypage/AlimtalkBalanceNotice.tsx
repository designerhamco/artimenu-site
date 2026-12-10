import Link from "next/link";
import { MessageSquare } from "@/app/components/ui/site-icon";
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
      ? "충전금이 없어 알림톡이 멈췄어요. 그동안은 대기판으로 불러 주세요. 조리 완료는 그대로 돼요."
      : "충전금이 없어 조리 완료 알림톡을 보낼 수 없어요." };
  }
  if (status.balance.low) return { tone: "warning" as const, text: `알림톡 충전금이 얼마 안 남았어요 · ${status.balance.remaining.toLocaleString("ko-KR")}건` };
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
  /* OpsSubC3 12 · 12-3: one tinted band (red = stopped, orange = running low), the message icon, 충전하기 at the right. */
  return <div className="am-ops-atk-balance" data-tone={message.tone} role={message.tone === "error" ? "alert" : "status"}>
    <MessageSquare aria-hidden="true" />
    <span>{message.text}{canCharge ? null : " 사장님께 충전을 요청하세요."}</span>
    {canCharge && !onSettings ? <Link href={`/mypage/menus/${menuId}/orders/settings?tab=ready`} className="am-ops-atk-charge">충전하기</Link> : null}
  </div>;
}
