import { isDisplayMenuTemplate } from "@/lib/display-template-keys";
import { isAlbumMenuDesign } from "@/lib/menu-design-policy";
import { updateDesignSettingsAction } from "@/app/mypage/menus/actions";
import { applyPreviewDesign, previewDesignDefaults, readPreviewDesign, serializePreviewDesign } from "@/lib/menu-preview-design";
import { applyBasicEditorPreviewDesign } from "@/lib/basic-editor-preview-design";
import { buildMenuDesignReset } from "@/lib/menu-design-mutation";
import { isTemplateSupportedForService } from "@/lib/template-types";
import { isAubeTableTemplate, sortAubeTablePages } from "@/lib/aube-table";
import { resolveMenuPatternBands } from "@/lib/menu-pattern-bands";
import { ArrowLeft } from "@/app/components/ui/site-arrow";
import { buildSavedMenuPreview } from "@/lib/saved-menu-preview";
import { buildInteractivePreviewConfig } from "@/lib/preview-order-config";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import DisplayActualView from "@/components/menu/DisplayActualView";
import DisplaySavedPreview from "@/components/menu/DisplaySavedPreview";
import MenuPreviewDeviceFrame from "@/components/menu/MenuPreviewDeviceFrame";
import PreviewFullscreenControl from "@/components/menu/PreviewFullscreenControl";
import MobilePreviewEntryNotice from "@/components/menu/MobilePreviewEntryNotice";
import MenuPageRenderer from "@/components/menu/MenuPageRenderer";
import { normalizeLocale } from "@/lib/locales";
import { getAuthorizedPreviewMenuPageData, getAuthorizedPreviewOrderCustomization, type MenuPageData } from "@/lib/menu-page-data";
import {
  buildMenuPreviewUrl,
  normalizeMenuPreviewDevice,
  getActualMenuPreviewDevice,
  normalizeMenuPreviewOrientation,
  shouldUseMenuPreviewDeviceFrame,
  type MenuPreviewQuery,
  type TemplatePreviewQuery,
} from "@/lib/menu-preview-devices";
import { hasMenuSitePermission, MenuSiteAccessError, type MenuSiteMemberRole } from "@/lib/menu-site-permissions";
import { type MenuSiteAccessState } from "@/lib/server/menu-site-access-service";
import { sortMenuPages } from "@/types/menu";
import { normalizeMenuPageDisplaySettings } from "@/lib/display-page-settings";
import { Badge } from "@/app/components/ui/badge";

type PageProps = {
  params: Promise<{ menuId: string }>;
  searchParams?: Promise<TemplatePreviewQuery>;
};

export const metadata: Metadata = {
  title: "메뉴판 미리보기 | ArtiMenu",
  robots: {
    index: false,
    follow: false,
  },
};

function getSearchParamValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function getPreviewPageIndex(value: string | string[] | undefined) {
  const pageValue = getSearchParamValue(value);
  if (!pageValue) return null;

  const pageIndex = Number.parseInt(pageValue, 10);
  return Number.isFinite(pageIndex) && pageIndex >= 1 ? pageIndex - 1 : null;
}

const STAFF_ROLE_LABELS: Record<MenuSiteMemberRole, string> = {
  manager: "매니저",
  editor: "메뉴 편집자",
  order_staff: "홀 직원",
  kitchen_staff: "주방 직원",
  viewer: "조회 전용",
};

function getDisplayPreviewInitialPageId(data: MenuPageData, requestedPageIndex: number | null) {
  if (requestedPageIndex === null) return null;
  // Dining design editor (2026-12-03): the frame reopens on the page the owner was looking at; no page means the cover.
  if (isAubeTableTemplate(data.menuSite.template_key)) return sortAubeTablePages(data.pages.filter((page) => page.visible !== false))[requestedPageIndex]?.id ?? null;
  if (!isDisplayMenuTemplate(data.menuSite.template_key)) return null;

  return sortMenuPages(data.pages.filter((page) => page.visible))[requestedPageIndex]?.id ?? null;
}

