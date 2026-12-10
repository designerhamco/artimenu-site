import "server-only";
import { readMenuOrderSettings } from "@/lib/menu-order-settings";
import { accessAllowsTierFeature } from "@/lib/service-tiers";

import { isCallRuntimeEnabledForSite } from "@/lib/call-runtime";
import { normalizeCallId } from "@/lib/call-management";
import { getDiningTemplateFeatures } from "@/lib/dining-product-tiers";
import { getMenuSiteAccessStateForMenuSite } from "@/lib/server/menu-site-access-service";
import type { ResolvedTableVisitSession } from "@/lib/server/table-visit-session-service";
import { createAdminClient } from "@/lib/supabase/admin";

export type SubmittedStaffCall = {
  callId: string;
  callNumber: number;
  status: "pending" | "acknowledged";
  duplicate: boolean;
  requestKey: string;
  requestLabel: string;
};

type SubmitRpcRow = {
  call_id: string;
  call_number: number;
  call_status: "pending" | "acknowledged";
  is_duplicate: boolean;
  request_key: string;
  request_label: string;
};

type CancelRpcRow = {
  call_id: string;
  call_status: "cancelled";
};

export class StaffCallSubmissionError extends Error {
  constructor(
    message = "직원 호출을 전송하지 못했습니다. 테이블 상태를 확인해 주세요.",
    public readonly code: "UNAVAILABLE" | "COOLDOWN" | "RATE_LIMIT" | "NOT_CANCELLABLE" = "UNAVAILABLE",
  ) {
    super(message);
    this.name = "StaffCallSubmissionError";
  }
}

function mapRpcError(error: { message?: string } | null): never {
  const message = error?.message ?? "";
  if (message.includes("CALL_COOLDOWN")) {
    throw new StaffCallSubmissionError("호출 완료 또는 취소 후 2분 뒤 다시 요청할 수 있습니다.", "COOLDOWN");
  }
  if (message.includes("CALL_RATE_LIMIT")) {
    throw new StaffCallSubmissionError("호출 횟수가 많습니다. 잠시 후 직원에게 직접 말씀해 주세요.", "RATE_LIMIT");
  }
  if (message.includes("CALL_NOT_CANCELLABLE")) {
    throw new StaffCallSubmissionError("이미 확인된 호출은 손님이 취소할 수 없습니다.", "NOT_CANCELLABLE");
  }
  if (message.includes("CALL_ITEM_UNAVAILABLE")) {
    throw new StaffCallSubmissionError("현재 사용할 수 없는 호출 항목입니다. 화면을 새로고침해 주세요.");
  }
  throw new StaffCallSubmissionError();
}

function assertRuntimeAndSession(menuSiteId: string, tableSession: ResolvedTableVisitSession) {
  if (menuSiteId !== tableSession.menuSiteId || !isCallRuntimeEnabledForSite(menuSiteId)) {
    throw new StaffCallSubmissionError();
  }
}

async function assertPublicBusinessAccess(menuSiteId: string) {
  const accessState = await getMenuSiteAccessStateForMenuSite({ menuSiteId });
  if (!accessState?.canViewPublic || !accessAllowsTierFeature(accessState, "calls")) {
    throw new StaffCallSubmissionError();
  }

  const supabase = createAdminClient();
  const { data: menuSite, error } = await supabase
    .from("menu_sites")
    .select("template_key,settings")
    .eq("id", menuSiteId)
    .maybeSingle();
  if (error || !menuSite || !getDiningTemplateFeatures(menuSite.template_key).smartCall || !readMenuOrderSettings(menuSite.settings).callEnabled) {
    throw new StaffCallSubmissionError();
  }
}

export async function submitStaffCall({
  menuSiteId,
  callItemKey,
  tableSession,
}: {
  menuSiteId: string;
  callItemKey: unknown;
  tableSession: ResolvedTableVisitSession;
}): Promise<SubmittedStaffCall> {
  assertRuntimeAndSession(menuSiteId, tableSession);
  await assertPublicBusinessAccess(menuSiteId);
  if (tableSession.callAllowed === false) throw new StaffCallSubmissionError("이 사용 방식에서는 호출을 이용할 수 없습니다.");
  if (typeof callItemKey !== "string" || !/^[a-z0-9_]{1,64}$/.test(callItemKey)) {
    throw new StaffCallSubmissionError("호출 항목을 다시 선택해 주세요.");
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc("submit_staff_call", {
    p_menu_site_id: menuSiteId,
    p_table_visit_session_id: tableSession.id,
    p_call_item_key: callItemKey,
  });
  if (error) mapRpcError(error);

  const row = (Array.isArray(data) ? data[0] : null) as Partial<SubmitRpcRow> | null;
  if (
    !row
    || typeof row.call_id !== "string"
    || typeof row.call_number !== "number"
    || (row.call_status !== "pending" && row.call_status !== "acknowledged")
    || typeof row.is_duplicate !== "boolean"
    || typeof row.request_key !== "string"
    || typeof row.request_label !== "string"
  ) {
    throw new StaffCallSubmissionError();
  }

  return {
    callId: row.call_id,
    callNumber: row.call_number,
    status: row.call_status,
    duplicate: row.is_duplicate,
    requestKey: row.request_key,
    requestLabel: row.request_label,
  };
}

export async function cancelPendingStaffCall({
  menuSiteId,
  callId: callIdValue,
  tableSession,
}: {
  menuSiteId: string;
  callId: unknown;
  tableSession: ResolvedTableVisitSession;
}) {
  assertRuntimeAndSession(menuSiteId, tableSession);
  await assertPublicBusinessAccess(menuSiteId);
  const callId = normalizeCallId(callIdValue);

  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc("cancel_pending_staff_call", {
    p_menu_site_id: menuSiteId,
    p_table_visit_session_id: tableSession.id,
    p_call_id: callId,
  });
  if (error) mapRpcError(error);

  const row = (Array.isArray(data) ? data[0] : null) as Partial<CancelRpcRow> | null;
  if (!row || row.call_id !== callId || row.call_status !== "cancelled") {
    throw new StaffCallSubmissionError();
  }
  return { callId: row.call_id, status: row.call_status };
}

/** Read one call only within the already verified table visit. Never expose staff identities. */
export async function readCustomerStaffCall({
  menuSiteId, callId: callIdValue, tableSession,
}: {menuSiteId: string; callId: unknown; tableSession: ResolvedTableVisitSession}) {
  assertRuntimeAndSession(menuSiteId, tableSession);
  await assertPublicBusinessAccess(menuSiteId);
  const callId = normalizeCallId(callIdValue);
  const {data, error} = await createAdminClient().from("menu_customer_calls")
    .select("id,status")
    .eq("id", callId)
    .eq("menu_site_id", menuSiteId)
    .eq("menu_table_id", tableSession.menuTableId)
    .eq("table_visit_session_id", tableSession.id)
    .maybeSingle();
  if (error) throw new StaffCallSubmissionError("호출 상태를 불러오지 못했습니다.");
  return data ? {callId: data.id, status: data.status} : null;
}
