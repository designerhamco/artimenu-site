"use client";

import { isDisplayMenuTemplate } from "@/lib/display-template-keys";
import { useEffect, useOptimistic, useRef, useState, useSyncExternalStore, useTransition, type CSSProperties } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { DESIGN_SAVED_STORAGE_KEY } from "@/components/mypage/menu-editor/DesignSavedRefresher";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp } from "@/app/components/ui/site-arrow";
import PreviewActualView from "./PreviewActualView";
import { usePreviewRenderedDesign } from "./usePreviewRenderedDesign";
import DisplayPreviewGuide from "./DisplayPreviewGuide";
import DisplayBottomControlsGuide from "./DisplayBottomControlsGuide";
import { useMobilePreviewEntryOpen } from "./MobilePreviewEntryNotice";
import DisplayLocaleSelect from "./DisplayLocaleSelect";
import type { SupportedLocale } from "@/lib/locales";
import { useDiningPreviewNavigation } from "./useDiningPreviewNavigation";
import { isAubeTableTemplate } from "@/lib/aube-table";
import { useDisplayPreviewNavigation } from "./useDisplayPreviewNavigation";
import { ChevronLeft, ChevronRight } from "@/app/components/ui/site-arrow";
import type { DisplayPreviewPage } from "@/lib/display-preview";

import { fitMenuPreviewFrame, getPreviewOffset } from "@/lib/menu-preview-fit";
import PreviewDeviceIcon, { PreviewOrientationIcon } from "@/components/menu/PreviewDeviceIcon";
import { normalizePcTabletLayoutMode, supportsPcTabletLayoutMode } from "@/lib/menu-layout-modes";
import MenuPreviewOptionsPanel from "./MenuPreviewOptionsPanel";
import { useAmAsk } from "@/components/renewal/AmAsk";
import styles from "./MenuPreviewDeviceFrame.module.css";
import { readPreviewDesign, serializePreviewDesign, type PreviewDesign, type PreviewDesignDefaults } from "@/lib/menu-preview-design";
import { hasFixedHeaderAlignment } from "@/lib/menu-design-surfaces";
import { getDefaultDesignReview, isAlbumMenuDesign } from "@/lib/menu-design-policy";
import { getTemplatePreviewOptionGroups } from "@/lib/template-preview-options";
import { DEFAULT_DESIGN_OPTION_KEYS, getChainedPreviewOptions, getDefaultDesignOptions, withoutTemplatePreviewFeatureOverrides, type DefaultDesignOptionKey, type DefaultDesignOptions } from "@/lib/default-design-options";

import {
  buildMenuPreviewUrl,
  buildTemplatePreviewUrl,
  getMenuPreviewFrame,
  shouldUseMenuPreviewDeviceFrame,
  MENU_PREVIEW_DEVICE_ORDER,
  MENU_PREVIEW_DEVICES,
  MENU_PREVIEW_ORIENTATIONS,
  type MenuPreviewDevice,
  type MenuPreviewOrientation,
  type MenuPreviewQuery,
  type TemplatePreviewQuery,
} from "@/lib/menu-preview-devices";

type MenuPreviewDeviceFrameProps =
  | {
      device: MenuPreviewDevice;
      orientation: MenuPreviewOrientation;
      menuId: string;
      query: MenuPreviewQuery;
      templateKey?: never;
      menuTemplateKey?: string;
      menuDesignId?: string;
    }
  | {
      device: MenuPreviewDevice;
      orientation: MenuPreviewOrientation;
      templateKey: string;
      query: TemplatePreviewQuery;
      menuId?: never;
      menuTemplateKey?: never;
      menuDesignId?: never;
    };