function StaffPreviewReadOnlyBanner({ role }: { role: MenuSiteMemberRole }) {
  return (
    <div className="fixed left-0 right-0 top-0 z-[1000] px-3 py-3">
      <div className="site-notice site-notice-info mx-auto max-w-3xl px-4 py-3 text-center backdrop-blur">
        {STAFF_ROLE_LABELS[role]} 권한으로 보는 읽기 전용 미리보기예요. 배정된 메뉴판의 공개 화면만 확인할 수 있어요.
      </div>
    </div>
  );
}

function LockedMenuPreview({ menuId, accessState }: { menuId: string; accessState: MenuSiteAccessState | null }) {
  const message = accessState?.message ?? "보관 기간이 종료되어 미리보기를 사용할 수 없어요. 복구 가능 기간이 종료됐어요.";

  return (
    <main className="site-management-scope site-gutter site-page-spacing-compact min-h-screen bg-white text-zinc-950">
      <section className="mx-auto flex min-h-[70vh] w-full max-w-2xl flex-col justify-center">
        <Link href="/mypage?tab=payments&billingTab=history" className="mb-5 inline-block text-copy font-medium text-zinc-400 hover:text-zinc-950">
          <ArrowLeft size={16} className="inline-block align-text-bottom" aria-hidden="true" /> 구독/결제 내역으로
        </Link>
        <div className="site-card p-6 sm:p-8">
          <Badge>미리보기 제한</Badge>
          <h1 className="type-subsection-title mt-6 text-zinc-950">이 메뉴판은 현재 미리보기할 수 없어요.</h1>
          <p className="mt-4 break-keep text-copy font-medium leading-relaxed text-zinc-600">{message}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            {accessState?.canConvertToBusiness ? (
              <Link href={`/mypage/menus/${menuId}/convert`} className="am-btn">
                구독을 시작하고 복구
              </Link>
            ) : null}
            <Link href="/mypage?tab=payments&billingTab=history" className="am-btn">
              구독/결제 상태 확인
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

function OwnerPreviewReadOnlyBanner({ accessState }: { accessState: MenuSiteAccessState }) {
  const shouldShowExpiredPreviewBanner =
    accessState.lifecycleState === "expired_holding" ||
    accessState.lifecycleState === "payment_issue" ||
    accessState.lifecycleState === "pending_delete";

  if (!shouldShowExpiredPreviewBanner) return null;

  return (
    <div className="fixed left-0 right-0 top-0 z-[1000] px-3 py-3">
      <div className="site-notice site-notice-warning mx-auto max-w-3xl px-4 py-3 text-center backdrop-blur">
        보관 중 미리보기예요. 현재 메뉴판은 손님에게 공개되지 않으며, 편집과 QR 다운로드가 제한돼요. 보관 기간 안에 재구독하면 기존 공개 링크와 QR을 다시 사용할 수 있어요.
      </div>
    </div>
  );
}

export default async function MenuPreviewPage({ params, searchParams }: PageProps) {
  const { menuId } = await params;
  const query = searchParams ? await searchParams : {};
  const debugCafeA = process.env.NODE_ENV !== "production" && getSearchParamValue(query.debugCafeA) === "1";
  const locale = normalizeLocale(getSearchParamValue(query.lang));
  const requestedPageIndex = getPreviewPageIndex(query.page);
  const isDesignEditor = getSearchParamValue(query.editDesign) === "1";
  const isActualView = getSearchParamValue(query.view) === "actual";
  const isEmbedded = isActualView && getSearchParamValue(query.embedded) === "1";
  const isDetachedView = isActualView && getSearchParamValue(query.detached) === "1";
  const requestedDevice = getSearchParamValue(query.device);
  const orientation = normalizeMenuPreviewOrientation(getSearchParamValue(query.orientation));
  const previewQuery = Object.fromEntries(Object.entries(query).map(([key, value]) => [key, getSearchParamValue(value)])) as MenuPreviewQuery;

  let preview: Awaited<ReturnType<typeof getAuthorizedPreviewMenuPageData>>;
  try {
    preview = await getAuthorizedPreviewMenuPageData(menuId, { locale });
  } catch (error) {
    if (error instanceof MenuSiteAccessError) {
      if (error.code === "AUTH_REQUIRED") {
        const previewPath = buildMenuPreviewUrl(menuId, {}, { designEditor: isDesignEditor });
        redirect(`/sign-in?next=${encodeURIComponent(previewPath)}`);
      }
      redirect("/mypage?error=menu-preview-not-allowed");
    }

    throw error;
  }

  const { accessContext, accessState, data: savedData } = preview;
  if (accessContext.isOwner && !accessState?.canOwnerPreview) {
    return <LockedMenuPreview menuId={menuId} accessState={accessState} />;
  }

  if (!savedData || !accessState) {
    redirect("/mypage?error=menu-preview-not-allowed");
  }

  const { data, design, features } = buildSavedMenuPreview(savedData);
  const editHref = `/mypage/menus/${menuId}/edit?tab=design`;
  const templateKey = data.menuSite.template_key;
  const isDisplayDesignEditor = isDesignEditor && isDisplayMenuTemplate(templateKey);
  // Dining 디자인 편집 (2026-12-03): the same window as Basic; Dining options plus 커버 배경색 진하기.
  const isDiningDesignEditor = isDesignEditor && isAubeTableTemplate(templateKey);
  if (isDesignEditor && (!templateKey || !(isTemplateSupportedForService(templateKey, "basic") || isDisplayDesignEditor || isDiningDesignEditor)
      || !accessState.canEdit || !accessState.canUseWriteActions || !hasMenuSitePermission(accessContext, "menu.edit"))) {
    redirect(editHref);
  }
  const designReset = isDesignEditor && getSearchParamValue(query.designReset) === "1";
  const designTabHref = designReset ? `${editHref}&designReset=1` : editHref;
  if (designReset && templateKey) {
    const { settings, pageSettings } = buildMenuDesignReset(templateKey, data.menuSite.settings, data.menuSite.page_settings);
    data.menuSite = { ...data.menuSite, settings, page_settings: pageSettings };
  }
  const editorDraft = isDesignEditor ? readPreviewDesign(getSearchParamValue(query.designPreview)) : undefined;
  if (isActualView && templateKey && editorDraft && Object.keys(editorDraft).length) {
    const pageSettings = applyBasicEditorPreviewDesign(
      data.menuSite.page_settings, data.menuSite.settings, templateKey, editorDraft, isAlbumMenuDesign(data.menuSite.template_key, design?.id),
    );
    data.menuSite.page_settings = pageSettings as typeof data.menuSite.page_settings;
  }
  // Display normally previews full-screen; its design editor uses the frame workspace with the options panel.
  const usesDevicePreviewFrame = shouldUseMenuPreviewDeviceFrame(data.menuSite.template_key) || isDisplayDesignEditor;
  const device = isDisplayDesignEditor ? "pc" : normalizeMenuPreviewDevice(requestedDevice, usesDevicePreviewFrame ? "tablet" : "pc");

  const displayPages = isDisplayMenuTemplate(templateKey)
    ? sortMenuPages(data.pages.filter((page) => page.visible)).map((page) => ({ id: page.id, title: page.title, split: normalizeMenuPageDisplaySettings(page.display_settings).menuLayoutType === "split_image_menu" }))
    : undefined;

  // Sheet ⑪ (2026-12-06): saved menus show "‹ 메뉴판 이름" and 편집하기 where the catalog shows 이 템플릿으로 시작.
  const toolbarIdentity = isDesignEditor ? undefined : {
    title: data.menuSite.name || "메뉴판",
    backHref: "/mypage?tab=menus",
    backLabel: "내 메뉴판으로 돌아가기",
    startHref: accessState.canEdit && accessState.canUseWriteActions && hasMenuSitePermission(accessContext, "menu.edit") ? `/mypage/menus/${menuId}/edit` : undefined,
    startLabel: "편집하기",
  };

  if (!isActualView && usesDevicePreviewFrame) {
    return (
      <><MenuPreviewDeviceFrame
        device={device}
        orientation={orientation}
        menuId={menuId}
        menuTemplateKey={data.menuSite.template_key ?? undefined}
        menuDesignId={design?.id}
        savedPatternBandsAvailable={!isDesignEditor && Boolean(resolveMenuPatternBands(data.menuSite.template_key, data.menuSite.settings, data.menuSite.page_settings, data.pagePresentation))}
        previewDesignDefaults={isDesignEditor ? previewDesignDefaults(data) : undefined}
        displayPages={displayPages}
        designEditor={editorDraft ? {
          initialDraft: editorDraft,
          backHref: designTabHref,
          reset: designReset,
          returnDraft: serializePreviewDesign(readPreviewDesign(getSearchParamValue(query.designReturnDraft))),
          saveAction: updateDesignSettingsAction,
          saved: getSearchParamValue(query.designSaved) === "1",
        } : undefined}
        query={previewQuery}
        toolbarIdentity={toolbarIdentity}
      /><MobilePreviewEntryNotice /></>
    );
  }

  const orderCustomization = !isDesignEditor && features.order
    ? await getAuthorizedPreviewOrderCustomization(accessContext)
    : undefined;
  const previewOrderCallConfig = buildInteractivePreviewConfig(data, !isDesignEditor && features.call, !isDesignEditor && features.order, orderCustomization);

  const renderedMenu = (
    <MenuPageRenderer
      mode="preview"
      previewDevice={isActualView ? getActualMenuPreviewDevice(requestedDevice) : undefined}
      debugCafeA={debugCafeA}
      initialPreviewPageId={getDisplayPreviewInitialPageId(data, requestedPageIndex)}
      orderCallConfig={previewOrderCallConfig}
      {...(previewQuery.patternBandsPreview === "off" ? applyPreviewDesign(data, { hidePatternBands: true }, isAlbumMenuDesign(data.menuSite.template_key, design?.id)) : data)}
    />
  );
  const accessNotice = accessContext.isOwner ? (
    <OwnerPreviewReadOnlyBanner accessState={accessState} />
  ) : accessContext.memberRole ? (
    <StaffPreviewReadOnlyBanner role={accessContext.memberRole} />
  ) : null;
  // A phone shows a saved Display inside one scaled frame; that inner frame leaves the access banner to this page.
  const isDisplayPhoneFrame = Boolean(displayPages) && isEmbedded && !isDetachedView;
  const shownMenu = !displayPages || isDisplayPhoneFrame ? renderedMenu : isActualView ? (
    <DisplayActualView
      src={buildMenuPreviewUrl(menuId, previewQuery, { actual: true, embedded: true, device: "pc", designEditor: isDesignEditor, designReset, designPreview: getSearchParamValue(query.designPreview) })}
      pages={displayPages}
      locales={data.enabledLocales}
      query={query}
      bottomHint
    >
      {renderedMenu}
    </DisplayActualView>
  ) : (
    <DisplaySavedPreview
      notice={accessNotice}
      device="pc"
      orientation={orientation}
      menuId={menuId}
      menuTemplateKey={templateKey ?? undefined}
      menuDesignId={design?.id}
      displayPages={displayPages}
      displayLocales={data.enabledLocales}
      query={previewQuery}
      toolbarIdentity={toolbarIdentity}
    >
      {renderedMenu}
    </DisplaySavedPreview>
  );

  return (
    <>
      {isDisplayPhoneFrame || (displayPages && !isActualView) ? null : accessNotice}
      {shownMenu}
      {usesDevicePreviewFrame && !isEmbedded ? (
        <Link
          href={buildMenuPreviewUrl(menuId, previewQuery, { device, orientation, designEditor: isDesignEditor, designReset, designPreview: getSearchParamValue(query.designPreview) })}
          className="site-button site-button-primary fixed bottom-4 right-4 z-[1000] backdrop-blur"
        >
          기기 프레임으로 돌아가기
        </Link>
      ) : null}
      {!isActualView ? <MobilePreviewEntryNotice /> : null}
      {isDetachedView ? <PreviewFullscreenControl /> : null}
    </>
  );
}
