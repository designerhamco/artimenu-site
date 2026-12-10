import { NextResponse, type NextRequest } from "next/server";

import { isSixDigitCode } from "@/lib/account-step-up";
import { recordTotpStepUp } from "@/lib/server/account-step-up";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/** 2단계 인증 켜기 2단계: 방금 연결한 인증 앱의 첫 코드를 확인하면 켜진다. */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({})) as { factorId?: unknown; code?: unknown };
  if (typeof body.factorId !== "string" || !isSixDigitCode(body.code)) {
    return NextResponse.json({ ok: false, message: "6자리 숫자를 넣어 주세요." }, { status: 400 });
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false, message: "로그인이 필요해요." }, { status: 401 });

  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: body.factorId, code: body.code });
  if (error) return NextResponse.json({ ok: false, message: "코드가 맞지 않아요. 인증 앱의 지금 코드를 넣어 주세요." }, { status: 400 });
  await recordTotpStepUp().catch(() => undefined);
  return NextResponse.json({ ok: true });
}
