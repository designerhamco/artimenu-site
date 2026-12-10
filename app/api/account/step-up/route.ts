import { NextResponse } from "next/server";

import { getStepUpStatus } from "@/lib/server/account-step-up";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** 지금 세션의 본인 확인 상태 (보안 3단계). */
export async function GET() {
  const status = await getStepUpStatus().catch(() => null);
  if (!status) return NextResponse.json({ ok: false, message: "로그인이 필요해요." }, { status: 401 });
  return NextResponse.json({ ok: true, ...status }, { headers: { "Cache-Control": "no-store" } });
}
