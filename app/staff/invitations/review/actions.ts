"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { isDeletedAccountStatus } from "@/lib/account-status";
import { isStaffManagementAvailable } from "@/lib/product-focus-policy";
import {
  hashStaffInvitationToken,
  isValidStaffInvitationToken,
  STAFF_INVITATION_INTENT_COOKIE,
} from "@/lib/staff-invitation-token";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeAccountName, shouldFillAccountNameFromInvite, validateAccountName } from "@/lib/account-name";
import { saveAccountName } from "@/lib/server/account-name";
import type { User } from "@supabase/supabase-js";
import { explainStaffInvitationRefusal, findPendingStaffInvitation } from "@/lib/server/staff-invitation-inbox";

export type StaffInvitationAcceptanceState = {
  status: "idle" | "error";
  message: string;
};

function getAcceptanceErrorMessage(code: string | undefined) {
  if (code === "42501") return "이 계정으로는 초대를 수락할 수 없어요. 초대받은 이메일로 로그인했는지 확인해 주세요.";
  if (code === "23505") return "이미 이 메뉴판의 활동 중인 직원입니다.";
  if (code === "55000") return "현재 사용할 수 없는 메뉴판의 초대입니다.";
  if (code === "40001") return "초대 상태가 변경되었습니다. 이메일 링크를 다시 열어 주세요.";
  return "초대가 만료되었거나 이미 사용되어 더 이상 수락할 수 없습니다.";
}

function clearInvitationIntent(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  cookieStore.set({
    name: STAFF_INVITATION_INTENT_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/staff/invitations",
    maxAge: 0,
  });
}

/**
 * 계정 이름 (2026-12-13): 이 초대로 처음 가입한 직원은 사장님이 붙인 별명을 계정 이름으로 시작한다.
 * 이미 있던 계정이나 이름을 정한 계정은 건드리지 않는다. 실패해도 수락은 그대로 끝난다.
 */
async function fillAccountNameFromInvitation(user: User, tokenHash: string) {
  try {
    const { data } = await createAdminClient().from("menu_site_invitations")
      .select("display_name, created_at").eq("token_hash", tokenHash).maybeSingle();
    const nickname = normalizeAccountName(data?.display_name ?? "");
    if (validateAccountName(nickname)) return;
    if (!shouldFillAccountNameFromInvite({ appMetadata: user.app_metadata, userCreatedAt: user.created_at, invitationCreatedAt: data?.created_at, nickname })) return;
    await saveAccountName(user.id, nickname, "invite");
  } catch (error) {
    console.error("[account-name] invite fill failed", error instanceof Error ? error.message : error);
  }
}

export async function acceptStaffInvitationAction(
  previousState: StaffInvitationAcceptanceState,
): Promise<StaffInvitationAcceptanceState> {
  void previousState;
  if (!isStaffManagementAvailable()) {
    return { status: "error", message: "현재 직원 관리 기능은 제공하지 않습니다." };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(STAFF_INVITATION_INTENT_COOKIE)?.value;

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user || isDeletedAccountStatus(user.app_metadata)) {
    return { status: "error", message: "초대를 수락하려면 다시 로그인해 주세요." };
  }
  if (!user.email || !user.email_confirmed_at) {
    return { status: "error", message: "이메일 확인을 마친 계정으로 로그인해 주세요." };
  }

  // The link's cookie first; without it (or when that link was replaced by 재전송) the newest pending invitation
  // sent to this account's own e-mail (2026-12-16). The RPC checks the e-mail match, expiry and status either way.
  const accept = (tokenHash: string) => supabase.rpc("accept_menu_site_invitation", { p_token_hash: tokenHash });
  let tokenHash = isValidStaffInvitationToken(token) ? hashStaffInvitationToken(token) : null;
  let result = tokenHash ? await accept(tokenHash) : null;
  if (!result || result.error || !result.data || result.data.length === 0) {
    const pending = await findPendingStaffInvitation(user.email);
    if (pending && pending.tokenHash !== tokenHash) {
      tokenHash = pending.tokenHash;
      result = await accept(tokenHash);
    }
  }

  if (!tokenHash || !result || result.error || !result.data || result.data.length === 0) {
    if (result?.error?.code !== "40001") clearInvitationIntent(cookieStore);
    if (!tokenHash) return { status: "error", message: "이 계정으로 받은 초대를 찾지 못했어요. 초대받은 이메일로 로그인했는지 확인해 주세요." };
    if (result?.error?.code === "42501") {
      const reason = await explainStaffInvitationRefusal({ tokenHash, userId: user.id, email: user.email, emailConfirmed: Boolean(user.email_confirmed_at) });
      console.warn("[staff-invitation] acceptance refused", { reason: reason ? "explained" : "unknown", message: result.error.message });
      if (reason) return { status: "error", message: reason };
    }
    return { status: "error", message: getAcceptanceErrorMessage(result?.error?.code) };
  }

  clearInvitationIntent(cookieStore);
  await fillAccountNameFromInvitation(user, tokenHash);
  redirect("/mypage?tab=menus&message=staff-invitation-accepted");
}
