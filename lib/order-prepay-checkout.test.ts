import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { prepayMethodLabel, prepayOrderFailure, prepayOrderName, prepayWindowFailure, type PrepayOutcome } from "./order-prepay-checkout";
import { checkPrepayResult, shouldAutoCancel } from "./order-prepay-verification";
import { TossApiError } from "./order-pg-toss";

test("결제창 이름은 첫 메뉴 + 외 n개", () => {
  assert.equal(prepayOrderName("아이스 아메리카노", 3), "아이스 아메리카노 외 2개");
  assert.equal(prepayOrderName("크루아상", 1), "크루아상");
  assert.equal(prepayOrderName(null, 1), "주문");
});

test("주문을 쓰지 못한 이유를 손님 문구로 바꾼다", () => {
  assert.equal(prepayOrderFailure("ORDER_PRICE_CHANGED").code, "PRICE_CHANGED");
  assert.equal(prepayOrderFailure("Menu item is not orderable").code, "ITEM_UNAVAILABLE");
  assert.equal(prepayOrderFailure("ORDER_ACCESS_EXPIRED").code, "ORDER_ACCESS_EXPIRED");
  assert.equal(prepayOrderFailure("POINT_RECEPTION_UNAVAILABLE").code, "ORDER_CLOSED");
  assert.equal(prepayOrderFailure("something else").code, "ORDER_FAILED");
});

test("창을 닫으면 '결제를 취소했어요', 그 밖은 토스 문구", () => {
  assert.equal(prepayWindowFailure("PAY_PROCESS_CANCELED", "사용자가 결제를 취소하였습니다").code, "CANCELED");
  assert.equal(prepayWindowFailure("REJECT_CARD_COMPANY", "한도 초과").text, "한도 초과");
  assert.equal(prepayWindowFailure(null, null).code, "FAILED");
});

test("결제 수단: 간편결제 이름 > 카드", () => {
  assert.equal(prepayMethodLabel({ method: "간편결제", easyPay: { provider: "토스페이" } }), "토스페이");
  assert.equal(prepayMethodLabel({ method: "카드", easyPay: null }), "카드");
});

test("금액이 다르면 자동 취소, 아직 결제 중이면 기다린다", () => {
  const attempt = { providerOrderId: "AM-1", amount: 18500, currency: "KRW" as const };
  assert.equal(shouldAutoCancel(checkPrepayResult(attempt, { orderId: "AM-1", totalAmount: 1000, currency: "KRW", status: "DONE" })), true);
  assert.equal(shouldAutoCancel(checkPrepayResult(attempt, { orderId: "AM-1", totalAmount: 18500, currency: "KRW", status: "IN_PROGRESS" })), false);
});

