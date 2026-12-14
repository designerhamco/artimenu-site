import "server-only";
/*
 * 토스 결제 웹훅 (2026-12-14). 주소 /api/pg/webhook/{매장별 토큰}은 선결제 설정 화면이 보여 준다.
 * 결제 상태 변경 웹훅에는 서명이 없을 수 있어 몸통은 믿지 않는다: 주문 ID만 꺼내 토스에 다시 물어 보고
 * (reconcilePrepayAttempt) 그 결과로만 주문을 쓰거나 시도를 닫는다. 같은 알림은 한 번만 처리한다.
 */
import { createHash } from "node:crypto";
import { verifyTossWebhookSignature } from "@/lib/order-pg-toss";
import { createAdminClient } from "@/lib/supabase/admin";
import { openOrderPgSecret } from "./order-pg-secret-store";
import { reconcilePrepayAttempt } from "./order-prepay-checkout-service";

export type WebhookResult = { status: number; result: string };

type Body = { eventType?: unknown; createdAt?: unknown; data?: { orderId?: unknown; paymentKey?: unknown; status?: unknown } | null };

export async function handlePrepayWebhook(input: {
  token: string; rawBody: string; signature: string | null; transmissionTime: string | null;
}, deps: { reconcile?: typeof reconcilePrepayAttempt } = {}): Promise<WebhookResult> {
  if (!/^[0-9a-f]{64}$/.test(input.token)) return { status: 404, result: "unknown_token" };
  const supabase = createAdminClient();
  const { data: provider } = await supabase.from("menu_payment_providers").select("id, menu_site_id, webhook_secret_ciphertext")
    .eq("webhook_token", input.token).maybeSingle();
  if (!provider) return { status: 404, result: "unknown_token" };

  let body: Body;
  try { body = JSON.parse(input.rawBody) as Body; } catch { return { status: 400, result: "bad_json" }; }
  if (body.eventType !== "PAYMENT_STATUS_CHANGED") return { status: 200, result: "ignored_event" };
  const orderId = typeof body.data?.orderId === "string" ? body.data.orderId : null;
  if (!orderId || !/^[A-Za-z0-9_=-]{6,64}$/.test(orderId)) return { status: 200, result: "no_order" };

  let signatureValid = false;
  if (provider.webhook_secret_ciphertext) {
    try {
      const securityKey = openOrderPgSecret(provider.webhook_secret_ciphertext, { menuSiteId: provider.menu_site_id, kind: "webhook" });
      signatureValid = verifyTossWebhookSignature({ rawBody: input.rawBody, transmissionTime: input.transmissionTime, signatureHeader: input.signature, securityKey });
    } catch { signatureValid = false; }
  }
  const status = typeof body.data?.status === "string" ? body.data.status : "UNKNOWN";
  const sentAt = typeof body.createdAt === "string" ? body.createdAt : "";
  const dedupeKey = `${orderId}:${status}:${sentAt}`.slice(0, 300);
  const { data: event, error } = await supabase.from("menu_payment_webhook_events").insert({
    provider_config_id: provider.id, dedupe_key: dedupeKey, signature_valid: signatureValid,
    body_sha256: createHash("sha256").update(input.rawBody, "utf8").digest("hex"),
  }).select("id").maybeSingle();
  if (error) return { status: 200, result: error.code === "23505" ? "duplicate" : "store_failed" };

  const result = await (deps.reconcile ?? reconcilePrepayAttempt)(provider.menu_site_id, orderId);
  if (event) await supabase.from("menu_payment_webhook_events").update({ processed_at: new Date().toISOString(), result: result.slice(0, 100) }).eq("id", event.id);
  return { status: 200, result };
}
