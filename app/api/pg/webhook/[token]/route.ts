import { type NextRequest, NextResponse } from "next/server";
import { handlePrepayWebhook } from "@/lib/server/order-prepay-webhook-service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BODY_BYTES = 64 * 1024;

/** 토스페이먼츠 웹훅 (매장별 주소). 토스는 200이 아니면 다시 보낸다. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) return NextResponse.json({ ok: false }, { status: 413 });
  const outcome = await handlePrepayWebhook({
    token, rawBody,
    signature: request.headers.get("tosspayments-webhook-signature"),
    transmissionTime: request.headers.get("tosspayments-webhook-transmission-time"),
  });
  return NextResponse.json({ ok: outcome.status === 200, result: outcome.result }, { status: outcome.status });
}
