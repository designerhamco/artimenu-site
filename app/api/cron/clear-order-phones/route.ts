import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

import { orderPhoneCutoff } from "@/lib/order-phone-retention";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
const json = (body: unknown, status = 200) => NextResponse.json(body, {
  status, headers: { "Cache-Control": "private, no-store" },
});

/**
 * 6단계 (2026-12-10): 개인정보 처리방침 제7조 — 손님 휴대전화번호는 주문일로부터 30일이 지나면 지운다.
 * 주문 내역·금액은 그대로 두고 번호 칸만 비운다. 매일 한 번 돈다.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return json({ ok: false, message: "Cron is not configured" }, 503);
  const expected = Buffer.from(`Bearer ${secret}`), actual = Buffer.from(request.headers.get("authorization") ?? "");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return json({ ok: false }, 401);
  try {
    const cutoff = orderPhoneCutoff();
    const { count, error } = await createAdminClient()
      .from("menu_customer_orders")
      .update({ notification_phone: null }, { count: "exact" })
      .not("notification_phone", "is", null)
      .lt("created_at", cutoff);
    if (error) throw new Error(error.message);
    console.info("[order-phone-retention]", { cutoff, cleared: count ?? 0 });
    return json({ ok: true, cutoff, cleared: count ?? 0 });
  } catch (error) {
    console.error("[order-phone-retention]", error instanceof Error ? error.message : "unknown");
    return json({ ok: false, message: "Order phone retention failed" }, 500);
  }
}
