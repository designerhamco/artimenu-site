export type OrderAlimtalkAttempt = {
  id: string;
  number: number;
  status: "pending" | "sent" | "failed";
};

export type OrderAlimtalkDetails = {
  sendingEnabled: boolean;
  maskedPhone: string | null;
  attempt: OrderAlimtalkAttempt | null;
  /** 자동 발송 is on but the wallet cannot pay for one message (renewal C step 4-4). */
  blocked?: "balance" | null;
};

export type OrderAlimtalkRequest = {
  orderId: string;
  expectedAttemptId: string | null;
  intent: "send" | "check";
};

export type OrderAlimtalkAction = (input: OrderAlimtalkRequest) => Promise<
  | { attempt: OrderAlimtalkAttempt; error?: never }
  | { error: string; attempt?: never }
>;

// ── 조리 완료 알림톡 자동 발송 · 잔액 알림 (renewal C step 4-4) ─────────────────────────────────────

/** 잔액이 얼마 안 남으면 알리기: 0 = 끔, else the number of messages left. */
export const ALIMTALK_LOW_BALANCE_OPTIONS = [0, 10, 50] as const;
export type AlimtalkLowBalanceAlert = (typeof ALIMTALK_LOW_BALANCE_OPTIONS)[number];
export const ALIMTALK_LOW_BALANCE_DEFAULT: AlimtalkLowBalanceAlert = 10;

export type OrderAlimtalkAutoSettings = { auto: boolean; lowBalanceAlert: AlimtalkLowBalanceAlert };

/** `settings.order_alimtalk`: 자동 발송 missing = off, 잔액 알림 missing = 10건. */
export function readOrderAlimtalkAutoSettings(settings: unknown): OrderAlimtalkAutoSettings {
  const root = settings && typeof settings === "object" && !Array.isArray(settings) ? settings as Record<string, unknown> : {};
  const value = root.order_alimtalk && typeof root.order_alimtalk === "object" && !Array.isArray(root.order_alimtalk)
    ? root.order_alimtalk as Record<string, unknown> : {};
  return {
    auto: value.auto === true,
    lowBalanceAlert: ALIMTALK_LOW_BALANCE_OPTIONS.find(option => option === value.lowBalanceAlert) ?? ALIMTALK_LOW_BALANCE_DEFAULT,
  };
}

export type AlimtalkBalanceState = {
  /** Messages the wallet can still pay for. */
  remaining: number;
  /** Not even one message (or the wallet is frozen). */
  insufficient: boolean;
  /** At or under the store's 잔액 알림, but still able to send. */
  low: boolean;
};

export function getAlimtalkBalanceState(
  wallet: { balance: number; reserved: number; frozen: boolean },
  unitPrice: number,
  lowBalanceAlert: AlimtalkLowBalanceAlert,
): AlimtalkBalanceState {
  const spendable = Math.max(0, wallet.balance - wallet.reserved);
  const remaining = unitPrice > 0 ? Math.floor(spendable / unitPrice) : 0;
  const insufficient = wallet.frozen || remaining < 1;
  return { remaining, insufficient, low: !insufficient && lowBalanceAlert > 0 && remaining <= lowBalanceAlert };
}

/** What the store-operations screens need to warn about 알림톡 (connected channel only). */
export type OrderAlimtalkStatus = OrderAlimtalkAutoSettings & {
  connected: boolean;
  balance: AlimtalkBalanceState | null;
};
