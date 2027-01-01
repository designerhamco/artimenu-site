import { NextResponse } from "next/server";

import { checkPurchaseOrder } from "@/lib/server/purchase-order-check";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

function jsonError(message: string, status = 400, context?: Record<string, unknown>) {
  if (process.env.NODE_ENV !== "production" && context) {
    console.error("[payment-preflight]", {
      message,
      ...context,
    });
  }

  return NextResponse.json({ ok: false, message }, { status });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return jsonError("로그인이 필요해요.", 401);
  }

  let body: { order?: unknown; orderPayload?: unknown };

  try {
    body = (await request.json()) as { order?: unknown; orderPayload?: unknown };
  } catch {
    return jsonError("요청 본문이 올바른 JSON이 아니에요.");
  }

  const orderSource = body.order ?? body.orderPayload;

  if (!orderSource || typeof orderSource !== "object") {
    return jsonError("결제 전 검증을 위한 주문 정보가 없어요.");
  }

  const result = checkPurchaseOrder(orderSource as Record<string, unknown>);
  if (!result.ok) return jsonError(result.message, result.status, result.context);

  return NextResponse.json({
    ok: true,
    productKey: result.productKey,
    templateKey: result.templateKey,
    templateServiceType: result.templateServiceType,
    promotion: result.promotion,
  });
}
