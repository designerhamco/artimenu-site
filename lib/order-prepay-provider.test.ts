import assert from "node:assert/strict";
import test from "node:test";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { maskClientKey, prepayStage, type PrepayConnectionSummary } from "./order-prepay-provider";
import { readPrepayTestTicket, signPrepayTestTicket } from "./order-prepay-test-ticket";
import { TossApiError, verifyTossSecretKey } from "./order-pg-toss";

const summary = (environment: "test" | "live", extra: Partial<PrepayConnectionSummary> = {}): PrepayConnectionSummary => ({
  environment, provider: "toss", clientKeyMasked: "test_ck_••••Eoq", secretLast4: "YG5R", status: "verified",
  verifiedAt: "2026-12-14T10:00:00Z", testPassedAt: null, webhookToken: "a".repeat(64), updatedAt: "2026-12-14T10:00:00Z", ...extra,
});

test("연결 단계는 실제 키 > 테스트 키 > 없음 순서로 정한다", () => {
  assert.equal(prepayStage({ available: true, test: null, live: null }), "none");
  assert.equal(prepayStage({ available: true, test: summary("test", { status: "error" }), live: null }), "none");
  assert.equal(prepayStage({ available: true, test: summary("test"), live: null }), "test");
  assert.equal(prepayStage({ available: true, test: summary("test"), live: summary("live") }), "live");
});

test("클라이언트 키는 앞 8자와 끝 4자만 보인다", () => {
  assert.equal(maskClientKey("test_ck_D5GePWvyJnrK0W0k6q8gLzN97Eoq"), "test_ck_••••7Eoq");
  assert.equal(maskClientKey("short"), "short••••");
});

test("테스트 결제 표는 서명이 맞고 시간 안일 때만 읽힌다", () => {
  const key = randomBytes(32);
  const value = signPrepayTestTicket({ menuId: "m1", orderId: "AM-abcdef", amount: 1000 }, key, 0);
  assert.deepEqual(readPrepayTestTicket(value, key, 1000), { menuId: "m1", orderId: "AM-abcdef", amount: 1000, exp: 30 * 60 * 1000 });
  assert.equal(readPrepayTestTicket(value, key, 31 * 60 * 1000), null);
  assert.equal(readPrepayTestTicket(value, randomBytes(32), 1000), null);
  const [body, mac] = value.split(".");
  const forged = Buffer.from(JSON.stringify({ menuId: "m1", orderId: "AM-abcdef", amount: 10, exp: 9e15 })).toString("base64url");
  assert.equal(readPrepayTestTicket(`${forged}.${mac}`, key, 1000), null);
  assert.equal(readPrepayTestTicket(body, key, 1000), null);
  assert.equal(readPrepayTestTicket(undefined, key, 1000), null);
});

test("시크릿 키 확인: 결제 없음(404)이면 맞는 키, 401이면 거절, 그 밖은 연결 실패", async () => {
  const client = (error?: unknown) => ({ getByOrderId: async () => { if (error) throw error; return {} as never; } });
  assert.deepEqual(await verifyTossSecretKey(client(new TossApiError(404, "NOT_FOUND_PAYMENT", "없음"))), { ok: true });
  assert.deepEqual(await verifyTossSecretKey(client(new TossApiError(401, "UNAUTHORIZED_KEY", "키"))), { ok: false, reason: "REJECTED" });
  assert.deepEqual(await verifyTossSecretKey(client(new TossApiError(500, "FAILED_INTERNAL_SYSTEM_PROCESSING", "오류"))), { ok: false, reason: "UNREACHABLE" });
  assert.deepEqual(await verifyTossSecretKey(client(new Error("network"))), { ok: false, reason: "UNREACHABLE" });
});

test("온라인 결제 연결은 사장님만, 저장·끊기는 본인 확인, 비밀값은 화면으로 보내지 않는다", () => {
  const service = readFileSync(new URL("./server/order-prepay-provider-service.ts", import.meta.url), "utf8");
  assert.match(service, /if \(!context\.isOwner\) throw new OwnerOnly\(\)/);
  assert.equal((service.match(/hasRecentStepUp\(\)/g) ?? []).length, 2);
  assert.doesNotMatch(service.slice(service.indexOf("function summarize"), service.indexOf("async function readRows")), /secret_ciphertext/);
  assert.match(service, /secretKey\.startsWith\("test_sk_"\)/);
  const page = readFileSync(new URL("../app/mypage/menus/[menuId]/orders/settings/page.tsx", import.meta.url), "utf8");
  assert.match(page, /const prepay = site\.isOwner \?/);
  const settings = readFileSync(new URL("./menu-order-settings.ts", import.meta.url), "utf8");
  assert.match(settings, /prepayAvailable: false as const/);
});
