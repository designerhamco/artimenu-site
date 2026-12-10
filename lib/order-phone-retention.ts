/** 6단계 (2026-12-10): 손님이 주문할 때 남긴 휴대전화번호(조리 완료 알림톡용)는 주문일로부터 30일 뒤 지운다. */
export const ORDER_PHONE_RETENTION_DAYS = 30;

export function orderPhoneCutoff(now: Date = new Date()) {
  return new Date(now.getTime() - ORDER_PHONE_RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();
}
