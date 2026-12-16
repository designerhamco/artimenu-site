"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { isDeletedAccountStatus } from "@/lib/account-status";
import { isStaffManagementAvailable } from "@/lib/product-focus-policy";
import {
  MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS,
  type MenuSitePermission,
} from "@/lib/menu-site-permissions";
import { isStaffInvitationRole } from "@/lib/staff-invitations";
import { normalizeStaffNickname, StaffNicknameInputError } from "@/lib/staff-nickname";
import { StaffNicknameError, updateStaffNickname } from "@/lib/server/staff-nickname-service";
import {
  cancelStaffInvitationBatch,
  createStaffInvitation,
  resendStaffInvitationBatch,
  StaffInvitationError,
} from "@/lib/server/staff-invitation-service";
import {
  revokeStaffMembership,
  StaffMembershipManagementError,
  updateStaffMembershipPermissions,
  updateStaffMembershipRole,
} from "@/lib/server/staff-membership-management-service";
import { createClient } from "@/lib/supabase/server";
import { STEP_UP_REQUIRED_MESSAGE } from "@/lib/account-step-up";
import { hasRecentStepUp } from "@/lib/server/account-step-up";
import { addStaffMemberToMenus, StaffAddMenuError } from "@/lib/server/staff-add-menu-service";

export type StaffInvitationActionState = {
  status: "idle" | "success" | "error";
  message: string;
};

function getFormString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function createStaffInvitationAction(
  _previousState: StaffInvitationActionState,
  formData: FormData,
): Promise<StaffInvitationActionState> {
  if (!isStaffManagementAvailable()) {
    return { status: "error", message: "현재 직원 관리 기능은 제공하지 않습니다." };
  }

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user || isDeletedAccountStatus(user.app_metadata)) {
    return { status: "error", message: "로그인 정보를 확인할 수 없습니다. 다시 로그인해 주세요." };
  }
  if (!user.email || !user.email_confirmed_at) {
    return { status: "error", message: "확인된 이메일 계정만 직원을 초대할 수 있습니다." };
  }

  // 보안 3단계 (2026-12-10): 직원 초대는 본인 확인을 마친 세션만 (직원 관리 묶음은 1시간, 2026-12-16).
  if (!(await hasRecentStepUp(supabase, "staff"))) {
    return { status: "error", message: STEP_UP_REQUIRED_MESSAGE };
  }

  const role = getFormString(formData, "role");
  if (!isStaffInvitationRole(role)) {
    return { status: "error", message: "올바른 직원 역할을 선택해 주세요." };
  }

  let displayName: string | null;
  try {
    displayName = normalizeStaffNickname(getFormString(formData, "displayName"));
  } catch (error) {
    return { status: "error", message: error instanceof StaffNicknameInputError ? error.message : "별명을 다시 입력해 주세요." };
  }

  try {
    const result = await createStaffInvitation({
      actorUserId: user.id,
      actorEmail: user.email,
      displayName,
      email: getFormString(formData, "email"),
      menuSiteIds: formData
        .getAll("menuSiteIds")
        .filter((value): value is string => typeof value === "string"),
      role,
    });

    revalidatePath("/mypage/staff");
    return {
      status: "success",
      message: `${result.invitationCount.toLocaleString("ko-KR")}개 메뉴판의 직원 초대 이메일을 보냈습니다.`,
    };
  } catch (error) {
    if (error instanceof StaffInvitationError) {
      return { status: "error", message: error.message };
    }

    return { status: "error", message: "직원 초대를 처리하지 못했습니다. 잠시 후 다시 시도해 주세요." };
  }
}

function getStaffManagementActionError(error: unknown) {
  if (!(error instanceof StaffInvitationError)) return "unexpected";
  if (error.code === "INVITATIONS_DISABLED") return "delivery-disabled";
  if (error.code === "INVITATION_NOT_FOUND" || error.code === "INVITATION_BATCH_CHANGED") return "invitation-changed";
  if (error.code === "RATE_LIMITED") return "rate-limited";
  if (error.code === "MENU_SITE_UNAVAILABLE") return "menu-unavailable";
  if (error.code === "OWNER_ACCESS_REQUIRED") return "access-denied";
  return "operation-failed";
}

