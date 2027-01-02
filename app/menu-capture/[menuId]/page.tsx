import { isDisplayMenuTemplate } from "@/lib/display-template-keys";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import MenuPageRenderer from "@/components/menu/MenuPageRenderer";
import { isAubeTableTemplate } from "@/lib/aube-table";
import { getMenuPageDataForThumbnailCapture } from "@/lib/menu-page-data";
import { getActualMenuPreviewDevice } from "@/lib/menu-preview-devices";
import { verifyMenuThumbnailToken } from "@/lib/server/menu-thumbnail-token";
import { buildSavedMenuPreview } from "@/lib/saved-menu-preview";
import { sortMenuPages } from "@/types/menu";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

type PageProps = {
  params: Promise<{ menuId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function value(raw: string | string[] | undefined) {
  return Array.isArray(raw) ? raw[0] : raw;
}

/**
 * 내 메뉴판 썸네일 촬영 화면 (2026-12-07). 서버의 헤드리스 크롬만 서명된 통행증으로 연다.
 * 저장된 메뉴판을 손님 화면 그대로 그리되 광고 팝업과 주문·호출 도구는 뺀다.
 */
export default async function MenuCapturePage({ params, searchParams }: PageProps) {
  const { menuId } = await params;
  const query = await searchParams;
  if (!verifyMenuThumbnailToken(menuId, value(query.token))) notFound();

  const saved = await getMenuPageDataForThumbnailCapture(menuId);
  if (!saved) notFound();
  const { data } = buildSavedMenuPreview(saved);
  const settings = (data.menuSite.settings ?? {}) as Record<string, unknown>;
  data.menuSite = { ...data.menuSite, settings: { ...settings, advertisementPopup: { enabled: false, images: [] } } as typeof data.menuSite.settings };

  const pageIndex = Number.parseInt(value(query.page) ?? "", 10);
  const templateKey = data.menuSite.template_key;
  let initialPreviewPageId: string | null = null;
  if (isDisplayMenuTemplate(templateKey) && Number.isInteger(pageIndex) && pageIndex >= 0) {
    const pages = sortMenuPages(data.pages.filter(page => page.visible));
    initialPreviewPageId = pages.length ? pages[pageIndex % pages.length].id : null;
  }
  // Dining opens on its cover (no page id), which is the most recognisable screen.
  if (isAubeTableTemplate(templateKey)) initialPreviewPageId = null;

  return <MenuPageRenderer mode="preview" previewDevice={getActualMenuPreviewDevice(value(query.device))} initialPreviewPageId={initialPreviewPageId} {...data} />;
}
