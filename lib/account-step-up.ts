/**
 * 보안 3단계 (2026-12-10): 중요한 작업 전 본인 확인의 공통 규칙.
 * 이메일 6자리 코드 또는 인증 앱 코드로 확인하고, 확인한 로그인 세션은 10분 동안 다시 묻지 않는다.
 */
export const STEP_UP_WINDOW_MS = 10 * 60 * 1000;
/**
 * 직원 관리 묶음 (2026-12-16, user: "너무 번거롭다" → 확인을 덜 자주): 직원 초대 · 역할·권한 변경 · 메뉴판 추가는
 * 한 번 확인하면 1시간 동안 다시 묻지 않는다. 돈·계정이 걸린 일(탈퇴·환불·2단계 인증·결제 키)은 10분 그대로.
 */
export const STEP_UP_STAFF_WINDOW_MS = 60 * 60 * 1000;
export type StepUpScope = "default" | "staff";
export function stepUpWindowMs(scope: StepUpScope = "default") {
  return scope === "staff" ? STEP_UP_STAFF_WINDOW_MS : STEP_UP_WINDOW_MS;
}
/** 확인 창과 확인 뒤 안내에 쓰는 "다시 묻지 않는" 범위 문구. */
export function stepUpGraceLabel(scope: StepUpScope = "default") {
  return scope === "staff" ? "1시간 동안 직원 관리는" : "10분 동안";
}
export function parseStepUpScope(value: unknown): StepUpScope {
  return value === "staff" ? "staff" : "default";
}
export const STEP_UP_CODE_TTL_MS = 10 * 60 * 1000;
export const STEP_UP_RESEND_COOLDOWN_MS = 60 * 1000;
/** 30분 안에 보낼 수 있는 이메일 코드 수. */
export const STEP_UP_MAX_SENDS = 5;
export const STEP_UP_SEND_WINDOW_MS = 30 * 60 * 1000;
export const STEP_UP_MAX_ATTEMPTS = 5;

export const STEP_UP_REQUIRED_CODE = "STEP_UP_REQUIRED";
export const STEP_UP_REQUIRED_MESSAGE = "본인 확인이 필요해요. 다시 눌러 본인 확인을 마쳐 주세요.";

export type StepUpMethod = "email" | "totp";

export type StepUpStatus = {
  verified: boolean;
  email: string | null;
  totpEnabled: boolean;
};

export function isSixDigitCode(value: unknown): value is string {
  return typeof value === "string" && /^\d{6}$/.test(value);
}

/** 붙여 넣은 글에서 숫자만 6자리까지 남긴다 ("123 456", "123-456" 포함). */
export function normalizeCodeInput(value: string) {
  return value.replace(/\D/g, "").slice(0, 6);
}

export type StepUpVerifyOutcome =
  | { kind: "verified" }
  | { kind: "wrong"; remaining: number }
  | { kind: "expired" | "locked" | "missing" };

export function parseVerifyOutcome(value: unknown): StepUpVerifyOutcome {
  if (value === "verified") return { kind: "verified" };
  if (value === "expired" || value === "locked" || value === "missing") return { kind: value };
  if (typeof value === "string" && value.startsWith("wrong:")) {
    const remaining = Number(value.slice(6));
    return { kind: "wrong", remaining: Number.isFinite(remaining) && remaining > 0 ? remaining : 0 };
  }
  return { kind: "missing" };
}

export function verifyOutcomeMessage(outcome: StepUpVerifyOutcome) {
  switch (outcome.kind) {
    case "verified": return null;
    case "wrong": return outcome.remaining > 0
      ? `코드가 맞지 않아요. ${outcome.remaining}번 더 넣을 수 있어요.`
      : "코드를 5번 틀렸어요. 새 코드를 받아 주세요.";
    case "expired": return "코드 유효 시간이 지났어요. 새 코드를 받아 주세요.";
    case "locked": return "코드를 5번 틀렸어요. 새 코드를 받아 주세요.";
    case "missing": return "보낸 코드가 없어요. 코드를 다시 받아 주세요.";
  }
}

/** 다음 이메일 코드를 보낼 수 있는 시각(ms). null이면 지금 보낼 수 있다. */
export function nextSendAllowedAt(sentAt: readonly number[], now: number): number | null {
  const recent = sentAt.filter(time => now - time < STEP_UP_SEND_WINDOW_MS).sort((a, b) => b - a);
  if (recent.length && now - recent[0] < STEP_UP_RESEND_COOLDOWN_MS) return recent[0] + STEP_UP_RESEND_COOLDOWN_MS;
  if (recent.length >= STEP_UP_MAX_SENDS) return recent[STEP_UP_MAX_SENDS - 1] + STEP_UP_SEND_WINDOW_MS;
  return null;
}
