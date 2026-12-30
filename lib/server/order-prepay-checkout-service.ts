import "server-only";
/*
 * 손님 선결제 서버 흐름 (2026-12-14, 시안 CustPrepay · docs/prepay-pg-decision.md).
 * 1. preparePrepayCheckout: 후결제와 같은 규칙으로 금액을 계산하고(quote_prepay_order) 결제 시도를 저장한다.
 * 2. confirmPrepayCheckout: 결제창에서 돌아오면 금액을 대조하고 토스 승인 → 주문 쓰기(finalize_prepay_order).
 *    결제는 됐는데 주문을 쓸 수 없으면 바로 전액 취소한다.
 * 3. failPrepayCheckout: 창을 닫았거나 결제가 거절되면 시도를 닫는다 (돈은 나가지 않았다).
 * 켜는 스위치: ORDER_PREPAY_ENABLED=true + 시범 매장 명단(ORDER_PREPAY_ALLOWED_SITE_IDS) + 매장의 verified 키 + 주문 받는 방식의 선결제. 운영(Production)에서는 실제 키만 쓴다.
 */
import { getDiningTemplateFeatures } from "@/lib/dining-product-tiers";
import { getAllowedCheckoutModes, readMenuOrderSettings } from "@/lib/menu-order-settings";
import { normalizeOrderPhone } from "@/lib/order-session-policy";
import { checkPrepayResult, shouldAutoCancel } from "@/lib/order-prepay-verification";
import { isPrepaySiteAllowed, prepayMethodLabel, prepayOrderFailure, prepayOrderName, prepayWindowFailure, type PrepayOutcome } from "@/lib/order-prepay-checkout";
import { createTossClient, createTossOrderId, TossApiError, type TossPayment } from "@/lib/order-pg-toss";
import type { PostpayOrderInput } from "@/lib/postpay-order-payload";
import { isPostpayOrderRuntimeEnabledForSite } from "@/lib/postpay-order-runtime";
import { accessAllowsTierFeature } from "@/lib/service-tiers";
import { getMenuSiteAccessStateForMenuSite } from "@/lib/server/menu-site-access-service";
import type { ResolvedTableVisitSession } from "@/lib/server/table-visit-session-service";
import { hasUnpickedPriceColumn } from "@/lib/server/order-price-column-service";
import { createAdminClient } from "@/lib/supabase/admin";
import { openOrderPgSecret } from "./order-pg-secret-store";

type Admin = ReturnType<typeof createAdminClient>;
type Toss = Pick<ReturnType<typeof createTossClient>, "confirm" | "cancel" | "get" | "getByOrderId">;

export class PrepayCheckoutError extends Error {
  constructor(message = "지금은 선결제를 쓸 수 없어요. 매장에서 결제로 주문해 주세요.", readonly code = "PREPAY_UNAVAILABLE") {
    super(message);
    this.name = "PrepayCheckoutError";
  }
}

export type PreparedPrepay = { clientKey: string; orderId: string; amount: number; orderName: string };

export function isPrepayRuntimeEnabled(value = process.env.ORDER_PREPAY_ENABLED) {
  return value === "true";
}

/** 테스트 키는 Preview · 로컬에서만 (매장 사장님의 테스트 결제는 설정 화면이 따로 한다). */
function testKeysAllowed() {
  return process.env.VERCEL_ENV !== "production";
}

const PROVIDER_COLUMNS = "id, environment, public_config, secret_ciphertext, status";
type ProviderRow = { id: string; environment: string; public_config: unknown; secret_ciphertext: string; status: string };

async function loadActiveProvider(supabase: Admin, menuSiteId: string): Promise<ProviderRow | null> {
  const { data, error } = await supabase.from("menu_payment_providers").select(PROVIDER_COLUMNS)
    .eq("menu_site_id", menuSiteId).eq("provider", "toss").eq("status", "verified");
  if (error || !data) return null;
  const rows = data as ProviderRow[];
  return rows.find(row => row.environment === "live") ?? (testKeysAllowed() ? rows.find(row => row.environment === "test") ?? null : null);
}

