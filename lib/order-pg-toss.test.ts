import assert from "node:assert/strict";
import test from "node:test";
import { createHmac } from "node:crypto";
import { checkTossKeys, createTossClient, createTossOrderId, TossApiError, tossAuthorization, verifyTossWebhookSignature } from "./order-pg-toss";
import { checkPrepayResult, shouldAutoCancel } from "./order-prepay-verification";

const ck = "test_ck_D5GePWvyJnrK0W0k6q8gLzN97Eoq";
const sk = "test_sk_zXLkKEypNArWmo50nX3lmeaxYG5R";

test("결제창용 키 세트만 받고 위젯 키·환경 섞임은 거절한다", () => {
  assert.deepEqual(checkTossKeys(ck, sk), { ok: true, environment: "test" });
  assert.deepEqual(checkTossKeys(ck.replace("test", "live"), sk.replace("test", "live")), { ok: true, environment: "live" });
  assert.deepEqual(checkTossKeys(ck, sk.replace("test", "live")), { ok: false, code: "ENVIRONMENT_MISMATCH" });
  assert.deepEqual(checkTossKeys("test_gck_abcdefghijkl", sk), { ok: false, code: "WIDGET_KEY" });
  assert.deepEqual(checkTossKeys(ck, "test_gsk_abcdefghijkl"), { ok: false, code: "WIDGET_KEY" });
  assert.deepEqual(checkTossKeys(sk, ck), { ok: false, code: "CLIENT_KEY_FORMAT" });
  assert.deepEqual(checkTossKeys(ck, "nope"), { ok: false, code: "SECRET_KEY_FORMAT" });
});

test("인증 헤더는 시크릿 키 뒤에 콜론을 붙여 base64로 만든다", () => {
  assert.equal(tossAuthorization(sk), `Basic ${Buffer.from(`${sk}:`).toString("base64")}`);
});

test("주문 ID는 토스 규칙에 맞고 매번 다르다", () => {
  const a = createTossOrderId();
  assert.match(a, /^[A-Za-z0-9_=-]{6,64}$/);
  assert.notEqual(a, createTossOrderId());
});

test("승인·취소는 멱등키와 함께 정해진 주소로 보내고, 실패는 코드로 돌려준다", async () => {
  const calls: Array<{ url: string; init: { method: string; headers: Record<string, string>; body?: string } }> = [];
  let fail = false;
  const client = createTossClient({
    secretKey: sk,
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      if (fail) return { ok: false, status: 400, json: async () => ({ code: "ALREADY_PROCESSED_PAYMENT", message: "이미 처리된 결제" }) };
      return { ok: true, status: 200, json: async () => ({ paymentKey: "pk_1", orderId: "AM-abcdef", status: "DONE", totalAmount: 12000, currency: "KRW" }) };
    },
  });
  const paid = await client.confirm({ paymentKey: "pk_1", orderId: "AM-abcdef", amount: 12000 }, "confirm-key-1");
  assert.equal(paid.status, "DONE");
  assert.equal(calls[0].url, "https://api.tosspayments.com/v1/payments/confirm");
  assert.equal(calls[0].init.headers["Idempotency-Key"], "confirm-key-1");
  assert.equal(calls[0].init.headers.Authorization, tossAuthorization(sk));
  assert.deepEqual(JSON.parse(calls[0].init.body ?? ""), { paymentKey: "pk_1", orderId: "AM-abcdef", amount: 12000 });
  await client.cancel("pk/1", { cancelReason: "손님 요청" }, "cancel-key-1");
  assert.equal(calls[1].url, "https://api.tosspayments.com/v1/payments/pk%2F1/cancel");
  assert.deepEqual(JSON.parse(calls[1].init.body ?? ""), { cancelReason: "손님 요청" });
  fail = true;
  await assert.rejects(client.get("pk_1"), (e: unknown) => e instanceof TossApiError && e.code === "ALREADY_PROCESSED_PAYMENT" && e.status === 400);
  assert.equal(calls[2].init.method, "GET");
  assert.equal(calls[2].init.body, undefined);
});

test("웹훅 서명은 base64 값 중 하나가 맞고 5분 안일 때만 통과한다", () => {
  const securityKey = "security-key-1234";
  const rawBody = JSON.stringify({ eventType: "PAYMENT_STATUS_CHANGED", data: { paymentKey: "pk_1" } });
  const time = "2026-12-14T12:00:00+09:00";
  const now = Date.parse(time) + 60_000;
  const good = createHmac("sha256", securityKey).update(`${rawBody}:${time}`).digest("base64");
  const ok = (header: string | null, overrides: Partial<{ rawBody: string; transmissionTime: string; now: number }> = {}) =>
    verifyTossWebhookSignature({ rawBody, transmissionTime: time, signatureHeader: header, securityKey, now, ...overrides });
  assert.equal(ok(`v1:${good}`), true);
  assert.equal(ok(`v1:AAAA, v1:${good}`), true);
  assert.equal(ok(`v1:${good}`, { rawBody: rawBody.replace("pk_1", "pk_2") }), false);
  assert.equal(ok(`v1:${good}`, { now: Date.parse(time) + 6 * 60_000 }), false);
  assert.equal(ok(`v0:${good}`), false);
  assert.equal(ok(null), false);
  assert.equal(ok(`v1:${good}`, { transmissionTime: "not-a-time" }), false);
});

test("결제 결과는 주문 ID·통화·금액·상태가 모두 같아야 통과하고, 다르면 자동 취소한다", () => {
  const attempt = { providerOrderId: "AM-abcdef", amount: 12000, currency: "KRW" as const };
  const result = { orderId: "AM-abcdef", totalAmount: 12000, currency: "KRW", status: "DONE" };
  assert.deepEqual(checkPrepayResult(attempt, result), { ok: true });
  assert.deepEqual(checkPrepayResult(attempt, { ...result, status: "PAID" }), { ok: true });
  const wrong = checkPrepayResult(attempt, { ...result, totalAmount: 100 });
  assert.deepEqual(wrong, { ok: false, reason: "AMOUNT_MISMATCH" });
  assert.equal(shouldAutoCancel(wrong), true);
  assert.deepEqual(checkPrepayResult(attempt, { ...result, orderId: "AM-other" }), { ok: false, reason: "ORDER_MISMATCH" });
  assert.deepEqual(checkPrepayResult(attempt, { ...result, currency: "USD" }), { ok: false, reason: "CURRENCY_MISMATCH" });
  const waiting = checkPrepayResult(attempt, { ...result, status: "IN_PROGRESS" });
  assert.deepEqual(waiting, { ok: false, reason: "NOT_PAID" });
  assert.equal(shouldAutoCancel(waiting), false);
});
