import { type NextRequest, NextResponse } from "next/server";
import { InvalidPostpayOrderPayloadError, parsePostpayOrderPayload } from "@/lib/postpay-order-payload";
import { PrepayCheckoutError, preparePrepayCheckout } from "@/lib/server/order-prepay-checkout-service";
import { resolveTableVisitSession } from "@/lib/server/table-visit-session-service";
import { TABLE_VISIT_SESSION_COOKIE } from "@/lib/table-qr-session-tokens";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BODY_BYTES = 16 * 1024;

function response(body: Record<string, unknown>, status: number) {
  const result = NextResponse.json(body, { status });
  result.headers.set("Cache-Control", "no-store");
  result.headers.set("Vary", "Cookie");
  return result;
}

/**
 * 손님 선결제 준비 (시안 CustPrepay 11): 장바구니와 같은 주문 정보를 받아 금액을 계산하고 결제 시도를 만든다.
 * 돌려준 clientKey · orderId · amount · orderName과 successUrl · failUrl로 토스 결제창을 연다. 주문은 결제 승인 뒤에 만들어진다.
 */
export async function POST(request: NextRequest) {
  const origin = new URL(request.url).origin;
  if (request.headers.get("origin") !== origin) return response({ ok: false, message: "요청을 확인할 수 없습니다." }, 403);
  const declared = Number.parseInt(request.headers.get("content-length") ?? "0", 10);
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return response({ ok: false, message: "주문 정보가 너무 큽니다." }, 413);
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) return response({ ok: false, message: "주문 정보가 너무 큽니다." }, 413);
    const input = parsePostpayOrderPayload(JSON.parse(rawBody));
    const tableSession = await resolveTableVisitSession({
      expectedMenuSiteId: input.menuSiteId,
      sessionToken: request.cookies.get(TABLE_VISIT_SESSION_COOKIE)?.value,
      userAgent: request.headers.get("user-agent"),
    });
    if (!tableSession) return response({ ok: false, message: "테이블 방문 세션이 만료되었습니다." }, 401);
    const prepared = await preparePrepayCheckout({ input, tableSession });
    const back = `${origin}/api/public-menu/orders/prepay/return?m=${encodeURIComponent(input.menuSiteId)}`;
    return response({ ok: true, payment: { ...prepared, successUrl: `${back}&r=success`, failUrl: `${back}&r=fail` } }, 200);
  } catch (error) {
    if (error instanceof InvalidPostpayOrderPayloadError) return response({ ok: false, message: error.message }, 400);
    if (error instanceof SyntaxError) return response({ ok: false, message: "주문 정보를 다시 확인해 주세요." }, 400);
    if (error instanceof PrepayCheckoutError) return response({ ok: false, message: error.message, code: error.code }, 409);
    throw error;
  }
}
