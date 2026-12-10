import { NextResponse, type NextRequest } from "next/server";

import { StepUpError, sendStepUpEmailCode } from "@/lib/server/account-step-up";

export const runtime = "nodejs";

/** 본인 확인 이메일 코드 보내기 (보안 3단계). */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({})) as { purpose?: unknown };
  try {
    const result = await sendStepUpEmailCode(body.purpose);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof StepUpError) {
      return NextResponse.json({ ok: false, message: error.message, retryAt: error.retryAt ?? null }, { status: error.status });
    }
    console.error("[step-up/send] failed", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, message: "코드를 보내지 못했어요. 잠시 뒤 다시 시도해 주세요." }, { status: 500 });
  }
}
