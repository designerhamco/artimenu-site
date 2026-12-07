import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

/** 편집 저장 뒤 부른다: 다음에 내 메뉴판을 열면 이 메뉴판을 다시 찍는다. 실패해도 저장에는 영향이 없다. */
export async function markMenuThumbnailStale(menuSiteId: string) {
  try {
    const { error } = await createAdminClient().from("menu_sites")
      .update({ content_changed_at: new Date().toISOString() }).eq("id", menuSiteId);
    if (error) console.warn("[menu-thumbnail] could not mark stale", error.message);
  } catch (error) {
    console.warn("[menu-thumbnail] could not mark stale", error);
  }
}