/** 손님 메뉴판이 '지금 결제'를 열어도 되는지: 스위치가 켜졌고 결제에 쓸 키가 확인됐다. 읽기 실패는 닫힘. */
export async function isPrepayReadyForSite(menuSiteId: string): Promise<boolean> {
  if (!isPrepayRuntimeEnabled() || !isPrepaySiteAllowed(menuSiteId)) return false;
  try { return Boolean(await loadActiveProvider(createAdminClient(), menuSiteId)); } catch { return false; }
}

function tossFor(menuSiteId: string, row: Pick<ProviderRow, "secret_ciphertext">): Toss {
  return createTossClient({ secretKey: openOrderPgSecret(row.secret_ciphertext, { menuSiteId, kind: "secret" }) });
}

async function orderNameFor(supabase: Admin, input: PostpayOrderInput) {
  const first = input.lines[0];
  let name: string | null = null;
  if (first?.menuItemId) {
    const { data } = await supabase.from("menu_items").select("name").eq("id", first.menuItemId).eq("menu_site_id", input.menuSiteId).maybeSingle();
    name = (data as { name?: string } | null)?.name ?? null;
  } else if (first?.menuCategoryId) {
    const { data } = await supabase.from("menu_categories").select("name").eq("id", first.menuCategoryId).eq("menu_site_id", input.menuSiteId).maybeSingle();
    name = (data as { name?: string } | null)?.name ?? null;
  }
  return prepayOrderName(name, input.lines.length);
}

export async function preparePrepayCheckout({ input, tableSession }: { input: PostpayOrderInput; tableSession: ResolvedTableVisitSession }): Promise<PreparedPrepay> {
  if (!isPrepayRuntimeEnabled() || !isPrepaySiteAllowed(input.menuSiteId) || tableSession.orderAllowed === false || input.menuSiteId !== tableSession.menuSiteId
    || (tableSession.channel ?? "customer") !== "customer" || !isPostpayOrderRuntimeEnabledForSite(input.menuSiteId)) {
    throw new PrepayCheckoutError();
  }
  const accessState = await getMenuSiteAccessStateForMenuSite({ menuSiteId: input.menuSiteId });
  if (!accessState?.canViewPublic || !accessAllowsTierFeature(accessState, "orders")) throw new PrepayCheckoutError();

  const supabase = createAdminClient();
  const { data: site, error: siteError } = await supabase.from("menu_sites").select("settings,template_key").eq("id", input.menuSiteId).single();
  const settings = readMenuOrderSettings(site?.settings);
  if (siteError || !settings.orderEnabled || !getDiningTemplateFeatures(site?.template_key).order || !getAllowedCheckoutModes(settings, "customer").prepayVisible
    || (settings.customerCheckout !== "prepay" && settings.customerCheckout !== "both")) {
    throw new PrepayCheckoutError();
  }
  let phone: string | null;
  try { phone = settings.customerPhone === "hidden" ? null : normalizeOrderPhone(input.notificationPhone); }
  catch { throw new PrepayCheckoutError("휴대폰 번호를 확인해 주세요.", "INVALID_PHONE"); }
  if (settings.customerPhone === "required" && !phone) throw new PrepayCheckoutError("휴대폰 번호를 입력해 주세요.", "INVALID_PHONE");

  const provider = await loadActiveProvider(supabase, input.menuSiteId);
  const clientKey = (provider?.public_config as { clientKey?: unknown } | null)?.clientKey;
  if (!provider || typeof clientKey !== "string") throw new PrepayCheckoutError();

  // 같은 장바구니로 다시 누르면(새로고침 · 두 번 누름) 열린 결제 시도를 그대로 쓴다.
  const { data: existing } = await supabase.from("menu_order_payment_attempts").select("provider_order_id, amount, status, expires_at")
    .eq("table_visit_session_id", tableSession.id).eq("client_request_id", input.clientRequestId).maybeSingle();
  const name = await orderNameFor(supabase, input);
  if (existing) {
    if (existing.status === "ready" && Date.parse(existing.expires_at) > Date.now()) return { clientKey, orderId: existing.provider_order_id, amount: existing.amount, orderName: name };
    throw new PrepayCheckoutError("이미 처리한 결제예요. 주문내역을 확인해 주세요.", "PREPAY_DUPLICATE");
  }

  if (await hasUnpickedPriceColumn(supabase, input)) throw new PrepayCheckoutError("메뉴 가격 선택이 바뀌었어요. 메뉴판을 새로고침한 뒤 다시 담아 주세요.", "ITEM_UNAVAILABLE");
  const { data: amount, error: quoteError } = await supabase.rpc("quote_prepay_order", {
    p_menu_site_id: input.menuSiteId, p_table_visit_session_id: tableSession.id,
    p_request_text: input.requestText as string, p_lines: input.lines as unknown as never,
  });
  if (quoteError || typeof amount !== "number") {
    const failure = prepayOrderFailure(quoteError?.message ?? "");
    throw new PrepayCheckoutError(`${failure.text} 메뉴판을 새로고침한 뒤 다시 주문해 주세요.`, failure.code);
  }
  if (input.expectedTotal != null && input.expectedTotal !== amount) {
    throw new PrepayCheckoutError("가격이 바뀌었어요. 새 금액을 확인한 뒤 다시 주문해 주세요.", "PRICE_CHANGED");
  }
  const orderId = createTossOrderId();
  const { error: insertError } = await supabase.from("menu_order_payment_attempts").insert({
    menu_site_id: input.menuSiteId, provider_config_id: provider.id, provider_order_id: orderId,
    menu_table_id: tableSession.menuTableId, table_visit_session_id: tableSession.id, client_request_id: input.clientRequestId,
    cart_snapshot: input.lines as unknown as never, amount, request_text: input.requestText, notification_phone: phone,
  });
  if (insertError) throw new PrepayCheckoutError();
  return { clientKey, orderId, amount, orderName: name };
}