// confirmPrepayCheckout을 가짜 DB · 가짜 토스로 실제 코드 그대로 돌린다 (네트워크 · DB 없음).
type Row = Record<string, unknown>;
function fakeDb(attempt: Row | null, finalize: { data?: unknown; error?: { message: string } | null }) {
  const writes: { table: string; op: string; values: Row; filters: Row }[] = [];
  const rpcs: string[] = [];
  const from = (table: string) => {
    const filters: Row = {};
    let op = "select", values: Row = {};
    const builder = {
      select: () => builder,
      insert: (v: Row) => { op = "insert"; values = v; writes.push({ table, op, values, filters }); return builder; },
      update: (v: Row) => { op = "update"; values = v; writes.push({ table, op, values, filters }); return builder; },
      eq: (key: string, value: unknown) => { filters[key] = value; return builder; },
      maybeSingle: async () => {
        if (op === "insert") return { data: { id: `${table}-new` }, error: null };
        if (table === "menu_order_payment_attempts") return { data: attempt, error: null };
        if (table === "menu_payment_providers") return { data: { secret_ciphertext: "x" }, error: null };
        if (table === "menu_customer_orders") return { data: { order_number: 23, total_amount: 18500 }, error: null };
        return { data: null, error: null };
      },
      then: (resolve: (value: { error: null }) => void) => resolve({ error: null }),
    };
    return builder;
  };
  return { writes, rpcs, client: { from, rpc: async (name: string) => { rpcs.push(name); return { data: finalize.data ?? null, error: finalize.error ?? null }; } } };
}
function service(db: ReturnType<typeof fakeDb>) {
  const source = readFileSync(new URL("./server/order-prepay-checkout-service.ts", import.meta.url), "utf8");
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} as Record<string, unknown> };
  const deps: Record<string, unknown> = {
    "server-only": {}, "@/lib/dining-product-tiers": {}, "@/lib/menu-order-settings": {}, "@/lib/order-session-policy": {},
    "@/lib/order-prepay-verification": { checkPrepayResult, shouldAutoCancel },
    "@/lib/order-prepay-checkout": { prepayMethodLabel, prepayOrderFailure, prepayOrderName, prepayWindowFailure },
    "@/lib/order-pg-toss": { TossApiError, createTossClient: () => { throw new Error("real toss"); }, createTossOrderId: () => "AM-new" },
    "@/lib/postpay-order-runtime": {}, "@/lib/service-tiers": {}, "@/lib/server/menu-site-access-service": {}, "@/lib/server/order-price-column-service": {},
    "@/lib/supabase/admin": { createAdminClient: () => db.client }, "./order-pg-secret-store": { openOrderPgSecret: () => "test_sk_x" },
  };
  new Function("require", "module", "exports", output)((name: string) => { if (!(name in deps)) throw new Error(`unmocked ${name}`); return deps[name]; }, mod, mod.exports);
  return mod.exports as { confirmPrepayCheckout: (input: Row, deps?: Row) => Promise<PrepayOutcome> };
}
const ATTEMPT = { id: "att-1", menu_site_id: "m1", provider_config_id: "p1", provider_order_id: "AM-1", amount: 18500, status: "ready", order_id: null };
const PAID = { paymentKey: "pk", orderId: "AM-1", status: "DONE", totalAmount: 18500, currency: "KRW", method: "카드", easyPay: null };
function toss(overrides: Row = {}) {
  const calls: string[] = [];
  return { calls, toss: {
    confirm: async () => { calls.push("confirm"); return PAID; }, cancel: async () => { calls.push("cancel"); return { ...PAID, status: "CANCELED", cancels: [{ transactionKey: "tx1" }] }; },
    get: async () => PAID, getByOrderId: async () => { calls.push("lookup"); return PAID; }, ...overrides,
  } };
}

test("승인 → 주문 쓰기 → 결제 완료", async () => {
  const db = fakeDb(ATTEMPT, { data: [{ order_id: "o1", order_number: 23, total_amount: 18500, is_duplicate: false }] });
  const t = toss();
  const out = await service(db).confirmPrepayCheckout({ menuSiteId: "m1", orderId: "AM-1", paymentKey: "pk", amount: 18500 }, { toss: t.toss });
  assert.deepEqual(out, { outcome: "paid", orderNumber: 23, totalAmount: 18500, method: "카드" });
  assert.deepEqual(t.calls, ["confirm"]); assert.deepEqual(db.rpcs, ["finalize_prepay_order"]);
});

test("돌아온 금액이 다르면 승인하지 않는다 (돈이 나가지 않음)", async () => {
  const db = fakeDb(ATTEMPT, {});
  const t = toss();
  const out = await service(db).confirmPrepayCheckout({ menuSiteId: "m1", orderId: "AM-1", paymentKey: "pk", amount: 100 }, { toss: t.toss });
  assert.equal(out.outcome, "failed"); assert.deepEqual(t.calls, []);
  assert.equal(db.writes.find(w => w.op === "update")?.values.status, "failed");
});

