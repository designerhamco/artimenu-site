import "server-only";

import { STEP_UP_REQUIRED_MESSAGE } from "@/lib/account-step-up";
import { checkTossKeys, createTossClient, createTossOrderId, TossApiError, verifyTossSecretKey, type TossKeyCheck } from "@/lib/order-pg-toss";
import { pgSecretLast4 } from "@/lib/order-pg-secret";
import { checkPrepayResult } from "@/lib/order-prepay-verification";
import { maskClientKey, PREPAY_TEST_AMOUNT, type PrepayActionResult, type PrepayConnectionSummary, type PrepayEnvironment, type PrepayKeysInput, type PrepayProviderPage, type PrepayTestStart } from "@/lib/order-prepay-provider";
import { readPrepayTestTicket, signPrepayTestTicket } from "@/lib/order-prepay-test-ticket";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasRecentStepUp } from "./account-step-up";
import { requireMenuSitePermission } from "./menu-site-access-service";
import { openOrderPgSecret, orderPgTicketKey, sealOrderPgSecret } from "./order-pg-secret-store";

/*
 * 온라인 결제(선결제) 연결 — 사장님만 (2026-12-14, docs/prepay-pg-decision.md, 시안 OpsPrepay).
 * 키는 암호화해 menu_payment_providers에 둔다. 손님 결제는 아직 없다: 여기서 움직이는 돈은 테스트 키의 1,000원
 * 테스트 결제뿐이고, 승인 직후 바로 취소한다. 마이그레이션 전에는 표가 없어 '준비 중'으로 보인다.
 */

const TABLE = "menu_payment_providers";
const COLUMNS = "id, environment, provider, public_config, secret_ciphertext, secret_last4, status, verified_at, test_payment_passed_at, webhook_token, updated_at";

type Row = {
  id: string; environment: string; provider: string; public_config: unknown; secret_ciphertext: string; secret_last4: string;
  status: string; verified_at: string | null; test_payment_passed_at: string | null; webhook_token: string; updated_at: string;
};

class OwnerOnly extends Error {}

async function ownerContext(menuId: string) {
  const context = await requireMenuSitePermission(menuId, "menu.edit");
  if (!context.isOwner) throw new OwnerOnly();
  return context;
}

function missingTable(error: { code?: string; message?: string } | null) {
  return Boolean(error && (error.code === "42P01" || error.code === "PGRST205" || /menu_payment_providers/.test(error.message ?? "") && /not find|does not exist/.test(error.message ?? "")));
}

function clientKeyOf(row: Row) {
  const config = row.public_config as { clientKey?: unknown } | null;
  return typeof config?.clientKey === "string" ? config.clientKey : "";
}

function summarize(row: Row): PrepayConnectionSummary {
  return {
    environment: row.environment as PrepayEnvironment,
    provider: "toss",
    clientKeyMasked: maskClientKey(clientKeyOf(row)),
    secretLast4: row.secret_last4,
    status: row.status as PrepayConnectionSummary["status"],
    verifiedAt: row.verified_at,
    testPassedAt: row.test_payment_passed_at,
    webhookToken: row.webhook_token,
    updatedAt: row.updated_at,
  };
}

async function readRows(menuId: string): Promise<{ rows: Row[] } | { missing: true } | { failed: true }> {
  const { data, error } = await createAdminClient().from(TABLE).select(COLUMNS).eq("menu_site_id", menuId);
  if (error) return missingTable(error) ? { missing: true } : { failed: true };
  return { rows: (data ?? []) as Row[] };
}

function pageOf(rows: Row[]): PrepayProviderPage {
  const find = (env: PrepayEnvironment) => rows.find(row => row.environment === env && row.status !== "disabled");
  const test = find("test"), live = find("live");
  return { available: true, test: test ? summarize(test) : null, live: live ? summarize(live) : null };
}

export async function loadOrderPrepayProvider(menuId: string): Promise<PrepayProviderPage> {
  try { await ownerContext(menuId); } catch (error) { if (error instanceof OwnerOnly) return { available: false, reason: "owner-only" }; throw error; }
  try {
    const result = await readRows(menuId);
    if ("missing" in result) return { available: false, reason: "not-ready" };
    if ("failed" in result) return { available: false, reason: "load-failed" };
    return pageOf(result.rows);
  } catch {
    return { available: false, reason: "load-failed" };
  }
}