export async function resendStaffInvitationAction(formData: FormData) {
  if (!isStaffManagementAvailable()) redirect("/mypage?tab=menus");

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  let resultCode = "resent";

  if (userError || !user || !user.email || !user.email_confirmed_at || isDeletedAccountStatus(user.app_metadata)) {
    resultCode = "auth-required";
  } else {
    try {
      await resendStaffInvitationBatch({
        actorUserId: user.id,
        actorEmail: user.email,
        inviteBatchId: getFormString(formData, "inviteBatchId"),
      });
    } catch (error) {
      resultCode = getStaffManagementActionError(error);
    }
  }

  revalidatePath("/mypage/staff");
  redirect(`/mypage/staff?result=${resultCode}`);
}

export async function cancelStaffInvitationAction(formData: FormData) {
  if (!isStaffManagementAvailable()) redirect("/mypage?tab=menus");

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  let resultCode = "cancelled";

  if (userError || !user || isDeletedAccountStatus(user.app_metadata)) {
    resultCode = "auth-required";
  } else {
    try {
      await cancelStaffInvitationBatch({
        actorUserId: user.id,
        inviteBatchId: getFormString(formData, "inviteBatchId"),
      });
    } catch (error) {
      resultCode = getStaffManagementActionError(error);
    }
  }

  revalidatePath("/mypage/staff");
  redirect(`/mypage/staff?result=${resultCode}`);
}

function getStaffMembershipActionError(error: unknown) {
  if (!(error instanceof StaffMembershipManagementError)) return "unexpected";
  if (error.code === "MEMBERSHIP_NOT_FOUND" || error.code === "MEMBERSHIP_CHANGED") return "member-changed";
  if (error.code === "OWNER_ACCESS_REQUIRED") return "access-denied";
  if (error.code === "INVALID_ROLE") return "invalid-role";
  if (error.code === "INVALID_PERMISSIONS") return "invalid-permissions";
  return "operation-failed";
}

function isCustomizablePermission(value: FormDataEntryValue): value is MenuSitePermission {
  return typeof value === "string"
    && (MENU_SITE_STAFF_CUSTOMIZABLE_PERMISSIONS as readonly string[]).includes(value);
}

export async function updateStaffMembershipPermissionsAction(formData: FormData) {
  if (!isStaffManagementAvailable()) redirect("/mypage?tab=menus");

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  const permissionEntries = formData.getAll("permissions");
  let resultCode = "permissions-updated";

  if (userError || !user || isDeletedAccountStatus(user.app_metadata)) {
    resultCode = "auth-required";
  } else if (!(await hasRecentStepUp(supabase, "staff"))) {
    resultCode = "step-up-required";
  } else if (!permissionEntries.every(isCustomizablePermission)) {
    resultCode = "invalid-permissions";
  } else {
    try {
      await updateStaffMembershipPermissions({
        actorUserId: user.id,
        membershipId: getFormString(formData, "membershipId"),
        permissions: permissionEntries,
      });
    } catch (error) {
      resultCode = getStaffMembershipActionError(error);
    }
  }

  revalidatePath("/mypage/staff");
  redirect(`/mypage/staff?result=${resultCode}`);
}

export async function updateStaffMembershipRoleAction(formData: FormData) {
  if (!isStaffManagementAvailable()) redirect("/mypage?tab=menus");

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  const role = getFormString(formData, "role");
  let resultCode = "role-updated";

  if (userError || !user || isDeletedAccountStatus(user.app_metadata)) {
    resultCode = "auth-required";
  } else if (!(await hasRecentStepUp(supabase, "staff"))) {
    resultCode = "step-up-required";
  } else if (!isStaffInvitationRole(role)) {
    resultCode = "invalid-role";
  } else {
    try {
      await updateStaffMembershipRole({
        actorUserId: user.id,
        membershipId: getFormString(formData, "membershipId"),
        role,
      });
    } catch (error) {
      resultCode = getStaffMembershipActionError(error);
    }
  }

  revalidatePath("/mypage/staff");
  redirect(`/mypage/staff?result=${resultCode}`);
}

