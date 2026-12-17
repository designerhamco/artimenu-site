import CardTerminalSetup from "@/components/mypage/CardTerminalSetup";

/**
 * 설정 › 결제 › 카드 단말기 연결 (2026-12-17, canvas CardTerminal): which card terminal the store uses and how to
 * connect it on this device. Replaces the 준비 중 card and the in-app-only 카드 결제 연결 card.
 */
export default function PostpayTerminalSettings() {
  return <CardTerminalSetup />;
}
