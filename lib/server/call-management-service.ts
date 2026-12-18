import "server-only";
import { loadMenuSiteStaff, type MenuSiteStaffPerson } from "@/lib/server/menu-site-people";
import { clearFinishedImportantTables } from "@/lib/server/important-table-cleanup";
import { importantMark, type ImportantTableMark } from "@/lib/important-table";
import { hasPaidTableOperationsAccess } from "@/lib/server/table-operations-eligibility-service";

import {
  assertStaffCallTransition,
  CallManagementInputError,
  getNextStaffCallStatus,
  normalizeCallId,
  type StaffCallStaffStatus,
} from "@/lib/call-management";
import { isCallRuntimeEnabledForSite } from "@/lib/call-runtime";
import type { StaffCallItem } from "@/lib/call-items";
import { getDiningTemplateFeatures, getDiningTemplateTier } from "@/lib/dining-product-tiers";
import { listStaffCallItems } from "@/lib/server/call-item-service";
import {
  requireMenuSitePermission,
  requireMenuSiteWriteAccess,
} from "@/lib/server/menu-site-access-service";
import { createAdminClient } from "@/lib/supabase/admin";

type CallRow = {
  id: string;
  call_number: number;
  menu_table_id: string;
  call_type: string;
  request_key: string;
  request_label: string;
  status: string;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  completed_by: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
};

