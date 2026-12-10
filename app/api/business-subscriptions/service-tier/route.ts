import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import { isDeletedAccountStatus } from "@/lib/account-status";
import { isSameOriginRequest } from "@/lib/same-origin-request";
import { parseServiceTier } from "@/lib/service-tiers";
import {
  ServiceTierChangeError,
  changeServiceTier,
  getServiceTierChangeDetail,
} from "@/lib/server/service-tier-change-service";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f-]{36}$/i;

function fail(message: string, status: number) {
  return NextResponse.json({ ok: false, message }, { status });
}

async function getUserId() {
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user || isDeletedAccountStatus(user.app_metadata)) return null;
  return user.id;
}

function handleError(error: unknown) {
  if (error instanceof ServiceTierChangeError) return fail(error.message, error.status);
  console.error("[service-tier] request failed", { message: error instanceof Error ? error.message : "unknown" });
  return fail("이용 범위를 처리하지 못했어요. 새로고침 후 다시 확인해 주세요.", 500);
}

/** 이용 범위 바꾸기 창의 내용(범위별 금액, 오늘 결제할 차액, 예약 상태). */
export async function GET(request: Request) {
  const userId = await getUserId();
  if (!userId) return fail("로그인이 필요해요.", 401);
  const menuSiteId = new URL(request.url).searchParams.get("menuSiteId") ?? "";
  if (!UUID.test(menuSiteId)) return fail("메뉴판을 확인해 주세요.", 400);
  try {
    return NextResponse.json({ ok: true, detail: await getServiceTierChangeDetail(createAdminClient(), menuSiteId, userId) });
  } catch (error) {
    return handleError(error);
  }
}

/** 범위 올리기(차액 결제) · 내리기 예약 · 예약 취소(지금 범위를 다시 고름). */
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return fail("잘못된 요청이에요.", 403);
  const userId = await getUserId();
  if (!userId) return fail("로그인이 필요해요.", 401);
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return fail("입력 내용을 확인해 주세요.", 400);
    body = parsed as Record<string, unknown>;
  } catch {
    return fail("요청 형식을 확인해 주세요.", 400);
  }
  const menuSiteId = typeof body.menuSiteId === "string" ? body.menuSiteId : "";
  const targetTier = parseServiceTier(body.tier);
  const expectedCharge = typeof body.expectedCharge === "number" && Number.isInteger(body.expectedCharge) ? body.expectedCharge : -1;
  if (!UUID.test(menuSiteId) || !targetTier || expectedCharge < 0) return fail("입력 내용을 확인해 주세요.", 400);
  try {
    const result = await changeServiceTier(createAdminClient(), { menuSiteId, userId, targetTier, expectedCharge });
    revalidatePath("/mypage");
    revalidatePath(`/mypage/menus/${menuSiteId}`, "layout");
    if (result.detail.menuSlug) revalidatePath(`/menu/${result.detail.menuSlug}`);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return handleError(error);
  }
}