type AttemptRow = { id: string; menu_site_id: string; provider_config_id: string; provider_order_id: string; amount: number; status: string; order_id: string | null };
const ATTEMPT_COLUMNS = "id, menu_site_id, provider_config_id, provider_order_id, amount, status, order_id";

async function paidOutcome(supabase: Admin, orderId: string, method: string | null): Promise<PrepayOutcome> {
  const { data } = await supabase.from("menu_customer_orders").select("order_number, total_amount").eq("id", orderId).maybeSingle();
  return { outcome: "paid", orderNumber: Number(data?.order_number ?? 0), totalAmount: Number(data?.total_amount ?? 0), method };
}

/** 결제는 됐지만 주문을 넣지 못함 → 시도를 닫고 토스에 전액 취소. 취소가 실패하면 needs_review로 남긴다. */
async function cancelPaid(supabase: Admin, toss: Toss, attempt: AttemptRow, paymentKey: string, code: string, text: string): Promise<PrepayOutcome> {
  await supabase.from("menu_order_payment_attempts").update({ status: "cancelled", provider_payment_key: paymentKey, failure_code: code, updated_at: new Date().toISOString() })
    .eq("id", attempt.id).eq("status", "ready");
  const idempotencyKey = `prepay-auto-cancel-${attempt.id}`;
  const { data: cancellation } = await supabase.from("menu_order_payment_cancellations").insert({
    menu_site_id: attempt.menu_site_id, attempt_id: attempt.id, amount: attempt.amount, reason: `주문 불가 자동 취소 (${code})`, idempotency_key: idempotencyKey,
  }).select("id").maybeSingle();
  try {
    const result = await toss.cancel(paymentKey, { cancelReason: "주문을 넣지 못해 자동 취소" }, idempotencyKey);
    const last = result.cancels?.at(-1);
    if (cancellation) await supabase.from("menu_order_payment_cancellations").update({ status: "succeeded", settled_at: new Date().toISOString(), provider_cancel_id: last?.transactionKey ?? null }).eq("id", cancellation.id);
    return { outcome: "cancelled", code, message: `${text} 결제한 ${attempt.amount.toLocaleString("ko-KR")}원은 바로 취소했어요.`, amount: attempt.amount };
  } catch (error) {
    console.error("prepay auto-cancel failed", { attemptId: attempt.id, code: error instanceof TossApiError ? error.code : "NETWORK" });
    await supabase.from("menu_order_payment_attempts").update({ status: "needs_review", updated_at: new Date().toISOString() }).eq("id", attempt.id);
    if (cancellation) await supabase.from("menu_order_payment_cancellations").update({ status: "needs_review" }).eq("id", cancellation.id);
    return { outcome: "pending", message: `${text} 결제 취소가 늦어지고 있어요. 매장 직원에게 말씀해 주세요.` };
  }
}

