import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/*
 * 토스페이먼츠 직접 연동 (2026-12-14, docs/prepay-pg-decision.md). 사장님이 계약한 결제창용
 * 'API 개별 연동 키'(test_ck/test_sk, live_ck/live_sk)만 받는다. 위젯 키(gck/gsk)는 세트가 달라 거절한다.
 * 서버 전용 값(시크릿 키·보안 키)은 이 모듈 밖으로 돌려주지 않는다. 실제 호출 경로는 아직 없다.
 * 근거: https://docs.tosspayments.com/reference/using-api/api-keys ,
 *       https://docs.tosspayments.com/reference (결제 승인·조회·취소),
 *       https://docs.tosspayments.com/reference/using-api/webhook-events (서명 헤더).
 */

export const TOSS_API_BASE = "https://api.tosspayments.com";
export type TossEnvironment = "test" | "live";

export type TossKeyCheck =
  | { ok: true; environment: TossEnvironment }
  | { ok: false; code: "CLIENT_KEY_FORMAT" | "SECRET_KEY_FORMAT" | "WIDGET_KEY" | "ENVIRONMENT_MISMATCH" };

const CLIENT_KEY = /^(test|live)_ck_[A-Za-z0-9]{10,100}$/;
const SECRET_KEY = /^(test|live)_sk_[A-Za-z0-9]{10,100}$/;
const WIDGET_KEY = /^(test|live)_g(ck|sk)_/;

export function checkTossKeys(clientKey: string, secretKey: string): TossKeyCheck {
  const client = clientKey.trim();
  const secret = secretKey.trim();
  if (WIDGET_KEY.test(client) || WIDGET_KEY.test(secret)) return { ok: false, code: "WIDGET_KEY" };
  const clientMatch = CLIENT_KEY.exec(client);
  if (!clientMatch) return { ok: false, code: "CLIENT_KEY_FORMAT" };
  const secretMatch = SECRET_KEY.exec(secret);
  if (!secretMatch) return { ok: false, code: "SECRET_KEY_FORMAT" };
  if (clientMatch[1] !== secretMatch[1]) return { ok: false, code: "ENVIRONMENT_MISMATCH" };
  return { ok: true, environment: clientMatch[1] as TossEnvironment };
}

export function tossAuthorization(secretKey: string) {
  return `Basic ${Buffer.from(`${secretKey.trim()}:`, "utf8").toString("base64")}`;
}

/** 토스 주문 ID 규칙(영문·숫자·-·_·=, 6~64자)에 맞고 추측할 수 없는 값. */
export function createTossOrderId() {
  return `AM-${randomBytes(24).toString("base64url")}`;
}

export type TossPayment = {
  paymentKey: string;
  orderId: string;
  status: string;
  totalAmount: number;
  balanceAmount?: number;
  currency: string;
  method?: string | null;
  approvedAt?: string | null;
  isPartialCancelable?: boolean;
  cancels?: Array<{ transactionKey: string; cancelAmount: number; canceledAt: string }> | null;
  /** 간편결제면 결제사 이름(토스페이, 카카오페이 …). 완료 화면에 보여 준다. */
  easyPay?: { provider?: string | null } | null;
};

export class TossApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

