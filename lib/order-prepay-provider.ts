/*
 * 온라인 결제(선결제) 연결 설정 — 화면과 서버가 같이 쓰는 모양 (2026-12-14, 시안 OpsPrepay).
 * 비밀값은 여기 오지 않는다. 클라이언트 키는 공개 값이지만 화면에는 앞뒤만 보여 준다.
 */

export type PrepayEnvironment = "test" | "live";

export type PrepayConnectionSummary = {
  environment: PrepayEnvironment;
  provider: "toss";
  clientKeyMasked: string;
  secretLast4: string;
  status: "unverified" | "verified" | "error" | "disabled";
  verifiedAt: string | null;
  testPassedAt: string | null;
  webhookToken: string;
  updatedAt: string;
};

export type PrepayProviderPage =
  | { available: false; reason: "owner-only" | "not-ready" | "load-failed" }
  | { available: true; test: PrepayConnectionSummary | null; live: PrepayConnectionSummary | null };

export type PrepayKeysInput = { environment: PrepayEnvironment; clientKey: string; secretKey: string; webhookSecret?: string };
export type PrepayActionResult = {
  page?: PrepayProviderPage;
  error?: string;
  field?: "clientKey" | "secretKey" | "environment";
  /** 토스가 돌려준 오류 코드 (키 거절 띠에 보여 줌). */
  providerCode?: string;
  notice?: string;
};
export type PrepayTestStart = { error?: string; clientKey?: string; orderId?: string; amount?: number; orderName?: string };

export type PrepayStage = "none" | "test" | "live";

/** 4단계 중 어디인지: 키 없음 → 테스트 키(테스트 결제 전/후) → 실제 키. */
export function prepayStage(page: Extract<PrepayProviderPage, { available: true }>): PrepayStage {
  if (page.live?.status === "verified") return "live";
  if (page.test?.status === "verified") return "test";
  return "none";
}

export function maskClientKey(clientKey: string) {
  const value = clientKey.trim();
  const prefix = value.slice(0, 8);
  return value.length > 12 ? `${prefix}••••${value.slice(-4)}` : `${prefix}••••`;
}

export const PREPAY_TEST_AMOUNT = 1000;