export async function revokeStaffMembershipAction(formData: FormData) {
  if (!isStaffManagementAvailable()) redirect("/mypage?tab=menus");

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  let resultCode = "access-revoked";

  // 접근 회수는 권한을 빼는 일이라 본인 확인 없이 한다 (2026-12-16, user: 본인 확인이 너무 번거롭다).
  if (userError || !user || isDeletedAccountStatus(user.app_metadata)) {
    resultCode = "auth-required";
  } else {
    try {
      await revokeStaffMembership({
        actorUserId: user.id,
        membershipId: getFormString(formData, "membershipId"),
      });
    } catch (error) {
      resultCode = getStaffMembershipActionError(error);
    }
  }

  revalidatePath("/mypage/staff");
  redirect(`/mypage/staff?result=${resultCode}`);
}

export type StaffNicknameActionState = { status: "idle" | "success" | "error"; message: string };

/** 별명 수정 (2026-12-07): one nickname per staff person (or pending invitation) across the owner's menus. */
export async function updateStaffNicknameAction(
  _previousState: StaffNicknameActionState,
  formData: FormData,
): Promise<StaffNicknameActionState> {
  if (!isStaffManagementAvailable()) return { status: "error", message: "현재 직원 관리 기능은 제공하지 않습니다." };
  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user || isDeletedAccountStatus(user.app_metadata)) {
    return { status: "error", message: "로그인 정보를 확인할 수 없습니다. 다시 로그인해 주세요." };
  }
  const userId = getFormString(formData, "userId");
  const inviteBatchId = getFormString(formData, "inviteBatchId");
  try {
    const { displayName } = await updateStaffNickname({
      actorUserId: user.id,
      target: userId ? { kind: "member", userId } : { kind: "invitation", inviteBatchId },
      nickname: getFormString(formData, "displayName"),
    });
    revalidatePath("/mypage/staff");
    revalidatePath("/mypage");
    return { status: "success", message: displayName ? `별명을 '${displayName}'(으)로 저장했어요.` : "별명을 지웠어요." };
  } catch (error) {
    if (error instanceof StaffNicknameInputError || error instanceof StaffNicknameError) return { status: "error", message: error.message };
    return { status: "error", message: "별명을 저장하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
}

export type StaffAddMenuActionState = { status: "idle" | "success" | "error"; message: string };

/** 메뉴판 추가 (2026-12-16, canvas StaffAddMenu): an existing staff person gets more of the owner's menus, no e-mail. */
export async function addStaffMenusAction(
  _previousState: StaffAddMenuActionState,
  formData: FormData,
): Promise<StaffAddMenuActionState> {
  if (!isStaffManagementAvailable()) return { status: "error", message: "현재 직원 관리 기능은 제공하지 않아요." };
  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user || isDeletedAccountStatus(user.app_metadata)) {
    return { status: "error", message: "로그인 정보를 확인할 수 없어요. 다시 로그인해 주세요." };
  }
  if (!(await hasRecentStepUp(supabase, "staff"))) return { status: "error", message: STEP_UP_REQUIRED_MESSAGE };
  try {
    const result = await addStaffMemberToMenus({
      actorUserId: user.id,
      staffUserId: getFormString(formData, "staffUserId"),
      role: getFormString(formData, "role"),
      menuSiteIds: formData.getAll("menuSiteIds").filter((value): value is string => typeof value === "string"),
    });
    revalidatePath("/mypage/staff");
    return { status: "success", message: `메뉴판 ${result.count}곳을 추가했어요. 직원에게 알림으로 알려 줬어요.` };
  } catch (error) {
    return { status: "error", message: error instanceof StaffAddMenuError ? error.message : "메뉴판을 추가하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }
}
