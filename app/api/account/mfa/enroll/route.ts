import { NextResponse } from "next/server";

import { STEP_UP_REQUIRED_CODE, STEP_UP_REQUIRED_MESSAGE } from "@/lib/account-step-up";
import { hasRecentStepUp } from "@/lib/server/account-step-up";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/** 2단계 인증 켜기 1단계: 인증 앱용 QR과 키를 만든다. 본인 확인을 먼저 거쳐야 한다. */
export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false, message: "로그인이 필요해요." }, { status: 401 });
  if (!(await hasRecentStepUp(supabase))) {
    return NextResponse.json({ ok: false, code: STEP_UP_REQUIRED_CODE, message: STEP_UP_REQUIRED_MESSAGE }, { status: 403 });
  }

  const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
  if (listError) return NextResponse.json({ ok: false, message: "인증 앱 상태를 읽지 못했어요." }, { status: 500 });
  if (factors.totp.some(factor => factor.status === "verified")) {
    return NextResponse.json({ ok: false, message: "이미 2단계 인증이 켜져 있어요." }, { status: 409 });
  }
  // A setup that was started and never finished leaves an unverified factor; clear it first.
  for (const factor of factors.all.filter(item => item.factor_type === "totp" && item.status !== "verified")) {
    await supabase.auth.mfa.unenroll({ factorId: factor.id });
  }

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    issuer: "아티메뉴",
    friendlyName: `아티메뉴 ${Date.now()}`,
  });
  if (error || !data) {
    console.error("[mfa/enroll] failed", error?.message);
    return NextResponse.json({ ok: false, message: "인증 앱 연결을 시작하지 못했어요. 잠시 뒤 다시 시도해 주세요." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret });
}