test("결제됐지만 주문을 못 쓰면 바로 전액 취소", async () => {
  const db = fakeDb(ATTEMPT, { error: { message: "Menu item is not orderable" } });
  const t = toss();
  const out = await service(db).confirmPrepayCheckout({ menuSiteId: "m1", orderId: "AM-1", paymentKey: "pk", amount: 18500 }, { toss: t.toss });
  assert.equal(out.outcome, "cancelled"); assert.equal(out.outcome === "cancelled" && out.code, "ITEM_UNAVAILABLE");
  assert.deepEqual(t.calls, ["confirm", "cancel"]);
  assert.ok(db.writes.some(w => w.table === "menu_order_payment_cancellations" && w.op === "insert" && w.values.idempotency_key === "prepay-auto-cancel-att-1"));
  assert.ok(db.writes.some(w => w.table === "menu_order_payment_cancellations" && w.values.status === "succeeded"));
});

test("취소까지 실패하면 확인 필요로 남긴다", async () => {
  const db = fakeDb(ATTEMPT, { error: { message: "ORDER_PRICE_CHANGED" } });
  const t = toss({ cancel: async () => { throw new TossApiError(500, "FAILED_INTERNAL_SYSTEM_PROCESSING", "오류"); } });
  const out = await service(db).confirmPrepayCheckout({ menuSiteId: "m1", orderId: "AM-1", paymentKey: "pk", amount: 18500 }, { toss: t.toss });
  assert.equal(out.outcome, "pending");
  assert.ok(db.writes.some(w => w.table === "menu_order_payment_attempts" && w.values.status === "needs_review"));
});

test("카드 거절은 실패로 닫고, 시간 초과는 열어 둔다", async () => {
  const rejected = fakeDb(ATTEMPT, {});
  const out = await service(rejected).confirmPrepayCheckout({ menuSiteId: "m1", orderId: "AM-1", paymentKey: "pk", amount: 18500 },
    { toss: toss({ confirm: async () => { throw new TossApiError(400, "REJECT_CARD_COMPANY", "한도 초과"); } }).toss });
  assert.deepEqual(out, { outcome: "failed", code: "REJECT_CARD_COMPANY", message: "한도 초과" });
  const slow = fakeDb(ATTEMPT, {});
  const later = await service(slow).confirmPrepayCheckout({ menuSiteId: "m1", orderId: "AM-1", paymentKey: "pk", amount: 18500 },
    { toss: toss({ confirm: async () => { throw new Error("timeout"); } }).toss });
  assert.equal(later.outcome, "pending"); assert.equal(slow.writes.length, 0);
});

test("이미 결제 완료된 시도는 다시 승인하지 않는다", async () => {
  const db = fakeDb({ ...ATTEMPT, status: "paid", order_id: "o1" }, {});
  const t = toss();
  const out = await service(db).confirmPrepayCheckout({ menuSiteId: "m1", orderId: "AM-1", paymentKey: "pk", amount: 18500 }, { toss: t.toss });
  assert.equal(out.outcome, "paid"); assert.deepEqual(t.calls, []);
});

test("켜는 조건: ORDER_PREPAY_ENABLED · 손님 휴대폰만 · 선결제 고른 매장 · 운영은 실제 키만", () => {
  const source = readFileSync(new URL("./server/order-prepay-checkout-service.ts", import.meta.url), "utf8");
  assert.match(source, /process\.env\.ORDER_PREPAY_ENABLED/);
  assert.match(source, /\(tableSession\.channel \?\? "customer"\) !== "customer"/);
  assert.match(source, /settings\.customerCheckout !== "prepay" && settings\.customerCheckout !== "both"/);
  assert.match(source, /process\.env\.VERCEL_ENV !== "production"/);
  const webhook = readFileSync(new URL("./server/order-prepay-webhook-service.ts", import.meta.url), "utf8");
  assert.match(webhook, /reconcilePrepayAttempt/);
});