/** 토스가 DONE이라고 한 결제로 주문을 쓴다 (돌아오는 주소와 웹훅이 함께 쓴다). */
async function completePayment(supabase: Admin, toss: Toss, attempt: AttemptRow, payment: TossPayment): Promise<PrepayOutcome> {
  const check = checkPrepayResult({ providerOrderId: attempt.provider_order_id, amount: attempt.amount, currency: "KRW" }, payment);
  if (!check.ok) {
    if (!shouldAutoCancel(check)) return { outcome: "pending", message: "결제 확인이 늦어지고 있어요. 잠시 뒤 주문내역을 확인해 주세요." };
    return cancelPaid(supabase, toss, attempt, payment.paymentKey, check.reason, "결제 정보가 주문과 맞지 않았어요.");
  }
  const { data, error } = await supabase.rpc("finalize_prepay_order", { p_attempt_id: attempt.id, p_payment_key: payment.paymentKey });
  const row = Array.isArray(data) ? data[0] : null;
  if (error || !row) {
    const failure = prepayOrderFailure(error?.message ?? "");
    return cancelPaid(supabase, toss, attempt, payment.paymentKey, failure.code, failure.text);
  }
  return { outcome: "paid", orderNumber: Number(row.order_number), totalAmount: Number(row.total_amount), method: prepayMethodLabel(payment) };
}

async function loadAttempt(supabase: Admin, menuSiteId: string, providerOrderId: string) {
  const { data } = await supabase.from("menu_order_payment_attempts").select(ATTEMPT_COLUMNS)
    .eq("menu_site_id", menuSiteId).eq("provider_order_id", providerOrderId).maybeSingle();
  return (data as AttemptRow | null) ?? null;
}

async function providerToss(supabase: Admin, attempt: AttemptRow): Promise<Toss | null> {
  const { data } = await supabase.from("menu_payment_providers").select("secret_ciphertext").eq("id", attempt.provider_config_id).eq("menu_site_id", attempt.menu_site_id).maybeSingle();
  if (!data) return null;
  try { return tossFor(attempt.menu_site_id, data); } catch { return null; }
}

