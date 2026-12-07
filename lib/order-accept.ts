/**
 * Counter acceptance (store-operations renewal C, step 2, 2026-12-07). With 자동 접수 off, a customer order stays
 * 접수 전 (status "received") until the counter presses 접수하기, and only then shows in the kitchen. Staff-entered
 * orders skip the counter. With 자동 접수 on (the default, and every store before this change) nothing differs.
 */
export type OrderAcceptStage = "waiting" | "accepted";

export const ACCEPT_REMINDER_MINUTES = [0, 3, 5] as const;
export type AcceptReminderMinutes = (typeof ACCEPT_REMINDER_MINUTES)[number];

export function isAwaitingAccept(order: { status: string; staffCreated?: boolean }, autoAccept: boolean) {
  return !autoAccept && order.status === "received" && order.staffCreated !== true;
}

/** "waiting" = 접수 전, "accepted" = 조리 전 after the counter; undefined when the store accepts automatically. */
export function orderAcceptStage(order: { status: string; staffCreated?: boolean }, autoAccept: boolean): OrderAcceptStage | undefined {
  if (autoAccept || (order.status !== "received" && order.status !== "accepted")) return undefined;
  return isAwaitingAccept(order, autoAccept) ? "waiting" : "accepted";
}

/** Whether the accept-reminder sound is due: some order has waited at least `minutes` since it came in or since the last reminder. */
export function acceptReminderDue(waitingSince: readonly string[], minutes: number, lastReminder: number, now: number) {
  if (!minutes || !waitingSince.length) return false;
  const span = minutes * 60_000;
  return now - lastReminder >= span && waitingSince.some(createdAt => now - Date.parse(createdAt) >= span);
}
