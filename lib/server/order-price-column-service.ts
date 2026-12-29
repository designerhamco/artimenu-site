import "server-only";

import { findUnpickedPriceColumnItemIds } from "@/lib/order-price-column-options";
import type { PostpayOrderInput } from "@/lib/postpay-order-payload";
import type { createAdminClient } from "@/lib/supabase/admin";

/**
 * 가격 옵션 컬럼(HOT / ICE)에 가격이 있는 메뉴를 고르지 않은 채 보낸 주문인지 확인한다 (2026-12-29).
 * 데이터베이스는 예전 화면의 주문도 받아 주므로, 새 주문은 여기서 막는다. 읽지 못하면 주문을 받지 않는다.
 */
export async function hasUnpickedPriceColumn(supabase: ReturnType<typeof createAdminClient>, input: Pick<PostpayOrderInput, "menuSiteId" | "lines">) {
  const itemIds = [...new Set(input.lines.flatMap(line => line.menuItemId ?? []))];
  if (itemIds.length === 0) return false;
  const [items, values] = await Promise.all([
    supabase.from("menu_items").select("id, category_id").eq("menu_site_id", input.menuSiteId).in("id", itemIds),
    supabase.from("menu_item_price_column_values").select("id, menu_item_id, price_column_id")
      .in("menu_item_id", itemIds).eq("visible", true).not("price", "is", null),
  ]);
  if (items.error || values.error) return true;
  const columnIds = [...new Set((values.data ?? []).map(value => value.price_column_id))];
  if (columnIds.length === 0) return false;
  const columns = await supabase.from("menu_category_price_columns").select("id, category_id")
    .eq("menu_site_id", input.menuSiteId).eq("visible", true).in("id", columnIds);
  if (columns.error) return true;
  return findUnpickedPriceColumnItemIds(input.lines, items.data ?? [], values.data ?? [], columns.data ?? []).length > 0;
}