export async function confirmPrepayCheckout(
  input: { menuSiteId: string; orderId: string; paymentKey: string; amount: number },
  deps: { toss?: Toss } = {},
): Promise<PrepayOutcome> {
  const supabase = createAdminClient();
  const attempt = await loadAttempt(supabase, input.menuSiteId, input.orderId);
  if (!attempt) return { outcome: "failed", code: "NOT_FOUND", message: "결제 정보를 찾지 못했어요. 다시 주문해 주세요." };
  if (attempt.status === "paid" && attempt.order_id) return paidOutcome(supabase, attempt.order_id, null);
  if (attempt.status !== "ready") return { outcome: "failed", code: "CLOSED", message: "이미 끝난 결제예요. 주문내역을 확인해 주세요." };
  if (input.amount !== attempt.amount) {
    // 승인 전이라 돈은 나가지 않는다. 결제창 인증은 승인하지 않으면 저절로 사라진다.
    await supabase.from("menu_order_payment_attempts").update({ status: "failed", failure_code: "AMOUNT_MISMATCH", updated_at: new Date().toISOString() }).eq("id", attempt.id).eq("status", "ready");
    return { outcome: "failed", code: "AMOUNT_MISMATCH", message: "결제 금액이 주문과 달라 결제하지 않았어요. 다시 주문해 주세요." };
  }
  const toss = deps.toss ?? await providerToss(supabase, attempt);
  if (!toss) return { outcome: "failed", code: "PROVIDER", message: "지금은 결제를 확인할 수 없어요. 매장에서 결제로 주문해 주세요." };
  let payment: TossPayment;
  try {
    payment = await toss.confirm({ paymentKey: input.paymentKey, orderId: attempt.provider_order_id, amount: attempt.amount }, `prepay-confirm-${attempt.provider_order_id}`);
  } catch (error) {
    if (error instanceof TossApiError && error.code === "ALREADY_PROCESSED_PAYMENT") {
      try { payment = await toss.getByOrderId(attempt.provider_order_id); }
      catch { return { outcome: "pending", message: "결제 확인이 늦어지고 있어요. 잠시 뒤 주문내역을 확인해 주세요." }; }
    } else if (error instanceof TossApiError && error.status < 500) {
      await supabase.from("menu_order_payment_attempts").update({ status: "failed", failure_code: error.code.slice(0, 100), updated_at: new Date().toISOString() }).eq("id", attempt.id).eq("status", "ready");
      return { outcome: "failed", code: error.code, message: error.message || "결제가 되지 않았어요." };
    } else {
      // 시간 초과 · 토스 오류: 승인됐는지 모른다. 시도는 열어 두고 웹훅이 마무리한다.
      return { outcome: "pending", message: "결제 확인이 늦어지고 있어요. 잠시 뒤 주문내역을 확인해 주세요." };
    }
  }
  return completePayment(supabase, toss, attempt, payment);
}

export async function failPrepayCheckout(input: { menuSiteId: string; orderId: string | null; code: string | null; message: string | null }): Promise<PrepayOutcome> {
  const failure = prepayWindowFailure(input.code, input.message);
  if (input.orderId) {
    const supabase = createAdminClient();
    await supabase.from("menu_order_payment_attempts").update({ status: "failed", failure_code: failure.code, updated_at: new Date().toISOString() })
      .eq("menu_site_id", input.menuSiteId).eq("provider_order_id", input.orderId).eq("status", "ready");
  }
  return { outcome: "failed", code: failure.code, message: failure.text };
}

/**
 * 웹훅 · 정리 작업: 몸통은 믿지 않고 토스에 다시 물어 본 결과로만 움직인다.
 * closeStale(정리 작업, 결제 시도 30분이 지난 뒤): 토스에 결제가 없거나 아직 승인 전이면 시도를 expired로 닫는다.
 * 토스 결제창 인증은 승인하지 않으면 토스 쪽에서도 저절로 사라져 돈은 나가지 않는다.
 */
export async function reconcilePrepayAttempt(menuSiteId: string, providerOrderId: string, deps: { toss?: Toss; closeStale?: boolean } = {}): Promise<string> {
  const supabase = createAdminClient();
  const attempt = await loadAttempt(supabase, menuSiteId, providerOrderId);
  if (!attempt) return "unknown_order";
  if (attempt.status !== "ready") return `already_${attempt.status}`;
  const toss = deps.toss ?? await providerToss(supabase, attempt);
  if (!toss) return "no_provider";
  const close = async (code: string) => {
    await supabase.from("menu_order_payment_attempts").update({ status: "expired", failure_code: code, updated_at: new Date().toISOString() })
      .eq("id", attempt.id).eq("status", "ready");
    return "expired";
  };
  let payment: TossPayment;
  try { payment = await toss.getByOrderId(providerOrderId); }
  catch (error) {
    if (deps.closeStale && error instanceof TossApiError && error.status === 404) return close("NOT_OPENED");
    return "lookup_failed";
  }
  if (payment.status === "DONE") return (await completePayment(supabase, toss, attempt, payment)).outcome;
  if (payment.status === "ABORTED" || payment.status === "EXPIRED") {
    await supabase.from("menu_order_payment_attempts").update({ status: payment.status === "EXPIRED" ? "expired" : "failed", failure_code: payment.status, updated_at: new Date().toISOString() })
      .eq("id", attempt.id).eq("status", "ready");
    return payment.status.toLowerCase();
  }
  if (deps.closeStale && (payment.status === "READY" || payment.status === "IN_PROGRESS")) return close(payment.status);
  return `ignored_${payment.status.toLowerCase()}`;
}

