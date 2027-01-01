import { NextResponse } from "next/server";

import { isDeletedAccountStatus } from "@/lib/account-status";
import { isSameOriginRequest } from "@/lib/same-origin-request";
import { PurchaseApplicationError } from "@/lib/server/purchase-application-service";
import { completeRepresentativePhoneCheck, startRepresentativePhoneCheck } from "@/lib/server/representative-phone-check-service";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });

async function handle(request: Request, run: (userId: string) => Promise<object>) {
  try {
    if (!isSameOriginRequest(request)) throw new PurchaseApplicationError("신청 화면에서 다시 시도해 주세요.", 403);
    const { data: { user } } = await (await createClient()).auth.getUser();
    if (!user) throw new PurchaseApplicationError("로그인 후 다시 시도해 주세요.", 401);
    if (isDeletedAccountStatus(user.app_metadata)) throw new PurchaseApplicationError("신청할 수 없는 계정이에요.", 403);
    return json({ ok: true, ...(await run(user.id)) });
  } catch (error) {
    if (error instanceof PurchaseApplicationError) return json({ ok: false, message: error.message }, error.status);
    console.error("[representative-phone-check]", error instanceof Error ? error.message : "unknown");
    return json({ ok: false, message: "잠시 후 다시 시도해 주세요." }, 500);
  }
}

/** 본인인증 번호 받기 */
export function POST(request: Request) {
  return handle(request, startRepresentativePhoneCheck);
}

/** 본인인증 결과 확인 */
export function PATCH(request: Request) {
  return handle(request, async userId => {
    const body = await request.json().catch(() => null) as { identityVerificationId?: unknown } | null;
    return completeRepresentativePhoneCheck(userId, typeof body?.identityVerificationId === "string" ? body.identityVerificationId : "");
  });
}
