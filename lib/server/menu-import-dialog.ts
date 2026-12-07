import "server-only";

import type { MenuImportChoice, MenuImportState, MenuLinkedChoice } from "@/components/mypage/MenuImportDialog";
import { canImportIntoMenuCatalogTarget } from "@/lib/menu-catalog";
import { getServiceCategory, getServiceCategoryLabel } from "@/lib/service-categories";
import type { createAdminClient } from "@/lib/supabase/admin";

type Client = ReturnType<typeof createAdminClient>;
type SiteRow = { id: string; name: string | null; status: string; template_key: string | null };

const STATUS_LABELS: Record<string, string> = { draft: "비공개", published: "공개중", archived: "보관중" };

/** "베이직 · 공개중" — the one meta line the 메뉴 가져오기 dialog shows under a menu name. */
export function getMenuImportMeta(site: { status: string; template_key: string | null }) {
  const category = getServiceCategory({ templateKey: site.template_key });
  return [category ? getServiceCategoryLabel(category) : null, STATUS_LABELS[site.status] ?? site.status].filter(Boolean).join(" · ");
}

/** "2026.12.03" in Seoul time. */
export function formatMenuLinkDate(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const part = (type: string) => parts.find(item => item.type === type)?.value ?? "";
  return `${part("year")}.${part("month")}.${part("day")}`;
}

function toChoice(site: SiteRow): MenuImportChoice {
  return { id: site.id, name: site.name?.trim() || "이름 없는 메뉴판", meta: getMenuImportMeta(site) };
}

/**
 * Data for the editor's 메뉴 가져오기 dialog (2026-12-07). Owner only: the caller passes the owner's user id and checks
 * ownership first. Sources are the owner's other menus that are not archived and not themselves receiving another
 * menu's data (the server action refuses those too). Returns null when the links cannot be read, so the editor falls
 * back to a disabled button instead of guessing.
 */
export async function loadMenuImportDialogState(supabase: Client, input: {
  menuSiteId: string;
  ownerUserId: string;
  status: string;
  publishHref: string;
}): Promise<{ menu: MenuImportChoice; state: MenuImportState } | null> {
  const [sitesResult, linksResult] = await Promise.all([
    supabase.from("menu_sites").select("id, name, status, template_key").eq("user_id", input.ownerUserId),
    supabase.from("menu_site_content_links")
      .select("source_menu_site_id, target_menu_site_id, created_at")
      .eq("owner_user_id", input.ownerUserId)
      .eq("mode", "linked")
      .eq("status", "active"),
  ]);
  if (sitesResult.error || linksResult.error) return null;

  const sites = new Map((sitesResult.data ?? []).map(site => [site.id, site as SiteRow]));
  const current = sites.get(input.menuSiteId);
  if (!current) return null;
  const menu = toChoice(current);
  const links = linksResult.data ?? [];

  const incoming = links.find(link => link.target_menu_site_id === input.menuSiteId);
  const incomingSource = incoming ? sites.get(incoming.source_menu_site_id) : undefined;
  if (incoming && incomingSource) {
    const source: MenuLinkedChoice = { ...toChoice(incomingSource), since: formatMenuLinkDate(incoming.created_at) };
    return { menu, state: { kind: "linked-target", source } };
  }

  const outgoing = links.flatMap(link => {
    const target = link.source_menu_site_id === input.menuSiteId ? sites.get(link.target_menu_site_id) : undefined;
    return target ? [{ ...toChoice(target), since: formatMenuLinkDate(link.created_at) }] : [];
  });
  if (outgoing.length) return { menu, state: { kind: "linked-source", targets: outgoing } };

  if (!canImportIntoMenuCatalogTarget(input.status)) {
    return { menu, state: { kind: "published", publishHref: input.publishHref } };
  }

  const receiving = new Set(links.map(link => link.target_menu_site_id));
  const candidates = Array.from(sites.values()).filter(site => site.id !== input.menuSiteId && site.status !== "archived" && !receiving.has(site.id));
  const counts = await Promise.all(candidates.map(site => supabase
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("menu_site_id", site.id)
    .then(({ count, error }) => (error ? null : count ?? 0))));
  const sources = candidates.map((site, index) => ({ ...toChoice(site), itemCount: counts[index] }));
  return { menu, state: { kind: "import", sources } };
}
