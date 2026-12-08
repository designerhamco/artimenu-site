import "server-only";

import { normalizeImportantMemo } from "@/lib/important-table";
import { openOrdersOn } from "@/lib/server/important-table-cleanup";
import { requireMenuSiteWriteAccess } from "@/lib/server/menu-site-access-service";
import { assertDashboardEnabled, OrderManagementError } from "@/lib/server/order-management-service";
import { createAdminClient } from "@/lib/supabase/admin";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Turns 중요 테이블 on (with an optional memo) or off. Only a point that has a current order can be marked,
 * because the mark clears itself once that point has no current order left.
 */
export async function setImportantTable(input: { menuSiteId: unknown; tableId: unknown; important: boolean; memo: unknown }) {
  const menuSiteId = typeof input.menuSiteId === "string" ? input.menuSiteId.trim() : "";
  const tableId = typeof input.tableId === "string" ? input.tableId.trim() : "";
  if (!uuid.test(menuSiteId) || !uuid.test(tableId)) throw new OrderManagementError("INVALID_INPUT", "테이블을 다시 선택해 주세요.", 400);
  const memo = normalizeImportantMemo(input.memo);
  if ("error" in memo) throw new OrderManagementError("INVALID_INPUT", memo.error, 400);
  const { context } = await requireMenuSiteWriteAccess(menuSiteId, "order.manage", "order_status_management");
  await assertDashboardEnabled(menuSiteId);
  const db = createAdminClient();
  const point = await db.from("menu_tables").select("id, important_at").eq("menu_site_id", menuSiteId).eq("id", tableId).in("status", ["active", "disabled"]).maybeSingle();
  if (point.error) throw new OrderManagementError("ORDER_CONFLICT", "테이블을 불러오지 못했어요. 새로고침 후 다시 시도해 주세요.", 409);
  if (!point.data) throw new OrderManagementError("ORDER_NOT_FOUND", "테이블을 찾을 수 없어요.", 404);
  if (input.important && !(await openOrdersOn(db, menuSiteId, [tableId]).catch(() => { throw new OrderManagementError("ORDER_CONFLICT", "주문을 확인하지 못했어요. 다시 시도해 주세요.", 409); })).length)
    throw new OrderManagementError("INVALID_INPUT", "처리할 주문이 있는 테이블만 중요 표시를 할 수 있어요.", 400);
  const patch = input.important
    ? { important_at: point.data.important_at ?? new Date().toISOString(), important_memo: memo.memo, updated_by: context.actorUserId }
    : { important_at: null, important_memo: null, updated_by: context.actorUserId };
  const result = await db.from("menu_tables").update(patch).eq("menu_site_id", menuSiteId).eq("id", tableId);
  if (result.error) throw new OrderManagementError("ORDER_CONFLICT", "중요 표시를 저장하지 못했어요. 다시 시도해 주세요.", 409);
}
