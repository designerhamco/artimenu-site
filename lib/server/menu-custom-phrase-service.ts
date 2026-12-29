import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { getDiningTemplateFeatures } from "@/lib/dining-product-tiers";
import { buildCustomPhrases, type CustomPhrase } from "@/lib/menu-custom-phrases";
import { copyCustomTranslations } from "@/lib/menu-custom-translations";
import { listStaffCallItems } from "@/lib/server/call-item-service";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database, Json } from "@/lib/supabase/types";

/** The owner-made names of one menu, read through the caller's own access. */
export async function loadCustomPhrases(supabase: SupabaseClient<Database>, menuSiteId: string, templateKey: string | null | undefined): Promise<CustomPhrase[]> {
  const features = getDiningTemplateFeatures(templateKey);
  const [categories, items, priceColumns, callItems] = await Promise.all([
    supabase.from("menu_categories").select("id, name, course_price, course_order_groups")
      .eq("menu_site_id", menuSiteId).eq("visible", true).order("sort_order"),
    features.order
      ? supabase.from("menu_items").select("order_customization").eq("menu_site_id", menuSiteId).eq("visible", true).order("sort_order")
      : Promise.resolve({ data: [], error: null }),
    supabase.from("menu_category_price_columns").select("category_id, label")
      .eq("menu_site_id", menuSiteId).eq("visible", true).order("sort_order"),
    // Call items are an extra: a failed read must not close the whole 다국어 tab.
    features.smartCall ? listStaffCallItems({ menuSiteId }).catch(() => []) : Promise.resolve([]),
  ]);
  const error = categories.error ?? items.error ?? priceColumns.error;
  if (error) throw new Error(`옵션 이름을 불러오지 못했어요: ${error.message}`);
  return buildCustomPhrases({
    categories: categories.data ?? [], items: items.data ?? [], priceColumns: priceColumns.data ?? [], callItems,
    includeOptions: features.order, includeCallItems: features.smartCall,
  });
}

/**
 * Copies option and price column translations from one menu to another. The caller has already checked that both
 * belong to the same owner (menu import), or passes targets read from the owner's active links.
 */
export async function copyMenuCustomTranslations(sourceMenuSiteId: string, targetMenuSiteId: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase.from("menu_sites").select("id, user_id, settings").in("id", [sourceMenuSiteId, targetMenuSiteId]);
  if (error) throw new Error(error.message);
  const source = data.find(site => site.id === sourceMenuSiteId), target = data.find(site => site.id === targetMenuSiteId);
  if (!source || !target || source.user_id !== target.user_id) return;
  const settings = copyCustomTranslations(target.settings, source.settings) as Json;
  const saved = await supabase.from("menu_sites").update({ settings, updated_at: new Date().toISOString() }).eq("id", target.id);
  if (saved.error) throw new Error(saved.error.message);
}

/** 원본과 함께 바뀌기: the menus linked to this one follow its option names too. */
export async function syncLinkedCustomTranslations(sourceMenuSiteId: string) {
  const { data, error } = await createAdminClient().from("menu_site_content_links").select("target_menu_site_id")
    .eq("source_menu_site_id", sourceMenuSiteId).eq("mode", "linked").eq("status", "active");
  if (error) throw new Error(error.message);
  for (const link of data) await copyMenuCustomTranslations(sourceMenuSiteId, link.target_menu_site_id);
}
