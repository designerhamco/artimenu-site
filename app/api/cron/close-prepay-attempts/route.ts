import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

import { closeStalePrepayAttempts, isPrepayRuntimeEnabled } from "@/lib/server/order-prepay-checkout-service";

export const runtime = "nodejs";
export const maxDuration = 60;
const json = (body: unknown, status = 200) => NextResponse.json(body, {
  status, headers: { "Cache-Control": "private, no-store" },
});

/**
 * 선결제 정리 (2026-12-15): 결제창을 열고 떠난 결제 시도(30분이 지나도 ready)를 토스에 확인해 닫는다.
 * 토스에 결제가 없거나 승인 전이면 expired, 결제가 끝나 있으면 주문으로 마무리한다(웹훅을 놓친 경우). 매일 한 번 돈다.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return json({ ok: false, message: "Cron is not configured" }, 503);
  const expected = Buffer.from(`Bearer ${secret}`), actual = Buffer.from(request.headers.get("authorization") ?? "");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return json({ ok: false }, 401);
  if (!isPrepayRuntimeEnabled()) return json({ ok: true, skipped: "prepay disabled" });
  try {
    const counts = await closeStalePrepayAttempts();
    console.info("[prepay-attempt-cleanup]", counts);
    return json({ ok: true, counts });
  } catch (error) {
    console.error("[prepay-attempt-cleanup]", error instanceof Error ? error.message : "unknown");
    return json({ ok: false, message: "Prepay attempt cleanup failed" }, 500);
  }
}