const wideOptionsQuery = "(min-width: 960px)";
function subscribeWideOptions(onChange: () => void) {
  const media = window.matchMedia(wideOptionsQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
const getWideOptions = () => window.matchMedia(wideOptionsQuery).matches;
const getServerWideOptions = () => false;
// Sheet ⑪ phone bar (2026-12-06): below 640px a preview with an identity keeps "‹ 이름" on top and its two actions at the bottom.
const phoneBarQuery = "(max-width: 639px)";
function subscribePhoneBar(onChange: () => void) {
  const media = window.matchMedia(phoneBarQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
const getPhoneBar = () => window.matchMedia(phoneBarQuery).matches;
// A phone held sideways: too short for options above the menu, so a Display puts them beside it.
const shortScreenQuery = "(max-width: 959px) and (max-height: 480px)";
function subscribeShortScreen(onChange: () => void) {
  const media = window.matchMedia(shortScreenQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
const getShortScreen = () => window.matchMedia(shortScreenQuery).matches;

function CallPreviewToggle({
  checked,
  disabled,
  onChange,
  order = false,
}: {
  checked: boolean;
  disabled: boolean;
  onChange: (enabled: boolean) => void;
  order?: boolean;
}) {
  return (
    <label className="site-preview-control site-preview-choice">
      <input
        type="checkbox"
        aria-label={order ? "주문 기능 미리보기" : "호출 기능 미리보기"}
        checked={checked}
        disabled={disabled}
        data-preview-call-toggle={!order ? "" : undefined}
        data-preview-order-toggle={order ? "" : undefined}
        onChange={(event) => onChange(event.target.checked)}
      />
      {order ? "주문 기능" : "호출 기능"}
    </label>
  );
}

type DesignEditor = {
  initialDraft: PreviewDesign;
  backHref: string;
  returnDraft?: string;
  reset?: boolean;
  /** Saves the draft directly (updateDesignSettingsAction), passed from the server page. */
  saveAction?: (formData: FormData) => Promise<void>;
  /** The page was reached right after a successful save. */
  saved?: boolean;
};

/** Sheet ⑪ preview toolbar (2026-12-06): "‹ name · service" back to the detail page, and its existing start link. */
export type PreviewToolbarIdentity = { title: string; kicker?: string; backHref: string; backLabel?: string; startHref?: string; startLabel?: string };

function DesignEditorSaveButton({ disabled, tabIndex }: { disabled: boolean; tabIndex?: number }) {
  const { pending } = useFormStatus();
  return <button type="submit" className="site-preview-control" data-design-editor-save-action="" tabIndex={tabIndex} disabled={disabled || pending} aria-busy={pending || undefined}>
    {pending ? "저장 중…" : "저장"}
  </button>;
}

function designEditorHref(backHref: string, draft?: string) {
  return draft ? `${backHref}&${new URLSearchParams({ designDraft: draft })}` : backHref;
}

export default function MenuPreviewDeviceFrame(
  props: MenuPreviewDeviceFrameProps & { supportsCallPreview?: boolean; supportsLayoutPreview?: boolean; previewDisplayOptions?: DefaultDesignOptions; previewDisplayDefaults?: DefaultDesignOptions; previewDesignDefaults?: PreviewDesignDefaults; savedPatternBandsAvailable?: boolean; displayPages?: DisplayPreviewPage[]; displayLocales?: SupportedLocale[]; designEditor?: DesignEditor; toolbarIdentity?: PreviewToolbarIdentity },
) {
  const { device, query, designEditor, toolbarIdentity } = props;
  const isTemplatePreview = typeof props.templateKey === "string";
  const templateKey = props.templateKey ?? props.menuTemplateKey;
  // The catalog Display, and a saved Display opened on a phone (DisplaySavedPreview).
  const isDisplayPreview = isDisplayMenuTemplate(templateKey) && !designEditor;
  // Saved Display 디자인 편집 (2026-12-03): same page controls and Display options; every value lives in the draft.
  const isDisplayEditor = !isTemplatePreview && isDisplayMenuTemplate(templateKey) && Boolean(designEditor);
  const showsDisplayControls = isDisplayPreview || isDisplayEditor;
  // Saved Dining 디자인 편집 (2026-12-03): page buttons turn the framed menu; a design change reopens the same page.
  const isDiningEditor = !isTemplatePreview && isAubeTableTemplate(templateKey) && Boolean(designEditor);
  // Every Dining preview (catalog, saved, design editor) reopens its frame on the page being viewed (2026-12-04).
  const isDiningPreview = isAubeTableTemplate(templateKey);
  const designParam = props.menuId ? props.menuDesignId : (query as TemplatePreviewQuery).design;
  const defaultDesign = templateKey ? getDefaultDesignReview(Array.isArray(designParam) ? designParam[0] : designParam, templateKey) : undefined;
  const supportsTabletOrientation = shouldUseMenuPreviewDeviceFrame(templateKey);
  const orientation = supportsTabletOrientation ? props.orientation : "landscape";
  const router = useRouter();
  const { ask: askClose, dialog: closeDialog } = useAmAsk();
  const designSaved = Boolean(designEditor?.saved);
  useEffect(() => {
    if (!designSaved) return;
    // Tell the 디자인 tab (the window that opened this editor) to refresh, then drop the flag from the URL.
    try { window.localStorage.setItem(DESIGN_SAVED_STORAGE_KEY, String(Date.now())); } catch { /* storage unavailable */ }
    toast.success("디자인을 저장했어요.", { description: "디자인 탭에도 바로 반영돼요. 이 창은 닫아도 돼요." });
    const url = new URL(window.location.href);
    url.searchParams.delete("designSaved");
    window.history.replaceState(null, "", url);
  }, [designSaved]);
  const [isPending, startTransition] = useTransition();
  const [isToolbarOpen, setIsToolbarOpen] = useState(true);
  const wideOptions = useSyncExternalStore(subscribeWideOptions, getWideOptions, getServerWideOptions);
  const [displayOptionsOpenOverride, setDisplayOptionsOpenOverride] = useState<boolean>();
  const areDisplayOptionsOpen = displayOptionsOpenOverride ?? wideOptions;
  const requestedOptionsTab = (query as TemplatePreviewQuery).previewOptions;
  const [optionsTab, setOptionsTab] = useState(requestedOptionsTab === "decorations" ? "decorations" : designEditor || requestedOptionsTab === "design" ? "design" : "features");
  const initialDesign = readPreviewDesign(isTemplatePreview ? (query as TemplatePreviewQuery).designPreview : { hidePatternBands: query.patternBandsPreview === "off" });
  const legacyRatio = readPreviewDesign({albumImageRatio:(query as TemplatePreviewQuery).albumImageRatio}).albumImageRatio;
  if (isTemplatePreview && legacyRatio && !initialDesign.albumImageRatio) initialDesign.albumImageRatio = legacyRatio;
  const [previewDesign, setDesignOptions] = useOptimistic(initialDesign);
  const [editorDraft, setEditorDraft] = useState(designEditor?.initialDraft ?? {});
  // Display editor: a design change reloads the frame; reopen it on the page the owner was looking at.
  const [editorDisplayPage, setEditorDisplayPage] = useState<number>();
  const designOptions = designEditor ? editorDraft : previewDesign;
  const serializedEditorDraft = designEditor ? serializePreviewDesign({
    ...editorDraft,
    textColorGroupsVersion: Object.values(editorDraft.textColors ?? {}).some(Boolean) ? editorDraft.textColorGroupsVersion : undefined,
  }) : undefined;
  const templateQuery: TemplatePreviewQuery = {
    ...query,
    previewOptions: optionsTab,
    designPreview: serializePreviewDesign(designOptions),
    patternBandsPreview: !isTemplatePreview && designOptions.hidePatternBands ? "off" : undefined,
  };
  const toolbarRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const displayNavigation = useDisplayPreviewNavigation(iframeRef, props.displayPages, query as TemplatePreviewQuery);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0, viewportWidth: 0, viewportHeight: 0 });
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(([entry]) => {
      setCanvasSize({ width: entry.contentRect.width, height: entry.contentRect.height, viewportWidth: window.innerWidth, viewportHeight: window.innerHeight });
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);
  const [toolbarHeight, setToolbarHeight] = useState(128);
  useEffect(() => {
    const toolbar = toolbarRef.current;
    if (!toolbar) return;
    const measure = () => setToolbarHeight(toolbar.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(toolbar);
    return () => observer.disconnect();
  }, []);
  const supportsCallPreview =
    isTemplatePreview && (props.supportsCallPreview ?? !isDisplayMenuTemplate(templateKey));
  const supportsOrderPreview =
    isTemplatePreview && props.supportsCallPreview !== false &&
    !isDisplayMenuTemplate(templateKey);
  const orderPreview =
    (Array.isArray(query.orderPreview)
      ? query.orderPreview[0]
      : query.orderPreview) === "on";
  const callPreview =
    (Array.isArray(query.callPreview)
      ? query.callPreview[0]
      : query.callPreview) === "on";
  const [features, setFeatures] = useOptimistic({
    call: callPreview,
    order: orderPreview,
  });
  const supportsLayoutPreview = isTemplatePreview && (props.supportsLayoutPreview ?? supportsPcTabletLayoutMode(templateKey));
  const [displayOptions, setDisplayOptions] = useOptimistic(props.previewDisplayOptions ?? getDefaultDesignOptions(query as TemplatePreviewQuery));
  const displayGroups = isTemplatePreview && templateKey ? getTemplatePreviewOptionGroups(templateKey, defaultDesign) : [];
  const patternBandsAvailable = props.previewDesignDefaults?.patternBandsAvailable || props.savedPatternBandsAvailable;
  const hasDisplayOptions = Boolean(designEditor) || displayGroups.length > 0 || Boolean(patternBandsAvailable);
  const changeDisplayOption = (key: DefaultDesignOptionKey, enabled: boolean) => {
    if (!hasDisplayOptions) return;
    const keys = getChainedPreviewOptions(key, enabled, displayGroups.flatMap(group => group.choices.map(([choice]) => choice)));
    startTransition(() => {
      setDisplayOptions({ ...displayOptions, ...Object.fromEntries(keys.map(each => [each, enabled])) });
      router.push(buildPreviewUrl({ device, orientation }, { ...templateQuery, ...Object.fromEntries(keys.map(each => [each, enabled ? "on" : "off"])) }), { scroll: false });
    });
  };
  const canResetFeatures = DEFAULT_DESIGN_OPTION_KEYS.some(key => templateQuery[key] !== undefined) || (isDisplayPreview && templateQuery.displayImagePosition !== undefined);
  const resetDisplayOptions = () => {
    if (!hasDisplayOptions || !canResetFeatures || isPending) return;
    const nextQuery = withoutTemplatePreviewFeatureOverrides(templateQuery);
    if (isDisplayPreview) delete nextQuery.displayImagePosition;
    startTransition(() => {
      setDisplayOptions(props.previewDisplayDefaults ?? getDefaultDesignOptions(nextQuery));
      router.replace(buildPreviewUrl({ device, orientation }, nextQuery), { scroll: false });
    });
  };
  const layoutMode = normalizePcTabletLayoutMode(Array.isArray(query.layoutMode) ? query.layoutMode[0] : query.layoutMode, templateKey);
  const frame = getMenuPreviewFrame(device, orientation, templateKey);
  const previewLabel = showsDisplayControls ? "디스플레이" : frame.label;
  const orientationLabel =
    device === "tablet" ? MENU_PREVIEW_ORIENTATIONS[orientation] : null;
  const nextTabletOrientation: MenuPreviewOrientation =
    orientation === "landscape" ? "portrait" : "landscape";
  const buildPreviewUrl = (options: {
    device?: MenuPreviewDevice;
    orientation?: MenuPreviewOrientation;
    embedded?: boolean;
    detached?: boolean;
    actual?: boolean;
    callPreview?: boolean;
    orderPreview?: boolean;
    layoutMode?: string;
  }, nextQuery: TemplatePreviewQuery = templateQuery) => {
    if (typeof props.templateKey === "string") {
      return buildTemplatePreviewUrl(
        props.templateKey,
        isDisplayPreview && !(options.embedded && !options.detached)
          ? { ...nextQuery, page: String(displayNavigation.page), lang: displayNavigation.lang }
          : nextQuery as TemplatePreviewQuery,
        {
          callPreview: features.call,
          orderPreview: features.order,
          ...options,
        },
      );
    }

    if (typeof props.menuId === "string") {
      const editorPage = options.embedded ? isDisplayEditor ? editorDisplayPage : undefined : undefined;
      // 실제 화면 보기 opens on the page and language being viewed; the framed menu keeps its own address while pages turn.
      const viewed = showsDisplayControls && options.detached ? { page: String(displayNavigation.page), lang: displayNavigation.lang } : editorPage ? { page: String(editorPage) } : {};
      return buildMenuPreviewUrl(props.menuId, { ...nextQuery, ...viewed } as MenuPreviewQuery, {
        ...options,
        designEditor: Boolean(designEditor),
        designReset: designEditor?.reset,
        designPreview: serializedEditorDraft,
        designReturnDraft: designEditor?.returnDraft,
      });
    }

    throw new Error("미리보기 대상을 확인할 수 없어요.");
  };
  const changeFeature = (kind: "call" | "order", enabled: boolean) => {
    const next = { ...features, [kind]: enabled };
    startTransition(() => {
      setFeatures(next);
      router.push(
        buildPreviewUrl({
          device,
          orientation,
          callPreview: next.call,
          orderPreview: next.order,
        }),
        { scroll: false },
      );
    });
  };
  const baseEmbeddedUrl = buildPreviewUrl({
    actual: true,
    embedded: true,
    device,
    orientation,
  });
  // The frame reloads whenever an option changes its address. The Dining page is pinned at that moment, not while
  // the visitor turns pages, so turning a page never reloads the frame. No page means the cover.
  const diningNavigation = useDiningPreviewNavigation(iframeRef, isDiningPreview, baseEmbeddedUrl);
  const [diningPin, setDiningPin] = useState<{ base: string; page?: number }>({ base: baseEmbeddedUrl });
  if (diningPin.base !== baseEmbeddedUrl) {
    setDiningPin({ base: baseEmbeddedUrl, page: diningNavigation.state?.source === diningPin.base ? diningNavigation.state.page : diningPin.page });
  }
  const withDiningPage = (url: string) => {
    if (!isDiningPreview || !diningPin.page) return url;
    const [path, search = ""] = url.split("?"), params = new URLSearchParams(search);
    params.set("page", String(diningPin.page));
    return `${path}?${params}`;
  };
  const embeddedUrl = withDiningPage(baseEmbeddedUrl);
  const renderedDesign = usePreviewRenderedDesign(iframeRef, embeddedUrl, hasDisplayOptions && areDisplayOptionsOpen && (optionsTab === "design" || optionsTab === "decorations"));
  const detachedUrl = isDiningEditor ? withDiningPage(buildPreviewUrl({ actual: true, embedded: true, detached: true })) : buildPreviewUrl({
    actual: true,
    embedded: true,
    detached: true,
  });
  // Phone bar: the header always stays as a top bar; its fold opens/closes only the tool rows (기기·호출/주문·배치).
  const phoneWidth = useSyncExternalStore(subscribePhoneBar, getPhoneBar, getServerWideOptions);
  const phoneBar = phoneWidth && Boolean(toolbarIdentity);
  const [phoneToolsOpen, setPhoneToolsOpen] = useState(false);
  const shortScreen = useSyncExternalStore(subscribeShortScreen, getShortScreen, getServerWideOptions);
  // Display on a phone: options open below the menu (upright) or beside it (sideways), so each change stays visible.
  const displayOptionsLayout = showsDisplayControls && areDisplayOptionsOpen ? shortScreen ? "side" : phoneWidth ? "below" : undefined : undefined;
  // Beside the options the remaining width is too narrow for a live TV layout; show the whole screen scaled down instead.
  const gutter = (canvasSize.viewportWidth - canvasSize.width) / 2;
  const optionsPanelWidth = Math.min(384, Math.max(320, canvasSize.viewportWidth * .22));
  const besideOptions = hasDisplayOptions && areDisplayOptionsOpen && wideOptions;
  // A 16:9 Display fills the width, so it shrinks beside the open panel instead of hiding menu names under it.
  const fitWidth = besideOptions && isDisplayMenuTemplate(templateKey) ? Math.max(0, canvasSize.width - optionsPanelWidth - gutter) : canvasSize.width;
  const fittedFrame = fitMenuPreviewFrame({ ...canvasSize, width: fitWidth, viewportWidth: displayOptionsLayout === "side" ? canvasSize.width : canvasSize.viewportWidth, device, wallMounted: isDisplayMenuTemplate(templateKey) }, frame);
  const optionsOffset = besideOptions ? getPreviewOffset(canvasSize.width, fittedFrame.displayWidth, optionsPanelWidth + gutter) : 0;
  const entryNoticeOpen = useMobilePreviewEntryOpen();
  const [displayGuideOpen, setDisplayGuideOpen] = useState(true);
  const showToolbar = phoneBar || isToolbarOpen;
  const toolsOpen = phoneBar ? phoneToolsOpen : isToolbarOpen;
  const startLabel = toolbarIdentity?.startLabel ?? "이 템플릿으로 시작";
  const changeDesign = (next: PreviewDesign) => {
    if (!hasDisplayOptions) return;
    if (serializePreviewDesign(next) === serializePreviewDesign(designOptions)) return;
    if (designEditor) {
      if (isDisplayEditor && displayNavigation.page) setEditorDisplayPage(displayNavigation.page);
      setEditorDraft(next);
      return;
    }
    startTransition(() => {
      setDesignOptions(next);
      router.replace(buildPreviewUrl({ device, orientation }, { ...templateQuery, designPreview: serializePreviewDesign(next), patternBandsPreview: !isTemplatePreview && next.hidePatternBands ? "off" : undefined, appearanceQa: undefined, albumImageRatio: undefined }), {scroll:false});
    });
  };
  const changeOptionsTab = (tab: string) => {
    setOptionsTab(tab);
    const url = new URL(window.location.href); url.searchParams.set("previewOptions",tab);
    window.history.replaceState(null,"",url);
  };
  const changeDisplayQuery = (patch: TemplatePreviewQuery) => startTransition(() => {
    router.replace(buildPreviewUrl({ device: "pc" }, { ...templateQuery, ...patch }), { scroll: false });
  });

  return (
    <main className={`${styles.workspace} h-screen overflow-hidden bg-[var(--ui-surface-muted)] text-black`} data-preview-device={device} data-preview-wall={isDisplayMenuTemplate(templateKey) ? "" : undefined} data-has-options={hasDisplayOptions ? "true" : "false"} data-options-open={areDisplayOptionsOpen ? "true" : "false"} data-toolbar-open={showToolbar ? "true" : "false"} data-phone-bar={phoneBar ? "" : undefined} data-display-preview={isDisplayPreview ? "" : undefined} data-display-options-layout={displayOptionsLayout}
      style={{ "--preview-options-top": `${showToolbar ? toolbarHeight + 16 : 44}px`, "--preview-toolbar-space": `${showToolbar ? toolbarHeight : 0}px` } as CSSProperties}>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[80] flex flex-col items-center">
        <header ref={toolbarRef}
          data-preview-device-toolbar=""
          data-design-editor-toolbar={designEditor ? "" : undefined}
          data-dining-editor-toolbar={isDiningEditor ? "" : undefined}
          data-display-editor-toolbar={isDisplayEditor ? "" : undefined}
          data-preview-service-controls={supportsLayoutPreview && device !== "mobile" ? "layout" : supportsCallPreview || supportsOrderPreview ? "services" : undefined}
          data-toolbar-open={showToolbar ? "true" : "false"}
          data-phone-bar={phoneBar ? "" : undefined}
          data-phone-tools={phoneBar ? (phoneToolsOpen ? "open" : "closed") : undefined}
          className={`${styles.toolbar} pointer-events-auto relative min-w-0 shrink-0 overflow-hidden bg-white text-black transition-[width,transform] duration-300 ease-out`}
          style={{
            transform: showToolbar
              ? "none"
              : "translateY(calc(-100% + 1.75rem))",
            width: showToolbar ? "100%" : "5rem",
            maxWidth: showToolbar ? "100%" : "5rem",
          }}
        >
          <div
            data-preview-device-toolbar-content=""
            aria-hidden={!showToolbar}
            className={`${styles.toolbarContent} flex w-full items-center gap-1.5 pl-1 transition-opacity duration-150 ${
              showToolbar ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            {toolbarIdentity ? (
              <Link href={toolbarIdentity.backHref} className={`${styles.identity} site-preview-control`} data-preview-identity=""
                tabIndex={showToolbar ? undefined : -1} aria-label={toolbarIdentity.backLabel ?? `${toolbarIdentity.title} 상세로 돌아가기`}>
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                <span className={styles.identityTitle}>{toolbarIdentity.title}</span>
                {toolbarIdentity.kicker ? <span className={styles.identityKicker}>{toolbarIdentity.kicker}</span> : null}
              </Link>
            ) : null}
            {designEditor && (
              <Link href={designEditorHref(designEditor.backHref, designEditor.returnDraft)} className="site-preview-control"
                tabIndex={showToolbar ? undefined : -1} onClick={event => {
                  // Opened from the 디자인 tab in its own window: close it and return to that tab.
                  const closesWindow = Boolean(window.opener && !window.opener.closed);
                  const closeWindow = () => { window.opener?.focus(); window.close(); };
                  if (serializedEditorDraft !== designEditor.returnDraft) {
                    event.preventDefault();
                    void askClose({ title: "저장하지 않고 닫을까요?", message: "저장하지 않은 디자인 변경이 사라져요.", confirmLabel: "저장하지 않고 닫기", cancelLabel: "계속 편집" })
                      .then(ok => { if (!ok) return; if (closesWindow) closeWindow(); else router.push(designEditorHref(designEditor.backHref, designEditor.returnDraft)); });
                    return;
                  }
                  if (closesWindow) { event.preventDefault(); closeWindow(); }
                }}>
                닫기
              </Link>
            )}
            <div className={styles.zone} data-preview-toolbar-zone="tools">
            {showsDisplayControls ? <nav aria-label="디스플레이 페이지 이동" className={`${styles.displayPages} flex min-w-0 flex-1 items-center justify-center`}>
              <button type="button" className="site-preview-control" aria-label="이전 페이지" title="이전 페이지" tabIndex={showToolbar ? undefined : -1} disabled={!displayNavigation.ready || displayNavigation.page <= 1 || isPending} onClick={() => displayNavigation.select(displayNavigation.page - 1)}><ChevronLeft className="h-4 w-4" aria-hidden="true" /><span className="hidden min-[960px]:inline">이전 페이지</span></button>
              <span role="status" aria-live="polite" aria-label={`전체 ${props.displayPages?.length ?? 0}페이지 중 ${displayNavigation.page}페이지`} className="type-caption tabular-nums" data-display-page-count="">{displayNavigation.page} / {props.displayPages?.length ?? 0}</span>
              <button type="button" className="site-preview-control" aria-label="다음 페이지" title="다음 페이지" tabIndex={showToolbar ? undefined : -1} disabled={!displayNavigation.ready || displayNavigation.page >= (props.displayPages?.length ?? 0) || isPending} onClick={() => displayNavigation.select(displayNavigation.page + 1)}><span className="hidden min-[960px]:inline">다음 페이지</span><ChevronRight className="h-4 w-4" aria-hidden="true" /></button>
            </nav> : <nav
              aria-label="미리보기 기기 선택"
              className={`${styles.deviceNav} site-preview-control-group`}
            >
              <div className={styles.deviceChoices} data-preview-device-choices="">
                {MENU_PREVIEW_DEVICE_ORDER.map((candidate) => {
                  const candidateFrame = MENU_PREVIEW_DEVICES[candidate];
                  const isSelected = candidate === device;

                  return (
                    <Link
                      key={candidate}
                      href={buildPreviewUrl({
                        device: candidate,
                        orientation:
                          candidate === "tablet" ? orientation : undefined,
                      })}
                      scroll={false}
                      tabIndex={showToolbar ? undefined : -1}
                      aria-current={isSelected ? "page" : "false"}
                      className="site-preview-control"
                    >
                      <PreviewDeviceIcon device={candidate} />
                      {candidateFrame.label}
                    </Link>
                  );
                })}
              </div>
              {device === "tablet" && supportsTabletOrientation ? (
                <Link
                  aria-label={`태블릿을 ${MENU_PREVIEW_ORIENTATIONS[nextTabletOrientation]}로 회전`}
                  title={`태블릿을 ${MENU_PREVIEW_ORIENTATIONS[nextTabletOrientation]}로 회전`}
                  data-preview-tablet-orientation-toggle=""
                  href={buildPreviewUrl({
                    device,
                    orientation: nextTabletOrientation,
                  })}
                  scroll={false}
                  tabIndex={showToolbar ? undefined : -1}
                  className="site-icon-control site-preview-control site-preview-control-icon" data-icon-appearance="framed"
                >
                  <PreviewOrientationIcon />
                </Link>
              ) : null}
            </nav>}
            {isDisplayPreview && phoneBar ? <DisplayLocaleSelect value={displayNavigation.lang} locales={props.displayLocales ?? []} disabled={!displayNavigation.ready || isPending} onChange={displayNavigation.selectLocale} /> : null}
            {isDiningEditor ? (() => {
              const nav = diningNavigation.state, count = nav?.labels.length ?? 0, index = nav?.index ?? 0;
              const disabled = !diningNavigation.ready || isPending;
              return <nav aria-label="메뉴판 페이지 이동" className={`${styles.displayPages} flex min-w-0 items-center justify-center`} data-dining-editor-pages="">
                <button type="button" className="site-icon-control site-preview-control site-preview-control-icon" data-icon-appearance="bare" aria-label="이전 페이지" title="이전 페이지" tabIndex={showToolbar ? undefined : -1} disabled={disabled || index <= 0} onClick={() => diningNavigation.select(index - 1)}><ChevronLeft className="h-4 w-4" aria-hidden="true" /></button>
                <span role="status" aria-live="polite" aria-label={count ? `전체 ${count}쪽 중 ${index + 1}쪽, ${nav?.labels[index] ?? ""}` : "페이지 확인 중"} className="type-caption whitespace-nowrap" data-dining-page-count="">
                  {count ? <><span className="inline-block max-w-[9rem] truncate align-bottom">{nav?.labels[index]}</span> · <span className="tabular-nums">{index + 1} / {count}</span></> : "…"}
                </span>
                <button type="button" className="site-icon-control site-preview-control site-preview-control-icon" data-icon-appearance="bare" aria-label="다음 페이지" title="다음 페이지" tabIndex={showToolbar ? undefined : -1} disabled={disabled || index >= count - 1} onClick={() => diningNavigation.select(index + 1)}><ChevronRight className="h-4 w-4" aria-hidden="true" /></button>
              </nav>;
            })() : null}
            {supportsCallPreview || supportsOrderPreview ? <div className="site-preview-control-group" role="group" aria-label="호출·주문 기능 미리보기" data-preview-feature-group="">
            {supportsCallPreview ? (
              <CallPreviewToggle checked={features.call} disabled={!showToolbar || isPending}
                onChange={(enabled) => changeFeature("call", enabled)} />
            ) : null}
            {supportsOrderPreview ? (
              <CallPreviewToggle order checked={features.order} disabled={!showToolbar || isPending}
                onChange={(enabled) => changeFeature("order", enabled)} />
            ) : null}
            </div> : null}
            {supportsLayoutPreview && device !== "mobile" ? (
              <div className="site-preview-control-group" role="group" aria-label="메뉴 배치 방식" data-preview-layout-group="">
                {([['orderedBalancedFit', '묶음형'], ['orderedFit', '채움형']] as const).map(([mode, label]) => (
                  <Link key={mode} href={buildPreviewUrl({device, orientation, layoutMode: mode})} scroll={false}
                    tabIndex={showToolbar ? undefined : -1}
                    aria-current={layoutMode === mode ? "true" : "false"} data-preview-layout-mode={mode}
                    className="site-preview-control">{label}</Link>
                ))}
              </div>
            ) : null}
            </div>
            <div className={styles.zone} data-preview-toolbar-zone="actions">
            {designEditor?.saveAction && props.menuId && (
              // Basic 디자인 편집 (2026-12-02): save right here — the owner decides while looking at the result.
              <form action={designEditor.saveAction} className="site-preview-control-group" data-design-editor-save="">
                <input type="hidden" name="menuId" value={props.menuId} />
                <input type="hidden" name="basic_design_editor" value="1" />
                <input type="hidden" name="return_to" value="editor" />
                {designEditor.reset && <input type="hidden" name="basic_design_reset" value="1" />}
                <input type="hidden" name="basic_design_draft" value={serializedEditorDraft ?? ""} />
                <DesignEditorSaveButton tabIndex={showToolbar ? undefined : -1} disabled={!serializedEditorDraft && !designEditor.reset} />
              </form>
            )}
            <PreviewActualView href={detachedUrl} tabIndex={showToolbar ? undefined : -1} />
            {toolbarIdentity?.startHref ? (
              <Link href={toolbarIdentity.startHref} className="site-preview-control" data-preview-start=""
                tabIndex={showToolbar ? undefined : -1}>{startLabel}</Link>
            ) : null}
            {isDisplayPreview ? <DisplayPreviewGuide tabIndex={showToolbar ? undefined : -1} onOpen={() => setDisplayGuideOpen(true)} /> : null}
            </div>
          </div>
          <button
            type="button"
            onClick={() => phoneBar ? setPhoneToolsOpen((open) => !open) : setIsToolbarOpen((open) => !open)}
            aria-expanded={toolsOpen}
            aria-label={
              showsDisplayControls ? (toolsOpen ? "디스플레이 도구 닫기" : "디스플레이 도구 열기") : toolsOpen ? "기기 선택 도구 닫기" : "기기 선택 도구 열기"
            }
            className="site-icon-control site-preview-control site-preview-toolbar-toggle"
            data-icon-appearance="bare"
          >
            {toolsOpen ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </header>
        {hasDisplayOptions && templateKey ? <MenuPreviewOptionsPanel device={device} designOnly={Boolean(designEditor)} open={areDisplayOptionsOpen} onToggle={() => setDisplayOptionsOpenOverride(!areDisplayOptionsOpen)} tab={optionsTab} onTabChange={changeOptionsTab}
          patternBandsAvailable={patternBandsAvailable} groups={displayGroups} values={displayOptions} onFeatureChange={changeDisplayOption} onFeatureReset={resetDisplayOptions} canResetFeatures={canResetFeatures} pending={isPending} templateKey={templateKey} defaults={props.previewDesignDefaults} renderedDesign={renderedDesign} design={designOptions} onDesignChange={changeDesign} alignmentDisabled={device !== "mobile" && hasFixedHeaderAlignment(templateKey, { menu_design_id: defaultDesign?.id })} album={isAlbumMenuDesign(templateKey, defaultDesign?.id)}
          featureContent={isDisplayPreview && props.displayPages?.[displayNavigation.page - 1]?.split ? <label className="site-field-stack type-label"><span>이미지 위치</span><select className="site-field" aria-label="디스플레이 이미지 위치" value={templateQuery.displayImagePosition === "right" ? "right" : "left"} disabled={isPending} onChange={event => changeDisplayQuery({ displayImagePosition: event.target.value })}><option value="left">왼쪽</option><option value="right">오른쪽</option></select></label> : undefined} /> : null}
      </div>

      <section className={styles.stage} data-preview-stage=""
        tabIndex={0}
        aria-label={`${previewLabel}${orientationLabel ? ` ${orientationLabel}` : ""} 메뉴판 미리보기`}
      >
        <div ref={canvasRef} className={styles.canvas} data-preview-canvas="">
          <div className={styles.scaledFrame} style={{ width: fittedFrame.displayWidth, height: fittedFrame.displayHeight, left: optionsOffset }}>
            <div data-preview-frame-shell="" className={styles.frame}
              style={{ width: fittedFrame.width, height: fittedFrame.height, transform: `scale(${fittedFrame.scale})`, visibility: fittedFrame.scale ? "visible" : "hidden" }}>
              <iframe ref={iframeRef} key={embeddedUrl} src={embeddedUrl}
                title={`${previewLabel}${orientationLabel ? ` ${orientationLabel}` : ""} 메뉴판 미리보기`}
                className="h-full w-full border-0 bg-white" referrerPolicy="no-referrer" />
            </div>
            {fittedFrame.stand ? <div className={styles.monitorStand} aria-hidden="true" data-preview-monitor-stand=""
              style={{ top: fittedFrame.height * fittedFrame.scale, width: fittedFrame.width, height: fittedFrame.stand, transform: `scale(${fittedFrame.scale})` }} /> : null}
          </div>
        </div>
      </section>
      {phoneBar ? (
        <div className={styles.phoneActions} data-preview-phone-actions="" data-has-start={toolbarIdentity?.startHref ? "true" : "false"}>
          <PreviewActualView href={detachedUrl} />
          {toolbarIdentity?.startHref ? <Link href={toolbarIdentity.startHref} className="site-preview-control" data-preview-start="">{startLabel}</Link> : null}
        </div>
      ) : null}
      {isDisplayPreview && displayGuideOpen && (isTemplatePreview || !entryNoticeOpen) ? <DisplayBottomControlsGuide phoneTools={phoneBar} onClose={() => setDisplayGuideOpen(false)} /> : null}
      {closeDialog}
    </main>
  );
}