test("메뉴판 주소의 결제 결과는 값을 다시 검사해서 읽는다", async () => {
  const { readPrepayReturn } = await import("./order-prepay-checkout");
  const read = (query: Record<string, string>) => readPrepayReturn(key => query[key]);
  assert.deepEqual(read({ prepay: "paid", order: "23", amount: "18500", method: "토스페이" }), { outcome: "paid", orderNumber: 23, amount: 18500, method: "토스페이" });
  assert.equal(read({ prepay: "paid", order: "x", amount: "18500" }), null);
  assert.deepEqual(read({ prepay: "failed", code: "PAY_PROCESS_CANCELED", message: "취소" }), { outcome: "failed", code: "PAY_PROCESS_CANCELED", message: "취소" });
  assert.equal((read({ prepay: "failed", code: "<script>" }) as { code: string }).code, "FAILED");
  assert.deepEqual(read({ prepay: "cancelled", code: "ITEM_UNAVAILABLE", amount: "18500" }), { outcome: "cancelled", code: "ITEM_UNAVAILABLE", amount: 18500 });
  assert.deepEqual(read({ prepay: "pending" }), { outcome: "pending" });
  assert.equal(read({}), null);
});

// 매장 '환불 후 취소'(온라인 결제) · 정리 작업: 표마다 돌려줄 값을 정하는 가짜 DB.
function tableDb(single: Record<string, Row | null>, lists: Record<string, Row[]> = {}) {
  const writes: { table: string; op: string; values: Row; filters: Row }[] = [];
  const from = (table: string) => {
    const filters: Row = {};
    let op = "select";
    const builder = {
      select: () => builder,
      insert: (v: Row) => { op = "insert"; writes.push({ table, op, values: v, filters }); return builder; },
      update: (v: Row) => { op = "update"; writes.push({ table, op, values: v, filters }); return builder; },
      eq: (key: string, value: unknown) => { filters[key] = value; return builder; },
      in: () => builder, lt: () => builder, order: () => builder, limit: () => builder,
      maybeSingle: async () => op === "insert" ? { data: { id: `${table}-new` }, error: null } : { data: single[table] ?? null, error: null },
      then: (resolve: (value: { data: Row[] | null; error: null }) => void) => resolve({ data: op === "select" ? lists[table] ?? [] : null, error: null }),
    };
    return builder;
  };
  return { writes, client: { from, rpc: async () => ({ data: null, error: null }) } };
}
type RefundService = {
  refundPrepayOrder: (input: Row, deps?: Row) => Promise<{ ok: boolean; code?: string; amount?: number }>;
  closeStalePrepayAttempts: (deps?: Row) => Promise<Record<string, number>>;
};
const refundService = (db: ReturnType<typeof tableDb>) => service(db as unknown as ReturnType<typeof fakeDb>) as unknown as RefundService;
const PAID_ORDER = { id: "o1", status: "accepted", payment_status: "paid", payment_attempt_id: "att-1" };
const PAID_ATTEMPT = { id: "att-1", menu_site_id: "m1", provider_config_id: "p1", provider_payment_key: "pk", amount: 18500, status: "paid" };
const REFUND = { menuSiteId: "m1", orderId: "o1", reason: "재료가 떨어졌어요", actorUserId: "u1" };

test("조리 전 온라인 결제 주문: 토스 전액 취소 → 주문 취소 · 환불", async () => {
  const db = tableDb({ menu_customer_orders: PAID_ORDER, menu_order_payment_attempts: PAID_ATTEMPT });
  const t = toss();
  const out = await refundService(db).refundPrepayOrder(REFUND, { toss: t.toss });
  assert.deepEqual(out, { ok: true, amount: 18500 });
  assert.deepEqual(t.calls, ["cancel"]);
  assert.ok(db.writes.some(w => w.table === "menu_customer_orders" && w.values.payment_status === "refunded" && w.values.status === "cancelled"));
  assert.ok(db.writes.some(w => w.table === "menu_order_payment_cancellations" && w.values.status === "succeeded"));
  // 결제 시도는 paid로 남는다 (DB: status = paid ⇔ paid_at). 환불은 취소 기록이 말한다.
  assert.ok(!db.writes.some(w => w.table === "menu_order_payment_attempts"));
});

