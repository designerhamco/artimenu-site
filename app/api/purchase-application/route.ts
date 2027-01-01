import { NextResponse } from "next/server";

import { isDeletedAccountStatus } from "@/lib/account-status";
import { isSameOriginRequest } from "@/lib/same-origin-request";
import {
  PurchaseApplicationError,
  cancelPurchaseApplication,
  getOpenPurchaseApplication,
  isRepresentativeCheckEnabled,
  savePurchaseApplication,
  signBusinessDocuments,
} from "@/lib/server/purchase-application-service";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });

async function handle(request: Request, run: (user: NonNullable<Awaited<ReturnType<typeof getUser>>>) => Promise<unknown>) {
  try {
    if (request.method !== "GET" && !isSameOriginRequest(request)) throw new PurchaseApplicationError("신청 화면에서 다시 시도해 주세요.", 403);
    const user = await getUser();
    if (!user) throw new PurchaseApplicationError("로그인 후 다시 시도해 주세요.", 401);
    if (isDeletedAccountStatus(user.app_metadata)) throw new PurchaseApplicationError("신청할 수 없는 계정이에요.", 403);
    if (!isRepresentativeCheckEnabled()) throw new PurchaseApplicationError("아직 준비 중인 기능이에요.", 503);
    return json({ ok: true, ...(await run(user) as object) });
  } catch (error) {
    if (error instanceof PurchaseApplicationError) return json({ ok: false, message: error.message }, error.status);
    console.error("[purchase-application]", error instanceof Error ? error.message : "unknown");
    return json({ ok: false, message: "잠시 후 다시 시도해 주세요." }, 500);
  }
}

async function getUser() {
  const { data: { user } } = await (await createClient()).auth.getUser();
  return user;
}

/** 내 진행 중인 신청. `?documents=1` 이면 보낸 서류를 볼 수 있는 짧은 주소도 준다. */
export const GET = (request: Request) => handle(request, async user => {
  const application = await getOpenPurchaseApplication(user.id);
  if (!application) return { application: null };
  const documents = new URL(request.url).searchParams.get("documents") === "1" ? await signBusinessDocuments(application) : undefined;
  return {
    application: {
      id: application.id,
      status: application.status,
      slug: application.slug,
      order: application.order_payload,
      applicantRelation: application.applicant_relation,
      submittedAt: application.submitted_at,
      rejectReason: application.reject_reason,
      approvedUntil: application.approved_until,
    },
    documents,
  };
});

export const POST = (request: Request) => handle(request, async user => {
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new PurchaseApplicationError("신청 내용을 다시 확인해 주세요.");
  const application = await savePurchaseApplication(user, body);
  return { id: application.id, status: application.status };
});

export const DELETE = (request: Request) => handle(request, async user => {
  await cancelPurchaseApplication(user.id);
  return {};
});
