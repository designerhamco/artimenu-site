export const PICKUP_QUEUE_STATUSES = ["waiting", "ready", "completed", "cancelled"] as const;

export type PickupQueueStatus = (typeof PICKUP_QUEUE_STATUSES)[number];
export type PickupQueueNextStatus = Exclude<PickupQueueStatus, "waiting">;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const PICKUP_QUEUE_TRANSITIONS: Readonly<Record<PickupQueueStatus, readonly PickupQueueNextStatus[]>> = {
  waiting: ["ready", "cancelled"],
  ready: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export class PickupQueueInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PickupQueueInputError";
  }
}

export function normalizePickupQueueId(value: unknown) {
  const normalized = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!UUID_PATTERN.test(normalized)) {
    throw new PickupQueueInputError("올바른 대기번호 정보가 필요합니다.");
  }
  return normalized;
}

export function normalizePickupQueueNumber(value: unknown) {
  const normalized = typeof value === "number"
    ? value
    : typeof value === "string" && value.trim() !== ""
      ? Number(value.trim())
      : Number.NaN;
  if (!Number.isInteger(normalized) || normalized < 1 || normalized > 9999) {
    throw new PickupQueueInputError("대기번호는 1부터 9999 사이의 숫자로 입력해 주세요.");
  }
  return normalized;
}

export function isPickupQueueStatus(value: unknown): value is PickupQueueStatus {
  return typeof value === "string" && (PICKUP_QUEUE_STATUSES as readonly string[]).includes(value);
}

export function assertPickupQueueTransition(current: unknown, next: unknown): PickupQueueNextStatus {
  if (
    !isPickupQueueStatus(current)
    || !isPickupQueueStatus(next)
    || next === "waiting"
    || !PICKUP_QUEUE_TRANSITIONS[current].includes(next)
  ) {
    throw new PickupQueueInputError("현재 단계에서는 요청한 대기번호 상태로 변경할 수 없습니다.");
  }
  return next;
}

export function getPickupQueueNextStatus(status: unknown): Exclude<PickupQueueNextStatus, "cancelled"> | null {
  if (!isPickupQueueStatus(status)) return null;
  return PICKUP_QUEUE_TRANSITIONS[status].find((candidate) => candidate !== "cancelled") ?? null;
}

export function isPickupQueueVisibleStatus(status: unknown) {
  return status === "waiting" || status === "ready";
}

/** 자동 픽업 완료 (renewal C step 4-3): minutes after the last call; 0 = 끔. Missing = 10. */
export const PICKUP_AUTO_COMPLETE_MINUTES = [0, 5, 10, 15] as const;
export type PickupAutoCompleteMinutes = (typeof PICKUP_AUTO_COMPLETE_MINUTES)[number];
export const PICKUP_AUTO_COMPLETE_DEFAULT: PickupAutoCompleteMinutes = 10;
/** From this many minutes after the call a number shows "n분째 기다리는 중" and 다시 알리기 turns black. */
export const PICKUP_LONG_WAIT_MINUTES = 5;

export function readPickupAutoCompleteMinutes(settings: unknown): PickupAutoCompleteMinutes {
  const root = settings && typeof settings === "object" && !Array.isArray(settings) ? settings as Record<string, unknown> : {};
  const queue = root.pickup_queue && typeof root.pickup_queue === "object" && !Array.isArray(root.pickup_queue)
    ? root.pickup_queue as Record<string, unknown> : {};
  return PICKUP_AUTO_COMPLETE_MINUTES.find((minutes) => minutes === queue.autoCompleteMinutes) ?? PICKUP_AUTO_COMPLETE_DEFAULT;
}

/** Called numbers whose wait passed the setting: `readyAt` + minutes ≤ now. */
export function isPickupAutoCompleteDue(readyAt: string | null, minutes: number, now: number) {
  if (!readyAt || minutes <= 0) return false;
  const called = Date.parse(readyAt);
  return Number.isFinite(called) && now - called >= minutes * 60_000;
}

export function pickupWaitMinutes(readyAt: string | null, now: number) {
  const called = readyAt ? Date.parse(readyAt) : Number.NaN;
  return Number.isFinite(called) ? Math.max(0, Math.floor((now - called) / 60_000)) : 0;
}
