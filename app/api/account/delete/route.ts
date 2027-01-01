import { NextResponse, type NextRequest } from "next/server";
import { ACCOUNT_AVATAR_BUCKET, getAccountAvatarPath } from "@/lib/account-profile";

import { isDeletedAccountStatus } from "@/lib/account-status";
import { buildAccountDeletionRequestedEmail } from "@/lib/notification-email-templates";
import { STEP_UP_REQUIRED_CODE, STEP_UP_REQUIRED_MESSAGE } from "@/lib/account-step-up";
import { hasRecentStepUp } from "@/lib/server/account-step-up";
import { cancelPurchaseApplication } from "@/lib/server/purchase-application-service";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

function jsonResponse(payload: Record<string, unknown>, status = 200) {
  return NextResponse.json(payload, { status });
}

async function parseBody(request: NextRequest) {
  try {
    return await request.json() as { confirmationText?: unknown; acceptedPolicy?: unknown };
  } catch {
    return {};
  }
}

function normalizeMetadata(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function isMissingColumnError(error: { code?: string; message?: string } | null | undefined) {
  return error?.code === "42703";
}

async function cancelBusinessSubscriptions({
  adminSupabase,
  userId,
  nowIso,
}: {
  adminSupabase: ReturnType<typeof createAdminClient>;
  userId: string;
  nowIso: string;
}) {
  const updatePayload = {
    status: "canceled",
    cancel_at_period_end: true,
    cancel_requested_at: nowIso,
    canceled_at: nowIso,
    cancellation_reason: "account_deletion_requested",
    next_billing_at: null,
  };

  const { error } = await adminSupabase
    .from("business_subscriptions" as never)
    .update(updatePayload as never)
    .eq("user_id" as never, userId as never)
    .in("status" as never, ["pending", "active", "past_due", "payment_failed", "needs_action"] as never);

  if (!error) return;

  if (!isMissingColumnError(error)) {
    throw new Error(`구독 자동갱신 중단 실패: ${error.message}`);
  }

  const { error: fallbackError } = await adminSupabase
    .from("business_subscriptions" as never)
    .update(({ status: "canceled", next_billing_at: null }) as never)
    .eq("user_id" as never, userId as never)
    .in("status" as never, ["pending", "active", "past_due", "payment_failed", "needs_action"] as never);

  if (fallbackError) {
    throw new Error(`구독 자동갱신 중단 실패: ${fallbackError.message}`);
  }
}

async function markServiceEntitlementsPendingDelete({
  adminSupabase,
  userId,
  nowIso,
}: {
  adminSupabase: ReturnType<typeof createAdminClient>;
  userId: string;
  nowIso: string;
}) {
  const { error } = await adminSupabase
    .from("service_entitlements")
    .update({
      status: "pending_delete",
      access_expires_at: nowIso,
      expired_at: nowIso,
      data_retention_until: nowIso,
      deleted_scheduled_at: nowIso,
    })
    .eq("user_id", userId)
    .in("status", ["active", "expired", "archived"]);

  if (error && error.code !== "42P01") {
    throw new Error(`서비스 권한 차단 실패: ${error.message}`);
  }
}

async function archiveMenuSites({
  adminSupabase,
  userId,
}: {
  adminSupabase: ReturnType<typeof createAdminClient>;
  userId: string;
}) {
  const { error } = await adminSupabase
    .from("menu_sites")
    .update({ status: "archived" })
    .eq("user_id", userId)
    .in("status", ["draft", "published", "private", "unpublished"]);

  if (error) {
    throw new Error(`메뉴판 비공개 처리 실패: ${error.message}`);
  }
}

async function createAccountDeletionNotification({
  adminSupabase,
  userId,
  nowIso,
}: {
  adminSupabase: ReturnType<typeof createAdminClient>;
  userId: string;
  nowIso: string;
}) {
  const email = buildAccountDeletionRequestedEmail();

  const { error } = await adminSupabase
    .from("notification_events" as never)
    .insert({
      user_id: userId,
      event_type: "account_deletion_requested",
      channel: "email",
      title: email.subject,
      message: email.text,
      status: "pending",
      scheduled_for: nowIso,
      metadata: {
        period_key: `account_deletion_requested:${userId}`,
        requested_at: nowIso,
        source: "account-delete",
      },
    } as never);

  if (error && error.code !== "23505" && error.code !== "42P01") {
    throw new Error(`회원탈퇴 알림 기록 실패: ${error.message}`);
  }
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return jsonResponse({ ok: false, message: "로그인이 필요해요." }, 401);
  }

  if (isDeletedAccountStatus(user.app_metadata)) {
    await supabase.auth.signOut();
    return jsonResponse({ ok: true, alreadyRequested: true });
  }

  const body = await parseBody(request);
  const confirmationText = typeof body.confirmationText === "string" ? body.confirmationText.trim() : "";
  const acceptedPolicy = body.acceptedPolicy === true;

  if (confirmationText !== "회원탈퇴" || !acceptedPolicy) {
    return jsonResponse({ ok: false, message: "회원탈퇴 안내 확인과 확인 문구 입력이 필요해요." }, 400);
  }

  if (!(await hasRecentStepUp(supabase))) {
    return jsonResponse({ ok: false, code: STEP_UP_REQUIRED_CODE, message: STEP_UP_REQUIRED_MESSAGE }, 403);
  }

  const nowIso = new Date().toISOString();
  const adminSupabase = createAdminClient();

  try {
    await cancelBusinessSubscriptions({ adminSupabase, userId: user.id, nowIso });
    await markServiceEntitlementsPendingDelete({ adminSupabase, userId: user.id, nowIso });
    await archiveMenuSites({ adminSupabase, userId: user.id });
    await cancelPurchaseApplication(user.id);
    await createAccountDeletionNotification({ adminSupabase, userId: user.id, nowIso });

    const { error: userUpdateError } = await adminSupabase.auth.admin.updateUserById(user.id, {
      user_metadata: { ...normalizeMetadata(user.user_metadata), profile_avatar_path: null },
      app_metadata: {
        ...normalizeMetadata(user.app_metadata),
        account_status: "deletion_requested",
        deletion_requested_at: nowIso,
      },
      ban_duration: "876000h",
    });

    if (userUpdateError) {
      throw new Error(`계정 상태 업데이트 실패: ${userUpdateError.message}`);
    }

    const avatarPath = getAccountAvatarPath(user.id, user.user_metadata);
    if (avatarPath) {
      try {
        const { error } = await adminSupabase.storage.from(ACCOUNT_AVATAR_BUCKET).remove([avatarPath]);
        if (error) console.warn("[account-delete] avatar cleanup pending");
      } catch { console.warn("[account-delete] avatar cleanup pending"); }
    }

    await supabase.auth.signOut();

    return jsonResponse({
      ok: true,
      message: "회원탈퇴 신청이 접수됐어요.",
      hardDeleted: false,
    });
  } catch (error) {
    console.error("[account/delete] failed", {
      userId: user.id,
      message: error instanceof Error ? error.message : "unknown",
    });

    return jsonResponse({
      ok: false,
      message: error instanceof Error ? error.message : "회원탈퇴 신청 처리 중 오류가 발생했어요.",
    }, 500);
  }
}
