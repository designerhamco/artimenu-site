import { NextResponse } from "next/server";

import { isDeletedAccountStatus } from "@/lib/account-status";
import { isSameOriginRequest } from "@/lib/same-origin-request";
import { PurchaseApplicationError, createBusinessDocumentUpload, isRepresentativeCheckEnabled } from "@/lib/server/purchase-application-service";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });

/** 서류 한 개를 올릴 일회용 주소를 준다. 실제 형식과 크기는 신청할 때 파일을 열어 다시 확인한다. */
export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) throw new PurchaseApplicationError("신청 화면에서 다시 시도해 주세요.", 403);
    const { data: { user } } = await (await createClient()).auth.getUser();
    if (!user) throw new PurchaseApplicationError("로그인 후 다시 시도해 주세요.", 401);
    if (isDeletedAccountStatus(user.app_metadata)) throw new PurchaseApplicationError("신청할 수 없는 계정이에요.", 403);
    if (!isRepresentativeCheckEnabled()) throw new PurchaseApplicationError("아직 준비 중인 기능이에요.", 503);
    const body = await request.json().catch(() => null) as { type?: unknown; size?: unknown } | null;
    const upload = await createBusinessDocumentUpload(user.id, {
      type: typeof body?.type === "string" ? body.type : "",
      size: typeof body?.size === "number" ? body.size : 0,
    });
    return json({ ok: true, ...upload });
  } catch (error) {
    if (error instanceof PurchaseApplicationError) return json({ ok: false, message: error.message }, error.status);
    console.error("[purchase-application-documents]", error instanceof Error ? error.message : "unknown");
    return json({ ok: false, message: "서류를 올리지 못했어요. 잠시 후 다시 시도해 주세요." }, 500);
  }
}