test("조리 중이면 환불하지 않고 토스도 부르지 않는다", async () => {
  const db = tableDb({ menu_customer_orders: { ...PAID_ORDER, status: "cooking" }, menu_order_payment_attempts: PAID_ATTEMPT });
  const t = toss();
  const out = await refundService(db).refundPrepayOrder(REFUND, { toss: t.toss });
  assert.equal(out.code, "NOT_REFUNDABLE");
  assert.deepEqual(t.calls, []);
});

test("토스가 거절하면 주문은 그대로 두고 취소 기록은 실패로", async () => {
  const db = tableDb({ menu_customer_orders: PAID_ORDER, menu_order_payment_attempts: PAID_ATTEMPT });
  const t = toss({ cancel: async () => { throw new TossApiError(400, "NOT_CANCELABLE_PAYMENT", "취소할 수 없는 결제"); } });
  const out = await refundService(db).refundPrepayOrder(REFUND, { toss: t.toss });
  assert.equal(out.code, "REJECTED");
  assert.ok(!db.writes.some(w => w.table === "menu_customer_orders"));
  assert.ok(db.writes.some(w => w.table === "menu_order_payment_cancellations" && w.values.status === "failed"));
});

test("응답 없이 끝난 환불을 다시 누르면 토스 상태로 마무리한다", async () => {
  const db = tableDb({ menu_customer_orders: PAID_ORDER, menu_order_payment_attempts: PAID_ATTEMPT },
    { menu_order_payment_cancellations: [{ id: "c-old" }] });
  const t = toss({ get: async () => ({ ...PAID, status: "CANCELED", cancels: [{ transactionKey: "tx9" }] }) });
  const out = await refundService(db).refundPrepayOrder(REFUND, { toss: t.toss });
  assert.equal(out.ok, true);
  assert.deepEqual(t.calls, []);
  assert.ok(db.writes.some(w => w.table === "menu_order_payment_cancellations" && w.values.provider_cancel_id === "tx9"));
});

test("정리 작업: 토스에 없는 오래된 결제 시도는 expired로 닫는다", async () => {
  const db = tableDb({ menu_order_payment_attempts: ATTEMPT }, { menu_order_payment_attempts: [{ menu_site_id: "m1", provider_order_id: "AM-1" }] });
  const t = toss({ getByOrderId: async () => { throw new TossApiError(404, "NOT_FOUND_PAYMENT", "없음"); } });
  const counts = await refundService(db).closeStalePrepayAttempts({ toss: t.toss });
  assert.deepEqual(counts, { expired: 1 });
  assert.ok(db.writes.some(w => w.table === "menu_order_payment_attempts" && w.values.status === "expired" && w.values.failure_code === "NOT_OPENED"));
});

test("시범 매장 명단: 운영은 명단에 있는 매장만, 미리보기는 명단이 비면 모두", async () => {
  const { isPrepaySiteAllowed } = await import("./order-prepay-checkout");
  assert.equal(isPrepaySiteAllowed("m1", undefined, "production"), false);
  assert.equal(isPrepaySiteAllowed("m1", " , ", "production"), false);
  assert.equal(isPrepaySiteAllowed("m1", "m2, m1", "production"), true);
  assert.equal(isPrepaySiteAllowed("m3", "m2,m1", "production"), false);
  assert.equal(isPrepaySiteAllowed("m3", "*", "production"), true);
  assert.equal(isPrepaySiteAllowed("m1", undefined, "preview"), true);
  assert.equal(isPrepaySiteAllowed("m3", "m1", "preview"), false);
  const source = readFileSync(new URL("./server/order-prepay-checkout-service.ts", import.meta.url), "utf8");
  assert.match(source, /!isPrepayRuntimeEnabled\(\) \|\| !isPrepaySiteAllowed\(menuSiteId\)/);
  assert.match(source, /!isPrepayRuntimeEnabled\(\) \|\| !isPrepaySiteAllowed\(input\.menuSiteId\)/);
});