const KEY_FORMAT_MESSAGES: Record<Exclude<TossKeyCheck, { ok: true }>["code"], { field: "clientKey" | "secretKey"; text: string }> = {
  WIDGET_KEY: { field: "clientKey", text: "결제위젯 키(gck · gsk)는 쓸 수 없어요. 개발자센터의 ‘API 개별 연동 키’를 넣어 주세요." },
  CLIENT_KEY_FORMAT: { field: "clientKey", text: "클라이언트 키는 test_ck_ 또는 live_ck_로 시작해요." },
  SECRET_KEY_FORMAT: { field: "secretKey", text: "시크릿 키는 test_sk_ 또는 live_sk_로 시작해요." },
  ENVIRONMENT_MISMATCH: { field: "secretKey", text: "클라이언트 키와 시크릿 키의 종류(테스트 · 실제)가 달라요. 같은 종류로 넣어 주세요." },
};

export async function saveOrderPrepayKeys(menuId: string, input: PrepayKeysInput): Promise<PrepayActionResult> {
  let context;
  try { context = await ownerContext(menuId); } catch (error) { if (error instanceof OwnerOnly) return { error: "온라인 결제는 사장님만 연결할 수 있어요." }; throw error; }
  if (!(await hasRecentStepUp())) return { error: STEP_UP_REQUIRED_MESSAGE };
  const environment: PrepayEnvironment = input.environment === "live" ? "live" : "test";
  const clientKey = String(input.clientKey ?? "").trim(), secretKey = String(input.secretKey ?? "").trim();
  const webhookSecret = String(input.webhookSecret ?? "").trim();
  const check = checkTossKeys(clientKey, secretKey);
  if (!check.ok) { const message = KEY_FORMAT_MESSAGES[check.code]; return { error: message.text, field: message.field }; }
  if (check.environment !== environment) return { error: environment === "test" ? "테스트 키 칸에는 test_로 시작하는 키를 넣어 주세요." : "실제 키 칸에는 live_로 시작하는 키를 넣어 주세요.", field: "clientKey" };
  if (webhookSecret.length > 200) return { error: "웹훅 보안 키가 너무 길어요." };

  const current = await readRows(menuId);
  if ("missing" in current) return { error: "온라인 결제 연결을 준비하고 있어요. 조금만 기다려 주세요." };
  if ("failed" in current) return { error: "연결 정보를 불러오지 못했어요. 다시 시도해 주세요." };
  if (environment === "live") {
    const test = current.rows.find(row => row.environment === "test" && row.status === "verified");
    if (!test?.test_payment_passed_at) return { error: "테스트 결제를 먼저 통과해야 실제 키를 넣을 수 있어요.", field: "environment" };
  }

  const verified = await verifyTossSecretKey(createTossClient({ secretKey }));
  if (!verified.ok) {
    return verified.reason === "REJECTED"
      ? { error: "토스페이먼츠가 이 키를 받지 않았어요. 키를 다시 복사해 넣어 주세요. 저장하지 않았어요.", providerCode: "UNAUTHORIZED_KEY" }
      : { error: "토스페이먼츠에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요. 저장하지 않았어요." };
  }

  const binding = { menuSiteId: menuId };
  const row = {
    menu_site_id: menuId,
    provider: "toss",
    environment,
    public_config: { clientKey },
    secret_ciphertext: sealOrderPgSecret(secretKey, { ...binding, kind: "secret" }),
    webhook_secret_ciphertext: webhookSecret ? sealOrderPgSecret(webhookSecret, { ...binding, kind: "webhook" }) : null,
    secret_last4: pgSecretLast4(secretKey),
    status: "verified",
    verified_at: new Date().toISOString(),
    test_payment_passed_at: null,
    updated_by: context.actorUserId,
  };
  const { error } = await createAdminClient().from(TABLE).upsert(row, { onConflict: "menu_site_id,environment" });
  if (error) return { error: "키를 저장하지 못했어요. 다시 시도해 주세요." };
  const after = await readRows(menuId);
  return { page: "rows" in after ? pageOf(after.rows) : undefined, notice: environment === "test" ? "테스트 키를 연결했어요. 이제 테스트 결제를 해 보세요." : "실제 키를 연결했어요." };
}

