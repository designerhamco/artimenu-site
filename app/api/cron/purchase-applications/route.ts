import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

import { cleanPurchaseApplications, isRepresentativeCheckEnabled } from "@/lib/server/purchase-application-service";

export const runtime = "nodejs";
export const maxDuration = 60;
const json = (body: unknown, status = 200) => NextResponse.json(body, {
  status, headers: { "Cache-Control": "private, no-store" },
});

/** 구매 신청 정리: 보관 기간이 지난 신청을 닫고, 7일째 안내 메일을 보내고, 남은 서류를 지운다. 매일 한 번 돈다. */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return json({ ok: false, message: "Cron is not configured" }, 503);
  const expected = Buffer.from(`Bearer ${secret}`), actual = Buffer.from(request.headers.get("authorization") ?? "");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return json({ ok: false }, 401);
  if (!isRepresentativeCheckEnabled()) return json({ ok: true, skipped: "representative check disabled" });
  try {
    const counts = await cleanPurchaseApplications();
    console.info("[purchase-application-cleanup]", counts);
    return json({ ok: true, counts });
  } catch (error) {
    console.error("[purchase-application-cleanup]", error instanceof Error ? error.message : "unknown");
    return json({ ok: false, message: "Purchase application cleanup failed" }, 500);
  }
}
