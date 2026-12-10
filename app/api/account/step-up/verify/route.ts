import { NextResponse, type NextRequest } from "next/server";

import { isSixDigitCode, verifyOutcomeMessage } from "@/lib/account-step-up";
import { StepUpError, verifyStepUpEmailCode, verifyStepUpTotp } from "@/lib/server/account-step-up";

export const runtime = "nodejs";

/** 본인 확인 코드 확인: 이메일 코드 또는 인증 앱 코드 (보안 3단계). */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({})) as { method?: unknown; code?: unknown };
  if (!isSixDigitCode(body.code)) return NextResponse.json({ ok: false, message: "6자리 숫자를 넣어 주세요." }, { status: 400 });
  try {
    if (body.method === "totp") {
      const ok = await verifyStepUpTotp(body.code);
      return ok
        ? NextResponse.json({ ok: true })
        : NextResponse.json({ ok: false, message: "코드가 맞지 않아요. 인증 앱의 지금 코드를 넣어 주세요." }, { status: 400 });
    }
    const outcome = await verifyStepUpEmailCode(body.code);
    if (outcome.kind === "verified") return NextResponse.json({ ok: true });
    return NextResponse.json({ ok: false, outcome: outcome.kind, message: verifyOutcomeMessage(outcome) }, { status: 400 });
  } catch (error) {
    if (error instanceof StepUpError) return NextResponse.json({ ok: false, message: error.message }, { status: error.status });
    console.error("[step-up/verify] failed", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, message: "코드를 확인하지 못했어요. 잠시 뒤 다시 시도해 주세요." }, { status: 500 });
  }
}