export async function disconnectOrderPrepay(menuId: string): Promise<PrepayActionResult> {
  try { await ownerContext(menuId); } catch (error) { if (error instanceof OwnerOnly) return { error: "온라인 결제는 사장님만 끊을 수 있어요." }; throw error; }
  if (!(await hasRecentStepUp())) return { error: STEP_UP_REQUIRED_MESSAGE };
  const supabase = createAdminClient();
  const { error } = await supabase.from(TABLE).delete().eq("menu_site_id", menuId);
  if (error) {
    // 결제 기록이 남아 있으면 연결 행은 지우지 못한다: 꺼 두고 키 자리는 쓸 수 없는 값으로 덮는다.
    if (error.code !== "23503") return { error: "연결을 끊지 못했어요. 다시 시도해 주세요." };
    const { error: updateError } = await supabase.from(TABLE).update({ status: "disabled", verified_at: null, test_payment_passed_at: null }).eq("menu_site_id", menuId);
    if (updateError) return { error: "연결을 끊지 못했어요. 다시 시도해 주세요." };
  }
  return { page: { available: true, test: null, live: null }, notice: "온라인 결제 연결을 끊었어요." };
}

/** 테스트 결제 시작: 테스트 키가 확인된 매장만. 결제창에 넘길 값과 서명한 표를 만든다. */
export async function startOrderPrepayTest(menuId: string): Promise<PrepayTestStart & { ticket?: string }> {
  try { await ownerContext(menuId); } catch (error) { if (error instanceof OwnerOnly) return { error: "테스트 결제는 사장님만 할 수 있어요." }; throw error; }
  const current = await readRows(menuId);
  if (!("rows" in current)) return { error: "연결 정보를 불러오지 못했어요. 다시 시도해 주세요." };
  const test = current.rows.find(row => row.environment === "test" && row.status === "verified");
  if (!test) return { error: "테스트 키를 먼저 연결해 주세요." };
  const orderId = createTossOrderId();
  const ticket = signPrepayTestTicket({ menuId, orderId, amount: PREPAY_TEST_AMOUNT }, orderPgTicketKey());
  return { clientKey: clientKeyOf(test), orderId, amount: PREPAY_TEST_AMOUNT, orderName: "아티메뉴 테스트 결제", ticket };
}

export type PrepayTestOutcome = "passed" | "failed" | "mismatch" | "expired";

/**
 * 결제창이 돌아온 뒤: 표와 주소의 주문 ID·금액이 같은지 보고, 테스트 키로 승인한 다음 바로 전액 취소한다.
 * 승인·취소가 모두 되면 test_payment_passed_at을 남긴다. 테스트 키라 실제 돈은 움직이지 않는다.
 */
export async function finishOrderPrepayTest(menuId: string, query: { paymentKey: string | null; orderId: string | null; amount: string | null }, ticketValue: string | undefined): Promise<PrepayTestOutcome> {
  try { await ownerContext(menuId); } catch { return "failed"; }
  const ticket = readPrepayTestTicket(ticketValue, orderPgTicketKey());
  if (!ticket || ticket.menuId !== menuId) return "expired";
  const amount = Number(query.amount);
  if (!query.paymentKey || query.orderId !== ticket.orderId || amount !== ticket.amount) return "mismatch";
  const current = await readRows(menuId);
  if (!("rows" in current)) return "failed";
  const test = current.rows.find(row => row.environment === "test" && row.status === "verified");
  if (!test) return "failed";
  let secretKey: string;
  try { secretKey = openOrderPgSecret(test.secret_ciphertext, { menuSiteId: menuId, kind: "secret" }); } catch { return "failed"; }
  if (!secretKey.startsWith("test_sk_")) return "failed";
  const toss = createTossClient({ secretKey });
  try {
    const paid = await toss.confirm({ paymentKey: query.paymentKey, orderId: ticket.orderId, amount: ticket.amount }, `test-confirm-${ticket.orderId}`);
    const check = checkPrepayResult({ providerOrderId: ticket.orderId, amount: ticket.amount, currency: "KRW" }, paid);
    await toss.cancel(paid.paymentKey, { cancelReason: "아티메뉴 테스트 결제 취소" }, `test-cancel-${ticket.orderId}`);
    if (!check.ok) return "mismatch";
  } catch (error) {
    if (error instanceof TossApiError) return "failed";
    return "failed";
  }
  const { error } = await createAdminClient().from(TABLE).update({ test_payment_passed_at: new Date().toISOString() }).eq("id", test.id);
  return error ? "failed" : "passed";
}