export type CallDashboardCall = {
  id: string;
  tableId: string;
  callNumber: number;
  tableLabel: string;
  /** 중요 테이블 (renewal C): ★ + memo of the table. */
  important?: ImportantTableMark | null;
  callType: "staff";
  requestKey: string;
  requestLabel: string;
  status: string;
  nextStatus: StaffCallStaffStatus | null;
  acknowledgedBy: string | null;
  acknowledgedByLabel: string | null;
  acknowledgedAt: string | null;
  completedBy: string | null;
  completedByLabel: string | null;
  /** 사장 accounts get the orange avatar (호출 화면 처리자 동그라미). */
  acknowledgedByOwner?: boolean;
  completedByOwner?: boolean;
  completedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CallDashboardPageData = {
  menuSite: { id: string; name: string };
  callService: "basic" | "dining";
  calls: CallDashboardCall[];
  callItems: StaffCallItem[];
};

type DatabaseError = { code?: string; message?: string };

export class CallManagementError extends Error {
  constructor(
    public readonly code:
      | "INVALID_INPUT"
      | "DASHBOARD_UNAVAILABLE"
      | "CALL_NOT_FOUND"
      | "CALL_CONFLICT"
      | "CALL_READ_FAILED"
      | "CALL_UPDATE_FAILED",
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "CallManagementError";
  }
}

function normalizedId(value: unknown) {
  try {
    return normalizeCallId(value);
  } catch (error) {
    if (error instanceof CallManagementInputError) {
      throw new CallManagementError("INVALID_INPUT", error.message, 400);
    }
    throw error;
  }
}

async function assertDashboardEnabled(menuSiteId: string) {
  if (!isCallRuntimeEnabledForSite(menuSiteId) || !await hasPaidTableOperationsAccess(menuSiteId, "calls")) {
    throw new CallManagementError(
      "DASHBOARD_UNAVAILABLE",
      "호출관리는 상품 및 운영 활성화 전까지 안전하게 잠겨 두었어요.",
      403,
    );
  }
}

function failRead(error: DatabaseError | null): never {
  console.warn("[call-dashboard] read failed", { code: error?.code ?? "unknown", message: error?.message ?? "unknown" });
  throw new CallManagementError("CALL_READ_FAILED", "호출 정보를 불러오지 못했어요.", 500);
}

function failUpdate(error: DatabaseError | null): never {
  console.warn("[call-dashboard] update failed", { code: error?.code ?? "unknown", message: error?.message ?? "unknown" });
  throw new CallManagementError("CALL_UPDATE_FAILED", "호출 상태를 변경하지 못했어요.", 500);
}

export async function listCallDashboard(menuSiteIdValue: unknown): Promise<CallDashboardPageData> {
  const menuSiteId = normalizedId(menuSiteIdValue);
  await requireMenuSitePermission(menuSiteId, "call.manage");
  await assertDashboardEnabled(menuSiteId);
  const supabase = createAdminClient();

  await clearFinishedImportantTables(menuSiteId);
  const [siteResult, callsResult, tablesResult, callItems, acceptedInvitationsResult] = await Promise.all([
    supabase.from("menu_sites").select("id, name, template_key, user_id").eq("id", menuSiteId).maybeSingle(),
    supabase
      .from("menu_customer_calls")
      .select("*")
      .eq("menu_site_id", menuSiteId)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("menu_tables").select("*").eq("menu_site_id", menuSiteId).neq("point_kind", "counter"),
    listStaffCallItems({ menuSiteId, includeInactive: true }),
    supabase
      .from("menu_site_invitations")
      .select("accepted_by, email_normalized")
      .eq("menu_site_id", menuSiteId)
      .eq("status", "accepted")
      .not("accepted_by", "is", null)
      .order("accepted_at", { ascending: false }),
  ]);
  if (siteResult.error || !siteResult.data) {
    if (!siteResult.data && !siteResult.error) {
      throw new CallManagementError("CALL_NOT_FOUND", "메뉴판을 찾을 수 없어요.", 404);
    }
    failRead(siteResult.error);
  }
  if (!getDiningTemplateFeatures(siteResult.data.template_key).smartCall) {
    throw new CallManagementError("DASHBOARD_UNAVAILABLE", "이 메뉴판 유형에서는 직원 호출을 사용할 수 없어요.", 403);
  }
  if (callsResult.error) failRead(callsResult.error);
  if (tablesResult.error) failRead(tablesResult.error);
  if (acceptedInvitationsResult.error) failRead(acceptedInvitationsResult.error);

  const tableLabelById = new Map((tablesResult.data ?? []).map((table) => [table.id, table.point_kind === "kiosk" && !table.label.startsWith("키오스크") ? `키오스크 · ${table.label}` : table.label]));
  const importantById = new Map((tablesResult.data ?? []).map((table) => [table.id, importantMark(table)]));
  const actorLabelById = new Map<string, string>();
  const ownerUserId = siteResult.data.user_id;
  actorLabelById.set(ownerUserId, "사장");
  // 직원 별명 (2026-12-07): the owner's name for a person wins; the accepted e-mail stays the fallback.
  const staff = await loadMenuSiteStaff(supabase, [menuSiteId]).catch(() => new Map<string, MenuSiteStaffPerson[]>());
  for (const person of staff.get(menuSiteId) ?? []) {
    if (person.name && !actorLabelById.has(person.userId)) actorLabelById.set(person.userId, person.name);
  }
  for (const invitation of acceptedInvitationsResult.data ?? []) {
    if (invitation.accepted_by && !actorLabelById.has(invitation.accepted_by)) {
      actorLabelById.set(invitation.accepted_by, invitation.email_normalized);
    }
  }
  const getActorLabel = (actorUserId: string | null) => actorUserId
    ? actorLabelById.get(actorUserId) ?? "직원"
    : null;
  const calls = (callsResult.data ?? []) as unknown as CallRow[];
  return {
    menuSite: siteResult.data,
    callService: getDiningTemplateTier(siteResult.data.template_key) === "multi" ? "dining" : "basic",
    calls: calls.map((call) => ({
      id: call.id,
      callNumber: call.call_number,
      tableId: call.menu_table_id,
      tableLabel: tableLabelById.get(call.menu_table_id) ?? "알 수 없는 테이블",
      important: importantById.get(call.menu_table_id) ?? null,
      callType: "staff",
      requestKey: call.request_key ?? "staff",
      requestLabel: call.request_label ?? "직원 호출",
      status: call.status,
      nextStatus: getNextStaffCallStatus(call.status),
      acknowledgedBy: call.acknowledged_by,
      acknowledgedByLabel: getActorLabel(call.acknowledged_by),
      acknowledgedByOwner: call.acknowledged_by === ownerUserId,
      acknowledgedAt: call.acknowledged_at,
      completedBy: call.completed_by,
      completedByLabel: getActorLabel(call.completed_by),
      completedByOwner: call.completed_by === ownerUserId,
      completedAt: call.completed_at,
      cancelledAt: call.cancelled_at,
      createdAt: call.created_at,
      updatedAt: call.updated_at,
    })),
    callItems,
  };
}

export async function transitionStaffCall({
  menuSiteId: menuSiteIdValue,
  callId: callIdValue,
  nextStatus,
}: {
  menuSiteId: unknown;
  callId: unknown;
  nextStatus: unknown;
}) {
  const menuSiteId = normalizedId(menuSiteIdValue);
  const callId = normalizedId(callIdValue);
  if (nextStatus !== "acknowledged" && nextStatus !== "completed") {
    throw new CallManagementError("INVALID_INPUT", "올바른 다음 호출 상태가 필요해요.", 400);
  }
  const surface = nextStatus === "acknowledged" ? "call_acknowledgement" : "call_completion";
  const { context, supabase } = await requireMenuSiteWriteAccess(menuSiteId, "call.manage", surface);
  await assertDashboardEnabled(menuSiteId);
  const menuSiteResult = await supabase
    .from("menu_sites")
    .select("template_key")
    .eq("id", menuSiteId)
    .maybeSingle();
  if (menuSiteResult.error || !menuSiteResult.data || !getDiningTemplateFeatures(menuSiteResult.data.template_key).smartCall) {
    throw new CallManagementError("DASHBOARD_UNAVAILABLE", "이 메뉴판 유형에서는 직원 호출을 사용할 수 없어요.", 403);
  }
  const currentResult = await supabase
    .from("menu_customer_calls")
    .select("id, status")
    .eq("menu_site_id", menuSiteId)
    .eq("id", callId)
    .maybeSingle();
  if (currentResult.error) failUpdate(currentResult.error);
  const current = currentResult.data as unknown as { id: string; status: string } | null;
  if (!current) throw new CallManagementError("CALL_NOT_FOUND", "호출을 찾을 수 없어요.", 404);

  let normalizedNext: StaffCallStaffStatus;
  try {
    normalizedNext = assertStaffCallTransition(current.status, nextStatus);
  } catch (error) {
    if (error instanceof CallManagementInputError) {
      throw new CallManagementError("CALL_CONFLICT", error.message, 409);
    }
    throw error;
  }

  const now = new Date().toISOString();
  const update = normalizedNext === "acknowledged"
    ? { status: normalizedNext, acknowledged_by: context.actorUserId, acknowledged_at: now }
    : current.status === "pending"
      // Finished straight from 기다리는 중: the same person and moment count as the check, as the table's status rule needs.
      ? { status: normalizedNext, acknowledged_by: context.actorUserId, acknowledged_at: now, completed_by: context.actorUserId, completed_at: now }
      : { status: normalizedNext, completed_by: context.actorUserId, completed_at: now };

  const updateResult = await supabase
    .from("menu_customer_calls")
    .update(update)
    .eq("menu_site_id", menuSiteId)
    .eq("id", callId)
    .eq("status", current.status)
    .select("id, status")
    .maybeSingle();
  if (updateResult.error) failUpdate(updateResult.error);
  if (!updateResult.data) {
    throw new CallManagementError("CALL_CONFLICT", "다른 사용자가 호출을 먼저 변경했어요. 새로고침 후 확인해 주세요.", 409);
  }
  return updateResult.data;
}