type FetchLike = (input: string, init: { method: string; headers: Record<string, string>; body?: string; signal?: AbortSignal }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

export function createTossClient({ secretKey, fetchImpl = fetch as unknown as FetchLike, timeoutMs = 15000 }: { secretKey: string; fetchImpl?: FetchLike; timeoutMs?: number }) {
  const authorization = tossAuthorization(secretKey);
  async function call(path: string, method: "GET" | "POST", body?: unknown, idempotencyKey?: string): Promise<TossPayment> {
    const headers: Record<string, string> = { Authorization: authorization, "Content-Type": "application/json" };
    if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
    const response = await fetchImpl(`${TOSS_API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const data = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    if (!response.ok) {
      throw new TossApiError(response.status, typeof data?.code === "string" ? data.code : "UNKNOWN", typeof data?.message === "string" ? data.message : "토스페이먼츠 요청이 실패했어요.");
    }
    return data as unknown as TossPayment;
  }
  return {
    /** 결제창 인증 후 10분 안에 불러야 결제가 끝난다. */
    confirm: (input: { paymentKey: string; orderId: string; amount: number }, idempotencyKey: string) =>
      call("/v1/payments/confirm", "POST", input, idempotencyKey),
    get: (paymentKey: string) => call(`/v1/payments/${encodeURIComponent(paymentKey)}`, "GET"),
    getByOrderId: (orderId: string) => call(`/v1/payments/orders/${encodeURIComponent(orderId)}`, "GET"),
    /** cancelAmount를 빼면 전액 취소. 같은 idempotencyKey로 다시 보내도 한 번만 취소된다. */
    cancel: (paymentKey: string, input: { cancelReason: string; cancelAmount?: number }, idempotencyKey: string) =>
      call(`/v1/payments/${encodeURIComponent(paymentKey)}/cancel`, "POST", input, idempotencyKey),
  };
}

const WEBHOOK_MAX_SKEW_MS = 5 * 60 * 1000;

function parseTransmissionTime(value: string): number | null {
  const text = value.trim();
  if (/^\d{10}$/.test(text)) return Number(text) * 1000;
  if (/^\d{13}$/.test(text)) return Number(text);
  const parsed = Date.parse(text);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * 웹훅 서명 검증: `{원문 body}:{transmission-time}`을 보안 키로 HMAC-SHA256 하고,
 * 헤더의 `v1:` 값들(쉼표 구분)을 base64 디코딩해 하나라도 같으면 통과. 5분 넘게 차이 나면 거절.
 * 통과해도 금액·상태는 결제 조회로 다시 확인한다 (공식 가이드 권장).
 * 전송 시각 헤더의 형식은 문서에 없어 ISO·초·밀리초를 모두 받는다. 실제 형식은 테스트 웹훅으로 확인한다.
 */
export function verifyTossWebhookSignature(input: {
  rawBody: string;
  transmissionTime: string | null;
  signatureHeader: string | null;
  securityKey: string;
  now?: number;
}): boolean {
  if (!input.transmissionTime || !input.signatureHeader || !input.securityKey) return false;
  const sentAt = parseTransmissionTime(input.transmissionTime);
  if (sentAt === null || Math.abs((input.now ?? Date.now()) - sentAt) > WEBHOOK_MAX_SKEW_MS) return false;
  const expected = createHmac("sha256", input.securityKey).update(`${input.rawBody}:${input.transmissionTime}`, "utf8").digest();
  return input.signatureHeader.split(",").some((part) => {
    const value = part.trim();
    if (!value.startsWith("v1:")) return false;
    const given = Buffer.from(value.slice(3), "base64");
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}

export type TossKeyVerification = { ok: true } | { ok: false; reason: "REJECTED" | "UNREACHABLE" };

/**
 * 시크릿 키 확인: 없는 주문 ID로 결제를 조회한다. 키가 맞으면 토스는 '결제 없음'(404)을, 틀리면 401을 돌려준다.
 * 결제를 만들거나 돈을 움직이지 않는다.
 */
export async function verifyTossSecretKey(client: Pick<ReturnType<typeof createTossClient>, "getByOrderId">): Promise<TossKeyVerification> {
  try {
    await client.getByOrderId(`AM-keycheck-${randomBytes(9).toString("base64url")}`);
    return { ok: true };
  } catch (error) {
    if (error instanceof TossApiError) {
      if (error.status === 404) return { ok: true };
      if (error.status === 401 || error.status === 403) return { ok: false, reason: "REJECTED" };
    }
    return { ok: false, reason: "UNREACHABLE" };
  }
}