/** 정리 작업(cron): 30분이 지나도 열려 있는 결제 시도를 토스에 확인하고 닫는다. 결제된 것은 주문으로 마무리한다. */
export async function closeStalePrepayAttempts(deps: { toss?: Toss; now?: Date; limit?: number } = {}): Promise<Record<string, number>> {
  const supabase = createAdminClient();
  const { data, error } = await supabase.from("menu_order_payment_attempts").select("menu_site_id, provider_order_id")
    .eq("status", "ready").lt("expires_at", (deps.now ?? new Date()).toISOString()).order("expires_at", { ascending: true }).limit(deps.limit ?? 100);
  if (error) throw new Error(error.message);
  const counts: Record<string, number> = {};
  for (const row of (data ?? []) as Array<{ menu_site_id: string; provider_order_id: string }>) {
    let result: string;
    try { result = await reconcilePrepayAttempt(row.menu_site_id, row.provider_order_id, { toss: deps.toss, closeStale: true }); }
    catch { result = "error"; }
    counts[result] = (counts[result] ?? 0) + 1;
  }
  return counts;
}

export type PrepayRefundResult =
  | { ok: true; amount: number }
  | { ok: false; code: "NOT_REFUNDABLE" | "PROVIDER" | "REJECTED" | "PENDING"; message: string };

type RefundOrderRow = { id: string; status: string; payment_status: string; payment_attempt_id: string | null };
type RefundAttemptRow = { id: string; menu_site_id: string; provider_config_id: string; provider_payment_key: string | null; amount: number; status: string };

/**
 * 매장의 '환불 후 취소' (온라인 결제 주문, 조리 전만): 토스에 전액 취소를 요청하고, 성공하면 주문을 취소 · 환불로 바꾼다.
 * 토스가 거절하면 주문은 그대로 둔다. 응답이 없으면 취소 기록을 needs_review로 남기고, 다시 누르면 토스에 결제 상태를 물어 마무리한다.
 * 권한 확인은 부르는 쪽(refundPaidOrder)이 한다.
 */
