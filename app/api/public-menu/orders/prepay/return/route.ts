import { type NextRequest, NextResponse } from "next/server";
import { isUuid } from "@/lib/postpay-order-runtime";
import { confirmPrepayCheckout, failPrepayCheckout } from "@/lib/server/order-prepay-checkout-service";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PrepayOutcome } from "@/lib/order-prepay-checkout";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * 토스 결제창이 돌아오는 주소 (successUrl · failUrl). 성공이면 금액 대조 → 승인 → 주문 쓰기, 실패면 시도를 닫고
 * 메뉴판으로 돌려보낸다: /menu/{slug}?prepay=paid|failed|cancelled|pending&… (손님 화면이 결과를 보여 준다).
 */
function menuRedirect(request: NextRequest, slug: string | null, outcome: PrepayOutcome) {
  const target = new URL(slug ? `/menu/${encodeURIComponent(slug)}` : "/", request.url);
  target.searchParams.set("prepay", outcome.outcome);
  if (outcome.outcome === "paid") {
    target.searchParams.set("order", String(outcome.orderNumber));
    target.searchParams.set("amount", String(outcome.totalAmount));
    if (outcome.method) target.searchParams.set("method", outcome.method);
  } else {
    if ("code" in outcome) target.searchParams.set("code", outcome.code);
    target.searchParams.set("message", outcome.message);
    if (outcome.outcome === "cancelled") target.searchParams.set("amount", String(outcome.amount));
  }
  const result = NextResponse.redirect(target, 303);
  result.headers.set("Cache-Control", "no-store");
  return result;
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const menuSiteId = params.get("m");
  if (!isUuid(menuSiteId)) return NextResponse.redirect(new URL("/", request.url), 303);
  const { data: site } = await createAdminClient().from("menu_sites").select("slug").eq("id", menuSiteId).maybeSingle();
  const slug = (site as { slug?: string } | null)?.slug ?? null;
  const orderId = params.get("orderId");
  if (params.get("r") !== "success") {
    return menuRedirect(request, slug, await failPrepayCheckout({ menuSiteId, orderId, code: params.get("code"), message: params.get("message") }));
  }
  const paymentKey = params.get("paymentKey"), amount = Number(params.get("amount"));
  if (!orderId || !paymentKey || paymentKey.length > 200 || !Number.isInteger(amount) || amount < 1) {
    return menuRedirect(request, slug, { outcome: "failed", code: "INVALID_RETURN", message: "결제 정보를 확인할 수 없어요. 다시 주문해 주세요." });
  }
  return menuRedirect(request, slug, await confirmPrepayCheckout({ menuSiteId, orderId, paymentKey, amount }));
}
