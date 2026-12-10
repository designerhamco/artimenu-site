import { NextResponse } from "next/server";

import { STEP_UP_REQUIRED_CODE, STEP_UP_REQUIRED_MESSAGE } from "@/lib/account-step-up";
import { hasRecentStepUp } from "@/lib/server/account-step-up";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/** 2단계 인증 끄기. 본인 확인(인증 앱 코드)을 먼저 거쳐야 한다. */
export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false, message: "로그인이 필요해요." }, { status: 401 });
  if (!(await hasRecentStepUp(supabase))) {
    return NextResponse.json({ ok: false, code: STEP_UP_REQUIRED_CODE, message: STEP_UP_REQUIRED_MESSAGE }, { status: 403 });
  }
  const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
  if (listError) return NextResponse.json({ ok: false, message: "인증 앱 상태를 읽지 못했어요." }, { status: 500 });
  for (const factor of factors.all.filter(item => item.factor_type === "totp")) {
    const { error } = await supabase.auth.mfa.unenroll({ factorId: factor.id });
    if (error) {
      console.error("[mfa/unenroll] failed", error.message);
      return NextResponse.json({ ok: false, message: "2단계 인증을 끄지 못했어요. 다시 로그인한 뒤 시도해 주세요." }, { status: 500 });
    }
  }
  return NextResponse.json({ ok: true });
}