export async function refundPrepayOrder(
  input: { menuSiteId: string; orderId: string; reason: string; actorUserId: string | null },
  deps: { toss?: Toss } = {},
): Promise<PrepayRefundResult> {
  const supabase = createAdminClient();
  const { data: order } = await supabase.from("menu_customer_orders").select("id, status, payment_status, payment_attempt_id")
    .eq("menu_site_id", input.menuSiteId).eq("id", input.orderId).maybeSingle();
  const row = order as RefundOrderRow | null;
  if (!row || row.payment_status !== "paid" || !row.payment_attempt_id || (row.status !== "received" && row.status !== "accepted")) {
    return { ok: false, code: "NOT_REFUNDABLE", message: "조리 전인 온라인 결제 주문만 바로 환불할 수 있어요." };
  }
  const { data: attemptData } = await supabase.from("menu_order_payment_attempts").select("id, menu_site_id, provider_config_id, provider_payment_key, amount, status")
    .eq("menu_site_id", input.menuSiteId).eq("id", row.payment_attempt_id).maybeSingle();
  const attempt = attemptData as RefundAttemptRow | null;
  if (!attempt?.provider_payment_key || attempt.status !== "paid") return { ok: false, code: "NOT_REFUNDABLE", message: "결제 정보를 찾지 못했어요. 고객지원에 문의해 주세요." };
  const toss = deps.toss ?? await providerToss(supabase, { ...attempt, provider_order_id: "", order_id: row.id });
  if (!toss) return { ok: false, code: "PROVIDER", message: "결제 키를 불러오지 못해 환불하지 못했어요. 선결제 설정을 확인해 주세요." };
  const paymentKey = attempt.provider_payment_key;

  const finish = async (cancellationId: string, cancelId: string | null): Promise<PrepayRefundResult> => {
    const now = new Date().toISOString();
    await supabase.from("menu_order_payment_cancellations").update({ status: "succeeded", settled_at: now, provider_cancel_id: cancelId }).eq("id", cancellationId);
    // 결제 시도는 'paid'로 둔다(DB 규칙: paid ⇔ paid_at). 환불은 취소 기록과 주문 'refunded'가 말한다.
    // 돈은 이미 돌아갔으니 그사이 조리가 시작됐어도 취소 · 환불로 맞춘다.
    await supabase.from("menu_customer_orders").update({
      status: "cancelled", payment_status: "refunded", status_updated_by: input.actorUserId, cancelled_at: now, cancellation_reason: input.reason,
    }).eq("menu_site_id", input.menuSiteId).eq("id", row.id).eq("payment_status", "paid");
    return { ok: true, amount: attempt.amount };
  };

  // 전에 응답 없이 끝난 취소가 있으면 토스에 결제 상태를 물어 마무리한다.
  const { data: open } = await supabase.from("menu_order_payment_cancellations").select("id")
    .eq("attempt_id", attempt.id).in("status", ["requested", "needs_review"]);
  for (const previous of (open ?? []) as Array<{ id: string }>) {
    let payment: TossPayment;
    try { payment = await toss.get(paymentKey); }
    catch { return { ok: false, code: "PENDING", message: "토스 응답이 늦어요. 잠시 뒤 다시 눌러 주세요." }; }
    if (payment.status === "CANCELED") return finish(previous.id, payment.cancels?.at(-1)?.transactionKey ?? null);
    await supabase.from("menu_order_payment_cancellations").update({ status: "failed", settled_at: new Date().toISOString() }).eq("id", previous.id);
  }

  const idempotencyKey = `prepay-refund-${attempt.id}-${crypto.randomUUID()}`;
  const { data: cancellation, error: insertError } = await supabase.from("menu_order_payment_cancellations").insert({
    menu_site_id: input.menuSiteId, attempt_id: attempt.id, amount: attempt.amount, reason: input.reason.slice(0, 200),
    idempotency_key: idempotencyKey, requested_by: input.actorUserId,
  }).select("id").maybeSingle();
  if (insertError || !cancellation) return { ok: false, code: "PENDING", message: "환불을 시작하지 못했어요. 잠시 뒤 다시 눌러 주세요." };
  try {
    const result = await toss.cancel(paymentKey, { cancelReason: input.reason.slice(0, 200) }, idempotencyKey);
    return finish(cancellation.id, result.cancels?.at(-1)?.transactionKey ?? null);
  } catch (error) {
    if (error instanceof TossApiError && error.code === "ALREADY_CANCELED_PAYMENT") return finish(cancellation.id, null);
    if (error instanceof TossApiError && error.status < 500) {
      await supabase.from("menu_order_payment_cancellations").update({ status: "failed", settled_at: new Date().toISOString() }).eq("id", cancellation.id);
      return { ok: false, code: "REJECTED", message: `토스가 환불을 거절했어요: ${error.message}`.slice(0, 200) };
    }
    console.error("prepay refund pending", { attemptId: attempt.id, code: error instanceof TossApiError ? error.code : "NETWORK" });
    await supabase.from("menu_order_payment_cancellations").update({ status: "needs_review" }).eq("id", cancellation.id);
    return { ok: false, code: "PENDING", message: "토스 응답이 늦어요. 잠시 뒤 '환불 후 취소'를 다시 눌러 확인해 주세요." };
  }
}
