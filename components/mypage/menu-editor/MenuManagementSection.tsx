"use client";

import { josa } from "@/lib/korean-particle";
import { pickNewSaleChip, diningChipBorder, type DiningChipEditorColors } from "@/lib/menu-chip-colors";
import { useAmAsk } from "@/components/renewal/AmAsk";
import AmLayer, { AmLayerSection } from "@/components/renewal/AmLayer";
import { Info, Sparkles } from "@/app/components/ui/site-icon";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { AmCard, AmEditHead, AmNotice, AmTreeHeading } from "@/components/renewal";
import InfoTooltip from "@/components/ui/InfoTooltip";

import { getDiningTemplateFeatures } from "@/lib/dining-product-tiers";
import {
  artimenuSessionStorageKeys,
  readCompatibleSessionStorage,
  writeCompatibleSessionStorage,
} from "@/lib/artimenu-session-storage";
import { parseCourseOrderGroups, parseMenuOrderCustomization, readCourseOrderGroups, readMenuOrderCustomization, type MenuOrderCustomization, type MenuOrderOptionGroup } from "@/lib/menu-order-customization";
import MenuProductOptionsField, { CourseOrderOptionsCard, OrderRequestSwitch } from "./MenuProductOptionsField";
import { ArrowUp, ArrowDown, ChevronUp, ChevronDown, ChevronRight, RotateCcw } from "@/app/components/ui/site-arrow";
import { getEffectiveWidgetPlacement, orderWidgetContentBlocks } from "@/lib/menu-widget-placement";

import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { createPortal, useFormStatus } from "react-dom";
import { toast } from "sonner";

import {
  createCategoryAction,
  createMenuItemAction,
  createMenuPageAction,
  generateAiMenuCleanupAction,
  generateMenuItemDescriptionAction,
  saveMenuManagementBasicDraftAction,
  updateCategoryAction,
  updateMenuItemAction,
  updateMenuPageAction,
} from "@/app/mypage/menus/actions";
import AiUsageMeter from "@/components/mypage/menu-editor/AiUsageMeter";
import ImageUploadField from "@/components/mypage/menu-editor/ImageUploadField";
import MenuEditorActionBar, { MenuEditorChangesContext, MenuEditorDirtyContext, MenuEditorWorkspaceActionsContext, type MenuEditorChange } from "@/components/mypage/menu-editor/MenuEditorActionBar";
import { ContentPanel } from "@/app/components/ui/content-panel";
import MenuEditorSaveFeedback from "@/components/mypage/menu-editor/MenuEditorSaveFeedback";
import MenuWidgetDraftEditor from "@/components/mypage/menu-editor/MenuWidgetDraftEditor";
import MenuWidgetStructureRow from "@/components/mypage/menu-editor/MenuWidgetStructureRow";
import { Switch } from "@/app/components/ui/switch";
import SwitchField from "@/components/mypage/menu-editor/SwitchField";
import { useCafeAStarterResetCoordinator } from "@/components/mypage/menu-editor/CafeAStarterResetCoordinator";
import HelpTooltip from "@/components/ui/HelpTooltip";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { useUnsavedChanges } from "@/components/ui/useUnsavedChanges";
import { getOptionColumnFillPrice, getOptionColumnPriceState } from "@/lib/option-column-pricing";
import type { StarterPreset } from "@/lib/menu-starter-presets";
import {
  buildCafeAStarterResetSnapshot,
  createCafeAStarterResetFinalSavePayload,
  validateCafeAStarterResetSnapshot,
  type CafeAStarterResetIdFactory,
  type CafeAStarterResetSnapshot,
} from "@/lib/cafe-a-starter-reset";
import {
  addCategoryContentBlock,
  addWidgetContentBlock,
  addPageContentBlockList,
  copyCategoryContentBlock,
  createCategoryContentBlocksForPage,
  createCategoryOnlyContentBlockDraftsByPageId,
  createInitialMenuWidgetEditorDraft,
  createMenuWidgetFinalSavePayloadFromEditorState,
  createMenuContentSortableId,
  type MenuEditorContentBlockDraft,
  type MenuContentSortableId,
  moveCategoryContentBlock,
  pageHasWidgetContentBlocks,
  prependCategoryContentBlocks,
  removeCategoryContentBlock,
  removeWidgetContentBlock,
  removePageContentBlockList,
  reorderMenuEditorContentBlocks,
  reorderCategoryContentBlocks,
  updateCategoryContentBlockVisibility,
  updateWidgetContentBlockVisibility,
  type InitialMenuWidgetEditorDraft,
  getMenuWidgetEditorDisplayName,
} from "@/lib/menu-widget-editor-draft";
import {
  buildCopiedMenuWidgetTitle,
  createDefaultMenuWidgetDraft,
  MAX_MENU_WIDGETS_PER_PAGE,
  validateMenuWidgetDraft,
  type MenuWidget,
  type MenuWidgetDraft,
  type MenuWidgetType,
} from "@/lib/menu-widgets";
import {
  DEFAULT_MENU_PAGE_DISPLAY_SETTINGS,
  DEFAULT_PROMOTION_PAGE_DISPLAY_SETTINGS,
  DISPLAY_MENU_LAYOUT_TYPES,
  DISPLAY_PAGE_TYPES,
  DISPLAY_PROMOTION_MEDIA_TYPES,
  getDisplayMenuLayoutTypeLabel,
  getDisplayPageTypeLabel,
  getDisplayPromotionMediaTypeLabel,
  isPromotionDisplayPage,
  normalizeMenuPageDisplaySettings,
  type MenuPageDisplaySettings,
} from "@/lib/display-page-settings";
import { getDisplayVideoValidationMessage, uploadDisplayVideo } from "./display-video-upload";
import HexColorField from "./HexColorField";
import DisplayPagePane, { DisplayPagePaneHost, DisplayPageSketchIcon, getDisplayPageMeta, getDisplayPageSketch } from "./DisplayPagePane";
import DiningPagePane, { DiningPageSketchIcon, getDiningPageMeta, type DiningPagePart } from "./DiningPagePane";
import {
  DISPLAY_VIDEO_UPLOAD_ACCEPTED_MIME_TYPES,
  DISPLAY_VIDEO_UPLOAD_MAX_ACTIVE_FILES,
  DISPLAY_VIDEO_UPLOAD_MAX_FILE_SIZE_MB,
  DISPLAY_VIDEO_UPLOAD_NAME,
  DISPLAY_VIDEO_UPLOAD_RECOMMENDED_DURATION,
  DISPLAY_VIDEO_UPLOAD_RECOMMENDED_FILE_SIZE_MB,
  getUploadedDisplayVideoPaths,
} from "@/lib/display-video-upload-policy";
import {
  getMenuItemBadgeLabel,
  MENU_BADGE_CUSTOM_VALUE,
  MENU_BADGE_MAX_LENGTH,
  MENU_BADGE_OPTIONS,
  PRICE_LIST_BADGE_OPTIONS,
  normalizeMenuBadgeLabel,
} from "@/lib/menu-badges";
import type { AiUsage } from "@/lib/menu-ai-usage";
import { getDisplayMenuPageQuality, getDisplayMenuQualityCopy, type DisplayMenuPageQuality } from "@/lib/display-menu-quality";
import { MENU_FIELD_LIMITS, MENU_LIMITS } from "@/lib/menu-limits";
import {
  AUBE_TABLE_MAX_MENU_PAGES,
  isAubeTableTemplate,
  normalizeAubeTableLayoutColumns,
  normalizeAubeTableTextAlignment,
} from "@/lib/aube-table";
import {
  DEFAULT_TIME_SALE_BADGE_BACKGROUND_COLOR,
  DEFAULT_TIME_SALE_DISPLAY_MODE,
  DEFAULT_TIME_SALE_BADGE_TEXT,
  TIME_SALE_BADGE_TEXT_MAX_LENGTH,
  TIME_SALE_DISPLAY_TEXT_MAX_LENGTH,
  getReadableTextColorForTimeSaleBadge,
  normalizeTimeSaleBadgeBackgroundColor,
  normalizeTimeSaleDisplayMode,
  parseTimeSalePriceInputToWon,
  countsTowardTimeSaleLimit,
  isSavedTimeSaleSwitchedOn,
  shouldIncludeMenuTimeSaleSaveEntry,
  toLocalDateTimeInputValue,
  MENU_TIME_SALE_SAVE_PAYLOAD_SCHEMA_VERSION,
  type MenuEditorTimeSale,
  type MenuTimeSaleManagementDraft,
  type MenuTimeSaleManagementTargetDraft,
  type MenuTimeSaleSavePayload,
  type TimeSaleDisplayMode,
} from "@/lib/menu-time-sales";
import {
  getNextTimeSaleStartMs,
  normalizeDailyTime,
  normalizeTimeSaleScheduleType,
  TIME_SALE_SCHEDULE_TIME_ZONE,
  type TimeSaleScheduleType,
} from "@/lib/menu-time-sale-schedule";
import { MAX_TIME_SALES_PER_MENU_SITE } from "@/lib/menu-time-sale-validation";
import { normalizePriceDisplayMode, type PriceDisplayMode } from "@/lib/menu-price-format";
import {
  BASIC_LAYOUT_MODE_ORDER,
  DEFAULT_PC_TABLET_LAYOUT_MODE,
  normalizePcTabletLayoutMode,
  type PcTabletLayoutMode,
} from "@/lib/menu-layout-modes";
import type { Database } from "@/lib/supabase/types";
import {
  BADGE_STYLE_LABELS,
  getBadgeStyleCss,
  getBadgeLabelStyleKey,
  getBadgeStyleKey,
  type BadgeStyle,
  type BadgeStyleKey,
  type BadgeStyles,
} from "@/lib/template-badge-styles";
import { buildDiningStarterResetDrafts, type DiningStarterSample } from "@/lib/dining-starter-reset";
import { buildDisplayMenuAPreviewData } from "@/lib/template-demo-data/display-menu-a";
import type { TemplateCapabilities, TemplateMenuWidgetCapabilities } from "@/lib/template-capabilities";
import { getEditorLabelsByTemplateType, type TemplateEditorLabels } from "@/lib/template-types";
import { formatMenuPrice, formatPortionLabel, getMenuPageTitle, sortMenuPages } from "@/types/menu";
import { Badge } from "@/app/components/ui/badge";

type MenuPage = Pick<
  Database["public"]["Tables"]["menu_pages"]["Row"],
  "id" | "title" | "description" | "description_visible" | "display_settings" | "legacy_section_key" | "visible" | "sort_order" | "created_at"
> & {
  layout_columns?: 1 | 2;
  text_alignment?: "left" | "center";
};
type MenuCategory = Pick<
  Database["public"]["Tables"]["menu_categories"]["Row"],
  "id" | "menu_page_id" | "name" | "description" | "description_visible" | "sort_order" | "visible"
> & {
  section_key: string | null;
  allow_course_order_request?: boolean;
  course_order_groups?: unknown;
  course_price?: number | null;
  course_price_label?: string | null;
  course_price_visible?: boolean;
  course_price_description?: string | null;
  course_price_description_visible?: boolean;
  priceColumns?: CategoryPriceColumnDraft[];
};
type MenuItem = Omit<Pick<
  Database["public"]["Tables"]["menu_items"]["Row"],
  | "id"
  | "category_id"
  | "name"
  | "set_name"
  | "description"
  | "price"
  | "price_label"
  | "price_note"
  | "price_visible"
  | "portion_label"
  | "portion_visible"
  | "image_url"
  | "image_path"
  | "badge_label"
  | "badge_type"
  | "recommended"
  | "origin_info"
  | "is_best"
  | "is_sold_out"
  | "traits_visible"
  | "visible"
  | "sort_order"
>, "price"> & {
  price: number | null;
  menu_page_id?: string | null;
  priceColumnValues?: ItemPriceColumnValueDraft[];
  order_customization?: unknown;
};
type MenuItemTrait = Database["public"]["Tables"]["menu_item_traits"]["Row"];
type MenuItemPriceOption = Database["public"]["Tables"]["menu_item_price_options"]["Row"];

type MenuManagementSectionProps = {
  itemImageVisibility?: Record<string, boolean>;
  /** Display 앨범형: the quantity notice counts photos on the screen. */
  displayAlbum?: boolean;
  menuId: string;
  templateKey: string;
  /** Basic renewal: step position shown at the top of the structure card, e.g. "3 / 7 단계". */
  stepLabel?: string;
  basicEditor?: boolean;
  menuPages: MenuPage[];
  categories: MenuCategory[];
  items: MenuItem[];
  priceOptions: MenuItemPriceOption[];
  traits: MenuItemTrait[];
  capabilities: TemplateCapabilities;
  canManageTimeSales?: boolean;
  canManageCategoryPriceColumns?: boolean;
  maxCategoryPriceColumns?: number;
  supportsPriceDisplayMode?: boolean;
  supportsPriceNote?: boolean;
  supportsPriceNoteWithPriceColumns?: boolean;
  priceDisplayMode?: PriceDisplayMode;
  timeSales?: MenuEditorTimeSale[];
  initialMenuWidgets?: MenuWidget[];
  menuWidgetCapability?: TemplateMenuWidgetCapabilities;
  canManagePages: boolean;
  supportsDisplayPageTypes?: boolean;
  supportsDisplayPromotionPages?: boolean;
  supportsDisplayMenuLayoutTypes?: boolean;
  aiDescriptionUsage: AiUsage;
  aiMenuCleanupUsage: AiUsage;
  badgeStyles: BadgeStyles;
  chipEditor?: ChipEditor;
  editorLabels?: TemplateEditorLabels;
  starterPreset?: StarterPreset | null;
  /** Dining only: what '템플릿 샘플로 되돌리기' restores (same rows as the catalog preview). */
  diningStarterSample?: DiningStarterSample | null;
  canConfigurePcTabletLayoutMode?: boolean;
  pcTabletLayoutMode?: PcTabletLayoutMode;
  canUseDisplayVideoUpload?: boolean;
  finalSaveMessage?: string | null;
  finalSaveError?: string | null;
};
type DraftTarget =
  | {
      type: "page";
      title: string;
      description?: string;
      descriptionVisible?: boolean;
      visible?: boolean;
      displaySettings?: MenuPageDisplaySettings;
      layoutColumns?: 1 | 2;
      textAlignment?: "left" | "center";
    }
  | {
      type: "category";
      pageId: string;
      title: string;
      description?: string;
      descriptionVisible?: boolean;
      visible?: boolean;
      priceOptionLabels?: string[];
      priceColumns?: CategoryPriceColumnDraft[];
      allowCourseOrderRequest?: boolean;
      courseOrderGroups?: MenuOrderOptionGroup[];
      coursePrice?: string;
      coursePriceLabel?: string;
      coursePriceVisible?: boolean;
      coursePriceDescription?: string;
      coursePriceDescriptionVisible?: boolean;
    };
type DragState =
  | { type: "page"; id: string }
  | { type: "contentBlock"; sortableId: MenuContentSortableId; pageId: string }
  | { type: "item"; id: string; categoryId: string }
  | null;

type WidgetEditorState = {
  mode: "create" | "copy" | "edit";
  draft: MenuWidgetDraft;
  baseDraft: MenuWidgetDraft | null;
  afterBlockId?: string | null;
};

type PageBasicDraft = {
  isNew?: boolean;
  title: string;
  description?: string;
  descriptionVisible?: boolean;
  visible?: boolean;
  sortOrder: number;
  displaySettings?: MenuPageDisplaySettings;
  layoutColumns?: 1 | 2;
  textAlignment?: "left" | "center";
};

type CategoryBasicDraft = {
  allowCourseOrderRequest?: boolean;
  courseOrderGroups?: MenuOrderOptionGroup[];
  isNew?: boolean;
  pageId?: string;
  name: string;
  description?: string;
  descriptionVisible?: boolean;
  visible?: boolean;
  sortOrder: number;
  priceOptionLabels?: string[];
  priceColumns?: CategoryPriceColumnDraft[];
  coursePrice?: string;
  coursePriceLabel?: string;
  coursePriceVisible?: boolean;
  coursePriceDescription?: string;
  coursePriceDescriptionVisible?: boolean;
  /** Renewal Dining editor only (not sent): the owner picked 코스 (true) or 일반 카테고리 (false) in the pane. */
  courseKind?: boolean;
};

// Dining keeps one kind of group in the data; the renewal editor shows it as a 코스 when it carries a course price.
function isDiningCourseCategory(category: Pick<MenuCategory, "course_price" | "course_price_label">, draft?: Pick<CategoryBasicDraft, "courseKind">) {
  if (draft?.courseKind !== undefined) return draft.courseKind;
  return category.course_price != null || Boolean(category.course_price_label?.trim());
}

type CategoryPriceColumnDraft = {
  id?: string;
  key: string;
  label: string;
  visible: boolean;
  sortOrder: number;
};

type ItemBasicDraft = {
  imageEnabled?: boolean;
  orderCustomization?: MenuOrderCustomization;
  categoryId?: string;
  pageId?: string;
  isNew?: boolean;
  imageUrl?: string | null;
  imagePath?: string | null;
  imageAction?: "keep" | "replace" | "delete";
  name: string;
  setName: string;
  description: string;
  originInfo: string;
  price: string;
  priceLabel: string;
  singlePriceInputMode?: SinglePriceInputMode;
  priceNote?: string;
  badgeLabel: string;
  visible: boolean;
  sortOrder: number;
  portionLabel?: string;
  priceVisible?: boolean;
  priceMode?: PriceMode;
  portionVisible?: boolean;
  traitsVisible?: boolean;
  traitDrafts?: ItemTraitDraft[];
  priceOptions?: DraftPriceOption[];
  priceColumnValues?: ItemPriceColumnValueDraft[];
  timeSale?: ItemTimeSaleDraft;
  isSoldOut?: boolean;
  badgeStyleKey?: BadgeStyleKey;
  badgeBackgroundColor?: string;
  badgeTextColor?: string;
  /** Dining only: chips are outlined. */
  badgeBorderColor?: string;
};

type SinglePriceInputMode = "number" | "text";

type AiMenuCleanupItem = {
  name: string;
  price: number | null;
  price_label: string;
  description: string;
  badge_label: string;
};

function createCafeAStarterResetClientDraftId(kind: Parameters<CafeAStarterResetIdFactory>[0], key: string, index: number) {
  const randomId = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  if (kind === "widget") return randomId;
  const suffix = key.replace(/[^a-z0-9_-]+/gi, "-").replace(/^-+|-+$/g, "").toLowerCase() || String(index + 1);
  return `temp-${kind}-starter-${suffix}-${randomId}`;
}

type AiMenuCleanupCategory = {
  name: string;
  description: string;
  items: AiMenuCleanupItem[];
};

type AiMenuCleanupResult = {
  categories: AiMenuCleanupCategory[];
};
type ItemTraitDraft = {
  id?: string;
  label: string;
  value: number;
  visible: boolean;
  sortOrder: number;
  maxValue?: number;
};
type PriceMode = "single" | "options";
type ItemTimeSaleDraft = {
  clientKey?: string;
  promotionId?: string | null;
  enabled: boolean;
  name: string;
  salePrice: string;
  targets?: ItemTimeSaleTargetDraft[];
  startsAt: string;
  endsAt: string;
  scheduleType: TimeSaleScheduleType;
  dailyStartTime: string;
  dailyEndTime: string;
  timeDisplayMode: TimeSaleDisplayMode;
  displayText: string;
  badgeText: string;
  badgeBackgroundColor: string;
  badgeTextColor?: string;
  active: boolean;
};
type ItemTimeSaleTargetDraft = {
  targetId?: string | null;
  itemId?: string;
  priceColumnId: string | null;
  salePrice: string;
  salePriceLabel?: string | null;
  visible: boolean;
};
type ItemBasicDraftPatch = Omit<Partial<ItemBasicDraft>, "timeSale"> & {
  timeSale?: Partial<ItemTimeSaleDraft>;
};
type DraftPriceOption = {
  id: string;
  label: string;
  price: string;
  priceLabel: string;
  visible: boolean;
  sortOrder: number;
};
type ItemPriceColumnValueDraft = {
  id?: string;
  priceColumnId: string;
  price: string;
  priceLabel: string;
  visible: boolean;
  sortOrder: number;
};

const MENU_TIME_SALE_SAVE_PAYLOAD_FIELD = "time_sale_save_payload";
type DisplayVideoUploadState =
  | { type: "idle"; message: string | null }
  | { type: "loading"; message: string }
  | { type: "success"; message: string }
  | { type: "error"; message: string };

function normalizeDraftPriceOptionLabels(labels: readonly string[] | undefined, maxOptions: number = MENU_LIMITS.maxPriceOptionsPerItem) {
  const seen = new Set<string>();

  return (labels ?? [])
    .map((label) => label.trim())
    .filter((label) => {
      if (!label) return false;
      const key = label.toLocaleUpperCase("ko-KR");
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, maxOptions);
}

function getCategoryPriceColumnKey(label: string, index: number) {
  const slug = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

  return slug || `column_${index + 1}`;
}

function normalizeCategoryPriceColumnDrafts(
  columns: readonly Partial<CategoryPriceColumnDraft>[] | undefined,
  maxColumns = 3
): CategoryPriceColumnDraft[] {
  return (columns ?? []).slice(0, maxColumns).map((column, index) => {
    const label = normalizeDraftText(column.label);
    return {
      id: normalizeDraftText(column.id) || undefined,
      key: normalizeDraftText(column.key) || getCategoryPriceColumnKey(label, index),
      label,
      visible: normalizeDraftBoolean(column.visible),
      sortOrder: Number.isFinite(Number(column.sortOrder)) ? Number(column.sortOrder) : index,
    };
  });
}

function copyCategoryPriceColumnDrafts(columns: readonly Partial<CategoryPriceColumnDraft>[] | undefined) {
  const idMap = new Map<string, string>();
  const copies = normalizeCategoryPriceColumnDrafts(columns).map((column, index) => {
    const id = crypto.randomUUID();
    if (column.visible && column.id) idMap.set(column.id, id);
    return { ...column, id, sortOrder: index };
  });
  return { columns: copies, idMap };
}

function copyScopedItemOptions(item: MenuItem, draft: ItemBasicDraft | undefined, columnIds: ReadonlyMap<string, string>) {
  const customization = draft?.orderCustomization ?? readMenuOrderCustomization(item.order_customization);
  if (customization.groups?.length) {
    const priceColumnValues = customization.groups.some(group => group.priceColumnIds)
      ? copyItemPriceColumnValueDrafts(draft?.priceColumnValues ?? item.priceColumnValues).flatMap(value => {
          const id = columnIds.get(value.priceColumnId);
          return id ? [{ ...value, priceColumnId: id }] : [];
        })
      : [];
    return {
      orderCustomization: {
        ...customization,
        groups: customization.groups.map(({ priceColumnIds, ...group }) => {
          const ids = priceColumnIds?.flatMap(id => {
            const copy = columnIds.get(id);
            return copy ? [copy] : [];
          });
          return ids?.length ? { ...group, priceColumnIds: ids } : group;
        }),
      },
      priceColumnValues,
    };
  }
  if (!customization.priceColumnIds) return { orderCustomization: customization, priceColumnValues: [] };

  const priceColumnValues = copyItemPriceColumnValueDrafts(draft?.priceColumnValues ?? item.priceColumnValues).flatMap(value => {
    const id = columnIds.get(value.priceColumnId);
    return id ? [{ ...value, priceColumnId: id }] : [];
  });
  const priceColumnIds = customization.priceColumnIds.flatMap(id => {
    const copy = columnIds.get(id);
    return copy && priceColumnValues.some(value => value.priceColumnId === copy && value.visible && value.price) ? [copy] : [];
  });
  return {
    orderCustomization: priceColumnIds.length ? { ...customization, priceColumnIds } : undefined,
    priceColumnValues,
  };
}

function createCategoryPriceColumnDraft(index: number): CategoryPriceColumnDraft {
  return {
    id: crypto.randomUUID(),
    key: `column_${index + 1}`,
    label: "",
    visible: true,
    sortOrder: index,
  };
}

function getCategoryPriceColumnValidationMessage(columns: readonly CategoryPriceColumnDraft[], maxColumns = 3) {
  if (columns.length > maxColumns) return `가격 옵션 컬럼은 최대 ${maxColumns}개까지 사용할 수 있어요.`;

  const labelSet = new Set<string>();
  const keySet = new Set<string>();
  for (const column of columns) {
    const label = normalizeDraftText(column.label);
    if (!label) return "가격 옵션 컬럼 이름을 입력해 주세요.";
    const labelKey = label.toLocaleUpperCase("ko-KR");
    if (labelSet.has(labelKey)) return "가격 옵션 컬럼 이름은 중복될 수 없어요.";
    labelSet.add(labelKey);

    const key = normalizeDraftText(column.key) || getCategoryPriceColumnKey(label, column.sortOrder);
    if (keySet.has(key)) return "가격 옵션 컬럼 내부 키가 중복됐어요.";
    keySet.add(key);
  }

  return "";
}

function areCategoryPriceColumnDraftsEqual(
  left: readonly Partial<CategoryPriceColumnDraft>[] | undefined,
  right: readonly Partial<CategoryPriceColumnDraft>[] | undefined
) {
  return JSON.stringify(normalizeCategoryPriceColumnDrafts(left)) === JSON.stringify(normalizeCategoryPriceColumnDrafts(right));
}

function normalizeItemPriceColumnValueDrafts(
  values: readonly Partial<ItemPriceColumnValueDraft>[] | undefined
): ItemPriceColumnValueDraft[] {
  return (values ?? [])
    .map((value, index) => ({
      id: normalizeDraftText(value.id) || undefined,
      priceColumnId: normalizeDraftText(value.priceColumnId),
      price: normalizeDraftText(value.price),
      priceLabel: normalizeDraftText(value.priceLabel),
      visible: normalizeDraftBoolean(value.visible),
      sortOrder: Number.isFinite(Number(value.sortOrder)) ? Number(value.sortOrder) : index,
    }))
    .filter((value) => value.priceColumnId)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.priceColumnId.localeCompare(b.priceColumnId));
}

function getItemPriceColumnValuesForColumns(
  values: readonly Partial<ItemPriceColumnValueDraft>[] | undefined,
  columns: readonly Partial<CategoryPriceColumnDraft>[] | undefined
): ItemPriceColumnValueDraft[] {
  const normalizedValues = normalizeItemPriceColumnValueDrafts(values);
  const valueByColumnId = new Map(normalizedValues.map((value) => [value.priceColumnId, value]));

  return normalizeCategoryPriceColumnDrafts(columns)
    .filter((column) => column.visible && column.id)
    .map((column, index) => {
      const source = valueByColumnId.get(column.id ?? "");
      return {
        id: source?.id,
        priceColumnId: column.id ?? "",
        price: source?.price ?? "",
        priceLabel: source?.priceLabel ?? "",
        visible: Boolean(normalizeDraftText(source?.price)),
        sortOrder: index,
      };
    });
}

function areItemPriceColumnValueDraftsEqual(
  left: readonly Partial<ItemPriceColumnValueDraft>[] | undefined,
  right: readonly Partial<ItemPriceColumnValueDraft>[] | undefined
) {
  return JSON.stringify(normalizeItemPriceColumnValueDrafts(left)) === JSON.stringify(normalizeItemPriceColumnValueDrafts(right));
}

function copyItemPriceColumnValueDrafts(values: readonly Partial<ItemPriceColumnValueDraft>[] | undefined) {
  return normalizeItemPriceColumnValueDrafts(values).map((value, index) => ({
    ...value,
    id: undefined,
    sortOrder: index,
  }));
}

function toDraftPriceOptionFromColumn(label: string, index: number, source?: DraftPriceOption | MenuItemPriceOption | null): DraftPriceOption {
  const sourcePrice = source && "price" in source && source.price != null ? String(source.price) : "";
  const sourcePriceLabel = source && "price_label" in source ? source.price_label ?? "" : source && "priceLabel" in source ? source.priceLabel : "";

  return {
    id: source && "id" in source ? source.id : `display-price-column-${index}-${label}`,
    label,
    price: sourcePrice,
    priceLabel: sourcePriceLabel,
    visible: source && "visible" in source ? source.visible : true,
    sortOrder: index,
  };
}

function getPriceOptionSortOrder(option: DraftPriceOption | MenuItemPriceOption) {
  return "sortOrder" in option ? option.sortOrder : option.sort_order;
}

const MOBILE_ITEM_EDITOR_QUERY = "(width < 64rem)";
const PC_TABLET_LAYOUT_MODE_OPTION_LABELS = {
  orderedBalancedFit: {
    title: "묶음형 자동 배치",
    description: "카테고리 묶음을 유지하면서 화면에 균형 있게 배치해요.",
  },
  orderedFit: {
    title: "채움형 배치",
    description: "등록한 순서대로 메뉴를 이어서 배치해요.",
  },
} as const satisfies Record<PcTabletLayoutMode, { title: string; description: string }>;
const PC_TABLET_LAYOUT_MODE_OPTIONS = BASIC_LAYOUT_MODE_ORDER.map((value) => ({
  value,
  ...PC_TABLET_LAYOUT_MODE_OPTION_LABELS[value],
})) satisfies { value: PcTabletLayoutMode; title: string; description: string }[];

type MenuBuilderSavedState = {
  selectedPageId?: string;
  selectedCategoryId?: string;
  editingItemId?: string;
};

function readMenuBuilderState(menuId: string): MenuBuilderSavedState {
  if (typeof window === "undefined") return {};

  try {
    const rawValue = readCompatibleSessionStorage(
      window.sessionStorage,
      artimenuSessionStorageKeys.menuEditorBuilder(menuId),
    );
    return rawValue ? (JSON.parse(rawValue) as MenuBuilderSavedState) : {};
  } catch {
    return {};
  }
}

function toItemTraitDrafts(traits: MenuItemTrait[], stripIds = false): ItemTraitDraft[] {
  return [...traits]
    .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at))
    .slice(0, MENU_LIMITS.maxTraitsPerItem)
    .map((trait) => ({
      id: stripIds ? undefined : trait.id,
      label: trait.label ?? "",
      value: trait.value ?? MENU_FIELD_LIMITS.menuItemTraits.minValue,
      visible: trait.visible,
      sortOrder: trait.sort_order,
      maxValue: trait.max_value ?? MENU_FIELD_LIMITS.menuItemTraits.defaultMaxValue,
    }));
}

function copyItemTraitDrafts(traitDrafts?: ItemTraitDraft[]) {
  return (traitDrafts ?? []).map((trait, index) => ({
    ...trait,
    id: undefined,
    sortOrder: index,
  }));
}

function normalizeDraftText(value: unknown) {
  return typeof value === "string" ? value.trim() : value == null ? "" : String(value).trim();
}

function normalizeTimeSaleDisplayTextForDraft(value: unknown) {
  const text = typeof value === "string" ? value : value == null ? "" : String(value);
  return text.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
}

function getTimeSaleManagementEntryKey(entry: Pick<MenuTimeSaleManagementDraft, "clientKey" | "promotionId">) {
  return entry.promotionId ? `promotion:${entry.promotionId}` : entry.clientKey;
}

function normalizeSinglePriceInputMode(value: unknown): SinglePriceInputMode {
  return value === "text" ? "text" : "number";
}

function getSinglePriceInputMode(draft?: Partial<ItemBasicDraft> | null, item?: MenuItem | null): SinglePriceInputMode {
  if (draft?.singlePriceInputMode) {
    return normalizeSinglePriceInputMode(draft.singlePriceInputMode);
  }

  const priceLabel = normalizeDraftText(draft?.priceLabel ?? item?.price_label ?? "");
  const rawPrice = normalizeDraftText(draft?.price ?? (item?.price == null ? "" : String(item.price)));
  const numericPrice = rawPrice ? Number(rawPrice) : null;
  const hasNumericPrice = Number.isFinite(numericPrice) && numericPrice != null && numericPrice > 0;
  return priceLabel && !hasNumericPrice ? "text" : "number";
}

function normalizeDraftBoolean(value: unknown, fallback = true) {
  return typeof value === "boolean" ? value : fallback;
}

function normalizeDraftNumberText(value: unknown) {
  const text = normalizeDraftText(value);
  if (!text) return "0";
  const numericValue = Number(text);
  return Number.isFinite(numericValue) ? String(numericValue) : text;
}

function toDraftPriceOption(option: MenuItemPriceOption, index: number): DraftPriceOption {
  return {
    id: option.id,
    label: option.label,
    price: option.price == null ? "" : String(option.price),
    priceLabel: option.price_label ?? "",
    visible: option.visible,
    sortOrder: option.sort_order ?? index,
  };
}

function toItemTimeSaleDraft(timeSale?: MenuEditorTimeSale | null): ItemTimeSaleDraft | undefined {
  const promotionItem = timeSale?.item;
  if (!timeSale || !promotionItem) return undefined;
  const targets = (timeSale.items.length > 0 ? timeSale.items : [promotionItem])
    .filter((item) => item.visible !== false)
    .map((item) => ({
      targetId: item.id,
      itemId: item.menuItemId,
      priceColumnId: item.priceColumnId,
      salePrice: item.salePriceLabel?.trim() || (item.salePrice == null ? "" : String(item.salePrice)),
      salePriceLabel: item.salePriceLabel,
      visible: item.visible,
    }));
  const singleTarget = targets.find((target) => target.priceColumnId === null) ?? targets[0];

  return {
    clientKey: `promotion:${timeSale.id}`,
    promotionId: timeSale.id,
    enabled: isSavedTimeSaleSwitchedOn(timeSale),
    name: timeSale.name || "타임세일",
    salePrice: singleTarget?.salePrice ?? "",
    targets,
    startsAt: toLocalDateTimeInputValue(timeSale.startsAt),
    endsAt: toLocalDateTimeInputValue(timeSale.endsAt),
    scheduleType: normalizeTimeSaleScheduleType(timeSale.scheduleType),
    dailyStartTime: timeSale.dailyStartTime?.slice(0, 5) ?? "",
    dailyEndTime: timeSale.dailyEndTime?.slice(0, 5) ?? "",
    timeDisplayMode: timeSale.timeDisplayMode ?? DEFAULT_TIME_SALE_DISPLAY_MODE,
    displayText: timeSale.displayText ?? "",
    badgeText: timeSale.badgeText || DEFAULT_TIME_SALE_BADGE_TEXT,
    badgeBackgroundColor: normalizeTimeSaleBadgeBackgroundColor(timeSale.badgeBackgroundColor),
    badgeTextColor: timeSale.badgeTextColor,
    active: timeSale.active,
  };
}

function toTimeSaleManagementTargetDraft(
  target: MenuEditorTimeSale["items"][number]
): MenuTimeSaleManagementTargetDraft {
  return {
    targetId: target.id,
    itemId: target.menuItemId,
    priceColumnId: target.priceColumnId,
    salePrice: target.salePriceLabel?.trim() || (target.salePrice == null ? "" : String(target.salePrice)),
    salePriceLabel: target.salePriceLabel,
    visible: target.visible,
  };
}

function toTimeSaleManagementDraft(timeSale: MenuEditorTimeSale): MenuTimeSaleManagementDraft | null {
  const targets = (timeSale.items.length > 0 ? timeSale.items : timeSale.item ? [timeSale.item] : [])
    .map(toTimeSaleManagementTargetDraft);
  if (targets.length === 0) return null;

  return {
    clientKey: `promotion:${timeSale.id}`,
    promotionId: timeSale.id,
    enabled: targets.some((target) => target.visible !== false),
    name: timeSale.name || "타임세일",
    active: timeSale.active,
    startsAt: toLocalDateTimeInputValue(timeSale.startsAt),
    endsAt: toLocalDateTimeInputValue(timeSale.endsAt),
    scheduleType: normalizeTimeSaleScheduleType(timeSale.scheduleType),
    dailyStartTime: timeSale.dailyStartTime?.slice(0, 5) ?? null,
    dailyEndTime: timeSale.dailyEndTime?.slice(0, 5) ?? null,
    timeDisplayMode: normalizeTimeSaleDisplayMode(timeSale.timeDisplayMode),
    displayText: timeSale.displayText ?? null,
    badgeText: timeSale.badgeText || DEFAULT_TIME_SALE_BADGE_TEXT,
    badgeBackgroundColor: normalizeTimeSaleBadgeBackgroundColor(timeSale.badgeBackgroundColor),
    badgeTextColor: timeSale.badgeTextColor,
    targets,
  };
}

function toTimeSaleManagementDraftFromItemDraft(
  ownerItemId: string,
  draft: ItemTimeSaleDraft
): MenuTimeSaleManagementDraft | null {
  const targets = (draft.targets && draft.targets.length > 0
    ? draft.targets
    : [{
        itemId: ownerItemId,
        priceColumnId: null,
        salePrice: draft.salePrice,
        salePriceLabel: null,
        visible: true,
      } satisfies ItemTimeSaleTargetDraft]
  )
    .map((target) => ({
      targetId: target.targetId ?? null,
      itemId: target.itemId || ownerItemId,
      priceColumnId: target.priceColumnId,
      salePrice: target.salePrice,
      salePriceLabel: target.salePriceLabel ?? null,
      visible: target.visible,
    }))
    .filter((target) => target.itemId);
  if (targets.length === 0) return null;

  const scheduleType = normalizeTimeSaleScheduleType(draft.scheduleType);
  const timeDisplayMode = normalizeTimeSaleDisplayMode(draft.timeDisplayMode);

  return {
    clientKey: normalizeDraftText(draft.clientKey) || (draft.promotionId ? `promotion:${draft.promotionId}` : `item:${ownerItemId}`),
    promotionId: normalizeDraftText(draft.promotionId) || null,
    enabled: Boolean(draft.enabled),
    name: normalizeDraftText(draft.name) || "타임세일",
    active: draft.enabled === false ? false : draft.active !== false,
    startsAt: normalizeDraftText(draft.startsAt),
    endsAt: normalizeDraftText(draft.endsAt),
    scheduleType,
    dailyStartTime: scheduleType === "daily_window" ? normalizeDailyTime(draft.dailyStartTime)?.slice(0, 5) ?? null : null,
    dailyEndTime: scheduleType === "daily_window" ? normalizeDailyTime(draft.dailyEndTime)?.slice(0, 5) ?? null : null,
    timeDisplayMode,
    displayText:
      timeDisplayMode === "message" || timeDisplayMode === "message_and_countdown"
        ? normalizeTimeSaleDisplayTextForDraft(draft.displayText) || null
        : null,
    badgeText: normalizeDraftText(draft.badgeText) || DEFAULT_TIME_SALE_BADGE_TEXT,
    badgeBackgroundColor: normalizeTimeSaleBadgeBackgroundColor(draft.badgeBackgroundColor),
    badgeTextColor: draft.badgeTextColor,
    targets,
  };
}

function toTimeSaleManagementDraftFromStarterReset(
  timeSale: CafeAStarterResetSnapshot["timeSales"][number]
): MenuTimeSaleManagementDraft {
  return {
    clientKey: `starter:${timeSale.presetKey}`,
    promotionId: null,
    enabled: true,
    name: timeSale.name || "타임세일",
    active: timeSale.active,
    startsAt: toLocalDateTimeInputValue(timeSale.startsAt),
    endsAt: toLocalDateTimeInputValue(timeSale.endsAt),
    scheduleType: normalizeTimeSaleScheduleType(timeSale.scheduleType),
    dailyStartTime: timeSale.dailyStartTime?.slice(0, 5) ?? null,
    dailyEndTime: timeSale.dailyEndTime?.slice(0, 5) ?? null,
    timeDisplayMode: normalizeTimeSaleDisplayMode(timeSale.timeDisplayMode),
    displayText: timeSale.timeDisplayText ?? null,
    badgeText: timeSale.badgeText || DEFAULT_TIME_SALE_BADGE_TEXT,
    badgeBackgroundColor: normalizeTimeSaleBadgeBackgroundColor(timeSale.badgeBackgroundColor),
    badgeTextColor: timeSale.badgeTextColor,
    targets: timeSale.targets.map((target) => ({
      targetId: null,
      itemId: target.itemId,
      priceColumnId: target.priceColumnId,
      salePrice: target.salePrice,
      salePriceLabel: target.salePriceLabel,
      visible: target.visible,
    })),
  };
}

function normalizeItemTimeSaleDraft(value?: ItemTimeSaleDraft) {
  if (!value) {
    return null;
  }

  const scheduleType = normalizeTimeSaleScheduleType(value.scheduleType);
  const timeDisplayMode = normalizeTimeSaleDisplayMode(value.timeDisplayMode);
  const dailyStartTime = scheduleType === "daily_window" ? normalizeDailyTime(value.dailyStartTime)?.slice(0, 5) ?? "" : "";
  const dailyEndTime = scheduleType === "daily_window" ? normalizeDailyTime(value.dailyEndTime)?.slice(0, 5) ?? "" : "";
  const displayText =
    timeDisplayMode === "message" || timeDisplayMode === "message_and_countdown"
      ? normalizeTimeSaleDisplayTextForDraft(value.displayText)
      : "";

  return {
    clientKey: normalizeDraftText(value.clientKey),
    promotionId: normalizeDraftText(value.promotionId) || null,
    enabled: Boolean(value.enabled),
    name: normalizeDraftText(value.name) || "타임세일",
    salePrice: normalizeDraftText(value.salePrice),
    targets: (value.targets ?? [])
      .map((target) => ({
        targetId: normalizeDraftText(target.targetId) || null,
        itemId: normalizeDraftText(target.itemId),
        priceColumnId: target.priceColumnId ?? null,
        salePrice: normalizeDraftText(target.salePrice),
        salePriceLabel: normalizeDraftText(target.salePriceLabel ?? "") || null,
        visible: normalizeDraftBoolean(target.visible),
      }))
      .filter((target) => target.visible && target.salePrice)
      .sort((a, b) => `${a.itemId}:${a.priceColumnId ?? ""}`.localeCompare(`${b.itemId}:${b.priceColumnId ?? ""}`)),
    startsAt: normalizeDraftText(value.startsAt),
    endsAt: normalizeDraftText(value.endsAt),
    scheduleType,
    dailyStartTime,
    dailyEndTime,
    timeDisplayMode,
    displayText,
    badgeText: normalizeDraftText(value.badgeText) || DEFAULT_TIME_SALE_BADGE_TEXT,
    badgeBackgroundColor: normalizeTimeSaleBadgeBackgroundColor(value.badgeBackgroundColor),
    badgeTextColor: value.badgeTextColor,
    active: Boolean(value.active),
  };
}

function areItemTimeSaleDraftsEqual(left?: ItemTimeSaleDraft, right?: ItemTimeSaleDraft) {
  return JSON.stringify(normalizeItemTimeSaleDraft(left)) === JSON.stringify(normalizeItemTimeSaleDraft(right));
}

function normalizeDraftPriceOptions(options: DraftPriceOption[] | undefined) {
  return (options ?? [])
    .map((option, index) => ({
      id: option.id,
      label: normalizeDraftText(option.label),
      price: normalizeDraftText(option.price),
      priceLabel: normalizeDraftText(option.priceLabel),
      visible: normalizeDraftBoolean(option.visible),
      sortOrder: Number.isFinite(Number(option.sortOrder)) ? Number(option.sortOrder) : index,
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label, "ko"));
}

function areDraftPriceOptionsEqual(left?: DraftPriceOption[], right?: DraftPriceOption[]) {
  return JSON.stringify(normalizeDraftPriceOptions(left)) === JSON.stringify(normalizeDraftPriceOptions(right));
}

/** Basic editor renewal: file-local field helpers render components/renewal markup (am-*) inside this provider. */
const AmFieldsContext = createContext(false);
/** 텍스트칩 colours the item pane starts from: Dining's outlined chips and a sale colour shared by every sale. */
type ChipEditor = { dining?: DiningChipEditorColors; sale: { background?: string; text?: string } };
const NO_CHIP_EDITOR: ChipEditor = { sale: {} };
const ChipEditorContext = createContext<ChipEditor>(NO_CHIP_EDITOR);
const useAmFields = () => useContext(AmFieldsContext);

function AmCountText({ length, max }: { length: number; max: number }) {
  return <span className="am-counter" data-over={length > max || undefined}>{length}/{max}</span>;
}

function AmFieldHead({ htmlFor, label, required, help, length, max, action }: { htmlFor?: string; label: ReactNode; required?: boolean; help?: ReactNode; length?: number; max?: number; action?: ReactNode }) {
  const text = <>{label}{required && <b aria-hidden="true"> *</b>}</>;
  return <div className="am-label-row">
    <span className="am-label">
      {htmlFor ? <label htmlFor={htmlFor}>{text}</label> : <span>{text}</span>}
      {help && <InfoTooltip label={`${typeof label === "string" ? label : "입력"} 안내`}>{help}</InfoTooltip>}
    </span>
    {(action || typeof max === "number") && <span className="am-label-action">{action}{typeof max === "number" && <AmCountText length={length ?? 0} max={max} />}</span>}
  </div>;
}

function FieldLabel({ children, required = false }: { children: ReactNode; required?: boolean }) {
  const renewal = useAmFields();
  if (renewal) return <span className="am-label am-field-label">{children}{required && <b aria-hidden="true"> *</b>}</span>;
  return (
    <label className="text-support font-medium uppercase text-zinc-600">
      {children}
      {required && <span className="ml-1 text-red-500">*</span>}
    </label>
  );
}

function PromotionPageHelpText() {
  return (
    <>
      프로모션 페이지는 이미지 또는 영상으로 매장 소식과 이벤트를 보여주는 화면이에요.
      <br />
      이 페이지에는 메뉴 카테고리와 메뉴 아이템을 추가하지 않아요.
    </>
  );
}

function LabelWithHelp({ children, help }: { children: ReactNode; help: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span>{children}</span>
      <HelpTooltip label={`${children} 도움말`}>{help}</HelpTooltip>
    </span>
  );
}

function TextInput({ helperText, className, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { helperText?: ReactNode }) {
  const initialValue = props.value ?? props.defaultValue ?? "";
  const [currentLength, setCurrentLength] = useState(String(initialValue).length);
  const renewal = useAmFields();
  if (renewal) return <>
    <input {...props} className="am-input" onChange={(event) => { setCurrentLength(event.target.value.length); props.onChange?.(event); }} />
    {(helperText || props.maxLength) && <div className="am-field-foot"><span className="am-caption">{helperText}</span>{props.maxLength && <AmCountText length={currentLength} max={props.maxLength} />}</div>}
  </>;

  return (
    <>
      <input
        {...props}
        onChange={(event) => {
          setCurrentLength(event.target.value.length);
          props.onChange?.(event);
        }}
        className={`site-field mt-2 w-full rounded-lg border border-zinc-200 bg-white px-4 py-3 text-copy font-semibold text-zinc-900 outline-none transition invalid:border-red-200 focus:border-zinc-950 invalid:focus:border-red-500 disabled:bg-zinc-100 disabled:text-zinc-600 ${
          className ?? ""
        }`}
      />
      {(helperText || props.maxLength) && (
        <div className="mt-2 flex items-start justify-between gap-3 type-footnote text-zinc-600">
          <span className="break-keep">{helperText}</span>
          {props.maxLength && <span className="shrink-0">{currentLength} / {props.maxLength}</span>}
        </div>
      )}
    </>
  );
}

function TextArea({ helperText, className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { helperText?: ReactNode }) {
  const initialValue = props.value ?? props.defaultValue ?? "";
  const [currentLength, setCurrentLength] = useState(String(initialValue).length);
  const renewal = useAmFields();
  if (renewal) return <>
    <textarea {...props} className="am-textarea" onChange={(event) => { setCurrentLength(event.target.value.length); props.onChange?.(event); }} />
    {(helperText || props.maxLength) && <div className="am-field-foot"><span className="am-caption">{helperText}</span>{props.maxLength && <AmCountText length={currentLength} max={props.maxLength} />}</div>}
  </>;

  return (
    <>
      <textarea
        {...props}
        onChange={(event) => {
          setCurrentLength(event.target.value.length);
          props.onChange?.(event);
        }}
        className={`site-field mt-2 min-h-24 w-full rounded-lg border border-zinc-200 bg-white px-4 py-3 text-copy font-semibold text-zinc-900 outline-none transition invalid:border-red-200 focus:border-zinc-950 invalid:focus:border-red-500 ${
          className ?? ""
        }`}
      />
      {(helperText || props.maxLength) && (
        <div className="mt-2 flex items-start justify-between gap-3 type-footnote text-zinc-600">
          <span className="break-keep">{helperText}</span>
          {props.maxLength && <span className="shrink-0">{currentLength} / {props.maxLength}</span>}
        </div>
      )}
    </>
  );
}

function ValidatedTextInput({
  name,
  label,
  defaultValue = "",
  placeholder,
  required,
  requiredIndicator,
  maxLength,
  type = "text",
  min,
  max,
  step,
  inputMode,
  helperText,
  errorText,
  form,
  onValueChange,
}: {
  name: string;
  label: string;
  defaultValue?: string | number | null;
  placeholder: string;
  required?: boolean;
  requiredIndicator?: boolean;
  maxLength?: number;
  type?: React.HTMLInputTypeAttribute;
  min?: number;
  max?: number;
  step?: number;
  inputMode?: InputHTMLAttributes<HTMLInputElement>["inputMode"];
  helperText?: string;
  errorText?: string;
  form?: string;
  onValueChange?: (value: string) => void;
}) {
  const [value, setValue] = useState(defaultValue == null ? "" : String(defaultValue));
  const isTooLong = typeof maxLength === "number" && value.length > maxLength;
  const isMissing = Boolean(required && !value.trim());
  const hasError = Boolean(errorText) || isTooLong || isMissing;
  const renewal = useAmFields();
  const inputId = useId();
  if (renewal) {
    const message = errorText ?? (isMissing ? `${josa(label, "은")} 필수 입력이에요.` : isTooLong ? `최대 ${maxLength}자까지 입력 가능해요.` : "");
    return <div className="am-field">
      {label && <AmFieldHead htmlFor={inputId} label={label} required={Boolean(required || requiredIndicator)} help={helperText} length={value.length} max={maxLength} />}
      <input id={inputId} name={name} aria-label={label ? undefined : name} form={form} type={type} value={value} min={min} max={max} step={step} inputMode={inputMode} maxLength={maxLength} placeholder={placeholder} required={required} aria-invalid={hasError || undefined} aria-describedby={message ? `${inputId}-error` : undefined} className="am-input"
        onChange={(event) => { setValue(event.target.value); onValueChange?.(event.target.value); }} />
      {message && <p id={`${inputId}-error`} className="am-error">{message}</p>}
    </div>;
  }

  return (
    <div>
      <FieldLabel required={Boolean(required || requiredIndicator)}>{label}</FieldLabel>
      <input
        name={name}
        aria-label={label || undefined}
        form={form}
        type={type}
        value={value}
        min={min}
        max={max}
        step={step}
        inputMode={inputMode}
        maxLength={maxLength}
        placeholder={placeholder}
        required={required}
        onChange={(event) => {
          setValue(event.target.value);
          onValueChange?.(event.target.value);
        }}
        className={`site-field mt-2 w-full rounded-lg border bg-white px-4 py-3 text-copy font-semibold text-zinc-900 outline-none transition ${
          hasError ? "border-red-200 focus:border-red-500" : "border-zinc-200 focus:border-zinc-950"
        }`}
      />
      <div className="mt-2 flex items-center justify-between gap-3 type-footnote">
        <span className={hasError ? "text-red-600" : "text-zinc-600"}>
          {errorText ?? (isMissing ? `${josa(label, "은")} 필수 입력이에요.` : isTooLong ? `최대 ${maxLength}자까지 입력 가능해요.` : helperText ?? "")}
        </span>
        {typeof maxLength === "number" && <span className={isTooLong ? "text-red-600" : "text-zinc-600"}>{value.length} / {maxLength}</span>}
      </div>
    </div>
  );
}

function ValidatedTextArea({
  name,
  label,
  value: controlledValue,
  defaultValue = "",
  placeholder,
  maxLength,
  helperText,
  form,
  onValueChange,
}: {
  name: string;
  label: string;
  value?: string;
  defaultValue?: string | null;
  placeholder: string;
  maxLength: number;
  helperText?: string;
  form?: string;
  onValueChange?: (value: string) => void;
}) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue ?? "");
  const value = controlledValue ?? uncontrolledValue;
  const isTooLong = value.length > maxLength;
  const renewal = useAmFields();
  const inputId = useId();
  if (renewal) return <div className="am-field">
    {label && <AmFieldHead htmlFor={inputId} label={label} help={helperText} length={value.length} max={maxLength} />}
    <textarea id={inputId} name={name} aria-label={label ? undefined : name} form={form} value={value} maxLength={maxLength} placeholder={placeholder} aria-invalid={isTooLong || undefined} className="am-textarea"
      onChange={(event) => { if (controlledValue === undefined) setUncontrolledValue(event.target.value); onValueChange?.(event.target.value); }} />
    {!label && <div className="am-field-foot"><span className="am-caption">{helperText}</span><AmCountText length={value.length} max={maxLength} /></div>}
    {isTooLong && <p className="am-error">최대 {maxLength}자까지 입력 가능해요.</p>}
  </div>;

  return (
    <div>
      {label ? <FieldLabel>{label}</FieldLabel> : null}
      <textarea
        name={name}
        aria-label={label || undefined}
        form={form}
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(event) => {
          if (controlledValue === undefined) setUncontrolledValue(event.target.value);
          onValueChange?.(event.target.value);
        }}
        className={`site-field mt-2 min-h-24 w-full rounded-lg border bg-white px-4 py-3 text-copy font-semibold text-zinc-900 outline-none transition ${
          isTooLong ? "border-red-200 focus:border-red-500" : "border-zinc-200 focus:border-zinc-950"
        }`}
      />
      <div className="mt-2 flex items-center justify-between gap-3 type-footnote">
        <span className={isTooLong ? "text-red-600" : "text-zinc-600"}>{isTooLong ? `최대 ${maxLength}자까지 입력 가능해요.` : helperText ?? ""}</span>
        <span className={isTooLong ? "text-red-600" : "text-zinc-600"}>{value.length} / {maxLength}</span>
      </div>
    </div>
  );
}

function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const renewal = useAmFields();
  if (renewal) return <select {...props} className="am-select" />;
  return (
    <select
      {...props}
      className={`site-field mt-2 w-full rounded-lg border border-zinc-200 bg-white px-4 py-3 text-copy font-semibold text-zinc-900 outline-none transition focus:border-zinc-950 ${
        props.className ?? ""
      }`}
    />
  );
}

function Checkbox({
  name,
  defaultChecked,
  compact = false,
  label,
  description,
  form,
  onText,
  offText,
  canTurnOn,
  blockedMessage,
  onCheckedChange,
  variant,
}: {
  name: string;
  defaultChecked?: boolean;
  compact?: boolean;
  label: ReactNode;
  description?: ReactNode;
  form?: string;
  onText?: string;
  offText?: string;
  canTurnOn?: boolean;
  blockedMessage?: ReactNode;
  onCheckedChange?: (checked: boolean) => void;
  variant?: "row" | "tile";
}) {
  const renewal = useAmFields();
  return (
    <SwitchField
      appearance={renewal ? "renewal" : undefined}
      variant={variant}
      name={name}
      compact={compact}
      form={form}
      label={label}
      description={description}
      defaultChecked={defaultChecked}
      onText={onText}
      offText={offText}
      canTurnOn={canTurnOn}
      blockedMessage={blockedMessage}
      onCheckedChange={onCheckedChange}
    />
  );
}

function SubmitButton({
  children,
  tone = "dark",
  disabled = false,
  loading = false,
  loadingLabel,
  onSuccessfulSubmit,
  className: customClassName,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  tone?: "dark" | "light" | "danger" | "final";
  loading?: boolean;
  loadingLabel?: string;
  onSuccessfulSubmit?: (message: string) => void;
}) {
  const { pending } = useFormStatus();
  const wasPendingRef = useRef(false);
  const renewal = useAmFields();
  const enabledClassName = {
    dark: "am-btn-primary",
    light: "",
    danger: "am-btn-danger",
    final: "am-btn-primary",
  }[tone];


  const isSubmitButton = props.type !== "button";
  const isPending = isSubmitButton && pending;
  const isLoading = loading || isPending;
  const buttonDisabled = disabled || isLoading;

  useEffect(() => {
    let successFrameId = 0;

    if (wasPendingRef.current && !isPending) {
      const params = new URLSearchParams(window.location.search);
      const successMessage = params.get("message");
      const hasErrorMessage = Boolean(params.get("error"));

      if (successMessage && !hasErrorMessage) {
        successFrameId = window.requestAnimationFrame(() => {
          onSuccessfulSubmit?.(successMessage);
        });
      }
    }

    wasPendingRef.current = isPending;

    return () => {
      window.cancelAnimationFrame(successFrameId);
    };
  }, [isPending, onSuccessfulSubmit]);

  return (
    <button
      type="submit"
      disabled={buttonDisabled}
      {...props}
      className={renewal ? ["am-btn", (tone === "dark" || tone === "final") && "am-btn-primary", tone === "danger" && "am-btn-danger", customClassName].filter(Boolean).join(" ") : `am-btn ${enabledClassName} ${customClassName ?? ""}`}
    >
      {isLoading ? (
        <>
          <LoadingSpinner className="h-4 w-4" />
          {loadingLabel ?? (isPending ? "저장 중..." : "처리 중...")}
        </>
      ) : (
        children
      )}
    </button>
  );
}

function FinalActionRow({ children, pending, dirty }: { children: ReactNode; pending?: boolean; dirty?: boolean }) {
  const renewal = useAmFields();
  return renewal
    ? <MenuEditorActionBar appearance="renewal" cancelLabel="수정 취소" pending={pending} dirty={dirty}>{children}</MenuEditorActionBar>
    : <MenuEditorActionBar>{children}</MenuEditorActionBar>;
}

function MenuEditorFormActions({ dock, pending, dirty, formId, children }: { dock: boolean; pending?: boolean; dirty?: boolean; formId?: string; children: ReactNode }) {
  const renewal = useAmFields();
  return dock ? <MenuEditorActionBar pending={pending} dirty={dirty} formId={formId} appearance={renewal ? "renewal" : undefined} cancelLabel={renewal ? "수정 취소" : undefined}>{children}</MenuEditorActionBar> : <div className="site-action-row" data-distribution="end">{children}</div>;
}

function HiddenMenuId({ menuId, form }: { menuId: string; form?: string }) {
  return <input type="hidden" name="menuId" value={menuId} form={form} />;
}

function BadgeSelect({
  defaultValue = "none",
  form,
  value,
  onChange,
  variant = "menu",
}: {
  defaultValue?: string | null;
  form?: string;
  value?: string;
  onChange?: (value: string) => void;
  variant?: "menu" | "price_list";
}) {
  const options = variant === "price_list" ? PRICE_LIST_BADGE_OPTIONS : MENU_BADGE_OPTIONS;
  const renewal = useAmFields();
  if (renewal) {
    const current = value ?? (defaultValue || "none");
    return <div className="am-chip-row" role="group" aria-label="메뉴아이템 배지">
      <input type="hidden" name="item_badge_label" form={form} value={current} />
      {options.map((option) => <button key={option.value} type="button" className="am-chip" aria-pressed={current === option.value} onClick={() => onChange?.(option.value)}>{option.label}</button>)}
    </div>;
  }

  return (
    <Select
      name="item_badge_label"
      aria-label="메뉴아이템 배지"
      form={form}
      value={value}
      defaultValue={value === undefined ? defaultValue || "none" : undefined}
      onChange={(event) => onChange?.(event.target.value)}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </Select>
  );
}

function ColorInput({
  name,
  form,
  value,
  onChange,
}: {
  name: string;
  form?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const colorPickerValue = /^#[0-9A-Fa-f]{6}$/.test(value) ? value : "#000000";

  return (
    <div className="mt-2 flex min-w-0 overflow-hidden rounded-none border border-zinc-200 bg-white focus-within:border-zinc-950">
      <input type="hidden" name={name} form={form} value={value} />
      <input
        type="color"
        form={form}
        value={colorPickerValue}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-11 shrink-0 cursor-pointer border-0 bg-transparent p-1"
      />
      <input
        type="text"
        form={form}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        pattern="#[0-9A-Fa-f]{6}"
        className="site-field min-w-0 flex-1 px-2 uppercase text-zinc-900"
        aria-label={name}
      />
    </div>
  );
}

function BadgeColorInlineSettings({
  formId,
  selectedBadgeLabel,
  forceStyleKey,
  badgeStyles,
  onColorChange,
  inline = false,
}: {
  formId: string;
  selectedBadgeLabel: string;
  forceStyleKey?: BadgeStyleKey;
  badgeStyles: BadgeStyles;
  inline?: boolean;
  onColorChange?: (patch: Pick<ItemBasicDraft, "badgeStyleKey" | "badgeBackgroundColor" | "badgeTextColor">) => void;
}) {
  if (!selectedBadgeLabel && !forceStyleKey) {
    return inline ? null : <p className="mt-2 break-keep type-footnote text-zinc-600">배지를 선택하면 색상을 조정할 수 있어요.</p>;
  }

  const styleKey = forceStyleKey ?? getBadgeStyleKey(selectedBadgeLabel);
  const displayLabel = selectedBadgeLabel || "직접 입력";
  const selectedStyle = badgeStyles[styleKey];
  return (
    <BadgeColorFields
      key={styleKey}
      formId={formId}
      styleKey={styleKey}
      displayLabel={displayLabel}
      selectedStyle={selectedStyle}
      onColorChange={onColorChange}
      inline={inline}
    />
  );
}

function BadgeColorFields({
  formId,
  styleKey,
  displayLabel,
  selectedStyle,
  onColorChange,
  inline = false,
}: {
  formId: string;
  styleKey: BadgeStyleKey;
  displayLabel: string;
  selectedStyle: BadgeStyle;
  inline?: boolean;
  onColorChange?: (patch: Pick<ItemBasicDraft, "badgeStyleKey" | "badgeBackgroundColor" | "badgeTextColor">) => void;
}) {
  const [backgroundColor, setBackgroundColor] = useState(selectedStyle.background_color);
  const [textColor, setTextColor] = useState(selectedStyle.text_color);
  const renewal = useAmFields();
  const previewStyle: BadgeStyle = {
    background_color: backgroundColor,
    text_color: textColor,
  };
  const guideText =
    styleKey === "default"
      ? "기타 배지 기본 색상에 적용돼요."
      : `${BADGE_STYLE_LABELS[styleKey]} 색상을 변경하면 모든 ${BADGE_STYLE_LABELS[styleKey]} 배지에 공통 적용돼요.`;

  if (inline && renewal) return (
    <div className="am-badge-colors">
      <input type="hidden" name="badge_style_key" value={styleKey} form={formId} />
      <HexColorField label="배경색" accessibleLabel="배지 배경색" form={formId} name="badge_background_color" value={backgroundColor} onChange={next => {
        setBackgroundColor(next);
        onColorChange?.({ badgeStyleKey: styleKey, badgeBackgroundColor: next, badgeTextColor: textColor });
      }} />
      <HexColorField label="글자색" accessibleLabel="배지 글자색" form={formId} name="badge_text_color" value={textColor} onChange={next => {
        setTextColor(next);
        onColorChange?.({ badgeStyleKey: styleKey, badgeBackgroundColor: backgroundColor, badgeTextColor: next });
      }} />
      <span className="am-badge-preview" style={getBadgeStyleCss(previewStyle)}>{displayLabel}</span>
      <InfoTooltip label="배지 색상 적용 범위">{guideText}</InfoTooltip>
    </div>
  );
  if (inline) return (
    <div className="site-editor-badge-colors">
      <input type="hidden" name="badge_style_key" value={styleKey} form={formId} />
      <label className="site-action-row" data-wrap="nowrap"><span className="type-caption">배경색</span><input type="color" aria-label="배지 배경색" form={formId} name="badge_background_color" value={backgroundColor} onChange={event => {
        setBackgroundColor(event.target.value);
        onColorChange?.({ badgeStyleKey: styleKey, badgeBackgroundColor: event.target.value, badgeTextColor: textColor });
      }} /></label>
      <label className="site-action-row" data-wrap="nowrap"><span className="type-caption">글자색</span><input type="color" aria-label="배지 글자색" form={formId} name="badge_text_color" value={textColor} onChange={event => {
        setTextColor(event.target.value);
        onColorChange?.({ badgeStyleKey: styleKey, badgeBackgroundColor: backgroundColor, badgeTextColor: event.target.value });
      }} /></label>
      <span className="site-badge type-caption" style={getBadgeStyleCss(previewStyle)}>{displayLabel}</span>
      <HelpTooltip label="배지 색상 적용 범위">{guideText}</HelpTooltip>
    </div>
  );
  return (
    <div className="mt-3 max-w-full min-w-0 overflow-hidden rounded-none border border-zinc-100 bg-zinc-50 p-3">
      <input type="hidden" name="badge_style_key" value={styleKey} form={formId} />
      <div className="grid min-w-0 gap-2">
        <span className="inline-flex w-fit max-w-full rounded-full px-2.5 py-1 text-support font-medium" style={getBadgeStyleCss(previewStyle)}>
          {displayLabel}
        </span>
        <p className="min-w-0 break-keep text-support font-medium leading-relaxed text-zinc-600">{guideText}</p>
      </div>
      <div className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2">
        <div>
          <FieldLabel>배경색</FieldLabel>
          <ColorInput
            name="badge_background_color"
            form={formId}
            value={backgroundColor}
            onChange={(value) => {
              setBackgroundColor(value);
              onColorChange?.({ badgeStyleKey: styleKey, badgeBackgroundColor: value, badgeTextColor: textColor });
            }}
          />
        </div>
        <div>
          <FieldLabel>글자색</FieldLabel>
          <ColorInput
            name="badge_text_color"
            form={formId}
            value={textColor}
            onChange={(value) => {
              setTextColor(value);
              onColorChange?.({ badgeStyleKey: styleKey, badgeBackgroundColor: backgroundColor, badgeTextColor: value });
            }}
          />
        </div>
      </div>
    </div>
  );
}

/** The latest choice for a chip kind wins, whichever menu it was made on. */
function withoutOtherChipDrafts(drafts: Record<string, ItemBasicDraft>, itemId: string, styleKey: BadgeStyleKey | undefined) {
  if (!styleKey || !Object.entries(drafts).some(([id, draft]) => id !== itemId && draft?.badgeStyleKey === styleKey)) return drafts;
  return Object.fromEntries(Object.entries(drafts).map(([id, draft]) => [id, id !== itemId && draft?.badgeStyleKey === styleKey
    ? { ...draft, badgeStyleKey: undefined, badgeBackgroundColor: undefined, badgeTextColor: undefined, badgeBorderColor: undefined } : draft]));
}

/** Dining chips are outlined: background (empty = transparent), border and text. Untouched colours follow the others as on the menu. */
function DiningChipColorFields({ styleKey, displayLabel, colors, onColorChange }: {
  styleKey: BadgeStyleKey;
  displayLabel: string;
  colors: DiningChipEditorColors;
  onColorChange: (patch: Pick<ItemBasicDraft, "badgeStyleKey" | "badgeBackgroundColor" | "badgeTextColor" | "badgeBorderColor">) => void;
}) {
  const saved = colors.styles[styleKey];
  const [picked, setPicked] = useState<{ background?: string; text?: string; border?: string }>(
    { background: saved?.background_color, text: saved?.text_color, border: saved?.border_color });
  const show = (style: typeof picked) => {
    const ink = style.text ?? (style.background ? getReadableTextColorForTimeSaleBadge(style.background) : colors.ink);
    return { background: style.background, text: ink, border: style.border ?? style.background ?? diningChipBorder(ink, colors.page) };
  };
  const shown = show(picked);
  const change = (patch: typeof picked) => {
    const next = { ...picked, ...patch }, visible = show(next);
    setPicked(next);
    onColorChange({ badgeStyleKey: styleKey, badgeBackgroundColor: visible.background ?? "", badgeTextColor: visible.text, badgeBorderColor: visible.border });
  };
  return <div className="am-badge-colors" data-dining-chip-colors="">
    <HexColorField label="배경색" accessibleLabel="배지 배경색" value={shown.background ?? colors.page} onChange={background => change({ background })} />
    <HexColorField label="테두리색" accessibleLabel="배지 테두리색" value={shown.border} onChange={border => change({ border })} />
    <HexColorField label="글자색" accessibleLabel="배지 글자색" value={shown.text} onChange={text => change({ text })} />
    <span className="am-badge-preview" style={{ backgroundColor: shown.background ?? colors.page, color: shown.text, boxShadow: `inset 0 0 0 1px ${shown.border}` }}>{displayLabel}</span>
    <InfoTooltip label="배지 색상 적용 범위">{styleKey === "default" ? "직접 입력한 배지와 기타 배지에 함께 적용돼요." : `모든 ${BADGE_STYLE_LABELS[styleKey]} 배지에 함께 적용돼요.`}</InfoTooltip>
  </div>;
}

function EmptyState({ children }: { children: ReactNode }) {
  return <p className="site-editor-subpanel p-6 text-center text-copy text-zinc-600">{children}</p>;
}

function getCopyName(name: string, existingNames: string[] = []) {
  const normalizedName = name.replace(/^(?:\[복사본\]\s*)+/u, "").trim();
  const baseName = `[복사본] ${normalizedName || name.trim() || "이름 없음"}`;
  const existingNameSet = new Set(existingNames.map((existingName) => existingName.trim()));

  if (!existingNameSet.has(baseName)) return baseName;

  let copyIndex = 2;
  while (existingNameSet.has(`${baseName} ${copyIndex}`)) {
    copyIndex += 1;
  }

  return `${baseName} ${copyIndex}`;
}

function cloneMenuWidgetDraft(draft: MenuWidgetDraft): MenuWidgetDraft {
  return {
    ...draft,
    settings: { ...draft.settings },
  };
}

const MENU_WIDGET_OBJECT_FIT_LABELS: Record<MenuWidgetDraft["settings"]["objectFit"], string> = {
  cover: "채우기",
  contain: "전체 보이기",
};

const MENU_WIDGET_OBJECT_POSITION_LABELS: Record<NonNullable<MenuWidgetDraft["settings"]["objectPosition"]>, string> = {
  "top-left": "상단 왼쪽",
  "top-center": "상단 가운데",
  "top-right": "상단 오른쪽",
  "center-left": "가운데 왼쪽",
  center: "정중앙",
  "center-right": "가운데 오른쪽",
  "bottom-left": "하단 왼쪽",
  "bottom-center": "하단 가운데",
  "bottom-right": "하단 오른쪽",
};

function hasWidgetEditorChanges(editor: WidgetEditorState) {
  if (editor.mode === "create" || editor.mode === "copy") return true;
  if (!editor.baseDraft) return true;
  return JSON.stringify(editor.draft) !== JSON.stringify(editor.baseDraft);
}

function getUniqueName(name: string, existingNames: string[] = []) {
  const baseName = name.trim() || "이름 없음";
  const existingNameSet = new Set(existingNames.map((existingName) => existingName.trim()).filter(Boolean));

  if (!existingNameSet.has(baseName)) return baseName;

  let nameIndex = 2;
  while (existingNameSet.has(`${baseName} ${nameIndex}`)) {
    nameIndex += 1;
  }

  return `${baseName} ${nameIndex}`;
}

function DragHandleIcon() {
  return (
    <span aria-hidden="true" className="inline-flex h-4 w-4 flex-col items-center justify-center gap-[3px]">
      <span className="h-px w-[14px] rounded-full bg-current" />
      <span className="h-px w-[14px] rounded-full bg-current" />
      <span className="h-px w-[14px] rounded-full bg-current" />
    </span>
  );
}

function PanelHeader({
  title,
  description,
  action,
}: {
  title: ReactNode;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="site-editor-panel-heading site-content-heading-row">
      <div className="site-stack-title min-w-0">
        <h3 className="type-subsection-title break-words">{title}</h3>
        {description ? <p className="type-body-sm site-copy-muted">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

function DraftNameInput({
  value,
  onChange,
  placeholder,
  level,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  level: "page" | "category";
}) {
  return (
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className={`site-field w-full rounded-md border border-dashed border-zinc-300 bg-white text-zinc-900 outline-none focus:border-zinc-950 ${
        level === "page" ? "px-3 py-2 text-copy font-medium" : "px-3 py-2 text-support font-medium"
      }`}
    />
  );
}

function DetailValue({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 overflow-hidden">
      <p className="break-words text-support font-medium uppercase text-zinc-600">{label}</p>
      <div className="mt-2 min-w-0 whitespace-pre-wrap break-words text-copy font-semibold leading-relaxed text-zinc-700">{children || <span className="text-zinc-600">입력 전</span>}</div>
    </div>
  );
}

function DisplayMenuQualityNoticeBox({ quality }: { quality: DisplayMenuPageQuality }) {
  const copy = getDisplayMenuQualityCopy(quality);
  return copy && (
    <div className="am-notice" data-tone="warning" data-outline="" role="note" data-display-quality={quality.level}>
      <strong>{copy.title}</strong>
      <span>{copy.body}</span>
    </div>
  );
}

function DraftDeleteConfirmButton({
  label = "삭제",
  title = "정말 삭제할까요?",
  description,
  disabledReason,
  isConfirming,
  onRequestConfirm,
  onConfirm,
  onCancel,
}: {
  label?: string;
  title?: string;
  description?: string;
  disabledReason?: string;
  isConfirming: boolean;
  onRequestConfirm: () => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const renewal = useAmFields();
  return (
    <>
      <button
        type="button"
        onClick={onRequestConfirm}
        aria-label={renewal ? label : undefined}
        className={renewal ? "am-btn am-btn-sm am-btn-danger" : "am-btn am-btn-danger"}
      >
        {renewal ? "삭제" : label}
      </button>
      {isConfirming && (
        <AmLayer title={title} onClose={onCancel} footer={<>
          <button type="button" onClick={onCancel} className="am-btn">취소</button>
          <button type="button" disabled={Boolean(disabledReason)} onClick={onConfirm} className="am-btn am-btn-danger-fill">삭제</button>
        </>}>
          {description && <p className="am-dialog-text">{description}</p>}
          {disabledReason && <p className="am-error">{disabledReason}</p>}
        </AmLayer>
      )}
    </>
  );
}

function MenuPageForm({
  menuId,
  page,
  count,
  formId,
  labels,
  draftTitle,
  onDraftTitleChange,
  onDraftChange,
  onDraftCommit,
  onCancel,
  cancelLabel = "취소",
  deleteAction,
  draftActionLabel,
  draftFeedback,
  draftOnly = false,
  supportsDescription = true,
  supportsDisplaySettings = false,
  supportsDisplayPromotionPages = false,
  supportsDisplayMenuLayoutTypes = false,
  supportsSplitImageText = true,
  supportsPromotionText = true,
  displaySettingsDraft,
  displayQualityNotice,
  canUseDisplayVideoUpload = false,
  supportsAubeTablePageSettings = false,
}: {
  menuId: string;
  page?: MenuPage;
  count: number;
  formId: string;
  labels: TemplateEditorLabels;
  draftTitle?: string;
  onDraftTitleChange?: (title: string) => void;
  onDraftChange?: (patch: Partial<PageBasicDraft>) => void;
  onDraftCommit?: (patch?: Partial<PageBasicDraft>) => void;
  onCancel?: () => void;
  cancelLabel?: string;
  deleteAction?: ReactNode;
  draftActionLabel?: string;
  draftFeedback?: string;
  draftOnly?: boolean;
  supportsDescription?: boolean;
  supportsDisplaySettings?: boolean;
  supportsDisplayPromotionPages?: boolean;
  supportsDisplayMenuLayoutTypes?: boolean;
  supportsSplitImageText?: boolean;
  supportsPromotionText?: boolean;
  displaySettingsDraft?: MenuPageDisplaySettings;
  displayQualityNotice?: ReactNode;
  canUseDisplayVideoUpload?: boolean;
  supportsAubeTablePageSettings?: boolean;
}) {
  const [title, setTitle] = useState(draftTitle ?? page?.title ?? `${labels.pageLabel} ${count + 1}`);
  const [description, setDescription] = useState(page?.description ?? "");
  const [descriptionVisible, setDescriptionVisible] = useState(page?.description_visible ?? false);
  const [sortOrder, setSortOrder] = useState(page?.sort_order ?? 0);
  const [layoutColumns, setLayoutColumns] = useState<1 | 2>(() => normalizeAubeTableLayoutColumns(page?.layout_columns));
  const [textAlignment, setTextAlignment] = useState<"left" | "center">(() => normalizeAubeTableTextAlignment(page?.text_alignment));
  const [displaySettings, setDisplaySettings] = useState<MenuPageDisplaySettings>(() =>
    normalizeMenuPageDisplaySettings(displaySettingsDraft ?? page?.display_settings)
  );
  const displayVideoInputRef = useRef<HTMLInputElement>(null);
  const [displayVideoUploadState, setDisplayVideoUploadState] = useState<DisplayVideoUploadState>({ type: "idle", message: null });
  const titleValue = page ? title : draftTitle !== undefined ? draftTitle : title;
  const titleInvalid = !titleValue.trim() || titleValue.length > MENU_FIELD_LIMITS.menuPages.title;
  const canUploadDisplayVideoForPage = Boolean(canUseDisplayVideoUpload && page?.id && !page.id.startsWith("temp-"));
  const displayVideoUploadMessageClassName =
    displayVideoUploadState.type === "success"
      ? "border-emerald-100 bg-emerald-50 text-emerald-700"
      : displayVideoUploadState.type === "error"
        ? "border-red-100 bg-red-50 text-red-700"
        : "border-zinc-100 bg-zinc-50 text-zinc-600";
  const isDisplayVideoUploading = displayVideoUploadState.type === "loading";
  const pageFormDirty =
    !page ||
    normalizeDraftText(titleValue) !== normalizeDraftText(page.title) ||
    (supportsDescription && normalizeDraftText(description) !== normalizeDraftText(page.description ?? "")) ||
    (supportsDescription && descriptionVisible !== (page.description_visible ?? false)) ||
    normalizeDraftNumberText(sortOrder) !== normalizeDraftNumberText(page.sort_order) ||
    (supportsAubeTablePageSettings && layoutColumns !== normalizeAubeTableLayoutColumns(page.layout_columns)) ||
    (supportsAubeTablePageSettings && textAlignment !== normalizeAubeTableTextAlignment(page.text_alignment)) ||
    (supportsDisplaySettings &&
      JSON.stringify(displaySettings) !== JSON.stringify(normalizeMenuPageDisplaySettings(page.display_settings)));

  function handleDraftCommit() {
    if (page && !pageFormDirty) return;
    onDraftTitleChange?.(titleValue);
    onDraftChange?.({
      ...(supportsDescription ? { title: titleValue, description, descriptionVisible, sortOrder } : { title: titleValue, sortOrder }),
      ...(supportsDisplaySettings ? { displaySettings } : {}),
      ...(supportsAubeTablePageSettings ? { layoutColumns, textAlignment } : {}),
    });
    onDraftCommit?.();
  }

  function updateDisplaySettings(patch: Partial<MenuPageDisplaySettings>) {
    const nextSettings = normalizeMenuPageDisplaySettings({ ...displaySettings, ...patch });
    setDisplaySettings(nextSettings);
    if (!page) onDraftChange?.({ displaySettings: nextSettings });
  }

  function updateSplitImage(patch: Partial<MenuPageDisplaySettings["splitImage"]>) {
    updateDisplaySettings({ splitImage: { ...displaySettings.splitImage, ...patch } });
  }

  function updatePromotion(patch: Partial<MenuPageDisplaySettings["promotion"]>) {
    updateDisplaySettings({ promotion: { ...displaySettings.promotion, ...patch } });
  }

  async function uploadDisplayVideoFile(file: File) {
    if (!canUploadDisplayVideoForPage || !page?.id) {
      setDisplayVideoUploadState({ type: "error", message: "이 페이지를 먼저 저장한 뒤 동영상을 업로드할 수 있어요." });
      if (displayVideoInputRef.current) {
        displayVideoInputRef.current.value = "";
      }
      return;
    }

    const validationMessage = getDisplayVideoValidationMessage(file);

    if (validationMessage) {
      setDisplayVideoUploadState({ type: "error", message: validationMessage });
      if (displayVideoInputRef.current) {
        displayVideoInputRef.current.value = "";
      }
      return;
    }

    setDisplayVideoUploadState({ type: "loading", message: "동영상을 업로드하고 있어요." });

    try {
      const result = await uploadDisplayVideo({ file, menuId, pageId: page.id });

      updatePromotion({
        mediaType: "video",
        mediaUrl: null,
        mediaPath: null,
        videoUrl: result.publicUrl,
        videoPath: result.path,
        videoSource: "upload",
        videoLoop: true,
      });
      setDisplayVideoUploadState({ type: "success", message: "동영상이 업로드됐어요. 수정 내용 반영 후 저장하면 공개 메뉴판에 반영돼요." });
      toast.success("동영상이 업로드됐어요. 수정 내용 반영 후 저장하면 공개 메뉴판에 반영돼요.");
    } catch (error) {
      setDisplayVideoUploadState({
        type: "error",
        message: error instanceof Error ? error.message : "동영상 업로드 중 오류가 발생했어요. 잠시 후 다시 시도해 주세요.",
      });
    } finally {
      if (displayVideoInputRef.current) {
        displayVideoInputRef.current.value = "";
      }
    }
  }

  return (
    <form
      id={formId}
      action={draftOnly ? undefined : page ? updateMenuPageAction : createMenuPageAction}
      onSubmit={draftOnly ? (event) => event.preventDefault() : undefined}
      className="site-section site-editor-subpanel mt-4 space-y-4 p-4"
    >
      <HiddenMenuId menuId={menuId} />
      {page && <input type="hidden" name="menuPageId" value={page.id} />}
      <div>
        <FieldLabel required>{labels.pageLabel} 이름</FieldLabel>
        <input
          name="menu_page_title"
          value={titleValue}
          maxLength={MENU_FIELD_LIMITS.menuPages.title}
          placeholder={`${labels.pageLabel} 이름을 입력하세요`}
          required
          onChange={(event) => {
            setTitle(event.target.value);
            if (!page) {
              onDraftTitleChange?.(event.target.value);
              onDraftChange?.({ title: event.target.value });
            }
          }}
          className={`site-field mt-2 w-full rounded-lg border bg-white px-4 py-3 text-copy font-semibold text-zinc-900 outline-none transition ${
            titleInvalid ? "border-red-200 focus:border-red-500" : "border-zinc-200 focus:border-zinc-950"
          }`}
        />
        <div className="mt-2 flex items-center justify-between text-support font-medium">
          <span className={titleInvalid ? "text-red-600" : "text-zinc-600"}>
            {!titleValue.trim() ? "이름은 필수 입력이에요" : titleValue.length > MENU_FIELD_LIMITS.menuPages.title ? `최대 ${MENU_FIELD_LIMITS.menuPages.title}자까지 입력 가능해요` : ""}
          </span>
          <span className={titleValue.length > MENU_FIELD_LIMITS.menuPages.title ? "text-red-600" : "text-zinc-600"}>{titleValue.length} / {MENU_FIELD_LIMITS.menuPages.title}</span>
        </div>
      </div>
      {supportsDescription && (
        <ValidatedTextArea
          name="menu_page_description"
          label={`${labels.pageLabel} 설명`}
          defaultValue={description}
          placeholder={`${labels.pageLabel} 설명을 입력하세요`}
          maxLength={MENU_FIELD_LIMITS.menuPages.description}
          helperText={descriptionVisible ? `${josa(labels.pageLabel, "을")} 설명하는 짧은 문구예요.` : "사용 안 함 상태에서는 공개 메뉴판에 설명이 표시되지 않아요."}
          onValueChange={(value) => {
            setDescription(value);
            if (!page) onDraftChange?.({ description: value });
          }}
        />
      )}
      {supportsAubeTablePageSettings && (
        <section className="site-section site-editor-subpanel p-4">
          <h4 className="type-label text-zinc-950">메뉴 페이지 배치</h4>
          <p className="mt-1 break-keep text-support font-semibold leading-relaxed text-zinc-600">
            PC와 태블릿의 열 수와 텍스트 정렬을 선택해요. 모바일에서는 항상 1열로 표시돼요.
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <FieldLabel required>배치 열</FieldLabel>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {([1, 2] as const).map((value) => (
                  <button
                    type="button"
                    key={value}
                    aria-pressed={layoutColumns === value}
                    onClick={() => {
                      setLayoutColumns(value);
                      if (!page) onDraftChange?.({ layoutColumns: value });
                    }}
                    className="site-filter"
                  >
                    {value}열
                  </button>
                ))}
              </div>
            </div>
            <div>
              <FieldLabel required>텍스트 정렬</FieldLabel>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(["left", "center"] as const).map((value) => (
                  <button
                    type="button"
                    key={value}
                    aria-pressed={textAlignment === value}
                    onClick={() => {
                      setTextAlignment(value);
                      if (!page) onDraftChange?.({ textAlignment: value });
                    }}
                    className="site-filter"
                  >
                    {value === "left" ? "왼쪽" : "가운데"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
      <ValidatedTextInput
        name="menu_page_sort_order"
        label="정렬 순서"
        type="number"
        min={0}
        step={1}
        defaultValue={sortOrder}
        placeholder="정렬 순서를 입력하세요"
        required
        helperText="숫자가 낮을수록 먼저 표시돼요."
        onValueChange={(value) => setSortOrder(Number(value))}
      />
      {supportsDisplaySettings && (
        <section className="site-section site-editor-subpanel p-4">
          <h4 className="type-label inline-flex items-center gap-2 text-zinc-950">
            <span>디스플레이 화면 설정</span>
            {displaySettings.pageType === "promotion" && (
              <HelpTooltip label="프로모션 페이지 도움말">
                <PromotionPageHelpText />
              </HelpTooltip>
            )}
          </h4>
          <p className="mt-1 break-keep text-support font-semibold leading-relaxed text-zinc-600">
            TV/모니터에 표시될 페이지 유형과 화면 구성을 설정해요. 저장 전까지 공개 화면에는 반영되지 않아요.
          </p>
          {displayQualityNotice ? <div className="mt-4">{displayQualityNotice}</div> : null}
          <div className="mt-4 grid gap-4">
            <div>
              <FieldLabel required>페이지 유형</FieldLabel>
              <div className="mt-2 grid gap-2 md:grid-cols-2">
                {DISPLAY_PAGE_TYPES.filter((type) => type === "menu" || supportsDisplayPromotionPages).map((type) => {
                  const selected = displaySettings.pageType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() =>
                        updateDisplaySettings(
                          type === "promotion"
                            ? DEFAULT_PROMOTION_PAGE_DISPLAY_SETTINGS
                            : {
                                ...displaySettings,
                                pageType: "menu",
                                menuLayoutType: displaySettings.menuLayoutType ?? DEFAULT_MENU_PAGE_DISPLAY_SETTINGS.menuLayoutType,
                              }
                        )
                      }
                      className="site-choice site-choice-control" aria-pressed={selected}
                    >
                      <span className="block text-copy font-medium">{getDisplayPageTypeLabel(type)}</span>
                      <span className="mt-1 block break-keep text-support font-semibold leading-relaxed">
                        {type === "promotion"
                          ? "신메뉴, 시즌 이벤트, 안내 포스터를 디스플레이에 보여주는 화면이에요."
                          : "카테고리와 메뉴 아이템을 보여주는 기본 메뉴 화면이에요."}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            {displaySettings.pageType === "menu" && supportsDisplayMenuLayoutTypes && (
              <div>
                <FieldLabel required>화면 구성 방식</FieldLabel>
                <div className="mt-2 grid gap-2 md:grid-cols-2">
                  {DISPLAY_MENU_LAYOUT_TYPES.map((type) => {
                    const selected = displaySettings.menuLayoutType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => updateDisplaySettings({ pageType: "menu", menuLayoutType: type })}
                        className="site-choice site-choice-control" aria-pressed={selected}
                      >
                        <span className="block text-copy font-medium">{getDisplayMenuLayoutTypeLabel(type)}</span>
                        <span className="mt-1 block break-keep text-support font-semibold leading-relaxed">
                          {type === "split_image_menu"
                            ? supportsSplitImageText
                              ? "한쪽에는 이미지와 짧은 문구를, 다른 한쪽에는 메뉴 목록을 보여주는 구성이에요."
                              : "한쪽에는 이미지를, 다른 한쪽에는 메뉴 목록을 보여주는 구성이에요."
                            : "화면 전체를 메뉴 목록으로 사용하는 구성이에요."}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {displaySettings.pageType === "menu" && displaySettings.menuLayoutType === "split_image_menu" && (
              <div className="site-section site-editor-subpanel grid gap-4 p-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <FieldLabel required>이미지 위치</FieldLabel>
                  <p className="mt-1 break-keep text-support font-semibold leading-relaxed text-zinc-600">
                    이미지와 메뉴가 50:50으로 나뉘며, 선택한 방향에 따라 이미지 위치가 바뀌어요.
                  </p>
                  <div className="mt-2 grid gap-2 md:grid-cols-2">
                    {[
                      { value: "left", label: "왼쪽에 이미지" },
                      { value: "right", label: "오른쪽에 이미지" },
                    ].map((option) => {
                      const selected = displaySettings.splitImagePosition === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => updateDisplaySettings({ splitImagePosition: option.value as MenuPageDisplaySettings["splitImagePosition"] })}
                          className="site-choice site-choice-control" aria-pressed={selected}
                        >
                          <span className="block text-copy font-medium">{option.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="md:col-span-2">
                  <ImageUploadField
                    label="분할 이미지"
                    menuId={menuId}
                    target="display-page-image-draft"
                    recordId={page?.id ?? formId}
                    currentUrl={displaySettings.splitImage.url}
                    description="이미지 + 메뉴 분할형에서 선택한 이미지 영역에 표시할 이미지를 등록해요."
                    fileGuidance={
                      <>
                        <p>JPG, PNG, WebP / 최대 10MB</p>
                        <p>권장 비율: 8:9 또는 1:1에 가까운 고해상도 이미지</p>
                        <p>분할형에서는 이미지가 화면의 절반 영역에 표시돼요.</p>
                        <p>업로드된 이미지는 화면에 맞게 자동 최적화될 수 있어요.</p>
                      </>
                    }
                    uploadSuccessMessage="새 분할 이미지는 저장 후 디스플레이 설정에 반영돼요."
                    deleteSuccessMessage="분할 이미지 삭제가 임시 반영됐어요. 저장 후 디스플레이 설정에 반영돼요."
                    deleteConfirmTitle="분할 이미지를 삭제할까요?"
                    deleteConfirmDescription="삭제하면 저장 후 디스플레이 설정에 반영돼요."
                    onDraftImageChange={(draft) =>
                      updateSplitImage({
                        url: draft.imageAction === "delete" ? null : draft.imageUrl,
                        path: draft.imageAction === "delete" ? null : draft.imagePath,
                      })
                    }
                  />
                </div>
                {supportsSplitImageText && (
                  <>
                    <ValidatedTextInput
                      name="display_split_image_title"
                      label="이미지 제목"
                      defaultValue={displaySettings.splitImage.title ?? ""}
                      maxLength={MENU_FIELD_LIMITS.menuPageDisplaySettings.splitImageTitle}
                      placeholder="예: 시즌 추천"
                      helperText="이미지와 함께 보여줄 짧은 제목이에요."
                      onValueChange={(value) => updateSplitImage({ title: value })}
                    />
                    <ValidatedTextInput
                      name="display_split_image_description"
                      label="이미지 설명"
                      defaultValue={displaySettings.splitImage.description ?? ""}
                      maxLength={MENU_FIELD_LIMITS.menuPageDisplaySettings.splitImageDescription}
                      placeholder="예: 이번 달에만 만나는 특별 메뉴"
                      helperText="이미지 보조 문구예요."
                      onValueChange={(value) => updateSplitImage({ description: value })}
                    />
                  </>
                )}
              </div>
            )}
            {displaySettings.pageType === "promotion" && (
              <div className="grid gap-4 rounded-none border border-amber-100 bg-amber-50 p-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <FieldLabel required>미디어 종류</FieldLabel>
                  <div className="mt-2 grid gap-2 md:grid-cols-2">
                    {DISPLAY_PROMOTION_MEDIA_TYPES.map((type) => {
                      const selected = displaySettings.promotion.mediaType === type;
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() =>
                            updatePromotion(
                              type === "video"
                                ? { mediaType: "video", mediaUrl: null, mediaPath: null, videoPath: null, videoSource: displaySettings.promotion.videoUrl ? "url" : null, videoLoop: true }
                                : { mediaType: "image", videoUrl: null, videoPath: null, videoSource: null, videoLoop: true }
                            )
                          }
                          className="site-choice site-choice-control" aria-pressed={selected}
                        >
                          <span className="block text-copy font-medium">{getDisplayPromotionMediaTypeLabel(type)}</span>
                          <span className="mt-1 block break-keep text-support font-semibold leading-relaxed">
                            {type === "video" ? "영상 URL을 등록해요. 디스플레이에서는 반복 재생돼요." : "이미지 파일을 직접 등록해요."}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                {supportsPromotionText && (
                  <>
                    <ValidatedTextInput
                      name="display_promotion_title"
                      label="프로모션 제목"
                      defaultValue={displaySettings.promotion.title ?? ""}
                      maxLength={MENU_FIELD_LIMITS.menuPageDisplaySettings.promotionTitle}
                      placeholder="예: 봄 시즌 안내"
                      helperText="프로모션 화면의 제목이에요."
                      onValueChange={(value) => updatePromotion({ title: value })}
                    />
                    <ValidatedTextInput
                      name="display_promotion_description"
                      label="프로모션 설명"
                      defaultValue={displaySettings.promotion.description ?? ""}
                      maxLength={MENU_FIELD_LIMITS.menuPageDisplaySettings.promotionDescription}
                      placeholder="예: 신메뉴와 시즌 혜택을 확인해보세요."
                      helperText="프로모션 화면의 보조 문구예요."
                      onValueChange={(value) => updatePromotion({ description: value })}
                    />
                  </>
                )}
                {displaySettings.promotion.mediaType === "image" ? (
                  <div className="md:col-span-2">
                    <ImageUploadField
                      label="프로모션 이미지"
                      menuId={menuId}
                      target="display-page-image-draft"
                      recordId={page?.id ?? formId}
                      currentUrl={displaySettings.promotion.mediaUrl}
                      description="프로모션 페이지에 표시할 이미지를 등록해요."
                      fileGuidance={
                        <>
                          <p>JPG, PNG, WebP / 최대 10MB</p>
                          <p>권장 크기: 1920×1080px 이상</p>
                        </>
                      }
                      uploadSuccessMessage="새 프로모션 이미지는 저장 후 디스플레이 설정에 반영돼요."
                      deleteSuccessMessage="프로모션 이미지 삭제가 임시 반영됐어요. 저장 후 디스플레이 설정에 반영돼요."
                      deleteConfirmTitle="프로모션 이미지를 삭제할까요?"
                      deleteConfirmDescription="삭제하면 저장 후 디스플레이 설정에 반영돼요."
                      onDraftImageChange={(draft) =>
                        updatePromotion({
                          mediaType: "image",
                          mediaUrl: draft.imageAction === "delete" ? null : draft.imageUrl,
                          mediaPath: draft.imageAction === "delete" ? null : draft.imagePath,
                          videoUrl: null,
                          videoPath: null,
                          videoSource: null,
                          videoLoop: true,
                        })
                      }
                    />
                  </div>
                ) : (
                  <div className="md:col-span-2">
                    <FieldLabel>영상 URL</FieldLabel>
                    <input
                      value={displaySettings.promotion.videoUrl ?? ""}
                      maxLength={MENU_FIELD_LIMITS.menuPageDisplaySettings.mediaUrl}
                      placeholder="https://..."
                      onChange={(event) => {
                        setDisplayVideoUploadState({ type: "idle", message: null });
                        updatePromotion({
                          mediaType: "video",
                          mediaUrl: null,
                          mediaPath: null,
                          videoUrl: event.target.value,
                          videoPath: null,
                          videoSource: event.target.value.trim() ? "url" : null,
                          videoLoop: true,
                        });
                      }}
                      className="site-field mt-2 w-full border-zinc-200 px-4 py-3 text-zinc-900 transition"
                    />
                    <p className="mt-2 break-keep text-support font-medium leading-relaxed text-amber-700">
                      영상 URL 또는 MP4 파일을 등록하면 디스플레이에서 반복 재생돼요.
                    </p>
                    <div className="site-section site-editor-subpanel mt-4 p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <p className="text-copy font-medium text-zinc-950">{DISPLAY_VIDEO_UPLOAD_NAME}</p>
                          <p className="mt-1 break-keep text-support font-semibold leading-relaxed text-zinc-600">
                            아티메뉴 디스플레이 요금에 포함된 기능이에요. 짧고 가벼운 영상을 사용하면 매장 화면에서 더 안정적으로 재생돼요.
                          </p>
                        </div>
                        <Badge>
                          요금제 포함
                        </Badge>
                      </div>
                      <div className="mt-3 grid gap-2 text-support font-medium leading-relaxed text-zinc-600 sm:grid-cols-2">
                        <p>MP4, 최대 {DISPLAY_VIDEO_UPLOAD_MAX_FILE_SIZE_MB}MB, 메뉴판당 최대 {DISPLAY_VIDEO_UPLOAD_MAX_ACTIVE_FILES}개</p>
                        <p>권장 용량 {DISPLAY_VIDEO_UPLOAD_RECOMMENDED_FILE_SIZE_MB}MB 이하</p>
                        <p>권장 길이 {DISPLAY_VIDEO_UPLOAD_RECOMMENDED_DURATION}</p>
                      </div>
                      {!canUseDisplayVideoUpload && (
                        <p className="mt-3 break-keep rounded-none bg-zinc-100 px-3 py-2 text-support font-medium leading-relaxed text-zinc-600">
                          활성 아티메뉴 디스플레이 메뉴판에서 사용할 수 있어요.
                        </p>
                      )}
                      {canUseDisplayVideoUpload && (
                        <div className="site-notice site-notice-success mt-4 p-4">
                          <input
                            ref={displayVideoInputRef}
                            type="file"
                            accept={DISPLAY_VIDEO_UPLOAD_ACCEPTED_MIME_TYPES.join(",")}
                            className="hidden"
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              if (file) void uploadDisplayVideoFile(file);
                            }}
                          />
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                              <p className="break-keep text-support font-medium text-zinc-950">MP4 파일을 업로드하면 아티메뉴에서 직접 재생돼요.</p>
                              <p className="mt-1 break-keep text-support font-semibold leading-relaxed text-zinc-600">
                                업로드 성공 시 현재 영상 URL 대신 업로드된 파일이 임시 반영돼요.
                              </p>
                              {!canUploadDisplayVideoForPage && (
                                <p className="mt-2 break-keep text-support font-medium leading-relaxed text-amber-700">
                                  새 프로모션 페이지는 먼저 저장한 뒤 동영상을 업로드할 수 있어요.
                                </p>
                              )}
                              {displaySettings.promotion.videoSource === "upload" && displaySettings.promotion.videoPath && (
                                <p className="mt-2 break-all text-support font-medium leading-relaxed text-emerald-700">
                                  현재 업로드 영상: {displaySettings.promotion.videoPath}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              disabled={isDisplayVideoUploading || !canUploadDisplayVideoForPage}
                              onClick={() => displayVideoInputRef.current?.click()}
                              className="am-btn am-btn-primary shrink-0"
                            >
                              {isDisplayVideoUploading ? (
                                <>
                                  <LoadingSpinner className="h-3 w-3" />
                                  업로드 중...
                                </>
                              ) : (
                                "MP4 파일 선택"
                              )}
                            </button>
                          </div>
                          {displayVideoUploadState.message && (
                            <p className={`mt-3 break-keep rounded-none border px-3 py-2 text-support font-medium leading-relaxed ${displayVideoUploadMessageClassName}`}>
                              {displayVideoUploadState.message}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}
      {supportsDescription && (
        <div className="grid gap-3">
          <Checkbox
            name="menu_page_description_visible"
            label={
              <LabelWithHelp help="사용 안 함으로 바꿔도 입력한 설명은 삭제되지 않아요. 공개 메뉴판에만 표시되지 않아요.">
                설명글 사용
              </LabelWithHelp>
            }
            defaultChecked={descriptionVisible}
            onText="사용함"
            offText="사용 안 함"
            onCheckedChange={(checked) => {
              setDescriptionVisible(checked);
              if (!page) onDraftChange?.({ descriptionVisible: checked });
            }}
          />
        </div>
      )}
      {draftOnly ? (
        <>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <SubmitButton type="button" tone="final" disabled={titleInvalid || (Boolean(page) && !pageFormDirty)} onClick={handleDraftCommit}>
              {draftActionLabel ?? (page ? "수정 내용 반영" : `${labels.pageLabel} 추가`)}
            </SubmitButton>
            {onCancel && (
              <button type="button" onClick={onCancel} className="am-btn">
                {cancelLabel}
              </button>
            )}
            {deleteAction}
      <MenuEditorSaveFeedback issues={titleInvalid ? [{ message: `${labels.pageLabel} 이름을 입력해 주세요.`, fieldName: "page_title" }] : []} />
          </div>
          <p className="break-keep text-right text-support font-medium leading-relaxed text-zinc-600">
            변경 내용은 메뉴 관리 탭에 임시 반영돼요.
          </p>
          {draftFeedback && <p className="site-notice site-notice-success px-4 py-3 text-right text-support font-medium leading-relaxed">{draftFeedback}</p>}
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-end gap-3">
          <SubmitButton tone="final" disabled={titleInvalid}>
            수정 내용 반영
          </SubmitButton>
      <MenuEditorSaveFeedback issues={titleInvalid ? [{ message: `${labels.pageLabel} 이름을 입력해 주세요.`, fieldName: "page_title" }] : []} />
        </div>
      )}

    </form>
  );
}

function MenuCategoryForm({
  menuId,
  pageId,
  category,
  basicEditor = false,
  onFinalSave,
  finalSavePending = false,
  finalSaveError,
  categoryOrder = [],
  onCategoryOrderChange,
  formId,
  labels,
  draftName,
  priceOptionLabels,
  priceColumns,
  supportsDescription = true,
  supportsCourseFields = false,
  courseKind,
  supportCategoryPriceOptionColumns = false,
  supportBasicPriceColumns = false,
  maxPriceOptionColumns = MENU_LIMITS.maxPriceOptionsPerItem,
  maxCategoryPriceColumns = 0,
  onDraftNameChange,
  onDraftChange,
  onDraftCommit,
  draftActionLabel,
  draftFeedback,
  draftOnly = false,
  onCancel,
  cancelLabel = "취소",
  copyAction,
  deleteAction,
  beforeActions,
  cancelHelperText,
}: {
  menuId: string;
  pageId: string;
  category?: MenuCategory;
  basicEditor?: boolean;
  onFinalSave?: () => void;
  finalSavePending?: boolean;
  finalSaveError?: string | null;
  categoryOrder?: string[];
  onCategoryOrderChange?: (index: number) => void;
  formId: string;
  labels: TemplateEditorLabels;
  draftName?: string;
  priceOptionLabels?: string[];
  priceColumns?: CategoryPriceColumnDraft[];
  supportsDescription?: boolean;
  supportsCourseFields?: boolean;
  /** Renewal Dining editor: whether this group is a 코스 (course price, ordered as a whole) or an 일반 카테고리. */
  courseKind?: boolean;
  supportCategoryPriceOptionColumns?: boolean;
  supportBasicPriceColumns?: boolean;
  maxPriceOptionColumns?: number;
  maxCategoryPriceColumns?: number;
  onDraftNameChange?: (name: string) => void;
  onDraftChange?: (patch: Partial<CategoryBasicDraft>) => void;
  onDraftCommit?: (patch?: Partial<CategoryBasicDraft>) => void;
  draftActionLabel?: string;
  draftFeedback?: string;
  draftOnly?: boolean;
  onCancel?: () => void;
  cancelLabel?: string;
  copyAction?: ReactNode;
  deleteAction?: ReactNode;
  beforeActions?: ReactNode;
  cancelHelperText?: string;
}) {
  const [name, setName] = useState(draftName ?? category?.name ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const [descriptionVisible, setDescriptionVisible] = useState(category?.description_visible ?? false);
  const [visible, setVisible] = useState(category?.visible ?? true);
  const [sortOrder, setSortOrder] = useState(category?.sort_order ?? 0);
  const [allowCourseOrderRequest, setAllowCourseOrderRequest] = useState(category?.allow_course_order_request ?? false);
  const [courseOrderGroups, setCourseOrderGroups] = useState(() => readCourseOrderGroups(category?.course_order_groups));
  const [coursePrice, setCoursePrice] = useState(category?.course_price == null ? "" : String(category.course_price));
  const [coursePriceLabel, setCoursePriceLabel] = useState(category?.course_price_label ?? "");
  const [coursePriceVisible, setCoursePriceVisible] = useState(category?.course_price_visible ?? true);
  const [coursePriceDescription, setCoursePriceDescription] = useState(category?.course_price_description ?? "");
  const [coursePriceDescriptionVisible, setCoursePriceDescriptionVisible] = useState(
    category?.course_price_description_visible ?? true
  );
  const [isCourse, setIsCourse] = useState(courseKind ?? false);
  const renewalCourse = basicEditor && supportsCourseFields;
  const kindLabel = renewalCourse ? (isCourse ? "코스" : "카테고리") : labels.categoryLabel;
  const coursePriceNumber = Number(coursePrice.replace(/,/g, ""));
  const coursePriceInvalid = renewalCourse && isCourse && (!coursePrice.trim() || !Number.isInteger(coursePriceNumber) || coursePriceNumber <= 0);
  // 일반 카테고리 drops the course price so the customer menu shows each menu's photo and price again; 코스 always shows
  // its price and uses the number itself (the old free-text price label is cleared).
  function chooseKind(nextIsCourse: boolean) {
    if (nextIsCourse === isCourse) return;
    setIsCourse(nextIsCourse);
    if (nextIsCourse) {
      onDraftChange?.({ courseKind: true, coursePrice, coursePriceLabel: "", coursePriceVisible: true });
    } else {
      setCoursePrice("");
      onDraftChange?.({ courseKind: false, coursePrice: "", coursePriceLabel: "" });
    }
  }
  const [categoryPriceOptionLabels, setCategoryPriceOptionLabels] = useState(() =>
    normalizeDraftPriceOptionLabels(priceOptionLabels, maxPriceOptionColumns)
  );
  const [initialCategoryPriceOptionLabels] = useState(() => normalizeDraftPriceOptionLabels(priceOptionLabels, maxPriceOptionColumns));
  const [categoryPriceColumns, setCategoryPriceColumns] = useState(() => normalizeCategoryPriceColumnDrafts(priceColumns));
  const [newPriceColumnLabel, setNewPriceColumnLabel] = useState("");
  const [editingPriceColumn, setEditingPriceColumn] = useState<{ index: number; label: string } | null>(null);
  const [initialCategoryPriceColumns] = useState(() => normalizeCategoryPriceColumnDrafts(priceColumns));
  const nameValue = category ? name : draftName !== undefined ? draftName : name;
  const normalizedCategoryPriceOptionLabels = normalizeDraftPriceOptionLabels(categoryPriceOptionLabels, maxPriceOptionColumns);
  const normalizedCategoryPriceColumns = normalizeCategoryPriceColumnDrafts(categoryPriceColumns);
  const effectiveMaxCategoryPriceColumns = supportBasicPriceColumns ? Math.max(0, maxCategoryPriceColumns) : 0;
  const categoryPriceColumnValidationMessage = supportBasicPriceColumns
    ? getCategoryPriceColumnValidationMessage(categoryPriceColumns, effectiveMaxCategoryPriceColumns)
    : "";
  const nameInvalid = !nameValue.trim() || nameValue.length > MENU_FIELD_LIMITS.menuCategories.name;
  const priceOptionLabelsChanged =
    supportCategoryPriceOptionColumns &&
    JSON.stringify(normalizedCategoryPriceOptionLabels) !== JSON.stringify(initialCategoryPriceOptionLabels);
  const priceColumnsChanged =
    supportBasicPriceColumns &&
    !areCategoryPriceColumnDraftsEqual(normalizedCategoryPriceColumns, initialCategoryPriceColumns);
  const categoryFormDirty =
    !category ||
    normalizeDraftText(nameValue) !== normalizeDraftText(category.name) ||
    (supportsDescription && normalizeDraftText(description) !== normalizeDraftText(category.description ?? "")) ||
    (supportsDescription && descriptionVisible !== (category.description_visible ?? false)) ||
    visible !== (category.visible ?? true) ||
    normalizeDraftNumberText(sortOrder) !== normalizeDraftNumberText(category.sort_order) ||
    (supportsCourseFields && allowCourseOrderRequest !== (category.allow_course_order_request ?? false)) ||
    (supportsCourseFields && JSON.stringify(courseOrderGroups) !== JSON.stringify(readCourseOrderGroups(category.course_order_groups))) ||
    (supportsCourseFields && normalizeDraftText(coursePrice) !== normalizeDraftText(category.course_price == null ? "" : String(category.course_price))) ||
    (supportsCourseFields && normalizeDraftText(coursePriceLabel) !== normalizeDraftText(category.course_price_label ?? "")) ||
    (supportsCourseFields && coursePriceVisible !== (category.course_price_visible ?? true)) ||
    (supportsCourseFields && normalizeDraftText(coursePriceDescription) !== normalizeDraftText(category.course_price_description ?? "")) ||
    (supportsCourseFields && coursePriceDescriptionVisible !== (category.course_price_description_visible ?? true)) ||
    priceOptionLabelsChanged ||
    priceColumnsChanged;

  function updateCategoryPriceOptionLabel(index: number, value: string) {
    const nextLabels = [...categoryPriceOptionLabels];
    nextLabels[index] = value;
    const normalizedLabels = normalizeDraftPriceOptionLabels(nextLabels, maxPriceOptionColumns);
    setCategoryPriceOptionLabels(nextLabels.slice(0, maxPriceOptionColumns));
    onDraftChange?.({ priceOptionLabels: normalizedLabels });
  }

  function addCategoryPriceOptionLabel() {
    if (categoryPriceOptionLabels.length >= maxPriceOptionColumns) return;
    const nextLabels = [...categoryPriceOptionLabels, ""];
    setCategoryPriceOptionLabels(nextLabels);
    onDraftChange?.({ priceOptionLabels: normalizeDraftPriceOptionLabels(nextLabels, maxPriceOptionColumns) });
  }

  function removeCategoryPriceOptionLabel(index: number) {
    const nextLabels = categoryPriceOptionLabels.filter((_, labelIndex) => labelIndex !== index);
    setCategoryPriceOptionLabels(nextLabels);
    onDraftChange?.({ priceOptionLabels: normalizeDraftPriceOptionLabels(nextLabels, maxPriceOptionColumns) });
  }

  function updateCategoryPriceColumn(index: number, patch: Partial<CategoryPriceColumnDraft>) {
    const nextColumns = categoryPriceColumns.map((column, columnIndex) => {
      if (columnIndex !== index) return column;
      const label = patch.label !== undefined ? patch.label : column.label;
      return {
        ...column,
        ...patch,
        label,
        key: patch.label !== undefined ? getCategoryPriceColumnKey(label, index) : patch.key ?? column.key,
      };
    });
    setCategoryPriceColumns(nextColumns);
    if (!category || basicEditor) onDraftChange?.({ priceColumns: normalizeCategoryPriceColumnDrafts(nextColumns) });
  }

  function addCategoryPriceColumn(label = "") {
    if (categoryPriceColumns.length >= effectiveMaxCategoryPriceColumns) return;
    const index = categoryPriceColumns.length;
    const column = createCategoryPriceColumnDraft(index);
    const nextColumns = [...categoryPriceColumns, label ? { ...column, label, key: getCategoryPriceColumnKey(label, index) } : column];
    setCategoryPriceColumns(nextColumns);
    if (!category || basicEditor) onDraftChange?.({ priceColumns: normalizeCategoryPriceColumnDrafts(nextColumns) });
  }

  function removeCategoryPriceColumn(index: number) {
    const nextColumns = categoryPriceColumns
      .filter((_, columnIndex) => columnIndex !== index)
      .map((column, columnIndex) => ({ ...column, sortOrder: columnIndex }));
    setCategoryPriceColumns(nextColumns);
    if (!category || basicEditor) onDraftChange?.({ priceColumns: normalizeCategoryPriceColumnDrafts(nextColumns) });
  }

  function moveCategoryPriceColumn(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= categoryPriceColumns.length) return;
    const nextColumns = [...categoryPriceColumns];
    [nextColumns[index], nextColumns[targetIndex]] = [nextColumns[targetIndex], nextColumns[index]];
    const reorderedColumns = nextColumns.map((column, columnIndex) => ({ ...column, sortOrder: columnIndex }));
    setCategoryPriceColumns(reorderedColumns);
    if (!category || basicEditor) onDraftChange?.({ priceColumns: normalizeCategoryPriceColumnDrafts(reorderedColumns) });
  }

  let courseOrderGroupsError = "";
  if (courseOrderGroups.length > 0) {
    try { parseCourseOrderGroups(courseOrderGroups); }
    catch (error) { courseOrderGroupsError = error instanceof Error ? error.message : "주문 옵션 설정을 확인해 주세요."; }
  }

  function handleDraftCommit() {
    if (category && !categoryFormDirty) return;
    if (categoryPriceColumnValidationMessage) return;
    onDraftNameChange?.(nameValue);
    onDraftChange?.({
      name: nameValue,
      ...(supportsDescription ? { description, descriptionVisible } : {}),
      visible,
      sortOrder,
      ...(supportsCourseFields
        ? {
            allowCourseOrderRequest,
            courseOrderGroups,
            coursePrice,
            coursePriceLabel,
            coursePriceVisible,
            coursePriceDescription,
            coursePriceDescriptionVisible,
          }
        : {}),
      ...(supportCategoryPriceOptionColumns ? { priceOptionLabels: normalizedCategoryPriceOptionLabels } : {}),
      ...(supportBasicPriceColumns ? { priceColumns: normalizedCategoryPriceColumns } : {}),
    });
    onDraftCommit?.();
  }

  const nameField = (
    <div className="site-field-stack">
      <label className="type-label" htmlFor={`${formId}-name`}>{labels.categoryLabel} 이름 <span className="text-red-600">*</span></label>
      <input id={`${formId}-name`} name="category_name" value={nameValue}
        maxLength={MENU_FIELD_LIMITS.menuCategories.name} placeholder={labels.categoryNamePlaceholder} required
        aria-invalid={nameInvalid || undefined} aria-describedby={`${formId}-name-hint`}
        onChange={(event) => {
          setName(event.target.value);
          if (!category || basicEditor) {
            onDraftNameChange?.(event.target.value);
            onDraftChange?.({ name: event.target.value });
          }
        }} className="site-field site-input" />
      <div id={`${formId}-name-hint`} className="site-editor-field-hint type-caption site-copy-muted">
        <span>{!nameValue.trim() ? "이름은 필수 입력이에요" : nameValue.length > MENU_FIELD_LIMITS.menuCategories.name ? `최대 ${MENU_FIELD_LIMITS.menuCategories.name}자까지 입력 가능해요` : ""}</span>
        <span>{nameValue.length} / {MENU_FIELD_LIMITS.menuCategories.name}</span>
      </div>
    </div>
  );
  const descriptionField = supportsDescription && (
    <ValidatedTextArea
          name="category_description"
          label={`${labels.categoryLabel} 설명`}
          defaultValue={description}
          placeholder={`${labels.categoryLabel} 설명을 입력하세요`}
          maxLength={MENU_FIELD_LIMITS.menuCategories.description}
          helperText={descriptionVisible ? `${labels.categoryLabel} 소개 문구예요.` : "사용 안 함 상태에서는 공개 메뉴판에 설명이 표시되지 않아요."}
          onValueChange={(value) => {
            setDescription(value);
            if (!category || basicEditor) onDraftChange?.({ description: value });
          }}
        />
  );
  const sortOrderField = basicEditor ? (
    <label className="site-field-stack type-label">정렬 순서
      <select className="site-field site-input" aria-label="정렬 순서" value={category ? Math.max(0, categoryOrder.indexOf(category.id)) : categoryOrder.length} onChange={event => {
        const index = Number(event.target.value);
        setSortOrder(index);
        onCategoryOrderChange?.(index);
      }}>
        {Array.from({ length: Math.max(1, categoryOrder.length + (category ? 0 : 1)) }, (_, index) => <option key={index} value={index}>{index + 1}</option>)}
      </select>
    </label>
  ) : (
    <ValidatedTextInput
        name="category_sort_order"
        label="정렬 순서"
        type="number"
        min={0}
        step={1}
        defaultValue={sortOrder}
        placeholder="정렬 순서를 입력하세요"
        required
        helperText="숫자가 낮을수록 먼저 표시돼요."
        onValueChange={(value) => setSortOrder(Number(value))}
      />
  );
  const descriptionToggle = supportsDescription && (
    <Checkbox
            name="category_description_visible"
            compact={basicEditor}
            label={basicEditor ? "사용 여부" : (
              <LabelWithHelp help="사용 안 함으로 바꿔도 입력한 설명은 삭제되지 않아요. 공개 메뉴판에만 표시되지 않아요.">
                설명글 사용
              </LabelWithHelp>
            )}
            defaultChecked={descriptionVisible}
            onText="사용함"
            offText="사용 안 함"
            onCheckedChange={(checked) => {
              setDescriptionVisible(checked);
              if (!category || basicEditor) onDraftChange?.({ descriptionVisible: checked });
            }}
          />
  );
  const hasVisiblePriceColumns = categoryPriceColumns.some((column) => column.visible);

  return (
    <form
      id={formId}
      action={draftOnly ? undefined : category ? updateCategoryAction : createCategoryAction}
      onSubmit={draftOnly ? (event) => event.preventDefault() : undefined}
      className={basicEditor ? "am-item-form" : "mt-4 space-y-4 rounded-none border border-zinc-100 bg-zinc-50 p-4"}
      data-basic-category-form={basicEditor ? "" : undefined}
    >
      <HiddenMenuId menuId={menuId} />
      {category && <input type="hidden" name="categoryId" value={category.id} />}
      <input type="hidden" name="category_menu_page_id" value={category?.menu_page_id ?? pageId} />
      {basicEditor ? (
        <>
          <AmEditHead
            kicker={category ? kindLabel : `새 ${kindLabel}`}
            title={nameValue.trim() || `새 ${kindLabel}`}
            onBack={onCancel}
            actions={category && (copyAction || deleteAction) ? <>{copyAction}{deleteAction}</> : undefined}
          />
          {renewalCourse && (
            <AmCard title="종류" help="코스는 코스 전체를 한 번에 주문받아요. 일반 카테고리는 메뉴마다 주문받아요." data-am-category-kind="">
              <div className="am-dpage-tiles" role="group" aria-label="종류">
                <button type="button" className="am-dpage-tile" aria-pressed={!isCourse} onClick={() => chooseKind(false)}>
                  <span className="am-dpage-tile-top"><strong>일반 카테고리</strong><span className="am-dpage-radio" aria-hidden="true" /></span>
                  <span className="am-dpage-tile-desc">메뉴를 묶기만 해요. 메뉴마다 사진과 가격이 보여요.</span>
                </button>
                <button type="button" className="am-dpage-tile" aria-pressed={isCourse} onClick={() => chooseKind(true)}>
                  <span className="am-dpage-tile-top"><strong>코스</strong><span className="am-dpage-radio" aria-hidden="true" /></span>
                  <span className="am-dpage-tile-desc">코스 이름 옆에 코스 가격이 보여요. 메뉴 사진은 숨겨져요.</span>
                </button>
              </div>
            </AmCard>
          )}
          <AmCard title={`${kindLabel} 정보`} audience="customer" data-am-category-info="">
            <div className="am-grid-name-order">
              <div className="am-field">
                <AmFieldHead htmlFor={`${formId}-name`} label={`${kindLabel} 이름`} required length={nameValue.length} max={MENU_FIELD_LIMITS.menuCategories.name} />
                <input id={`${formId}-name`} className="am-input" name="category_name" value={nameValue} maxLength={MENU_FIELD_LIMITS.menuCategories.name} placeholder={labels.categoryNamePlaceholder} required aria-invalid={nameInvalid || undefined}
                  onChange={(event) => { setName(event.target.value); onDraftNameChange?.(event.target.value); onDraftChange?.({ name: event.target.value }); }} />
                {nameInvalid && <p className="am-error">{!nameValue.trim() ? "이름은 필수 입력이에요" : `최대 ${MENU_FIELD_LIMITS.menuCategories.name}자까지 입력 가능해요`}</p>}
              </div>
              <div className="am-field">
                <AmFieldHead htmlFor={`${formId}-order`} label="순서" />
                <select id={`${formId}-order`} className="am-select" value={category ? Math.max(0, categoryOrder.indexOf(category.id)) : categoryOrder.length} onChange={event => {
                  const index = Number(event.target.value);
                  setSortOrder(index);
                  onCategoryOrderChange?.(index);
                }}>
                  {Array.from({ length: Math.max(1, categoryOrder.length + (category ? 0 : 1)) }, (_, index) => <option key={index} value={index}>{index + 1}번째</option>)}
                </select>
              </div>
            </div>
            {supportsDescription && (
              <div className="am-field">
                <AmFieldHead htmlFor={`${formId}-description`} label={`${kindLabel} 설명`} help="사용을 꺼도 입력한 설명은 지워지지 않고, 공개 메뉴판에만 표시되지 않아요." length={description.length} max={MENU_FIELD_LIMITS.menuCategories.description}
                  action={<label className="am-inline-switch"><SwitchPrimitive.Root name="category_description_visible" aria-label={`${kindLabel} 설명 사용`} className="am-switch am-switch-sm" checked={descriptionVisible} onCheckedChange={(checked) => { setDescriptionVisible(checked); onDraftChange?.({ descriptionVisible: checked }); }}><SwitchPrimitive.Thumb className="am-switch-thumb" /></SwitchPrimitive.Root></label>} />
                <input id={`${formId}-description`} className="am-input" name="category_description" value={description} placeholder={`${kindLabel} 설명을 입력하세요`} maxLength={MENU_FIELD_LIMITS.menuCategories.description} disabled={!descriptionVisible}
                  onChange={(event) => { setDescription(event.target.value); onDraftChange?.({ description: event.target.value }); }} />
              </div>
            )}
          </AmCard>
          {renewalCourse && isCourse && (
            <AmCard title="코스 가격" audience="customer" data-am-course-price="">
              <div className="am-field">
                <AmFieldHead htmlFor={`${formId}-course-price`} label="코스 가격" required help="손님이 코스를 주문하면 이 금액으로 계산돼요. 숫자만 입력하면 언어에 맞는 통화 형식으로 보여요." />
                <div className="am-input-unit">
                  <input id={`${formId}-course-price`} className="am-input" inputMode="numeric" value={coursePrice} placeholder="180000" aria-invalid={coursePriceInvalid || undefined}
                    onChange={(event) => { const value = event.target.value.replace(/[^0-9]/g, ""); setCoursePrice(value); onDraftChange?.({ courseKind: true, coursePrice: value, coursePriceLabel: "", coursePriceVisible: true }); }} />
                  <span aria-hidden="true">원</span>
                </div>
                {coursePriceInvalid ? <p className="am-error">코스 가격을 입력해 주세요.</p>
                  : <p className="am-caption">메뉴판에 {coursePriceNumber.toLocaleString("ko-KR")}원으로 보이고, 코스를 주문하면 이 금액으로 계산돼요.</p>}
              </div>
              <div className="am-field">
                <AmFieldHead htmlFor={`${formId}-course-price-description`} label="가격 안내" length={coursePriceDescription.length} max={120}
                  action={<label className="am-inline-switch"><SwitchPrimitive.Root aria-label="가격 안내 사용" className="am-switch am-switch-sm" checked={coursePriceDescriptionVisible} onCheckedChange={(checked) => { setCoursePriceDescriptionVisible(checked); onDraftChange?.({ coursePriceDescriptionVisible: checked }); }}><SwitchPrimitive.Thumb className="am-switch-thumb" /></SwitchPrimitive.Root></label>} />
                <input id={`${formId}-course-price-description`} className="am-input" value={coursePriceDescription} maxLength={120} placeholder="예: 1인 기준 · 와인 페어링 +90,000원" disabled={!coursePriceDescriptionVisible}
                  onChange={(event) => { setCoursePriceDescription(event.target.value); onDraftChange?.({ coursePriceDescription: event.target.value }); }} />
              </div>
            </AmCard>
          )}
        </>
      ) : (
        <>{nameField}{descriptionField}{sortOrderField}</>
      )}
      {supportsCourseFields && !basicEditor && (
        <section className="site-section site-editor-subpanel p-4">
          <h4 className="type-label text-zinc-950">코스 가격</h4>
          <p className="mt-2 break-keep type-footnote text-zinc-600">
            코스 가격과 가격에 대한 짧은 안내를 각각 설정할 수 있어요.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <ValidatedTextInput
              name="course_price"
              label="코스 가격"
              type="number"
              min={0}
              step={1}
              defaultValue={coursePrice}
              placeholder="350000"
              helperText="숫자만 입력하면 메뉴판에서 통화 형식으로 표시돼요."
              onValueChange={(value) => {
                setCoursePrice(value);
                onDraftChange?.({ coursePrice: value });
              }}
            />
            <ValidatedTextInput
              name="course_price_label"
              label="가격 안내"
              defaultValue={coursePriceLabel}
              maxLength={30}
              placeholder="1인 기준"
              helperText="가격 옆에 표시할 짧은 안내예요."
              onValueChange={(value) => {
                setCoursePriceLabel(value);
                onDraftChange?.({ coursePriceLabel: value });
              }}
            />
          </div>
          <div className="mt-4">
            <ValidatedTextInput
              name="course_price_description"
              label="가격 상세 설명"
              defaultValue={coursePriceDescription}
              maxLength={120}
              placeholder="와인 페어링 + ₩150,000"
              helperText="추가 구성이나 가격 조건을 안내할 수 있어요."
              onValueChange={(value) => {
                setCoursePriceDescription(value);
                onDraftChange?.({ coursePriceDescription: value });
              }}
            />
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Checkbox
              name="course_price_visible"
              label="코스 가격 표시"
              defaultChecked={coursePriceVisible}
              onCheckedChange={(checked) => {
                setCoursePriceVisible(checked);
                onDraftChange?.({ coursePriceVisible: checked });
              }}
            />
            <Checkbox
              name="course_price_description_visible"
              label="가격 상세 설명 표시"
              defaultChecked={coursePriceDescriptionVisible}
              onCheckedChange={(checked) => {
                setCoursePriceDescriptionVisible(checked);
                onDraftChange?.({ coursePriceDescriptionVisible: checked });
              }}
            />
          </div>
        </section>
      )}
      {supportsCourseFields && !basicEditor && (
        <OrderRequestSwitch label="코스 요청사항 직접 입력 허용" checked={allowCourseOrderRequest}
          onCheckedChange={checked => {
            setAllowCourseOrderRequest(checked);
            if (!category || basicEditor) onDraftChange?.({ allowCourseOrderRequest: checked });
          }} />
      )}
      {/* A 코스 is ordered for its one course price, so per-menu price columns have no use there (values are kept). */}
      {supportCategoryPriceOptionColumns && basicEditor && !(renewalCourse && isCourse) && (
        <AmCard title="가격 옵션 컬럼" count={`${categoryPriceOptionLabels.length}/${maxPriceOptionColumns}`} data-am-category-price-option-labels=""
          help={`이 ${kindLabel}의 메뉴가 함께 쓰는 가격 열 이름이에요. 예: HOT, ICE, LARGE. 최대 ${maxPriceOptionColumns}개까지 등록할 수 있어요.`}
          tools={<button type="button" className="am-btn am-btn-sm" disabled={categoryPriceOptionLabels.length >= maxPriceOptionColumns} onClick={addCategoryPriceOptionLabel}>+ 옵션 열 추가</button>}>
          {categoryPriceOptionLabels.length ? (
            <ol className="am-option-list">
              {categoryPriceOptionLabels.map((label, index) => (
                <li key={`category-price-option-label-${index}`} className="am-option-row">
                  <input className="am-input" name={`category_price_option_label_${index}`} aria-label={`옵션 열 ${index + 1}`} defaultValue={label}
                    placeholder={index === 0 ? "HOT" : index === 1 ? "ICE" : "LARGE"} maxLength={MENU_FIELD_LIMITS.menuItemPriceOptions.label}
                    onChange={(event) => updateCategoryPriceOptionLabel(index, event.target.value)} />
                  <button type="button" className="am-btn am-btn-sm" onClick={() => removeCategoryPriceOptionLabel(index)}>삭제</button>
                </li>
              ))}
            </ol>
          ) : <p className="am-note">등록한 가격 열이 없어요. 메뉴마다 가격 하나만 보여요.</p>}
        </AmCard>
      )}
      {renewalCourse && isCourse && (
        <CourseOrderOptionsCard groups={courseOrderGroups} allowRequest={allowCourseOrderRequest} error={courseOrderGroupsError}
          onChange={(groups, allowRequest) => {
            setCourseOrderGroups(groups);
            setAllowCourseOrderRequest(allowRequest);
            onDraftChange?.({ courseOrderGroups: groups, allowCourseOrderRequest: allowRequest });
          }} />
      )}
      {supportCategoryPriceOptionColumns && !basicEditor && (
        <section className="site-section site-editor-subpanel p-4">
          <h4 className="type-label text-zinc-950">가격 옵션 열</h4>
          <p className="mt-2 break-keep type-footnote text-zinc-600">
            아티메뉴 디스플레이는 TV 메뉴판 가독성을 위해 카테고리별 공통 가격 열을 사용해요. 예: HOT / ICE / LARGE
          </p>
          <div className="mt-4 grid gap-3">
            {categoryPriceOptionLabels.map((label, index) => (
              <div key={`category-price-option-label-${index}`} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <ValidatedTextInput
                  name={`category_price_option_label_${index}`}
                  label={`옵션 열 ${index + 1}`}
                  defaultValue={label}
                  placeholder={index === 0 ? "HOT" : index === 1 ? "ICE" : "LARGE"}
                  maxLength={MENU_FIELD_LIMITS.menuItemPriceOptions.label}
                  helperText="이 카테고리의 모든 메뉴가 공유하는 가격 열 이름이에요."
                  onValueChange={(value) => updateCategoryPriceOptionLabel(index, value)}
                />
                <button
                  type="button"
                  onClick={() => removeCategoryPriceOptionLabel(index)}
                  className="am-btn"
                >
                  삭제
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={addCategoryPriceOptionLabel}
              disabled={categoryPriceOptionLabels.length >= maxPriceOptionColumns}
              className="am-btn w-fit"
            >
              옵션 열 추가
            </button>
          </div>
          <p className="mt-3 break-keep text-support font-medium leading-relaxed text-zinc-600">
            아티메뉴 디스플레이에서는 가격 옵션 열을 최대 {maxPriceOptionColumns}개까지 사용할 수 있어요.
          </p>
        </section>
      )}
      {basicEditor && supportBasicPriceColumns && effectiveMaxCategoryPriceColumns > 0 && (
        <AmCard title="가격 옵션 컬럼" count={`${categoryPriceColumns.length}/${effectiveMaxCategoryPriceColumns}`} audience="customer" data-am-category-price-columns=""
          help={`이 카테고리의 메뉴에 공통으로 적용할 가격 옵션이에요. 예: HOT, ICE, LARGE. 최대 ${effectiveMaxCategoryPriceColumns}개까지 등록할 수 있어요.`}
          tools={<SwitchPrimitive.Root aria-label="가격 옵션 컬럼 사용" className="am-switch" checked={hasVisiblePriceColumns} disabled={categoryPriceColumns.length === 0 || Boolean(editingPriceColumn)} onCheckedChange={(checked) => {
            const nextColumns = categoryPriceColumns.map((column) => ({ ...column, visible: checked }));
            setCategoryPriceColumns(nextColumns);
            onDraftChange?.({ priceColumns: normalizeCategoryPriceColumnDrafts(nextColumns) });
          }}><SwitchPrimitive.Thumb className="am-switch-thumb" /></SwitchPrimitive.Root>}>
          {categoryPriceColumns.length > 0 && (
            <ol className="am-option-list">
              {categoryPriceColumns.map((column, index) => {
                const editing = editingPriceColumn?.index === index;
                return (
                  <li key={column.id ?? `new-price-column-${index}`} className="am-option-row">
                    <span className="am-option-order">
                      <button type="button" className="am-btn am-btn-icon am-btn-sm" disabled={index === 0 || Boolean(editingPriceColumn)} aria-label={`${column.label} 위로 이동`} onClick={() => moveCategoryPriceColumn(index, -1)}><ArrowUp size={16} aria-hidden /></button>
                      <button type="button" className="am-btn am-btn-icon am-btn-sm" disabled={index === categoryPriceColumns.length - 1 || Boolean(editingPriceColumn)} aria-label={`${column.label} 아래로 이동`} onClick={() => moveCategoryPriceColumn(index, 1)}><ArrowDown size={16} aria-hidden /></button>
                    </span>
                    {editing ? (
                      <input className="am-input" aria-label={`${index + 1}번 컬럼 이름`} value={editingPriceColumn.label} maxLength={MENU_FIELD_LIMITS.menuItemPriceOptions.label} onChange={(event) => setEditingPriceColumn({ index, label: event.target.value })} />
                    ) : <input className="am-input" aria-label={`가격 옵션 컬럼 ${index + 1}`} value={column.label} readOnly />}
                    <span className="am-option-actions">
                      {editing ? (
                        <>
                          <button type="button" className="am-btn am-btn-sm am-btn-primary" disabled={!editingPriceColumn.label.trim()} onClick={() => { updateCategoryPriceColumn(index, { label: editingPriceColumn.label.trim() }); setEditingPriceColumn(null); }}>등록</button>
                          <button type="button" className="am-btn am-btn-sm" onClick={() => setEditingPriceColumn(null)}>취소</button>
                        </>
                      ) : (
                        <>
                          <button type="button" className="am-btn am-btn-sm" disabled={Boolean(editingPriceColumn)} onClick={() => setEditingPriceColumn({ index, label: column.label })}>수정</button>
                          <button type="button" className="am-btn am-btn-sm am-btn-danger" disabled={Boolean(editingPriceColumn)} onClick={() => removeCategoryPriceColumn(index)}>삭제</button>
                        </>
                      )}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
          <div className="am-field">
            <div className="am-label-row"><span className="am-label"><label htmlFor={`${formId}-new-price-column`}>컬럼 추가</label></span><AmCountText length={newPriceColumnLabel.length} max={MENU_FIELD_LIMITS.menuItemPriceOptions.label} /></div>
            <div className="am-inline-row">
              <input id={`${formId}-new-price-column`} className="am-input" placeholder="예: HOT, ICE, LARGE" maxLength={MENU_FIELD_LIMITS.menuItemPriceOptions.label} value={newPriceColumnLabel} onChange={(event) => setNewPriceColumnLabel(event.target.value)} />
              <button type="button" className="am-btn" disabled={!newPriceColumnLabel.trim() || categoryPriceColumns.length >= effectiveMaxCategoryPriceColumns || Boolean(editingPriceColumn)} onClick={() => { addCategoryPriceColumn(newPriceColumnLabel.trim()); setNewPriceColumnLabel(""); }}>추가</button>
            </div>
            {categoryPriceColumnValidationMessage && <p role="status" className="am-error">{categoryPriceColumnValidationMessage}</p>}
          </div>
        </AmCard>
      )}
      {!basicEditor && supportBasicPriceColumns && effectiveMaxCategoryPriceColumns > 0 && (
        <section className="site-section site-editor-subpanel p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h4 className="type-label text-zinc-950">가격 옵션 컬럼</h4>
              <p className="mt-2 break-keep type-footnote text-zinc-600">
                이 카테고리 안의 메뉴에 공통으로 사용할 가격 옵션이에요. 예: HOT, ICE, LARGE
              </p>
            </div>
            <button
              type="button"
              onClick={() => addCategoryPriceColumn()}
              disabled={categoryPriceColumns.length >= effectiveMaxCategoryPriceColumns}
              className="am-btn"
            >
              컬럼 추가
            </button>
          </div>
          <div className="mt-4 grid gap-3">
            {categoryPriceColumns.map((column, index) => (
              <div key={column.id ?? `new-price-column-${index}`} className="site-section site-editor-subpanel p-3">
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                  <ValidatedTextInput
                    name={`category_price_column_label_${index}`}
                    label={`컬럼 ${index + 1}`}
                    defaultValue={column.label}
                    placeholder={index === 0 ? "HOT" : index === 1 ? "ICE" : "LARGE"}
                    maxLength={MENU_FIELD_LIMITS.menuItemPriceOptions.label}
                    helperText="메뉴별 가격 입력 단계에서 이 이름의 가격 칸이 생길어요."
                    errorText={!column.label.trim() ? "컬럼 이름을 입력해 주세요." : undefined}
                    onValueChange={(value) => updateCategoryPriceColumn(index, { label: value })}
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => moveCategoryPriceColumn(index, -1)}
                      disabled={index === 0}
                      className="am-btn"
                      aria-label={`${column.label || `컬럼 ${index + 1}`} 위로 이동`}
                    >
                      <ArrowUp size={16} className="inline-block align-text-bottom" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveCategoryPriceColumn(index, 1)}
                      disabled={index === categoryPriceColumns.length - 1}
                      className="am-btn"
                      aria-label={`${column.label || `컬럼 ${index + 1}`} 아래로 이동`}
                    >
                      <ArrowDown size={16} className="inline-block align-text-bottom" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateCategoryPriceColumn(index, { visible: !column.visible })}
                      className="am-btn"
                    >
                      {column.visible ? "표시" : "숨김"}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeCategoryPriceColumn(index)}
                      className="am-btn"
                    >
                      삭제
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {categoryPriceColumns.length === 0 && (
              <EmptyState>아직 설정된 가격 옵션 컬럼이 없어요. HOT / ICE / LARGE 같은 공통 가격 컬럼을 추가할 수 있어요.</EmptyState>
            )}
          </div>
          <p className={`mt-3 break-keep text-support font-medium leading-relaxed ${categoryPriceColumnValidationMessage ? "text-red-600" : "text-zinc-600"}`}>
            {categoryPriceColumnValidationMessage || `가격 옵션 컬럼은 카테고리당 최대 ${effectiveMaxCategoryPriceColumns}개까지 사용할 수 있어요.`}
          </p>
        </section>
      )}
      {basicEditor ? <input type="hidden" name="category_visible" value={visible ? "on" : ""} /> : <div className="grid gap-3">
        {descriptionToggle}
        <Checkbox
          name="category_visible"
          compact={basicEditor}
          label="메뉴판 표시"
          defaultChecked={visible}
          onCheckedChange={(checked) => {
            setVisible(checked);
            if (!category || basicEditor) onDraftChange?.({ visible: checked });
          }}
        />
      </div>}
      {beforeActions}
      <MenuEditorFormActions dock={basicEditor} pending={finalSavePending} formId={formId}>
        {draftOnly ? (
          <SubmitButton
            type="button"
            tone="final" data-editor-save-action
            disabled={finalSavePending || nameInvalid || Boolean(editingPriceColumn) || Boolean(categoryPriceColumnValidationMessage) || (!basicEditor && Boolean(category) && !categoryFormDirty)}
            onClick={() => { handleDraftCommit(); if (basicEditor) onFinalSave?.(); }}
          >
            {basicEditor ? finalSavePending ? "저장 중..." : "저장" : draftActionLabel ?? (category ? "수정 내용 반영" : `${labels.categoryLabel} 추가`)}
          </SubmitButton>
        ) : (
          <SubmitButton tone="final" disabled={nameInvalid}>
            수정 내용 반영
          </SubmitButton>
        )}
        {!basicEditor && onCancel && (
          <button type="button" onClick={onCancel} className="am-btn">
            {cancelLabel}
          </button>
        )}
        {!basicEditor && copyAction}
        {!basicEditor && deleteAction}
      <MenuEditorSaveFeedback error={finalSaveError} issues={[
        ...(nameInvalid ? [{ message: `${labels.categoryLabel} 이름을 입력해 주세요.`, fieldName: "category_name" }] : []),
        ...(editingPriceColumn ? [{ message: "수정 중인 가격 옵션을 먼저 등록해 주세요." }] : []),
        ...(categoryPriceColumnValidationMessage ? [{ message: categoryPriceColumnValidationMessage }] : []),
      ]} />
      </MenuEditorFormActions>

      {!basicEditor && cancelHelperText && <p className="break-keep text-right text-support font-medium leading-relaxed text-zinc-600">{cancelHelperText}</p>}
      {draftOnly && !basicEditor && (
        <>
          <p className="break-keep text-right text-support font-medium leading-relaxed text-zinc-600">
            변경 내용은 메뉴 관리 탭에 임시 반영돼요.
          </p>
          {draftFeedback && <p className="site-notice site-notice-success px-4 py-3 text-right text-support font-medium leading-relaxed">{draftFeedback}</p>}
        </>
      )}
    </form>
  );
}

function BasicItemEditorPortal({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const query = window.matchMedia(MOBILE_ITEM_EDITOR_QUERY);
    const update = () => setMobile(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [enabled]);
  return enabled && mobile ? createPortal(children, document.querySelector(".am.am-editor") ?? document.body) : children;
}

function MenuItemForm({
  menuId,
  basicEditor = false,
  onFinalSave,
  finalSavePending = false,
  finalSaveError,
  categories,
  capabilities,
  aiDescriptionUsage,
  onAiDescriptionUsageChange,
  badgeStyles,
  labels,
  item,
  draftItem,
  committedDraftItem,
  hasPendingItemChanges = false,
  categoryPriceOptionLabels = [],
  onDraftItemChange,
  onDraftCommit,
  onDraftCommitMessageClear,
  onDraftCopy,
  onCancel,
  cancelLabel = "취소",
  deleteAction,
  cancelHelperText,
  draftOnly = false,
  draftName,
  onDraftNameChange,
  itemCount,
  selectedCategoryId,
  selectedPageId = "",
  allowDirectItem = false,
  supportsOrderCustomization = false,
  priceOptions = [],
  traits = [],
  priceMode = "single",
  onPriceModeChange,
  canManageTimeSales = false,
  canManageCategoryPriceColumns = false,
  supportsPriceDisplayMode = false,
  supportsPriceNote = false,
  supportsPriceNoteWithPriceColumns = false,
  priceDisplayMode,
  onPriceDisplayModeChange,
  editBackRef,
}: {
  editBackRef?: React.Ref<HTMLButtonElement>;
  menuId: string;
  basicEditor?: boolean;
  onFinalSave?: () => void;
  finalSavePending?: boolean;
  finalSaveError?: string | null;
  categories: MenuCategory[];
  capabilities: TemplateCapabilities;
  aiDescriptionUsage: { used: number; limit: number };
  onAiDescriptionUsageChange: (usage: { used: number; limit: number }) => void;
  badgeStyles: BadgeStyles;
  labels: TemplateEditorLabels;
  item?: MenuItem;
  draftItem?: ItemBasicDraft;
  committedDraftItem?: ItemBasicDraft;
  hasPendingItemChanges?: boolean;
  categoryPriceOptionLabels?: string[];
  onDraftItemChange?: (patch: Partial<ItemBasicDraft>) => void;
  onDraftCommit?: (patch?: Partial<ItemBasicDraft>) => void;
  onDraftCommitMessageClear?: () => void;
  onDraftCopy?: (patch: Partial<ItemBasicDraft>) => void;
  onCancel?: () => void;
  cancelLabel?: string;
  deleteAction?: ReactNode;
  cancelHelperText?: string;
  draftOnly?: boolean;
  draftName?: string;
  onDraftNameChange?: (name: string) => void;
  itemCount: number;
  selectedCategoryId: string;
  selectedPageId?: string;
  allowDirectItem?: boolean;
  supportsOrderCustomization?: boolean;
  priceOptions?: MenuItemPriceOption[];
  traits?: MenuItemTrait[];
  priceMode?: PriceMode;
  onPriceModeChange?: (mode: PriceMode) => void;
  canManageTimeSales?: boolean;
  canManageCategoryPriceColumns?: boolean;
  supportsPriceDisplayMode?: boolean;
  supportsPriceNote?: boolean;
  supportsPriceNoteWithPriceColumns?: boolean;
  priceDisplayMode?: PriceDisplayMode;
  onPriceDisplayModeChange?: (mode: PriceDisplayMode) => void;
}) {
  const chipEditor = useContext(ChipEditorContext);
  const initialBadgeLabel = draftItem?.badgeLabel ?? (item ? getMenuItemBadgeLabel(item) : "");
  const initialDefaultBadgeLabel = normalizeMenuBadgeLabel(initialBadgeLabel);
  const [name, setName] = useState(draftItem?.name ?? item?.name ?? "");
  const [setNameValue, setSetNameValue] = useState(draftItem?.setName ?? item?.set_name ?? "");
  const [selectedBadgeLabel, setSelectedBadgeLabel] = useState(initialBadgeLabel ? initialDefaultBadgeLabel ?? MENU_BADGE_CUSTOM_VALUE : "none");
  const [customBadgeLabel, setCustomBadgeLabel] = useState(initialDefaultBadgeLabel ? "" : initialBadgeLabel);
  const [categoryId, setCategoryId] = useState(draftItem?.categoryId ?? item?.category_id ?? selectedCategoryId);
  // Renewal Dining editor: a menu inside a priced course is ordered with the course, so its own options and request
  // switch are hidden (the values are kept and come back if the menu moves to an 일반 카테고리).
  const currentCourse = categories.find((category) => category.id === categoryId);
  const orderedWithCourse = basicEditor && Number(currentCourse?.course_price) > 0 && currentCourse?.course_price_visible !== false;
  const currentCategoryPriceColumns = useMemo(
    () =>
      canManageCategoryPriceColumns
        ? normalizeCategoryPriceColumnDrafts(categories.find((category) => category.id === categoryId)?.priceColumns)
        : [],
    [canManageCategoryPriceColumns, categories, categoryId]
  );
  const nameValue = !item && draftName !== undefined ? draftName : name;
  const nameInvalid = !nameValue.trim() || nameValue.length > MENU_FIELD_LIMITS.menuItems.name;
  const categoryInvalid = !allowDirectItem && !categoryId;
  const [draftPriceMode, setDraftPriceMode] = useState<PriceMode>(priceMode);
  const requestedPriceMode = item ? priceMode : draftPriceMode;
  const maxPriceOptionsPerItem = capabilities.maxPriceOptionsPerItem ?? MENU_LIMITS.maxPriceOptionsPerItem;
  const currentPriceMode = capabilities.priceOptions ? requestedPriceMode : "single";
  const usesCategoryPriceOptionColumns = Boolean(capabilities.categoryPriceOptionColumns && capabilities.priceOptions);
  const usesLegacyCategoryPriceOptionColumns = usesCategoryPriceOptionColumns && !canManageCategoryPriceColumns;
  const hasCategoryPriceColumns = canManageCategoryPriceColumns && currentCategoryPriceColumns.length > 0;
  const normalizedCategoryPriceOptionLabels = useMemo(
    () =>
      usesLegacyCategoryPriceOptionColumns
        ? normalizeDraftPriceOptionLabels(categoryPriceOptionLabels, maxPriceOptionsPerItem)
        : [],
    [categoryPriceOptionLabels, maxPriceOptionsPerItem, usesLegacyCategoryPriceOptionColumns]
  );
  const isOptionsMode = usesLegacyCategoryPriceOptionColumns ? normalizedCategoryPriceOptionLabels.length > 0 : !canManageCategoryPriceColumns && currentPriceMode === "options";
  const isSingleMode = !isOptionsMode;
  const supportsPortionLabel = capabilities.itemPortionLabel;
  // 제공량 is not shown by any current customer menu, so the renewal editor hides it; saved values pass through unchanged.
  const canEditPortionLabel = supportsPortionLabel && !canManageCategoryPriceColumns && !basicEditor;
  const priceOptionLimitMessage = getPriceOptionLimitMessage(labels, maxPriceOptionsPerItem);
  const formId = item ? `menu-item-form-${item.id}` : "menu-item-form-new";
  const [productOptionEditing, setProductOptionEditing] = useState(false);
  const [orderCustomization, setOrderCustomization] = useState(() => draftItem?.orderCustomization ?? readMenuOrderCustomization(item?.order_customization));
  const [imageEnabled, setImageEnabled] = useState(draftItem?.imageEnabled !== false);
  const [imageUploadPending, setImageUploadPending] = useState(false);
  const [priceValue, setPriceValue] = useState(draftItem?.price ?? (item?.price == null ? "" : String(item.price)));
  const [priceLabelValue, setPriceLabelValue] = useState(draftItem?.priceLabel ?? item?.price_label ?? "");
  const [singlePriceInputMode, setSinglePriceInputMode] = useState<SinglePriceInputMode>(() => getSinglePriceInputMode(draftItem, item));
  const [priceNoteValue, setPriceNoteValue] = useState(draftItem?.priceNote ?? item?.price_note ?? "");
  const [descriptionValue, setDescriptionValue] = useState(draftItem?.description ?? item?.description ?? "");
  const [originInfoValue, setOriginInfoValue] = useState(draftItem?.originInfo ?? item?.origin_info ?? "");
  const [visibleValue, setVisibleValue] = useState(draftItem?.visible ?? item?.visible ?? true);
  const [soldOutValue, setSoldOutValue] = useState(draftItem?.isSoldOut ?? item?.is_sold_out ?? false);
  const [priceVisibleValue, setPriceVisibleValue] = useState(draftItem?.priceVisible ?? item?.price_visible ?? true);
  const [timeSaleEnabled, setTimeSaleEnabled] = useState(draftItem?.timeSale?.enabled ?? false);
  const [timeSaleName, setTimeSaleName] = useState(draftItem?.timeSale?.name ?? "타임세일");
  const [timeSalePrice, setTimeSalePrice] = useState(draftItem?.timeSale?.salePrice ?? "");
  const [timeSaleTargets, setTimeSaleTargets] = useState<ItemTimeSaleTargetDraft[]>(draftItem?.timeSale?.targets ?? []);
  const [timeSaleStartsAt, setTimeSaleStartsAt] = useState(draftItem?.timeSale?.startsAt ?? "");
  const [timeSaleEndsAt, setTimeSaleEndsAt] = useState(draftItem?.timeSale?.endsAt ?? "");
  const [timeSaleScheduleType, setTimeSaleScheduleType] = useState<TimeSaleScheduleType>(
    normalizeTimeSaleScheduleType(draftItem?.timeSale?.scheduleType)
  );
  const [timeSaleDailyStartTime, setTimeSaleDailyStartTime] = useState(draftItem?.timeSale?.dailyStartTime ?? "");
  const [timeSaleDailyEndTime, setTimeSaleDailyEndTime] = useState(draftItem?.timeSale?.dailyEndTime ?? "");
  const [timeSaleDisplayMode, setTimeSaleDisplayMode] = useState<TimeSaleDisplayMode>(
    normalizeTimeSaleDisplayMode(draftItem?.timeSale?.timeDisplayMode ?? DEFAULT_TIME_SALE_DISPLAY_MODE)
  );
  const [timeSaleDisplayText, setTimeSaleDisplayText] = useState(draftItem?.timeSale?.displayText ?? "");
  const [timeSaleBadgeText, setTimeSaleBadgeText] = useState(draftItem?.timeSale?.badgeText ?? DEFAULT_TIME_SALE_BADGE_TEXT);
  const [timeSaleBadgeTextColor, setTimeSaleBadgeTextColor] = useState<string | undefined>(draftItem?.timeSale ? draftItem.timeSale.badgeTextColor : chipEditor.sale.text);
  const [timeSaleBadgeBackgroundColor, setTimeSaleBadgeBackgroundColor] = useState(
    normalizeTimeSaleBadgeBackgroundColor(draftItem?.timeSale?.badgeBackgroundColor ?? chipEditor.sale.background ?? DEFAULT_TIME_SALE_BADGE_BACKGROUND_COLOR)
  );
  const [timeSaleActive, setTimeSaleActive] = useState(draftItem?.timeSale?.active ?? true);
  const [portionVisibleValue, setPortionVisibleValue] = useState(draftItem?.portionVisible ?? item?.portion_visible ?? true);
  const [traitsVisibleValue, setTraitsVisibleValue] = useState(draftItem?.traitsVisible ?? item?.traits_visible ?? true);
  const [sortOrderValue, setSortOrderValue] = useState(draftItem?.sortOrder ?? item?.sort_order ?? itemCount);
  const [draftImageState, setDraftImageState] = useState<{
    imageUrl: string | null;
    imagePath: string | null;
    imageAction: "keep" | "replace" | "delete";
  }>({
    imageUrl: draftItem?.imageUrl ?? item?.image_url ?? null,
    imagePath: draftItem?.imagePath ?? item?.image_path ?? null,
    imageAction: draftItem?.imageAction ?? "keep",
  });
  const [draftPriceOptions, setDraftPriceOptions] = useState<DraftPriceOption[]>(() => {
    const sourceOptions =
      draftItem?.priceOptions ??
      priceOptions
        .sort((a, b) => a.sort_order - b.sort_order)
        .map(toDraftPriceOption);

    if (usesLegacyCategoryPriceOptionColumns && normalizedCategoryPriceOptionLabels.length > 0) {
      const sourceOptionByLabel = new Map(
        sourceOptions.map((option) => [option.label.trim().toLocaleUpperCase("ko-KR"), option])
      );

      return normalizedCategoryPriceOptionLabels.map((label, index) =>
        toDraftPriceOptionFromColumn(label, index, sourceOptionByLabel.get(label.toLocaleUpperCase("ko-KR")))
      );
    }

    return sourceOptions;
  });
  const [draftPriceColumnValues, setDraftPriceColumnValues] = useState<ItemPriceColumnValueDraft[]>(() =>
    getItemPriceColumnValuesForColumns(draftItem?.priceColumnValues ?? item?.priceColumnValues, currentCategoryPriceColumns)
  );
  const [draftPriceOptionLabel, setDraftPriceOptionLabel] = useState("");
  const [draftPriceOptionPrice, setDraftPriceOptionPrice] = useState("");
  const [draftPriceOptionPriceLabel, setDraftPriceOptionPriceLabel] = useState("");
  const [draftPriceOptionError, setDraftPriceOptionError] = useState("");
  const [attemptedItemSubmit, setAttemptedItemSubmit] = useState(false);
  const [isGeneratingDescription, setIsGeneratingDescription] = useState(false);
  const [descriptionOverwritePending, setDescriptionOverwritePending] = useState(false);
  const [portionLabelValue, setPortionLabelValue] = useState(draftItem?.portionLabel ?? item?.portion_label ?? "");
  const effectiveDraftPriceOptions = useMemo(() => {
    if (!usesLegacyCategoryPriceOptionColumns || normalizedCategoryPriceOptionLabels.length === 0) return draftPriceOptions;
    const draftOptionByLabel = new Map(
      draftPriceOptions.map((option) => [option.label.trim().toLocaleUpperCase("ko-KR"), option])
    );

    return normalizedCategoryPriceOptionLabels.map((label, index) =>
      toDraftPriceOptionFromColumn(label, index, draftOptionByLabel.get(label.toLocaleUpperCase("ko-KR")))
    );
  }, [draftPriceOptions, normalizedCategoryPriceOptionLabels, usesLegacyCategoryPriceOptionColumns]);
  const effectiveDraftPriceColumnValues = useMemo(
    () => getItemPriceColumnValuesForColumns(draftPriceColumnValues, currentCategoryPriceColumns),
    [currentCategoryPriceColumns, draftPriceColumnValues]
  );

  const initialTraitDrafts = draftItem?.traitDrafts ?? toItemTraitDrafts(traits);
  const [traitLabelValues, setTraitLabelValues] = useState(() =>
    Array.from({ length: MENU_LIMITS.maxTraitsPerItem }, (_, index) => initialTraitDrafts[index]?.label ?? "")
  );
  const hasDraftPriceOption = usesLegacyCategoryPriceOptionColumns
    ? effectiveDraftPriceOptions.some((option) => option.visible && (String(option.price).trim() || option.priceLabel.trim()))
    : effectiveDraftPriceOptions.some((option) => option.visible);
  // Dining: each price option (R / L, Glass / Bottle) takes its own sale price, like a Basic price column.
  const isDiningSale = canManageTimeSales && capabilities.priceOptions && !canManageCategoryPriceColumns;
  // Inside a category with R / L columns a menu that leaves them empty still sells at its single price.
  const usesPriceOptionSales = isDiningSale && isOptionsMode && (!usesLegacyCategoryPriceOptionColumns || hasDraftPriceOption);
  const saleCategory = isDiningSale ? categories.find((category) => category.id === categoryId) : undefined;
  const isInsidePricedCourse = Boolean(saleCategory && (saleCategory.course_price != null || saleCategory.course_price_label?.trim()));
  const hasVisiblePriceColumnValue = usesPriceOptionSales || effectiveDraftPriceColumnValues.some((value) => value.visible);
  const pricedColumnsForProductOptions = currentCategoryPriceColumns.flatMap(column =>
    column.id && column.visible && effectiveDraftPriceColumnValues.some(value => value.priceColumnId === column.id && value.visible)
      ? [{ id: column.id, label: column.label }] : []
  );
  const hasProductOptions = orderCustomization.choices.some(choice => choice.trim()) || orderCustomization.allowRequest;
  const customizationForSave = {
    ...orderCustomization,
    priceColumnIds: hasCategoryPriceColumns && hasProductOptions
      ? orderCustomization.priceColumnIds?.filter(id => pricedColumnsForProductOptions.some(column => column.id === id))
      : undefined,
    groups: orderCustomization.groups?.map(({ priceColumnIds, ...group }) => {
      if (!priceColumnIds || !hasCategoryPriceColumns) return group;
      const ids = priceColumnIds.filter(id => pricedColumnsForProductOptions.some(column => column.id === id));
      return ids.length > 0 || priceColumnIds.length === 0 ? { ...group, priceColumnIds: ids } : group;
    }),
  };
  const timeSalePriceRows = usesPriceOptionSales
    ? effectiveDraftPriceOptions
        .filter((option) => option.visible && !option.priceLabel.trim())
        .map((option) => ({ priceColumnId: option.id, label: option.label.trim() || "옵션", price: String(option.price) }))
    : effectiveDraftPriceColumnValues
        .filter((value) => value.visible)
        .map((value) => ({ priceColumnId: value.priceColumnId, label: currentCategoryPriceColumns.find((entry) => entry.id === value.priceColumnId)?.label ?? "옵션", price: value.price }));
  const visiblePriceColumnTimeSaleRows = timeSalePriceRows
    .filter((value) => normalizeDraftText(value.price))
    .map((value) => {
      const target = timeSaleTargets.find((entry) => entry.priceColumnId === value.priceColumnId);
      return {
        targetId: target?.targetId ?? null,
        itemId: target?.itemId ?? item?.id ?? "",
        priceColumnId: value.priceColumnId,
        label: value.label,
        originalPrice: Number(value.price),
        salePrice: target?.salePrice ?? "",
      };
    })
    .filter((row) => Number.isFinite(row.originalPrice) && row.originalPrice > 0);
  const activePriceColumnTimeSaleTargets = visiblePriceColumnTimeSaleRows
    .map((row) => ({
      targetId: row.targetId,
      itemId: row.itemId,
      priceColumnId: row.priceColumnId,
      salePrice: normalizeDraftText(row.salePrice),
      salePriceLabel: null,
      visible: true,
    }))
    .filter((target) => target.salePrice);
  // A category with option columns has no base price field: every menu carries its price in the columns (2026-12-29).
  const usesOptionColumnPrices = effectiveDraftPriceColumnValues.length > 0;
  const optionColumnPriceState = usesOptionColumnPrices
    ? getOptionColumnPriceState({ values: effectiveDraftPriceColumnValues, savedValues: item?.priceColumnValues, basePrice: priceValue, basePriceLabel: priceLabelValue })
    : null;
  const priceColumnValueInvalid = optionColumnPriceState === "missing";
  const columnFillPrice = usesOptionColumnPrices ? getOptionColumnFillPrice(effectiveDraftPriceColumnValues, priceValue) : null;
  const columnFillDisabled = columnFillPrice == null || effectiveDraftPriceColumnValues.every((value) => Number(value.price) === columnFillPrice);
  const canEditPriceNote = supportsPriceNote && (!usesOptionColumnPrices || supportsPriceNoteWithPriceColumns);
  const isDirectPriceTextMode = isSingleMode && singlePriceInputMode === "text";
  const basePriceNumber = Number(priceValue);
  const hasNumericBasePrice = Number.isFinite(basePriceNumber) && basePriceNumber > 0;
  const effectiveTimeSaleEnabled = timeSaleEnabled && !isDirectPriceTextMode;
  const timeSaleEligible =
    canManageTimeSales &&
    !isInsidePricedCourse &&
    (!isOptionsMode || isDiningSale) &&
    !isDirectPriceTextMode &&
    priceVisibleValue &&
    (hasVisiblePriceColumnValue ? visiblePriceColumnTimeSaleRows.length > 0 : hasNumericBasePrice);
  const timeSaleBlockedMessage = isInsidePricedCourse
    ? "가격이 있는 코스 안의 메뉴에는 타임세일을 사용할 수 없어요."
    : isOptionsMode && !isDiningSale
      ? "옵션 가격이 있는 메뉴에는 타임세일을 사용할 수 없어요."
      : isDirectPriceTextMode
        ? "직접 표시 문구는 할인 계산에 사용할 수 없어 타임세일을 적용할 수 없어요."
      : hasVisiblePriceColumnValue && visiblePriceColumnTimeSaleRows.length === 0
        ? "가격이 입력된 옵션에만 타임세일을 적용할 수 있어요."
        : !priceVisibleValue
          ? "가격을 숨긴 메뉴에는 타임세일을 사용할 수 없어요."
          : !hasVisiblePriceColumnValue && !hasNumericBasePrice
            ? "숫자 가격이 있는 메뉴에만 타임세일을 사용할 수 있어요."
            : "";
  const timeSalePriceNumber = parseTimeSalePriceInputToWon(timeSalePrice);
  const invalidPriceColumnTarget = activePriceColumnTimeSaleTargets
    .map((target) => {
      const row = visiblePriceColumnTimeSaleRows.find((entry) => entry.priceColumnId === target.priceColumnId);
      const salePriceNumber = parseTimeSalePriceInputToWon(target.salePrice);
      if (!Number.isFinite(salePriceNumber) || salePriceNumber <= 0) return "타임세일 할인가를 4.5 또는 4500처럼 입력해 주세요.";
      if (row && salePriceNumber >= row.originalPrice) return "타임세일 가격은 기존 가격보다 낮아야 해요.";
      return "";
    })
    .find(Boolean) ?? "";
  const timeSaleStartsAtMs = timeSaleStartsAt ? new Date(timeSaleStartsAt).getTime() : NaN;
  const timeSaleEndsAtMs = timeSaleEndsAt ? new Date(timeSaleEndsAt).getTime() : NaN;
  const normalizedTimeSaleDailyStartTime = normalizeDailyTime(timeSaleDailyStartTime);
  const normalizedTimeSaleDailyEndTime = normalizeDailyTime(timeSaleDailyEndTime);
  const timeSaleDailyStartMinutes = normalizedTimeSaleDailyStartTime
    ? Number(normalizedTimeSaleDailyStartTime.slice(0, 2)) * 60 + Number(normalizedTimeSaleDailyStartTime.slice(3, 5))
    : NaN;
  const timeSaleDailyEndMinutes = normalizedTimeSaleDailyEndTime
    ? Number(normalizedTimeSaleDailyEndTime.slice(0, 2)) * 60 + Number(normalizedTimeSaleDailyEndTime.slice(3, 5))
    : NaN;
  const normalizedTimeSaleDisplayText = normalizeTimeSaleDisplayTextForDraft(timeSaleDisplayText);
  const timeSaleDisplayTextRequired =
    timeSaleDisplayMode === "message" || timeSaleDisplayMode === "message_and_countdown";
  const dailyWindowHasValidOccurrence =
    timeSaleScheduleType !== "daily_window" ||
    (
      Number.isFinite(timeSaleStartsAtMs) &&
      getNextTimeSaleStartMs(
        {
          active: true,
          scheduleType: "daily_window",
          startsAt: timeSaleStartsAt,
          endsAt: timeSaleEndsAt,
          dailyStartTime: normalizedTimeSaleDailyStartTime,
          dailyEndTime: normalizedTimeSaleDailyEndTime,
          timeZone: TIME_SALE_SCHEDULE_TIME_ZONE,
        },
        timeSaleStartsAtMs - 1
      ) != null
    );
  const timeSaleInvalidReason =
    canManageTimeSales && effectiveTimeSaleEnabled && !timeSaleEligible
      ? timeSaleBlockedMessage || "타임세일 설정 조건을 확인해 주세요."
      : canManageTimeSales && effectiveTimeSaleEnabled && !timeSaleName.trim()
        ? "타임세일 이름을 입력해 주세요."
        : canManageTimeSales && effectiveTimeSaleEnabled && hasVisiblePriceColumnValue && activePriceColumnTimeSaleTargets.length === 0
          ? "타임세일을 적용할 옵션 가격을 하나 이상 입력해 주세요."
        : canManageTimeSales && effectiveTimeSaleEnabled && hasVisiblePriceColumnValue && invalidPriceColumnTarget
          ? invalidPriceColumnTarget
        : canManageTimeSales && effectiveTimeSaleEnabled && !hasVisiblePriceColumnValue && (!Number.isFinite(timeSalePriceNumber) || timeSalePriceNumber <= 0)
          ? "타임세일 할인가를 4.5 또는 4500처럼 입력해 주세요."
          : canManageTimeSales && effectiveTimeSaleEnabled && !hasVisiblePriceColumnValue && timeSalePriceNumber >= basePriceNumber
            ? "타임세일 할인가는 기본 가격보다 낮아야 해요."
            : canManageTimeSales && effectiveTimeSaleEnabled && (!Number.isFinite(timeSaleStartsAtMs) || !Number.isFinite(timeSaleEndsAtMs))
              ? "타임세일 시작/종료 일시를 입력해 주세요."
              : canManageTimeSales && effectiveTimeSaleEnabled && timeSaleEndsAtMs <= timeSaleStartsAtMs
                ? "타임세일 종료 일시는 시작 일시보다 뒤여야 해요."
                : canManageTimeSales && effectiveTimeSaleEnabled && timeSaleScheduleType === "daily_window" && (!normalizedTimeSaleDailyStartTime || !normalizedTimeSaleDailyEndTime)
                  ? "매일 시작 시간과 종료 시간을 입력해 주세요."
                : canManageTimeSales && effectiveTimeSaleEnabled && timeSaleScheduleType === "daily_window" && timeSaleDailyEndMinutes === timeSaleDailyStartMinutes
                  ? "매일 종료 시간은 시작 시간보다 늦어야 해요."
                : canManageTimeSales && effectiveTimeSaleEnabled && timeSaleScheduleType === "daily_window" && timeSaleDailyEndMinutes < timeSaleDailyStartMinutes
                  ? "자정을 넘기는 반복 할인은 아직 지원하지 않아요."
                : canManageTimeSales && effectiveTimeSaleEnabled && timeSaleScheduleType === "daily_window" && !dailyWindowHasValidOccurrence
                  ? "행사 기간 안에 적용 가능한 반복 시간대가 없어요."
                : canManageTimeSales && effectiveTimeSaleEnabled && timeSaleDisplayTextRequired && !normalizedTimeSaleDisplayText
                  ? "타임세일 표시 문구를 입력해 주세요."
                : canManageTimeSales && effectiveTimeSaleEnabled && normalizedTimeSaleDisplayText.length > TIME_SALE_DISPLAY_TEXT_MAX_LENGTH
                  ? `타임세일 표시 문구는 ${TIME_SALE_DISPLAY_TEXT_MAX_LENGTH}자 이내로 입력해 주세요.`
                : "";
  const singlePriceInvalid = isSingleMode && !usesOptionColumnPrices && (isDirectPriceTextMode ? !priceLabelValue.trim() : !priceValue.trim());
  const optionsPriceInvalid = isOptionsMode && !hasDraftPriceOption;
  const draftPriceOptionLimitExceeded = isOptionsMode && effectiveDraftPriceOptions.length > maxPriceOptionsPerItem;
  const draftPriceOptionInvalid =
    isOptionsMode &&
    effectiveDraftPriceOptions.some((option) =>
      option.visible &&
      (!option.label.trim() || (!usesLegacyCategoryPriceOptionColumns && !String(option.price).trim() && !option.priceLabel.trim()))
    );
  const singlePriceErrorText = attemptedItemSubmit && singlePriceInvalid
    ? isDirectPriceTextMode
      ? "표시 문구를 입력해 주세요."
      : `${josa(labels.priceLabel, "을")} 숫자로 입력해 주세요.`
    : undefined;
  const isCustomBadge = selectedBadgeLabel === MENU_BADGE_CUSTOM_VALUE;
  const customBadgeTooLong = isCustomBadge && customBadgeLabel.length > MENU_BADGE_MAX_LENGTH;
  let orderCustomizationError = "";
  if (supportsOrderCustomization) {
    try { parseMenuOrderCustomization(customizationForSave); }
    catch (error) { orderCustomizationError = error instanceof Error ? error.message : "상품 옵션 설정을 확인해 주세요."; }
  }
  const itemSaveDisabledReason = nameInvalid
    ? `${josa(labels.itemNameLabel, "을")} 입력해야 반영할 수 있어요.`
    : categoryInvalid
      ? `${josa(labels.categoryLabel, "을")} 선택해야 반영할 수 있어요.`
      : singlePriceInvalid
        ? isDirectPriceTextMode
          ? "표시 문구를 입력해야 반영할 수 있어요."
          : `${josa(labels.priceLabel, "을")} 숫자로 입력해야 반영할 수 있어요.`
        : priceColumnValueInvalid
          ? "옵션별 가격을 하나 이상 입력해 주세요."
        : optionsPriceInvalid
          ? "옵션별 가격을 1개 이상 추가해야 반영할 수 있어요."
        : draftPriceOptionLimitExceeded
          ? priceOptionLimitMessage
        : draftPriceOptionInvalid
          ? "가격 옵션의 옵션명과 가격 또는 표시용 가격을 입력해야 반영할 수 있어요."
            : customBadgeTooLong
              ? `배지 문구는 최대 ${MENU_BADGE_MAX_LENGTH}자까지 입력할 수 있어요.`
              : imageUploadPending ? "이미지 업로드가 끝난 후 저장할 수 있어요."
              : productOptionEditing ? "수정 중인 상품 옵션을 등록해 주세요."
              : orderCustomizationError || timeSaleInvalidReason;
  const itemDraftSaveDisabled =
    nameInvalid ||
    categoryInvalid ||
    singlePriceInvalid ||
    priceColumnValueInvalid ||
    optionsPriceInvalid ||
    draftPriceOptionLimitExceeded ||
    draftPriceOptionInvalid ||
    customBadgeTooLong ||
    imageUploadPending || productOptionEditing || Boolean(orderCustomizationError || timeSaleInvalidReason);
  const itemDraftActionLabel = item ? "수정 내용 반영" : labels.itemLabel === "서비스" ? "서비스 추가" : "아이템 추가";
  const hasPortionData = Boolean(portionLabelValue.trim());
  const hasTraitData = traitLabelValues.some((label) => label.trim());
  const visibleBadgeLabel = isCustomBadge ? customBadgeLabel.trim() : selectedBadgeLabel !== "none" ? selectedBadgeLabel : "";
  const badgeVariant = labels.itemLabel === "서비스" ? "price_list" : "menu";
  const displayImageUrl = draftImageState.imageAction === "delete" ? "" : draftImageState.imageUrl ?? "";
  const selectedCategoryName = categories.find((category) => category.id === categoryId)?.name ?? (allowDirectItem ? "단독 메뉴" : "");
  const aiDescriptionUsageExceeded = aiDescriptionUsage.used >= aiDescriptionUsage.limit;
  const committedPriceOptions = useMemo(
    () => committedDraftItem?.priceOptions ?? [...priceOptions].sort((a, b) => a.sort_order - b.sort_order).map(toDraftPriceOption),
    [committedDraftItem?.priceOptions, priceOptions]
  );
  const committedPriceColumnValues = useMemo(
    () => getItemPriceColumnValuesForColumns(committedDraftItem?.priceColumnValues ?? item?.priceColumnValues, currentCategoryPriceColumns),
    [committedDraftItem?.priceColumnValues, currentCategoryPriceColumns, item?.priceColumnValues]
  );
  const committedPriceMode =
    committedDraftItem?.priceMode ?? (capabilities.priceOptions && committedPriceOptions.some((option) => option.visible !== false) ? "options" : "single");
  const itemFormDirty =
    !item ||
    normalizeDraftText(categoryId) !== normalizeDraftText(committedDraftItem?.categoryId ?? item.category_id ?? "") ||
    normalizeDraftText(nameValue) !== normalizeDraftText(committedDraftItem?.name ?? item.name) ||
    normalizeDraftText(setNameValue) !== normalizeDraftText(committedDraftItem?.setName ?? item.set_name ?? "") ||
    normalizeDraftText(descriptionValue) !== normalizeDraftText(committedDraftItem?.description ?? item.description ?? "") ||
    normalizeDraftText(originInfoValue) !== normalizeDraftText(committedDraftItem?.originInfo ?? item.origin_info ?? "") ||
    normalizeDraftText(priceValue) !== normalizeDraftText(committedDraftItem?.price ?? (item.price == null ? "" : String(item.price))) ||
    (isSingleMode &&
      singlePriceInputMode !== getSinglePriceInputMode(committedDraftItem, item)) ||
    ((isDirectPriceTextMode || !canManageCategoryPriceColumns) &&
      normalizeDraftText(priceLabelValue) !== normalizeDraftText(committedDraftItem?.priceLabel ?? item.price_label ?? "")) ||
    (canEditPriceNote &&
      normalizeDraftText(priceNoteValue) !== normalizeDraftText(committedDraftItem?.priceNote ?? item.price_note ?? "")) ||
    normalizeDraftText(visibleBadgeLabel) !== normalizeDraftText(committedDraftItem?.badgeLabel ?? getMenuItemBadgeLabel(item) ?? "") ||
    visibleValue !== (committedDraftItem?.visible ?? item.visible ?? true) ||
    soldOutValue !== (committedDraftItem?.isSoldOut ?? item.is_sold_out ?? false) ||
    normalizeDraftNumberText(sortOrderValue) !== normalizeDraftNumberText(committedDraftItem?.sortOrder ?? item.sort_order ?? itemCount) ||
    priceVisibleValue !== (committedDraftItem?.priceVisible ?? item.price_visible ?? true) ||
    currentPriceMode !== committedPriceMode ||
    (canEditPortionLabel && normalizeDraftText(portionLabelValue) !== normalizeDraftText(committedDraftItem?.portionLabel ?? item.portion_label ?? "")) ||
    (canEditPortionLabel && portionVisibleValue !== (committedDraftItem?.portionVisible ?? item.portion_visible ?? true)) ||
    traitsVisibleValue !== (committedDraftItem?.traitsVisible ?? item.traits_visible ?? true) ||
    !areDraftPriceOptionsEqual(effectiveDraftPriceOptions, committedPriceOptions) ||
    !areItemPriceColumnValueDraftsEqual(effectiveDraftPriceColumnValues, committedPriceColumnValues) ||
    draftImageState.imageUrl !== (committedDraftItem?.imageUrl ?? item.image_url ?? null) ||
    draftImageState.imagePath !== (committedDraftItem?.imagePath ?? item.image_path ?? null) ||
    draftImageState.imageAction !== (committedDraftItem?.imageAction ?? "keep") ||
    (canManageTimeSales &&
      (effectiveTimeSaleEnabled || Boolean(committedDraftItem?.timeSale)) &&
      !areItemTimeSaleDraftsEqual(
        buildCurrentTimeSaleDraft({
          enabled: effectiveTimeSaleEnabled,
          targets: hasVisiblePriceColumnValue ? activePriceColumnTimeSaleTargets : [],
        }),
        committedDraftItem?.timeSale
      )) ||
    normalizeDraftText(draftItem?.badgeBackgroundColor) !== normalizeDraftText(committedDraftItem?.badgeBackgroundColor) ||
    normalizeDraftText(draftItem?.badgeTextColor) !== normalizeDraftText(committedDraftItem?.badgeTextColor) ||
    normalizeDraftText(draftItem?.badgeBorderColor) !== normalizeDraftText(committedDraftItem?.badgeBorderColor);
  const itemApplyDisabled = item ? itemDraftSaveDisabled || !hasPendingItemChanges : itemDraftSaveDisabled;

  function updateBadgeDraft(nextSelectedBadgeLabel: string, nextCustomBadgeLabel = customBadgeLabel) {
    const nextBadgeLabel =
      nextSelectedBadgeLabel === MENU_BADGE_CUSTOM_VALUE
        ? nextCustomBadgeLabel.trim()
        : nextSelectedBadgeLabel !== "none"
          ? nextSelectedBadgeLabel
          : "";
    if (nextBadgeLabel.length > MENU_BADGE_MAX_LENGTH) return;
    updateDraftItem({ badgeLabel: nextBadgeLabel });
  }

  function buildCurrentTimeSaleDraft(overrides: Partial<ItemTimeSaleDraft> = {}): ItemTimeSaleDraft {
    const nextScheduleType = normalizeTimeSaleScheduleType(overrides.scheduleType ?? timeSaleScheduleType);
    const nextDisplayMode = normalizeTimeSaleDisplayMode(overrides.timeDisplayMode ?? timeSaleDisplayMode);
    const nextDailyStartTime = overrides.dailyStartTime ?? timeSaleDailyStartTime;
    const nextDailyEndTime = overrides.dailyEndTime ?? timeSaleDailyEndTime;
    const nextSalePrice = overrides.salePrice ?? timeSalePrice;
    const existingSingleTarget = timeSaleTargets.find((target) => target.priceColumnId === null);
    const nextTargets = hasVisiblePriceColumnValue
      ? overrides.targets ?? activePriceColumnTimeSaleTargets
      : [
          {
            targetId: existingSingleTarget?.targetId ?? null,
            itemId: existingSingleTarget?.itemId ?? item?.id ?? "",
            priceColumnId: null,
            salePrice: nextSalePrice,
            salePriceLabel: existingSingleTarget?.salePriceLabel ?? null,
            visible: true,
          },
        ];

    return {
      clientKey: overrides.clientKey ?? draftItem?.timeSale?.clientKey ?? (draftItem?.timeSale?.promotionId ? `promotion:${draftItem.timeSale.promotionId}` : ""),
      promotionId: overrides.promotionId ?? draftItem?.timeSale?.promotionId ?? null,
      enabled: overrides.enabled ?? timeSaleEnabled,
      name: overrides.name ?? timeSaleName,
      salePrice: nextSalePrice,
      targets: nextTargets,
      startsAt: overrides.startsAt ?? timeSaleStartsAt,
      endsAt: overrides.endsAt ?? timeSaleEndsAt,
      scheduleType: nextScheduleType,
      dailyStartTime: nextScheduleType === "daily_window" ? nextDailyStartTime : "",
      dailyEndTime: nextScheduleType === "daily_window" ? nextDailyEndTime : "",
      timeDisplayMode: nextDisplayMode,
      displayText:
        nextDisplayMode === "message" || nextDisplayMode === "message_and_countdown"
          ? overrides.displayText ?? timeSaleDisplayText
          : "",
      badgeText: overrides.badgeText ?? timeSaleBadgeText,
      badgeBackgroundColor: normalizeTimeSaleBadgeBackgroundColor(overrides.badgeBackgroundColor ?? timeSaleBadgeBackgroundColor),
      badgeTextColor: overrides.badgeTextColor ?? timeSaleBadgeTextColor,
      active: overrides.active ?? timeSaleActive,
    };
  }

  function updateDraftItem(patch: ItemBasicDraftPatch) {
    onDraftCommitMessageClear?.();
    const nextPatch = patch.timeSale
      ? ({ ...patch, timeSale: buildCurrentTimeSaleDraft(patch.timeSale) } satisfies Partial<ItemBasicDraft>)
      : (patch as Partial<ItemBasicDraft>);
    onDraftItemChange?.(nextPatch);
  }

  function getCurrentFormDraftPatch(): Partial<ItemBasicDraft> {
    const formElement = document.getElementById(formId) as HTMLFormElement | null;
    const formData = formElement ? new FormData(formElement) : null;
    const nextSinglePriceInputMode = isSingleMode ? singlePriceInputMode : "number";
    const nextPrice = nextSinglePriceInputMode === "text" ? "" : String(formData?.get("item_price") ?? priceValue);
    const nextPriceLabel =
      nextSinglePriceInputMode === "text"
        ? String(formData?.get("item_price_label") ?? priceLabelValue)
        : canManageCategoryPriceColumns
          ? ""
          : String(formData?.get("item_price_label") ?? priceLabelValue);
    const badgeValue = String(formData?.get("item_badge_label") ?? selectedBadgeLabel);
    const customBadgeValue = String(formData?.get("item_custom_badge_label") ?? customBadgeLabel);
    const nextBadgeLabel =
      badgeValue === MENU_BADGE_CUSTOM_VALUE
        ? customBadgeValue.trim()
        : badgeValue && badgeValue !== "none"
          ? badgeValue
          : "";
    const traitDrafts = Array.from({ length: MENU_LIMITS.maxTraitsPerItem }, (_, index) => ({
      id: String(formData?.get(`trait_slot_${index}_id`) ?? "") || undefined,
      label: String(formData?.get(`trait_slot_${index}_label`) ?? ""),
      value: Number(String(formData?.get(`trait_slot_${index}_value`) ?? MENU_FIELD_LIMITS.menuItemTraits.minValue)) || MENU_FIELD_LIMITS.menuItemTraits.minValue,
      visible: formData ? formData.has(`trait_slot_${index}_visible`) : Boolean(draftItem?.traitDrafts?.[index]?.visible),
      sortOrder: Number(String(formData?.get(`trait_slot_${index}_sort_order`) ?? index)) || index,
      maxValue: initialTraitDrafts[index]?.maxValue ?? MENU_FIELD_LIMITS.menuItemTraits.defaultMaxValue,
    }));

    return {
      ...(supportsOrderCustomization ? { orderCustomization: parseMenuOrderCustomization(customizationForSave) } : {}),
      categoryId: String(formData?.get("item_category_id") ?? categoryId),
      pageId: draftItem?.pageId ?? item?.menu_page_id ?? selectedPageId,
      name: String(formData?.get("item_name") ?? nameValue),
      setName: String(formData?.get("item_set_name") ?? setNameValue),
      description: String(formData?.get("item_description") ?? descriptionValue),
      originInfo: String(formData?.get("item_origin_info") ?? originInfoValue),
      price: nextPrice,
      priceLabel: nextPriceLabel,
      singlePriceInputMode: nextSinglePriceInputMode,
      priceNote: canEditPriceNote
        ? String(formData?.get("item_price_note") ?? priceNoteValue)
        : (committedDraftItem?.priceNote ?? item?.price_note ?? ""),
      badgeLabel: nextBadgeLabel,
      visible: formData ? formData.has("item_visible") : visibleValue,
      isSoldOut: formData ? formData.has("item_is_sold_out") : soldOutValue,
      sortOrder: Number(String(formData?.get("item_sort_order") ?? item?.sort_order ?? itemCount)) || 0,
      priceVisible: formData ? formData.has("item_price_visible") : priceVisibleValue,
      priceMode: isOptionsMode ? "options" : "single",
      ...(supportsPortionLabel
        ? {
            portionLabel: String(formData?.get("item_portion_label") ?? portionLabelValue),
            portionVisible: formData && canEditPortionLabel ? formData.has("item_portion_visible") : portionVisibleValue,
          }
        : {}),
      traitsVisible: formData ? formData.has("item_traits_visible") : traitsVisibleValue,
      traitDrafts,
      priceOptions: canManageCategoryPriceColumns ? undefined : isOptionsMode ? effectiveDraftPriceOptions : [],
      priceColumnValues: canManageCategoryPriceColumns
        ? effectiveDraftPriceColumnValues.map((value) => {
            const price = normalizeDraftText(value.price);
            return { ...value, price, priceLabel: "", visible: Boolean(price) };
          })
        : [],
      ...(canManageTimeSales
        ? {
            timeSale: buildCurrentTimeSaleDraft({
              enabled: nextSinglePriceInputMode === "text" ? false : formData ? formData.has("item_time_sale_enabled") : timeSaleEnabled,
              name: String(formData?.get("item_time_sale_name") ?? timeSaleName),
              salePrice: String(formData?.get("item_time_sale_price") ?? timeSalePrice),
              targets: hasVisiblePriceColumnValue ? activePriceColumnTimeSaleTargets : timeSaleTargets,
              startsAt: String(formData?.get("item_time_sale_starts_at") ?? timeSaleStartsAt),
              endsAt: String(formData?.get("item_time_sale_ends_at") ?? timeSaleEndsAt),
              scheduleType: normalizeTimeSaleScheduleType(formData?.get("item_time_sale_schedule_type") ?? timeSaleScheduleType),
              dailyStartTime: String(formData?.get("item_time_sale_daily_start_time") ?? timeSaleDailyStartTime),
              dailyEndTime: String(formData?.get("item_time_sale_daily_end_time") ?? timeSaleDailyEndTime),
              timeDisplayMode: normalizeTimeSaleDisplayMode(formData?.get("item_time_sale_display_mode") ?? timeSaleDisplayMode),
              displayText: normalizeTimeSaleDisplayTextForDraft(formData?.get("item_time_sale_display_text") ?? timeSaleDisplayText),
              badgeText: String(formData?.get("item_time_sale_badge_text") ?? timeSaleBadgeText),
              badgeBackgroundColor: normalizeTimeSaleBadgeBackgroundColor(
                formData?.get("item_time_sale_badge_background_color") ?? timeSaleBadgeBackgroundColor
              ),
              badgeTextColor: timeSaleBadgeTextColor,
              active: formData ? formData.has("item_time_sale_active") : timeSaleActive,
            }),
          }
        : {}),
      imageEnabled,
      imageUrl: draftImageState.imageUrl,
      imagePath: draftImageState.imagePath,
      imageAction: draftImageState.imageAction,
    };
  }

  function applyCurrentItemDraft() {
    onDraftCommit?.(getCurrentFormDraftPatch());
  }

  function setPriceMode(mode: PriceMode) {
    if (!capabilities.priceOptions && mode === "options") {
      return;
    }

    if (item) {
      onPriceModeChange?.(mode);
      updateDraftItem({ priceMode: mode });
      return;
    }

    setDraftPriceMode(mode);
    updateDraftItem({ priceMode: mode });
  }

  function addDraftPriceOption() {
    const label = draftPriceOptionLabel.trim();
    const price = draftPriceOptionPrice.trim();
    const priceLabel = draftPriceOptionPriceLabel.trim();

    if (!label) {
      setDraftPriceOptionError("옵션명을 입력해 주세요.");
      return;
    }

    if (!price && !priceLabel) {
      setDraftPriceOptionError("옵션 가격 또는 표시용 가격을 입력해 주세요.");
      return;
    }

    if (draftPriceOptions.length >= maxPriceOptionsPerItem) {
      setDraftPriceOptionError(priceOptionLimitMessage);
      return;
    }

    const nextOptions = [
      ...draftPriceOptions,
      {
        id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${draftPriceOptions.length}`,
        label,
        price,
        priceLabel,
        visible: true,
        sortOrder: draftPriceOptions.length + 1,
      },
    ];

    setDraftPriceOptions(nextOptions);
    updateDraftItem({ priceOptions: nextOptions });
    setDraftPriceOptionLabel("");
    setDraftPriceOptionPrice("");
    setDraftPriceOptionPriceLabel("");
    setDraftPriceOptionError("");
  }

  async function runAiDescriptionGeneration() {
    if (isGeneratingDescription) return;

    const trimmedName = nameValue.trim();
    if (!trimmedName) {
      toast.error("메뉴명을 먼저 입력해 주세요.");
      return;
    }

    if (aiDescriptionUsageExceeded) {
      toast.error(`AI 크레딧이 부족해요. AI 설명 작성은 1크레딧이 필요해요. 현재 보유 AI 크레딧: ${Math.max(0, aiDescriptionUsage.limit - aiDescriptionUsage.used)}개`);
      return;
    }

    const optionPriceLabel = isOptionsMode
      ? [
          ...priceOptions.slice(0, maxPriceOptionsPerItem).filter((option) => option.visible).map((option) => `${option.label} ${formatPriceOption(option)}`.trim()),
          ...effectiveDraftPriceOptions.slice(0, maxPriceOptionsPerItem).filter((option) => option.visible).map((option) => `${option.label} ${option.priceLabel || option.price}`.trim()),
        ]
          .filter(Boolean)
          .join(" / ")
      : priceLabelValue;

    setIsGeneratingDescription(true);

    try {
      const result = await generateMenuItemDescriptionAction({
        menuId,
        itemId: item?.id,
        name: trimmedName,
        categoryName: selectedCategoryName,
        price: isSingleMode ? priceValue : null,
        priceLabel: optionPriceLabel,
        badgeLabel: visibleBadgeLabel,
        currentDescription: descriptionValue,
        serviceType: labels.itemLabel === "서비스" ? "service" : "menu",
      });

      if (!result.ok) {
        toast.error(result.message);
        if (result.usage) onAiDescriptionUsageChange(result.usage);
        return;
      }

      setDescriptionValue(result.description);
      updateDraftItem({ description: result.description });
      onAiDescriptionUsageChange(result.usage);
      toast.success(result.message);
    } catch {
      toast.error("AI 설명 작성 중 오류가 발생했어요. 다시 시도해 주세요.");
    } finally {
      setIsGeneratingDescription(false);
      setDescriptionOverwritePending(false);
    }
  }

  function requestAiDescriptionGeneration() {
    if (descriptionValue.trim()) {
      setDescriptionOverwritePending(true);
      return;
    }

    void runAiDescriptionGeneration();
  }

  function removeDraftPriceOption(optionId: string) {
    const nextOptions = draftPriceOptions.filter((option) => option.id !== optionId);
    setDraftPriceOptions(nextOptions);
    updateDraftItem({ priceOptions: nextOptions });
  }

  function updateDraftPriceOption(optionId: string, patch: Partial<DraftPriceOption>) {
    const nextOptions = draftPriceOptions.some((option) => option.id === optionId)
      ? draftPriceOptions.map((option) => (option.id === optionId ? { ...option, ...patch } : option))
      : [
          ...draftPriceOptions,
          {
            id: optionId,
            label: patch.label ?? "",
            price: patch.price ?? "",
            priceLabel: patch.priceLabel ?? "",
            visible: patch.visible ?? true,
            sortOrder: patch.sortOrder ?? draftPriceOptions.length,
          },
        ];
    setDraftPriceOptions(nextOptions);
    updateDraftItem({ priceOptions: nextOptions });
  }

  /** Column prices replace an old '직접 문구' price, which cannot be shown beside them. */
  function commitDraftPriceColumnValues(nextValues: ItemPriceColumnValueDraft[]) {
    setDraftPriceColumnValues(nextValues);
    if (singlePriceInputMode === "text" && nextValues.some((value) => value.price)) {
      setSinglePriceInputMode("number");
      setPriceLabelValue("");
      updateDraftItem({ priceColumnValues: nextValues, singlePriceInputMode: "number", priceLabel: "" });
      return;
    }
    updateDraftItem({ priceColumnValues: nextValues });
  }

  function fillAllPriceColumns() {
    if (columnFillPrice == null) return;
    commitDraftPriceColumnValues(effectiveDraftPriceColumnValues.map((value) => ({ ...value, price: String(columnFillPrice), visible: true })));
  }

  function updateDraftPriceColumnValue(priceColumnId: string, patch: Partial<ItemPriceColumnValueDraft>) {
    const nextValues = normalizeItemPriceColumnValueDrafts(
      draftPriceColumnValues.some((value) => value.priceColumnId === priceColumnId)
        ? draftPriceColumnValues.map((value) => (value.priceColumnId === priceColumnId ? { ...value, ...patch } : value))
        : [
            ...draftPriceColumnValues,
            {
              priceColumnId,
              price: patch.price ?? "",
              priceLabel: patch.priceLabel ?? "",
              visible: patch.visible ?? false,
              sortOrder: patch.sortOrder ?? draftPriceColumnValues.length,
            },
          ]
    );
    commitDraftPriceColumnValues(nextValues);
  }

  function handleTraitLabelChange(index: number, value: string) {
    const nextValues = [...traitLabelValues];
    nextValues[index] = value;
    setTraitLabelValues(nextValues);
    updateDraftItem({
      traitDrafts: nextValues.map((label, traitIndex) => ({
        id: initialTraitDrafts[traitIndex]?.id,
        label,
        value: initialTraitDrafts[traitIndex]?.value ?? MENU_FIELD_LIMITS.menuItemTraits.minValue,
        visible: initialTraitDrafts[traitIndex]?.visible ?? false,
        sortOrder: traitIndex,
        maxValue: initialTraitDrafts[traitIndex]?.maxValue ?? MENU_FIELD_LIMITS.menuItemTraits.defaultMaxValue,
      })),
    });
  }

  function handleItemSubmit(event: React.FormEvent<HTMLFormElement>) {
    setAttemptedItemSubmit(true);
    if (singlePriceInvalid || priceColumnValueInvalid || optionsPriceInvalid) {
      event.preventDefault();
    }
  }

  function handleDraftCopy() {
    if (!item || itemDraftSaveDisabled) {
      setAttemptedItemSubmit(true);
      return;
    }
    const draftPatch = getCurrentFormDraftPatch();
    onDraftCommit?.(draftPatch);
    onDraftCopy?.(draftPatch);
  }

  const itemBadgeFields = basicEditor && capabilities.itemBadges ? (
    <div className="am-field" data-editor-item-badge="">
      <div className="am-label-row"><span className="am-label"><span>배지 종류</span></span></div>
      <BadgeSelect form={formId} value={selectedBadgeLabel} onChange={value => { setSelectedBadgeLabel(value); updateBadgeDraft(value); }} variant={badgeVariant} />
      {isCustomBadge && <>
        <div className="am-label-row"><span className="am-label"><label htmlFor={`${formId}-badge-copy`}>배지 문구</label></span><AmCountText length={customBadgeLabel.length} max={MENU_BADGE_MAX_LENGTH} /></div>
        <input id={`${formId}-badge-copy`} className="am-input" form={formId} name="item_custom_badge_label" value={customBadgeLabel} maxLength={MENU_BADGE_MAX_LENGTH} placeholder="예: SIGNATURE" onChange={event => { setCustomBadgeLabel(event.target.value); updateBadgeDraft(selectedBadgeLabel, event.target.value); }} />
      </>}
      {capabilities.itemBadgeColorControl !== false && <BadgeColorInlineSettings formId={formId} selectedBadgeLabel={visibleBadgeLabel} forceStyleKey={isCustomBadge ? "default" : undefined} badgeStyles={badgeStyles} inline onColorChange={patch => updateDraftItem(patch)} />}
      {chipEditor.dining && (visibleBadgeLabel || isCustomBadge) ? <DiningChipColorFields key={isCustomBadge ? "default" : getBadgeStyleKey(visibleBadgeLabel)} styleKey={isCustomBadge ? "default" : getBadgeStyleKey(visibleBadgeLabel)}
        displayLabel={visibleBadgeLabel || "직접 입력"} colors={chipEditor.dining} onColorChange={patch => updateDraftItem(patch)} /> : null}
    </div>
  ) : capabilities.itemBadges ? (
            <div className="min-w-0">
              <FieldLabel>{labels.itemLabel} 배지</FieldLabel>
              <div className="mt-2 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                <BadgeSelect
                  form={formId}
                  value={selectedBadgeLabel}
                  onChange={(value) => {
                    setSelectedBadgeLabel(value);
                    updateBadgeDraft(value);
                  }}
                  variant={badgeVariant}
                />
                {visibleBadgeLabel && (
                  <span
                    className={
                      capabilities.itemBadgeColorControl === false
                        ? "inline-flex w-fit rounded-full border border-zinc-950 bg-white px-2.5 py-0.5 text-support font-medium uppercase tracking-[0.04em] text-zinc-950"
                        : "inline-flex w-fit rounded-full px-2.5 py-1 text-support font-medium"
                    }
                    style={capabilities.itemBadgeColorControl === false ? undefined : getBadgeStyleCss(badgeStyles[getBadgeStyleKey(visibleBadgeLabel)])}
                  >
                    {visibleBadgeLabel}
                  </span>
                )}
              </div>
              {isCustomBadge && (
                <div className="mt-3">
                  <FieldLabel>배지 문구</FieldLabel>
                  <input
                    name="item_custom_badge_label"
                    form={formId}
                    value={customBadgeLabel}
                    placeholder="예: 수제, 시그니처"
                    onChange={(event) => {
                      setCustomBadgeLabel(event.target.value);
                      updateBadgeDraft(selectedBadgeLabel, event.target.value);
                    }}
                    className={`site-field mt-2 w-full rounded-lg border bg-white px-4 py-3 text-copy font-semibold text-zinc-900 outline-none transition ${
                      customBadgeTooLong ? "border-red-200 focus:border-red-500" : "border-zinc-200 focus:border-zinc-950"
                    }`}
                  />
                  <div className="mt-2 flex items-start justify-between gap-3 type-footnote text-zinc-600">
                    <span className={`break-keep ${customBadgeTooLong ? "text-red-600" : ""}`}>
                      {customBadgeTooLong ? `배지 문구는 최대 ${MENU_BADGE_MAX_LENGTH}자까지 입력할 수 있어요.` : "배지는 메뉴판에 작게 표시되는 문구예요."}
                    </span>
                    <span className={`shrink-0 ${customBadgeTooLong ? "text-red-600" : ""}`}>{customBadgeLabel.length} / {MENU_BADGE_MAX_LENGTH}</span>
                  </div>
                </div>
              )}
              {capabilities.itemBadgeColorControl !== false && (
                <BadgeColorInlineSettings
                  formId={formId}
                  selectedBadgeLabel={visibleBadgeLabel}
                  forceStyleKey={isCustomBadge ? "default" : undefined}
                  badgeStyles={badgeStyles}
                  onColorChange={(patch) => updateDraftItem(patch)}
                />
              )}
            </div>
          ) : (
            <input type="hidden" name="item_badge_label" value={item ? getMenuItemBadgeLabel(item) || "none" : "none"} form={formId} />
          );
  const priceVisibility = (
    <div className={basicEditor ? "am-tile-cell" : "mt-4"}>
          <Checkbox
            form={formId}
            name="item_price_visible"
            variant={basicEditor ? "tile" : undefined}
            label={basicEditor ? "가격 표시" : `공개 메뉴판에 ${labels.priceLabel} 표시`}
            description={basicEditor ? undefined : `끄면 공개 메뉴판에서 이 ${labels.itemLabel}의 ${labels.priceLabel} 정보가 숨겨져요.`}
            defaultChecked={priceVisibleValue}
            onCheckedChange={(checked) => {
              setPriceVisibleValue(checked);
              updateDraftItem({ priceVisible: checked });
            }}
          />
        </div>
  );
  const basicPriceDisplayField = basicEditor && supportsPriceDisplayMode && priceDisplayMode && onPriceDisplayModeChange && !isDirectPriceTextMode && (
    <div className="am-field">
      <AmFieldHead label="표시 형식" help="이 메뉴판의 숫자 가격을 공개 메뉴판에 표시하는 형식이에요. 모든 메뉴에 함께 적용돼요." />
      <div className="am-segment" role="group" aria-label="가격 표시 형식">
        {([{ value: "compact_decimal", label: "간단 · 4.5" }, { value: "krw", label: "원화 · 4,500원" }] as const).map(option => (
          <button key={option.value} type="button" aria-pressed={priceDisplayMode === option.value} onClick={() => onPriceDisplayModeChange(normalizePriceDisplayMode(option.value, null))}>{option.label}</button>
        ))}
      </div>
    </div>
  );
  const timeSaleDisplayField = (
    <div>
      <FieldLabel><LabelWithHelp help="종료 일시, 카운트다운 또는 원하는 문구를 표시할 수 있어요.">표시 방식</LabelWithHelp></FieldLabel>
      <Select
        form={formId}
        name="item_time_sale_display_mode"
        value={timeSaleDisplayMode}
        onChange={(event) => {
          const nextMode = normalizeTimeSaleDisplayMode(event.target.value);
          setTimeSaleDisplayMode(nextMode);
          updateDraftItem({
            timeSale: {
              enabled: timeSaleEnabled,
              name: timeSaleName,
              salePrice: timeSalePrice,
              targets: hasVisiblePriceColumnValue ? activePriceColumnTimeSaleTargets : timeSaleTargets,
              startsAt: timeSaleStartsAt,
              endsAt: timeSaleEndsAt,
              timeDisplayMode: nextMode,
              badgeText: timeSaleBadgeText,
              badgeBackgroundColor: timeSaleBadgeBackgroundColor,
              active: timeSaleActive,
            },
          });
        }}
      >
        <option value="deadline">종료 일시 표시 · 오늘 17:00까지</option>
        <option value="countdown">남은 시간 카운트다운 · 00:42:18</option>
        <option value="message">원하는 문구 · 매일 오전 8시부터 10시까지</option>
        <option value="message_and_countdown">문구 + 카운트다운 · 오늘만 특별 할인가 · 00:42:18</option>
      </Select>
      {!basicEditor && <p className="mt-2 break-keep type-footnote text-zinc-600">
        문구 표시는 마감 시각을 차분하게 보여주고, 카운트다운은 남은 시간을 1초 단위로 보여 줘요.
      </p>}
    </div>
  );
  const itemImageSection = capabilities.menuItemImages && basicEditor ? (
          <ImageUploadField
            key={item?.id ?? "new-item"}
            label="상품 이미지"
            appearance="renewal"
            editorLayout
            disabled={!imageEnabled}
            onUploadPendingChange={setImageUploadPending}
            labelAction={<label className="am-inline-switch"><SwitchPrimitive.Root aria-label="상품 이미지 사용 여부" className="am-switch am-switch-sm" checked={imageEnabled} onCheckedChange={checked => { setImageEnabled(checked); updateDraftItem({ imageEnabled: checked }); }}><SwitchPrimitive.Thumb className="am-switch-thumb" /></SwitchPrimitive.Root></label>}
            menuId={menuId}
            target="menu-item-draft"
            recordId={item?.id ?? "new-item"}
            currentUrl={displayImageUrl}
            description="메뉴판에 표시할 상품 이미지를 등록하세요. 사용을 끄면 이미지만 숨기고, 등록한 이미지는 보관돼요."
            fileGuidance="PNG, JPG, WebP · 최대 5MB"
            uploadSuccessMessage="새 상품 이미지를 불러왔어요."
            deleteConfirmTitle="이 메뉴 이미지를 삭제할까요?"
            deleteConfirmDescription="삭제해도 하단의 저장을 누르기 전까지 공개 메뉴판에는 반영되지 않아요."
            onDraftImageChange={(draft) => {
              setDraftImageState(draft);
              updateDraftItem({ imageUrl: draft.imageUrl, imagePath: draft.imagePath, imageAction: draft.imageAction });
            }}
          />
  ) : capabilities.menuItemImages && (
        <section className="site-section site-editor-subpanel p-4">
          {!basicEditor && <>
          <h4 className="type-label inline-flex items-center gap-2 text-zinc-950">
            이미지
            <HelpTooltip label="이미지 도움말">
              이미지는 선택 사항이에요. 등록한 메뉴 이미지는 이미지형 메뉴판 배치에 사용할 수 있어요.
            </HelpTooltip>
          </h4>
          <p className="mt-2 text-support font-medium leading-relaxed text-zinc-600">
            이미지가 있는 메뉴는 공개 메뉴판에서 이미지형 배치로 표시돼요.
          </p>
          </>}
          <div className={basicEditor ? "site-stack-copy" : "mt-4"}>
          <ImageUploadField
            key={item?.id ?? "new-item"}
            label={basicEditor ? "상품 이미지" : labels.imageLabel}
            editorLayout={basicEditor}
            disabled={basicEditor && !imageEnabled}
            onUploadPendingChange={setImageUploadPending}
            labelAction={basicEditor ? <div className="site-action-row" data-wrap="nowrap"><span className="type-label">사용 여부</span><Switch aria-label="상품 이미지 사용 여부" size="sm" checked={imageEnabled} onCheckedChange={checked => { setImageEnabled(checked); updateDraftItem({ imageEnabled: checked }); }} /><HelpTooltip label="상품 이미지 사용 도움말">끄면 메뉴의 상품 이미지만 숨길어요. 등록한 이미지는 보관되며 다시 켜면 표시돼요.</HelpTooltip></div> : undefined}
            menuId={menuId}
            target="menu-item-draft"
            recordId={item?.id ?? "new-item"}
            currentUrl={displayImageUrl}
            description={basicEditor ? "메뉴판에 표시할 상품 이미지를 등록하세요." : undefined}
            fileGuidance={basicEditor ? "PNG, JPG, WebP · 최대 5MB" : undefined}
            uploadSuccessMessage={basicEditor ? "새 상품 이미지를 불러왔어요." : "새 이미지는 저장 후 공개 메뉴판에 반영돼요."}
            deleteConfirmTitle="이 메뉴 이미지를 삭제할까요?"
            deleteConfirmDescription="삭제해도 하단의 저장을 누르기 전까지 공개 메뉴판에는 반영되지 않아요."
            onDraftImageChange={(draft) => {
              setDraftImageState(draft);
              updateDraftItem({
                imageUrl: draft.imageUrl,
                imagePath: draft.imagePath,
                imageAction: draft.imageAction,
              });
            }}
          />
          </div>
        </section>
      );
  const visibilitySection = basicEditor ? (
      <AmCard title="노출" audience="customer" data-am-item-visibility="">
        <input form={formId} type="hidden" name="item_sort_order" value={sortOrderValue} />
        {visibleValue && <input type="hidden" form={formId} name="item_visible" value="on" />}
        <div className="am-tiles">
          {priceVisibility}
          <div className="am-tile-cell">
            <Checkbox form={formId} name="item_is_sold_out" variant="tile" label="품절" defaultChecked={soldOutValue} onCheckedChange={(checked) => { setSoldOutValue(checked); updateDraftItem({ isSoldOut: checked }); }} />
          </div>
        </div>
      </AmCard>
  ) : (
      <section className="site-section site-editor-subpanel p-4">
        <h4 className={basicEditor ? "type-content-title" : "type-label text-zinc-950"}>{basicEditor ? "노출 방식" : "노출 설정"}</h4>
        <div className="mt-4 grid gap-4 md:grid-cols-2" data-editor-item-visibility={basicEditor ? "" : undefined}>
          {basicEditor ? <input form={formId} type="hidden" name="item_sort_order" value={sortOrderValue} /> : <ValidatedTextInput
            form={formId}
            name="item_sort_order"
            label="정렬 순서"
            type="number"
            min={0}
            step={1}
            defaultValue={sortOrderValue}
            placeholder="정렬 순서를 입력하세요"
            required
            helperText="숫자가 낮을수록 먼저 표시돼요."
            onValueChange={(value) => {
              const nextSortOrder = Number(value);
              setSortOrderValue(nextSortOrder);
              updateDraftItem({ sortOrder: Number.isFinite(nextSortOrder) ? nextSortOrder : 0 });
            }}
          />
          }
          {!basicEditor && itemBadgeFields}
          <div className="md:col-span-2 grid gap-3 md:grid-cols-2">
            {basicEditor ? (visibleValue && <input type="hidden" form={formId} name="item_visible" value="on" />) : <Checkbox
              form={formId}
              name="item_visible"
              compact={basicEditor}
              label={basicEditor ? "메뉴판 표시" : "공개 메뉴판에 표시"}
              defaultChecked={visibleValue}
              onCheckedChange={(checked) => {
                setVisibleValue(checked);
                updateDraftItem({ visible: checked });
              }}
            />
            }
            {basicEditor && priceVisibility}
            <Checkbox
              form={formId}
              name="item_is_sold_out"
              compact={basicEditor}
              label={basicEditor ? "품절 여부" : "품절 처리"}
              description={basicEditor ? undefined : "켜면 메뉴판 구성 저장 후 공개 메뉴판에서 품절 상태로 표시돼요."}
              defaultChecked={soldOutValue}
              onText="품절"
              offText="판매 중"
              onCheckedChange={(checked) => {
                setSoldOutValue(checked);
                updateDraftItem({ isSoldOut: checked });
              }}
            />
          </div>
        </div>
      </section>
  );

  const nameMax = MENU_FIELD_LIMITS.menuItems.name;
  const descriptionMax = MENU_FIELD_LIMITS.menuItems.description;
  const basicIdentityCard = basicEditor && (
    <AmCard title="기본 정보" audience="customer" data-am-item-identity="">
      <div className="am-field">
        <AmFieldHead htmlFor={`${formId}-category`} label={labels.categoryLabel} required={!allowDirectItem} />
        <Select id={`${formId}-category`} name="item_category_id" form={formId} value={categoryId} required={!allowDirectItem} aria-invalid={categoryInvalid || undefined}
          onChange={(event) => { setCategoryId(event.target.value); updateDraftItem({ categoryId: event.target.value }); }}>
          {allowDirectItem && <option value="">{labels.categoryLabel} 없이 단독 메뉴</option>}
          {!allowDirectItem && categories.length === 0 && <option value="">{josa(labels.categoryLabel, "을")} 선택하세요</option>}
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </Select>
        {categoryInvalid && <p className="am-error">{josa(labels.categoryLabel, "을")} 선택해 주세요.</p>}
      </div>
      <div className="am-field">
        <AmFieldHead htmlFor={`${formId}-name`} label={labels.itemNameLabel} required length={nameValue.length} max={nameMax} />
        <input id={`${formId}-name`} className="am-input" name="item_name" form={formId} value={nameValue} maxLength={nameMax} placeholder={labels.itemNamePlaceholder} required aria-invalid={nameInvalid || undefined}
          onChange={(event) => {
            setName(event.target.value);
            onDraftCommitMessageClear?.();
            if (item) updateDraftItem({ name: event.target.value });
            if (!item) onDraftNameChange?.(event.target.value);
          }} />
        {nameInvalid && <p className="am-error">{!nameValue.trim() ? `${josa(labels.itemNameLabel, "을")} 입력해 주세요.` : `최대 ${nameMax}자까지 입력 가능해요`}</p>}
      </div>
      <div className="am-field">
        <AmFieldHead htmlFor={`${formId}-set-name`} label="보조 언어명" help="한국어 메뉴명 아래에 작게 함께 표시돼요." length={setNameValue.length} max={MENU_FIELD_LIMITS.menuItems.setName} />
        <input id={`${formId}-set-name`} className="am-input" name="item_set_name" form={formId} value={setNameValue} maxLength={MENU_FIELD_LIMITS.menuItems.setName} placeholder="예: BASIL CREAM LATTE"
          onChange={(event) => { setSetNameValue(event.target.value); updateDraftItem({ setName: event.target.value }); }} />
      </div>
      {capabilities.itemDescription ? (
        <div className="am-field">
          <AmFieldHead htmlFor={`${formId}-description`} label={labels.itemDescriptionLabel} help="보조 언어명 하단에 표시돼요. AI가 작성한 문구는 참고용 초안이니 실제 메뉴 정보와 맞는지 확인해 주세요." length={descriptionValue.length} max={descriptionMax}
            action={<button type="button" className="am-ai-link" disabled={isGeneratingDescription || aiDescriptionUsageExceeded} onClick={requestAiDescriptionGeneration} aria-label="AI 설명 작성 · 1크레딧">
              {isGeneratingDescription ? <><LoadingSpinner className="h-3 w-3" />작성 중...</> : <><Sparkles size={14} aria-hidden="true" />AI로 작성 · 1</>}
            </button>} />
          <textarea id={`${formId}-description`} className="am-textarea" name="item_description" form={formId} value={descriptionValue} maxLength={descriptionMax} placeholder={labels.itemDescriptionPlaceholder} rows={2} aria-invalid={descriptionValue.length > descriptionMax || undefined}
            onChange={(event) => { setDescriptionValue(event.target.value); updateDraftItem({ description: event.target.value }); }} />
        </div>
      ) : <input type="hidden" name="item_description" value="" form={formId} />}
      {capabilities.originInfo && (
        <div className="am-field">
          <AmFieldHead htmlFor={`${formId}-origin`} label="원산지 정보" help="원산지 및 알레르기 정보는 실제 제공 상품 기준으로 직접 확인 후 입력해 주세요. 예: 원두 브라질/콜롬비아, 돼지고기 국내산" length={originInfoValue.length} max={MENU_FIELD_LIMITS.menuItems.originInfo} />
          <textarea id={`${formId}-origin`} className="am-textarea" name="item_origin_info" form={formId} value={originInfoValue} maxLength={MENU_FIELD_LIMITS.menuItems.originInfo} placeholder="원산지나 주요 재료 정보를 입력하세요"
            onChange={(event) => { setOriginInfoValue(event.target.value); updateDraftItem({ originInfo: event.target.value }); }} />
        </div>
      )}
    </AmCard>
  );
  const basicPriceInputModeField = basicEditor && isSingleMode && !usesOptionColumnPrices && canManageCategoryPriceColumns && (
    <div className="am-field">
      <AmFieldHead label="입력 방식" help="숫자 가격은 4500처럼 입력하면 표시 형식으로 자동 변환해요. 직접 문구는 4.5/5.5처럼 그대로 보여줄 문구를 입력해요." />
      <div className="am-segment" role="group" aria-label="가격 입력 방식">
        {([{ value: "number", label: "숫자 가격" }, { value: "text", label: "직접 문구" }] as const).map((option) => (
          <button key={option.value} type="button" aria-pressed={singlePriceInputMode === option.value} onClick={() => {
            setSinglePriceInputMode(option.value);
            if (option.value === "number") {
              setPriceLabelValue("");
              updateDraftItem({ singlePriceInputMode: "number", priceLabel: "" });
            } else {
              setPriceValue("");
              updateDraftItem({ singlePriceInputMode: "text", price: "" });
            }
          }}>{option.label}</button>
        ))}
      </div>
    </div>
  );
  const basePriceText = isDirectPriceTextMode ? priceLabelValue.trim() : `${Number(priceValue).toLocaleString("ko-KR")}원`;
  const columnBaseOnlyNotice = optionColumnPriceState === "base-only" && (
    <AmNotice tone="warning">지금은 예전에 넣은 가격 {basePriceText} 하나로 보여요. 옵션별 가격을 넣어 주세요.</AmNotice>
  );
  const columnFillButton = (effectiveDraftPriceColumnValues.length > 1 || optionColumnPriceState === "base-only") && (
    <div>
      <button type="button" className="am-btn am-btn-sm" disabled={columnFillDisabled} onClick={fillAllPriceColumns}>
        {columnFillDisabled || columnFillPrice == null ? "모든 옵션에 같은 가격 넣기" : `모든 옵션에 ${columnFillPrice.toLocaleString("ko-KR")}원 넣기`}
      </button>
    </div>
  );
  const renderPriceCard = (body: ReactNode) => basicEditor ? (
    <AmCard title="가격" audience="customer" help="단일 가격은 하나의 가격을, 옵션별 가격은 HOT/ICE나 사이즈처럼 여러 가격을 보여 줘요." data-editor-item-price="">
      {orderedWithCourse && <AmNotice>코스 안에서는 이 가격이 손님에게 보이지 않고, 주문은 코스 가격({Number(currentCourse?.course_price).toLocaleString("ko-KR")}원)으로 돼요. 일반 카테고리로 옮기면 이 가격으로 보이고 주문돼요.</AmNotice>}
      {body}
    </AmCard>
  ) : (
    <section className="site-section site-editor-subpanel p-4">
      <h4 className="type-label inline-flex items-center gap-2 text-zinc-950">
        가격 설정
        <HelpTooltip label="가격 설정 도움말">
          단일 가격은 하나의 가격을 보여줄 때 사용하고, 옵션별 가격은 HOT/ICE나 사이즈별 가격처럼 여러 가격을 보여줄 때 사용해요.
        </HelpTooltip>
      </h4>
      {body}
    </section>
  );
  const basicTimeSaleFields = canManageTimeSales && (
    <AmCard title="타임 세일" help={`숫자 가격 메뉴에 적용할 수 있어요. 메뉴판당 최대 ${MAX_TIME_SALES_PER_MENU_SITE}개까지 등록할 수 있어요.`} data-editor-item-time-sale=""
      tools={<Checkbox form={formId} name="item_time_sale_enabled" label={<span className="am-visually-hidden">타임 세일 사용</span>} defaultChecked={effectiveTimeSaleEnabled} canTurnOn={timeSaleEligible || effectiveTimeSaleEnabled} blockedMessage={timeSaleBlockedMessage} onCheckedChange={checked => {
        setTimeSaleEnabled(checked); setTimeSaleActive(checked); updateDraftItem({ timeSale: { enabled: checked, active: checked } });
      }} />}>
      {isDirectPriceTextMode && <p className="am-note">숫자 가격을 선택하면 타임 세일을 사용할 수 있어요.</p>}
      {effectiveTimeSaleEnabled && <>
        <input type="hidden" form={formId} name="item_time_sale_name" value={timeSaleName} />
        {timeSaleActive && <input type="hidden" form={formId} name="item_time_sale_active" value="on" />}
        <input type="hidden" form={formId} name="item_time_sale_schedule_type" value={timeSaleScheduleType} />
        <div className="am-field">
          <AmFieldHead label="할인 일정" help="한 번만 적용은 시작 일시부터 종료 일시까지 한 번, 매일 적용은 행사 기간 안에서 매일 같은 시간대에 적용해요." />
          <div className="am-segment" role="group" aria-label="할인 일정">
            {([{ value: "once", label: "한 번만" }, { value: "daily_window", label: "매일 같은 시간" }] as const).map(option => <button key={option.value} type="button" aria-pressed={timeSaleScheduleType === option.value} onClick={() => { setTimeSaleScheduleType(option.value); updateDraftItem({ timeSale: { scheduleType: option.value } }); }}>{option.label}</button>)}
          </div>
        </div>
        <div className="am-cols-2">
          <ValidatedTextInput form={formId} name="item_time_sale_starts_at" label="시작 일시" type="datetime-local" defaultValue={timeSaleStartsAt} placeholder="" onValueChange={value => { setTimeSaleStartsAt(value); updateDraftItem({ timeSale: { startsAt: value } }); }} />
          <ValidatedTextInput form={formId} name="item_time_sale_ends_at" label="종료 일시" type="datetime-local" defaultValue={timeSaleEndsAt} placeholder="" onValueChange={value => { setTimeSaleEndsAt(value); updateDraftItem({ timeSale: { endsAt: value } }); }} />
        </div>
        {timeSaleScheduleType === "daily_window" && <div className="am-cols-2">
          <ValidatedTextInput form={formId} name="item_time_sale_daily_start_time" label="매일 시작" type="time" defaultValue={timeSaleDailyStartTime} placeholder="" onValueChange={value => { setTimeSaleDailyStartTime(value); updateDraftItem({ timeSale: { dailyStartTime: value } }); }} />
          <ValidatedTextInput form={formId} name="item_time_sale_daily_end_time" label="매일 종료" type="time" defaultValue={timeSaleDailyEndTime} placeholder="" onValueChange={value => { setTimeSaleDailyEndTime(value); updateDraftItem({ timeSale: { dailyEndTime: value } }); }} />
        </div>}
        {!hasVisiblePriceColumnValue ? <ValidatedTextInput form={formId} name="item_time_sale_price" label="할인가" requiredIndicator inputMode="decimal" defaultValue={timeSalePrice} placeholder="예: 4.5" onValueChange={value => { setTimeSalePrice(value); updateDraftItem({ timeSale: { salePrice: value } }); }} /> : <div className="am-cols-2">
          {visiblePriceColumnTimeSaleRows.map(row => <div key={row.priceColumnId} className="am-field">
            <div className="am-label-row"><span className="am-label"><label htmlFor={`${formId}-sale-${row.priceColumnId}`}>{row.label} 할인가</label></span><span className="am-counter">정가 {row.originalPrice}</span></div>
            <input id={`${formId}-sale-${row.priceColumnId}`} className="am-input" inputMode="decimal" value={row.salePrice} onChange={event => {
              const targets = [...timeSaleTargets.filter(target => target.priceColumnId !== row.priceColumnId), { priceColumnId: row.priceColumnId, salePrice: event.target.value, salePriceLabel: null, visible: Boolean(event.target.value.trim()) }];
              setTimeSaleTargets(targets); updateDraftItem({ timeSale: { targets } });
            }} />
          </div>)}
        </div>}
        {timeSaleDisplayField}
        <div className="am-grid-sale-copy">
          <div className="am-field">
            <AmFieldHead htmlFor={`${formId}-sale-badge`} label="배지 문구" help="예: 타임세일, HAPPY HOUR" length={timeSaleBadgeText.length} max={TIME_SALE_BADGE_TEXT_MAX_LENGTH} />
            <input id={`${formId}-sale-badge`} className="am-input" form={formId} name="item_time_sale_badge_text" value={timeSaleBadgeText} maxLength={TIME_SALE_BADGE_TEXT_MAX_LENGTH} onChange={event => { setTimeSaleBadgeText(event.target.value); updateDraftItem({ timeSale: { badgeText: event.target.value } }); }} />
          </div>
          {(timeSaleDisplayMode === "message" || timeSaleDisplayMode === "message_and_countdown") && <ValidatedTextInput form={formId} name="item_time_sale_display_text" label="표시 문구" defaultValue={timeSaleDisplayText} maxLength={TIME_SALE_DISPLAY_TEXT_MAX_LENGTH} placeholder="예: 오늘만 특별 할인가" onValueChange={value => { setTimeSaleDisplayText(value); updateDraftItem({ timeSale: { displayText: value } }); }} />}
        </div>
        <div className="am-badge-colors">
          <HexColorField label="배경색" accessibleLabel="타임세일 배지 배경색" form={formId} name="item_time_sale_badge_background_color" value={timeSaleBadgeBackgroundColor} onChange={next => { setTimeSaleBadgeBackgroundColor(next); updateDraftItem({ timeSale: { badgeBackgroundColor: next } }); }} />
          <HexColorField label="글자색" accessibleLabel="타임세일 배지 글자색" value={timeSaleBadgeTextColor ?? getReadableTextColorForTimeSaleBadge(timeSaleBadgeBackgroundColor)} onChange={next => { setTimeSaleBadgeTextColor(next); updateDraftItem({ timeSale: { badgeTextColor: next } }); }} />
          <span className="am-badge-preview" style={{ backgroundColor: timeSaleBadgeBackgroundColor, color: timeSaleBadgeTextColor ?? getReadableTextColorForTimeSaleBadge(timeSaleBadgeBackgroundColor) }}>{timeSaleBadgeText || DEFAULT_TIME_SALE_BADGE_TEXT}</span>
        </div>
        {timeSaleInvalidReason && <p role="alert" className="am-error">{timeSaleInvalidReason}</p>}
      </>}
    </AmCard>
  );

  return (
    <div className={basicEditor ? "am-item-form" : "mt-4 grid gap-4 rounded-none border border-zinc-100 bg-zinc-50 p-4"} data-basic-item-form={basicEditor ? "" : undefined}>
      {basicEditor && <AmEditHead
        kicker={<>{categories.find(category => category.id === categoryId)?.name ?? (allowDirectItem ? "단독 메뉴" : labels.categoryLabel)} › {item ? labels.itemLabel : `새 ${labels.itemLabel}`}</>}
        title={nameValue.trim() || `새 ${labels.itemLabel}`}
        onBack={onCancel}
        backRef={editBackRef}
        actions={item ? <>
          {onDraftCopy && <button type="button" className="am-btn am-btn-sm" aria-label={`${labels.itemLabel} 복사`} disabled={finalSavePending || itemDraftSaveDisabled} onClick={handleDraftCopy}>복사</button>}
          {deleteAction}
        </> : undefined}
      />}
      <form
        id={formId}
        action={draftOnly ? undefined : item ? updateMenuItemAction : createMenuItemAction}
        onSubmit={draftOnly ? (event) => event.preventDefault() : handleItemSubmit}
        className="hidden"
      />
      <HiddenMenuId menuId={menuId} form={formId} />
      {item && <input type="hidden" name="itemId" value={item.id} form={formId} />}
      <input type="hidden" name="item_price_mode" value={isOptionsMode ? "options" : "single"} form={formId} />
      {!canManageCategoryPriceColumns && effectiveDraftPriceOptions.map((option, index) => (
        <span key={option.id}>
          <input type="hidden" name={`new_price_option_${index}_label`} value={option.label} form={formId} />
          <input type="hidden" name={`new_price_option_${index}_price`} value={option.price} form={formId} />
          <input type="hidden" name={`new_price_option_${index}_price_label`} value={option.priceLabel} form={formId} />
          <input type="hidden" name={`new_price_option_${index}_sort_order`} value={option.sortOrder} form={formId} />
        </span>
      ))}

      {basicEditor && visibilitySection}
      {basicEditor ? basicIdentityCard : <section className="site-section site-editor-subpanel p-4">
        <h4 className={basicEditor ? "type-content-title" : "type-label text-zinc-950"}>{basicEditor ? "메뉴 아이템 기본 설정" : "기본 정보"}</h4>
        {!basicEditor && <p className="mt-1 break-keep text-support font-semibold leading-relaxed text-zinc-600">
          {labels.itemLabel}의 소속, 이름, 설명, 원산지 정보를 입력해요.
        </p>}
        <div className="mt-4 grid gap-4 md:grid-cols-2" data-editor-item-identity={basicEditor ? "" : undefined}>
          <div>
            <FieldLabel required={!allowDirectItem}>{labels.categoryLabel}</FieldLabel>
            <Select
              name="item_category_id"
              form={formId}
              value={categoryId}
              required={!allowDirectItem}
              onChange={(event) => {
                setCategoryId(event.target.value);
                updateDraftItem({ categoryId: event.target.value });
              }}
            >
              {allowDirectItem && <option value="">{labels.categoryLabel} 없이 단독 메뉴</option>}
              {!allowDirectItem && categories.length === 0 && <option value="">{josa(labels.categoryLabel, "을")} 선택하세요</option>}
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
            {(!basicEditor || categoryInvalid) && <p className={`mt-2 break-keep text-support font-medium leading-relaxed ${categoryInvalid ? "text-red-600" : "text-zinc-600"}`}>
              {categoryInvalid
                ? `${josa(labels.categoryLabel, "을")} 선택해 주세요.`
                : allowDirectItem && !categoryId
                  ? `이 ${josa(labels.itemLabel, "은")} 현재 메뉴 페이지에 단독으로 표시돼요.`
                  : `이 ${josa(labels.itemLabel, "이")} 표시될 ${josa(labels.categoryLabel, "을")} 선택하세요.`}
            </p>}
          </div>
          <div>
            <FieldLabel required>{labels.itemNameLabel}</FieldLabel>
            <input
              name="item_name"
              form={formId}
              value={nameValue}
              maxLength={MENU_FIELD_LIMITS.menuItems.name}
              placeholder={labels.itemNamePlaceholder}
              required
              onChange={(event) => {
                setName(event.target.value);
                onDraftCommitMessageClear?.();
                if (item) updateDraftItem({ name: event.target.value });
                if (!item) onDraftNameChange?.(event.target.value);
              }}
              className={`site-field mt-2 w-full rounded-lg border bg-white px-4 py-3 text-copy font-semibold text-zinc-900 outline-none transition ${
                nameInvalid ? "border-red-200 focus:border-red-500" : "border-zinc-200 focus:border-zinc-950"
              }`}
            />
            <div className="mt-2 flex items-center justify-between text-support font-medium">
              <span className={nameInvalid ? "text-red-600" : "text-zinc-600"}>
                {!nameValue.trim()
                  ? `${josa(labels.itemNameLabel, "을")} 입력해 주세요.`
                  : nameValue.length > MENU_FIELD_LIMITS.menuItems.name
                    ? `최대 ${MENU_FIELD_LIMITS.menuItems.name}자까지 입력 가능해요`
                    : ""}
              </span>
              <span className={nameValue.length > MENU_FIELD_LIMITS.menuItems.name ? "text-red-600" : "text-zinc-600"}>{nameValue.length} / {MENU_FIELD_LIMITS.menuItems.name}</span>
            </div>
          </div>
          <div className="md:col-span-2">
            <FieldLabel>{basicEditor ? "보조 언어명" : "보조 언어 표기"}</FieldLabel>
            <input
              name="item_set_name"
              form={formId}
              value={setNameValue}
              maxLength={MENU_FIELD_LIMITS.menuItems.setName}
              placeholder="예: BASIL CREAM LATTE"
              onChange={(event) => {
                setSetNameValue(event.target.value);
                updateDraftItem({ setName: event.target.value });
              }}
              className="site-field mt-2 w-full border-zinc-200 px-4 py-3 text-zinc-900 transition"
            />
            <div className="mt-2 flex items-start justify-between gap-3 type-footnote text-zinc-600">
              <span className="break-keep">
                한국어 메뉴명 아래에 작게 함께 표시돼요.{!basicEditor && " 언어 전환 화면에서는 원래 한글 메뉴명이 보조 줄로 표시돼요."}
              </span>
              <span className="shrink-0">{setNameValue.length} / {MENU_FIELD_LIMITS.menuItems.setName}</span>
            </div>
          </div>
          {capabilities.itemDescription ? (
            <div className="md:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <FieldLabel>{labels.itemDescriptionLabel}</FieldLabel>
                <button
                  type="button"
                  disabled={isGeneratingDescription || aiDescriptionUsageExceeded}
                  onClick={requestAiDescriptionGeneration}
                  className={basicEditor ? "am-btn am-btn-ai am-btn-sm" : "am-btn"}
                >
                  {isGeneratingDescription ? (
                    <>
                      <LoadingSpinner className="h-3 w-3" />
                      작성 중...
                    </>
                  ) : (
                    <>{basicEditor && <Sparkles size={16} aria-hidden="true" />}AI 설명 작성 · 1크레딧</>
                  )}
                </button>
              </div>
              <ValidatedTextArea
                form={formId}
                name="item_description"
                label=""
                value={descriptionValue}
                placeholder={labels.itemDescriptionPlaceholder}
                maxLength={MENU_FIELD_LIMITS.menuItems.description}
                helperText={basicEditor ? "보조 언어명 하단에 표시돼요." : labels.itemDescriptionHelperText}
                onValueChange={(value) => {
                  setDescriptionValue(value);
                  updateDraftItem({ description: value });
                }}
              />
              {!basicEditor && <>
              <div className="mt-3 max-w-sm">
                <AiUsageMeter label="AI 설명 작성" used={aiDescriptionUsage.used} limit={aiDescriptionUsage.limit} compact />
              </div>
              <p className="mt-2 break-keep type-footnote text-zinc-600">
                AI가 생성한 문구는 참고용 초안이에요. 공개 전 실제 메뉴 정보와 일치하는지 직접 확인해 주세요.
              </p>
              </>}
            </div>
          ) : (
            <input type="hidden" name="item_description" value="" form={formId} />
          )}
          {capabilities.originInfo && (
            <div className="md:col-span-2">
              <FieldLabel>원산지 정보</FieldLabel>
              <TextArea
                name="item_origin_info"
                form={formId}
                value={originInfoValue}
                placeholder="원산지나 주요 재료 정보를 입력하세요"
                maxLength={MENU_FIELD_LIMITS.menuItems.originInfo}
                helperText="필요한 경우 원산지나 주요 재료 정보를 입력하세요. 예: 원두 브라질/콜롬비아, 돼지고기 국내산"
                onChange={(event) => {
                  setOriginInfoValue(event.target.value);
                  updateDraftItem({ originInfo: event.target.value });
                }}
              />
              <p className="mt-2 break-keep type-footnote text-zinc-600">
                원산지 및 알레르기 정보는 실제 제공 상품 기준으로 직접 확인 후 입력해 주세요.
              </p>
            </div>
          )}
        </div>
        {basicEditor && itemBadgeFields}
      </section>}

      {!basicEditor && visibilitySection}

      {renderPriceCard(<>
        {basicEditor && (basicPriceInputModeField || basicPriceDisplayField) && <div className="am-price-modes">{basicPriceInputModeField}{basicPriceDisplayField}</div>}
        {!basicEditor && isSingleMode && !usesOptionColumnPrices && canManageCategoryPriceColumns && (
          <div className="site-section site-editor-subpanel mt-4 p-4">
            <h5 className="type-label text-zinc-950">가격 입력 방식</h5>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {[
                { value: "number" as const, label: "숫자 가격", description: "4500처럼 숫자로 입력하고 표시 형식으로 자동 변환해요." },
                { value: "text" as const, label: "직접 표시 문구", description: "4.5/5.5처럼 그대로 보여줄 문구를 입력해요." },
              ].map((option) => {
                const selected = singlePriceInputMode === option.value;
                return (
                  <div key={option.value} className={basicEditor ? "site-editor-choice-row" : undefined}>
                  <button
                    type="button"
                    onClick={() => {
                      setSinglePriceInputMode(option.value);
                      if (option.value === "number") {
                        setPriceLabelValue("");
                        updateDraftItem({ singlePriceInputMode: "number", priceLabel: "" });
                      } else {
                        setPriceValue("");
                        updateDraftItem({ singlePriceInputMode: "text", price: "" });
                      }
                    }}
                    className="site-choice site-choice-control"
                    aria-pressed={selected}
                  >
                    <span className="block text-copy font-medium">{option.label}</span>
                    {!basicEditor && <span className="mt-1 block break-keep text-support font-medium leading-relaxed text-zinc-600">{option.description}</span>}
                  </button>
                  {basicEditor && <HelpTooltip label={`${option.label} 도움말`}>{option.description}</HelpTooltip>}
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {!basicEditor && supportsPriceDisplayMode && priceDisplayMode && onPriceDisplayModeChange && !isDirectPriceTextMode && (
          <div className="site-section site-editor-subpanel mt-4 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h5 className="type-label text-zinc-950">가격 표시 형식</h5>
                <p className="mt-1 break-keep text-support font-medium leading-relaxed text-zinc-600">
                  이 메뉴판의 숫자 가격을 공개 메뉴판에 표시하는 기본 형식이에요.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 rounded-none bg-white p-1">
                {[
                  { value: "compact_decimal" as const, label: "간단 표기 · 4.5" },
                  { value: "krw" as const, label: "원화 표기 · 4,500원" },
                ].map((option) => {
                  const selected = priceDisplayMode === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => onPriceDisplayModeChange(option.value)}
                      className="site-filter"
                      aria-pressed={selected}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
        {!usesCategoryPriceOptionColumns && !canManageCategoryPriceColumns && (
          <>
            <div className="mt-4">
              <FieldLabel>
                <LabelWithHelp help="단일 가격은 기본 가격 또는 표시용 가격을 한 번만 보여 줘요. 옵션별 가격은 여러 가격 문구를 보여줄 때 사용해요.">
                  가격 표시 방식
                </LabelWithHelp>
              </FieldLabel>
            </div>
            <div className="mt-3 grid gap-2 md:grid-cols-2">
              {(capabilities.priceOptions ? (["single", "options"] as const) : (["single"] as const)).map((mode) => (
                <label
                  key={mode}
                  className={`flex cursor-pointer items-start gap-3 rounded-none border p-4 text-copy font-medium ${
                    currentPriceMode === mode ? "border-zinc-950 bg-zinc-50 text-zinc-950" : "border-zinc-200 bg-white text-zinc-600"
                  }`}
                >
                  <input
                    type="radio"
                    name="price_mode_selector"
                    value={mode}
                    checked={currentPriceMode === mode}
                    onChange={() => setPriceMode(mode)}
                    className="mt-1 accent-zinc-950"
                  />
                  <span>
                    {mode === "single" ? "단일 가격" : "옵션별 가격"}
                    <span className="mt-1 block text-support font-semibold leading-relaxed text-zinc-600">
                      {mode === "single"
                        ? `기본 가격 또는 ${josa(labels.priceLabelLabel, "을")} 한 번만 보여 줘요.`
                        : "HOT/ICE, 사이즈, 중량처럼 가격이 나뉘는 경우 사용해요."}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </>
        )}
        {!basicEditor && !isSingleMode && basicPriceDisplayField}
        {isSingleMode && !usesOptionColumnPrices && (
          <div className={basicEditor ? "am-price-row" : "mt-4"} data-basic-price-row={!basicEditor && basicPriceDisplayField ? "" : undefined}>
            {isDirectPriceTextMode ? (
              <ValidatedTextInput
                form={formId}
                name="item_price_label"
                label="표시 문구"
                defaultValue={priceLabelValue}
                placeholder="예: 4.5/5.5"
                requiredIndicator
                maxLength={MENU_FIELD_LIMITS.menuItems.priceLabel}
                helperText="입력한 문구가 공개 메뉴판 가격 자리에 그대로 표시돼요."
                errorText={singlePriceErrorText}
                onValueChange={(value) => {
                  setPriceLabelValue(value);
                  updateDraftItem({ priceLabel: value, singlePriceInputMode: "text" });
                }}
              />
            ) : (
              <ValidatedTextInput
                form={formId}
                name="item_price"
                label={`기본 ${labels.priceLabel}`}
                type="number"
                min={0}
                step={1}
                defaultValue={priceValue}
                placeholder={labels.pricePlaceholder}
                requiredIndicator
                helperText="숫자만 입력해 주세요. 예: 4500"
                errorText={singlePriceErrorText}
                onValueChange={(value) => {
                  const numericValue = value.replace(/[^0-9]/g, "");
                  setPriceValue(numericValue);
                  updateDraftItem({ price: numericValue, priceLabel: "", singlePriceInputMode: "number" });
                }}
              />
            )}
            {!basicEditor && basicPriceDisplayField}
            {isDirectPriceTextMode ? (
              <p className={basicEditor ? "am-warn" : "mt-2 break-keep text-support font-medium leading-relaxed text-amber-700"}>
                직접 표시 문구는 할인 계산에 사용할 수 없어 타임세일을 적용할 수 없어요.
              </p>
            ) : null}
          </div>
        )}
        {canManageCategoryPriceColumns && !hasCategoryPriceColumns && priceOptions.some((option) => option.visible) && (
          <p className="site-notice site-notice-warning mt-4 px-4 py-3 text-support font-medium leading-relaxed">
            기존 옵션별 가격 데이터가 있어요. 새 가격 구조에서는 카테고리 옵션 컬럼 사용을 권장해요.
          </p>
        )}
        {basicEditor && canManageCategoryPriceColumns && currentCategoryPriceColumns.length > 0 && (
          <div className="am-field" data-editor-item-price-columns="">
            <AmFieldHead label="옵션별 가격" help="이 카테고리는 옵션마다 가격을 넣어요. 하나 이상 넣어 주세요. 비워 둔 옵션은 ‘-’로 보이고 주문할 수 없어요." />
            {columnBaseOnlyNotice}
            <div className="am-cols-2">
              {effectiveDraftPriceColumnValues.map((value, index) => {
                const column = currentCategoryPriceColumns.find((entry) => entry.id === value.priceColumnId);
                const columnLabel = column?.label || `옵션 ${index + 1}`;
                return (
                  <div key={value.priceColumnId} className="am-field">
                    <div className="am-label-row"><span className="am-label"><label htmlFor={`${formId}-price-column-${index}`}>{columnLabel}</label></span></div>
                    <input id={`${formId}-price-column-${index}`} className="am-input" form={formId} name={`item_price_column_${index}_price`} type="number" min={0} step={1} value={value.price} placeholder="4500"
                      aria-invalid={priceColumnValueInvalid || undefined}
                      onChange={(event) => {
                        const price = event.target.value.replace(/[^0-9]/g, "");
                        updateDraftPriceColumnValue(value.priceColumnId, { price, visible: Boolean(price), sortOrder: index });
                      }} />
                  </div>
                );
              })}
            </div>
            {priceColumnValueInvalid ? <p className="am-error">옵션별 가격을 하나 이상 입력해 주세요.</p> : null}
            {columnFillButton}
          </div>
        )}
        {!basicEditor && canManageCategoryPriceColumns && currentCategoryPriceColumns.length > 0 && (
          <div className="mt-4 rounded-none bg-zinc-50 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h5 className="type-label text-zinc-950">옵션 컬럼 가격</h5>
                <p className="mt-1 break-keep text-support font-medium leading-relaxed text-zinc-600">
                  이 메뉴가 속한 카테고리의 공통 가격 옵션이에요. 숫자 가격을 입력하면 선택한 표시 형식으로 자동 표시돼요.
                </p>
                <p className="mt-1 break-keep text-support font-medium leading-relaxed text-zinc-600">
                  가격을 입력한 옵션만 공개 메뉴판에 표시돼요.
                </p>
              </div>
              <Badge>
                {currentCategoryPriceColumns.length}개 컬럼
              </Badge>
            </div>
            <div className="site-section site-editor-subpanel mt-4 overflow-hidden">
              <div className="hidden grid-cols-[minmax(4rem,0.65fr)_minmax(0,1fr)] gap-3 border-b border-zinc-100 bg-zinc-50 px-3 py-2 text-support font-medium text-zinc-600 sm:grid">
                <span>옵션</span>
                <span>가격</span>
              </div>
              {effectiveDraftPriceColumnValues.map((value, index) => {
                const column = currentCategoryPriceColumns.find((entry) => entry.id === value.priceColumnId);
                const columnLabel = column?.label || `옵션 ${index + 1}`;

                return (
                  <div key={value.priceColumnId} className="border-b border-zinc-100 px-3 py-3 last:border-b-0">
                    <div className="grid grid-cols-[minmax(3.5rem,0.6fr)_minmax(0,1fr)] items-center gap-3">
                      <div>
                        <span className="block text-support font-medium uppercase text-zinc-950">{columnLabel}</span>
                        <span className="mt-0.5 block text-support font-medium text-zinc-600 sm:hidden">옵션</span>
                      </div>
                      <input
                        form={formId}
                        name={`item_price_column_${index}_price`}
                        type="number"
                        min={0}
                        step={1}
                        value={value.price}
                        placeholder="4500"
                        aria-label={`${columnLabel} 가격`}
                        className="site-field h-10 w-full border-zinc-200 px-3 text-zinc-900 transition"
                        onChange={(event) => {
                          const price = event.target.value.replace(/[^0-9]/g, "");
                          updateDraftPriceColumnValue(value.priceColumnId, {
                            price,
                            visible: Boolean(price),
                            sortOrder: index,
                          });
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            {columnFillButton}
            {priceColumnValueInvalid ? (
              <p className="mt-3 break-keep text-support font-medium leading-relaxed text-red-600">
                옵션 컬럼 가격을 하나 이상 입력해 주세요.
              </p>
            ) : null}
          </div>
        )}
        {usesLegacyCategoryPriceOptionColumns && basicEditor ? (
          // Renewal: option prices only when the category has price columns; otherwise the single price above is all there is.
          normalizedCategoryPriceOptionLabels.length > 0 ? (
            <div className="am-field" data-editor-item-option-prices="">
              <div className="am-label-row"><span className="am-label"><span>옵션별 가격</span>
                <InfoTooltip label="옵션별 가격 안내">카테고리의 가격 옵션 컬럼마다 가격을 넣어요. 제공하지 않는 옵션은 비워 두세요. 표시용 가격을 넣으면 그 문구가 대신 보여요.</InfoTooltip></span></div>
              <ol className="am-option-list">
                {effectiveDraftPriceOptions.map((option, index) => (
                  <li key={`${option.label}-${index}`} className="am-option-row" data-variant="price">
                    <span className="am-option-label">{option.label}</span>
                    <span className="am-input-unit">
                      <input className="am-input" form={formId} name={`display_price_option_${index}_price`} inputMode="numeric" aria-label={`${option.label} 가격`} defaultValue={option.price} placeholder="6500"
                        onChange={(event) => updateDraftPriceOption(option.id, { label: option.label, price: event.target.value.replace(/[^0-9]/g, ""), sortOrder: index })} />
                      <span aria-hidden="true">원</span>
                    </span>
                    <input className="am-input" form={formId} name={`display_price_option_${index}_price_label`} aria-label={`${option.label} 표시용 가격`} defaultValue={option.priceLabel} placeholder="표시용 가격 (예: 문의)"
                      maxLength={MENU_FIELD_LIMITS.menuItemPriceOptions.priceLabel}
                      onChange={(event) => updateDraftPriceOption(option.id, { label: option.label, priceLabel: event.target.value, sortOrder: index })} />
                  </li>
                ))}
              </ol>
              {(draftPriceOptionLimitExceeded || optionsPriceInvalid) && <p className="am-error">{draftPriceOptionLimitExceeded ? priceOptionLimitMessage : "옵션 가격을 1개 이상 입력해 주세요."}</p>}
            </div>
          ) : null
        ) : usesLegacyCategoryPriceOptionColumns ? (
          <div className="mt-4 rounded-none bg-zinc-50 p-4">
            <p className="break-keep text-support font-medium leading-relaxed text-zinc-600">
              이 메뉴는 카테고리에 설정된 가격 옵션 열만 사용할 수 있어요. 옵션명을 바꾸려면 카테고리의 “가격 옵션 열”을 수정해 주세요.
            </p>
            {normalizedCategoryPriceOptionLabels.length === 0 ? (
              <p className="site-notice site-notice-warning mt-4 px-4 py-3 text-support font-medium leading-relaxed">
                먼저 카테고리에서 가격 옵션 열을 추가해 주세요. 예: HOT / ICE / LARGE
              </p>
            ) : (
              <div className="mt-4 grid gap-4">
                {effectiveDraftPriceOptions.map((option, index) => (
                  <div key={`${option.label}-${index}`} className="site-section site-editor-subpanel p-4">
                    <h5 className="type-label text-zinc-950">{option.label}</h5>
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      <ValidatedTextInput
                        form={formId}
                        name={`display_price_option_${index}_price`}
                        label={`${option.label} 가격`}
                        type="number"
                        min={0}
                        step={1}
                        defaultValue={option.price}
                        placeholder="6500"
                        helperText="제공하지 않는 옵션은 비워둘 수 있어요."
                        onValueChange={(value) => updateDraftPriceOption(option.id, { label: option.label, price: value.replace(/[^0-9]/g, ""), sortOrder: index })}
                      />
                      <ValidatedTextInput
                        form={formId}
                        name={`display_price_option_${index}_price_label`}
                        label={`${option.label} 표시용 가격`}
                        defaultValue={option.priceLabel}
                        placeholder="예: 6.5, 문의"
                        maxLength={MENU_FIELD_LIMITS.menuItemPriceOptions.priceLabel}
                        helperText="있으면 이 문구를 우선 표시해요."
                        onValueChange={(value) => updateDraftPriceOption(option.id, { label: option.label, priceLabel: value, sortOrder: index })}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
            {(draftPriceOptionLimitExceeded || optionsPriceInvalid) && (
              <p className="mt-3 break-keep text-support font-medium leading-relaxed text-red-600">
                {draftPriceOptionLimitExceeded ? priceOptionLimitMessage : "옵션 가격을 1개 이상 입력해 주세요."}
              </p>
            )}
          </div>
        ) : isOptionsMode ? (
          <div className="mt-4">
            <DraftPriceOptionsEditor
              options={draftPriceOptions}
              labels={labels}
              label={draftPriceOptionLabel}
              price={draftPriceOptionPrice}
              priceLabel={draftPriceOptionPriceLabel}
              error={draftPriceOptionError || (draftPriceOptionLimitExceeded ? priceOptionLimitMessage : optionsPriceInvalid ? "옵션별 가격을 1개 이상 추가해 주세요." : "")}
              maxOptions={maxPriceOptionsPerItem}
              limitMessage={priceOptionLimitMessage}
              onLabelChange={setDraftPriceOptionLabel}
              onPriceChange={setDraftPriceOptionPrice}
              onPriceLabelChange={setDraftPriceOptionPriceLabel}
              onAdd={addDraftPriceOption}
              onRemove={removeDraftPriceOption}
              onOptionChange={updateDraftPriceOption}
            />
          </div>
        ) : null}
        {canEditPriceNote && isSingleMode && (
          <div className={basicEditor ? "am-field-wrap" : "mt-4"}>
            <ValidatedTextInput
              form={formId}
              name="item_price_note"
              label={basicEditor ? "가격설명" : "가격 옆 문구"}
              defaultValue={priceNoteValue}
              placeholder={basicEditor ? "예: ICE ONLY" : "예: HOT/ICE, HOT/ICE 동일가, 시즌 한정"}
              maxLength={MENU_FIELD_LIMITS.menuItems.priceNote}
              helperText={basicEditor ? "메뉴명 옆 가격 영역에 표시돼요." : "가격 오른쪽에 짧게 표시할 문구를 입력하세요."}
              onValueChange={(value) => {
                setPriceNoteValue(value);
                updateDraftItem({ priceNote: value });
              }}
            />
          </div>
        )}
        {!basicEditor && priceVisibility}
      </>)}

      {basicEditor && itemImageSection && <AmCard title="이미지" audience="customer" data-editor-item-media="">
        {orderedWithCourse && <AmNotice>코스 안에서는 메뉴 사진이 손님에게 보이지 않아요. 일반 카테고리로 옮기면 보여요.</AmNotice>}
        {itemImageSection}
      </AmCard>}
      {basicEditor && itemBadgeFields && <AmCard title="배지" audience="customer" data-editor-item-badge-card="">
        {itemBadgeFields}
      </AmCard>}

      {supportsOrderCustomization && !orderedWithCourse && (
        <MenuProductOptionsField basicEditor={basicEditor} onEditingChange={setProductOptionEditing} value={orderCustomization} error={orderCustomizationError}
          priceColumns={pricedColumnsForProductOptions}
          canScopeToPrices={hasCategoryPriceColumns && (pricedColumnsForProductOptions.length > 0 || Boolean(orderCustomization.priceColumnIds))}
          onChange={value => {
            setOrderCustomization(value);
            updateDraftItem({ orderCustomization: value });
          }} />
      )}

      {basicEditor ? basicTimeSaleFields : canManageTimeSales && (
        <section className="site-section site-editor-subpanel p-4">
          <h4 className="type-label text-zinc-950">
            타임세일
            {effectiveTimeSaleEnabled ? <Badge>사용 중</Badge> : null}
          </h4>
          {isDirectPriceTextMode ? (
            <div className="site-notice site-notice-warning mt-4 space-y-3 px-4 py-3">
              <p className="break-keep text-support font-medium leading-relaxed text-amber-700">
                직접 표시 문구는 할인 계산에 사용할 수 없어 타임세일을 적용할 수 없어요.
              </p>
              <p className="break-keep text-support font-medium leading-relaxed text-zinc-600">
                숫자 가격을 선택하면 타임세일을 사용할 수 있어요.
              </p>
              {timeSaleEnabled ? (
                <p className="break-keep text-support font-medium leading-relaxed text-amber-800">
                  현재 이 메뉴에 타임세일이 설정되어 있어요. 직접 표시 문구로 저장하면 이 메뉴의 타임세일은 해제돼요.
                </p>
              ) : null}
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="site-section site-editor-subpanel p-4">
              <Checkbox
                form={formId}
                name="item_time_sale_enabled"
                compact={basicEditor}
                label={basicEditor ? "타임세일 사용" : "이 메뉴에 타임세일 적용"}
                description={`여러 메뉴에 적용할 수 있으며, 한 메뉴판에 최대 ${MAX_TIME_SALES_PER_MENU_SITE}개까지 등록할 수 있어요. 하단 저장 후 반영돼요.`}
                defaultChecked={effectiveTimeSaleEnabled}
                canTurnOn={timeSaleEligible || effectiveTimeSaleEnabled}
                blockedMessage={timeSaleBlockedMessage}
                onCheckedChange={(checked) => {
                  const nextEnabled = checked && (timeSaleEligible || effectiveTimeSaleEnabled);
                  setTimeSaleEnabled(nextEnabled);
                  updateDraftItem({
                    timeSale: {
                      enabled: nextEnabled,
                      name: timeSaleName,
                      salePrice: timeSalePrice,
                      targets: hasVisiblePriceColumnValue ? activePriceColumnTimeSaleTargets : timeSaleTargets,
                      startsAt: timeSaleStartsAt,
                      endsAt: timeSaleEndsAt,
                      timeDisplayMode: timeSaleDisplayMode,
                      badgeText: timeSaleBadgeText,
                      badgeBackgroundColor: timeSaleBadgeBackgroundColor,
                      active: timeSaleActive,
                    },
                  });
                }}
              />
              {timeSaleBlockedMessage && !effectiveTimeSaleEnabled ? (
                <p className="mt-3 break-keep text-support font-medium leading-relaxed text-amber-700">{timeSaleBlockedMessage}</p>
              ) : null}
              </div>
              {effectiveTimeSaleEnabled ? (
                <>
                  <div className="grid gap-4 md:grid-cols-2">
                  <ValidatedTextInput
                    form={formId}
                    name="item_time_sale_name"
                    label="타임세일 이름"
                    defaultValue={timeSaleName}
                    placeholder="타임세일"
                    maxLength={40}
                    helperText="관리용 이름이에요."
                    onValueChange={(value) => {
                      setTimeSaleName(value);
                      updateDraftItem({
                        timeSale: {
                          enabled: timeSaleEnabled,
                          name: value,
                          salePrice: timeSalePrice,
                          targets: hasVisiblePriceColumnValue ? activePriceColumnTimeSaleTargets : timeSaleTargets,
                          startsAt: timeSaleStartsAt,
                          endsAt: timeSaleEndsAt,
                          timeDisplayMode: timeSaleDisplayMode,
                          badgeText: timeSaleBadgeText,
                          badgeBackgroundColor: timeSaleBadgeBackgroundColor,
                          active: timeSaleActive,
                        },
                      });
                    }}
                  />
                  {!hasVisiblePriceColumnValue && (
                    <ValidatedTextInput
                      form={formId}
                      name="item_time_sale_price"
                      label="할인가 표시"
                      inputMode="decimal"
                      defaultValue={timeSalePrice}
                      placeholder="4.5"
                      helperText="입력한 숫자 가격은 선택한 가격 표시 형식에 따라 공개 메뉴판에 표시돼요."
                      onValueChange={(value) => {
                        setTimeSalePrice(value);
                        updateDraftItem({
                          timeSale: {
                            enabled: timeSaleEnabled,
                            name: timeSaleName,
                            salePrice: value,
                            targets: hasVisiblePriceColumnValue ? activePriceColumnTimeSaleTargets : timeSaleTargets,
                            startsAt: timeSaleStartsAt,
                            endsAt: timeSaleEndsAt,
                            timeDisplayMode: timeSaleDisplayMode,
                            badgeText: timeSaleBadgeText,
                            badgeBackgroundColor: timeSaleBadgeBackgroundColor,
                            active: timeSaleActive,
                          },
                        });
                      }}
                    />
                  )}
                </div>
                {hasVisiblePriceColumnValue ? (
                  <div className="site-section site-editor-subpanel p-3">
                    <div className="grid grid-cols-[minmax(52px,0.7fr)_minmax(64px,0.8fr)_minmax(92px,1fr)] items-center gap-2 border-b border-zinc-200 pb-2 text-support font-medium text-zinc-600">
                      <span>옵션</span>
                      <span>기존 가격</span>
                      <span>할인가</span>
                    </div>
                    <div className="divide-y divide-zinc-100">
                      {visiblePriceColumnTimeSaleRows.map((row) => (
                        <div key={row.priceColumnId} className="grid grid-cols-[minmax(52px,0.7fr)_minmax(64px,0.8fr)_minmax(92px,1fr)] items-center gap-2 py-2">
                          <span className="min-w-0 truncate text-support font-medium text-zinc-800">{row.label}</span>
                          <span className="text-support font-medium text-zinc-600">{row.originalPrice}</span>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={row.salePrice}
                            placeholder="3.9"
                            onChange={(event) => {
                              const nextValue = event.target.value;
                              const nextTargets = [
                                ...timeSaleTargets.filter((target) => target.priceColumnId !== row.priceColumnId),
                                { priceColumnId: row.priceColumnId, salePrice: nextValue, salePriceLabel: null, visible: Boolean(nextValue.trim()) },
                              ];
                              setTimeSaleTargets(nextTargets);
                              updateDraftItem({
                                timeSale: {
                                  enabled: timeSaleEnabled,
                                  name: timeSaleName,
                                  salePrice: timeSalePrice,
                                  targets: nextTargets.filter((target) => normalizeDraftText(target.salePrice)),
                                  startsAt: timeSaleStartsAt,
                                  endsAt: timeSaleEndsAt,
                                  timeDisplayMode: timeSaleDisplayMode,
                                  badgeText: timeSaleBadgeText,
                                  badgeBackgroundColor: timeSaleBadgeBackgroundColor,
                                  active: timeSaleActive,
                                },
                              });
                            }}
                            className="site-field min-h-10 w-full border-zinc-200 px-3 text-zinc-950 transition"
                          />
                        </div>
                      ))}
                    </div>
                    <p className="mt-2 break-keep type-footnote text-zinc-600">
                      가격이 입력된 옵션만 타임세일을 적용할 수 있어요. 빈 할인가 항목은 타임세일에서 제외돼요.
                    </p>
                  </div>
                ) : null}
                <input type="hidden" form={formId} name="item_time_sale_schedule_type" value={timeSaleScheduleType} />
                <div className="site-section site-editor-subpanel p-4">
                  <FieldLabel>할인 일정</FieldLabel>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {[
                      { value: "once" as const, label: "한 번만 적용", description: "정해진 시작/종료 일시에 한 번만 할인가를 적용해요." },
                      { value: "daily_window" as const, label: "매일 정해진 시간에 적용", description: "행사 기간 동안 매일 같은 시간대에 할인가를 적용해요." },
                    ].map((option) => {
                      const selected = timeSaleScheduleType === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => {
                            setTimeSaleScheduleType(option.value);
                            updateDraftItem({ timeSale: { scheduleType: option.value } as Partial<ItemTimeSaleDraft> });
                          }}
                          className="site-choice site-choice-control"
                          aria-pressed={selected}
                        >
                          <span className="block text-copy font-medium">{option.label}</span>
                          <span className="mt-1 block break-keep text-support font-medium leading-relaxed text-zinc-600">{option.description}</span>
                        </button>
                      );
                    })}
                  </div>
                  {timeSaleScheduleType === "daily_window" ? (
                    <p className="mt-3 break-keep text-support font-medium leading-relaxed text-zinc-600">
                      설정한 행사 기간 동안 매일 같은 시간에 할인가가 적용돼요. 예: 7월 15일부터 8월 14일까지 매일 오전 8시~10시
                    </p>
                  ) : null}
                </div>
                <div className="grid gap-4 md:grid-cols-2" data-basic-sale-schedule={basicEditor ? "" : undefined}>
                  <ValidatedTextInput
                    form={formId}
                    name="item_time_sale_starts_at"
                    label={timeSaleScheduleType === "daily_window" ? "행사 시작일시" : "시작 일시"}
                    type="datetime-local"
                    defaultValue={timeSaleStartsAt}
                    placeholder="2026-07-07T10:00"
                    onValueChange={(value) => {
                      setTimeSaleStartsAt(value);
                      updateDraftItem({
                        timeSale: {
                          enabled: timeSaleEnabled,
                          name: timeSaleName,
                          salePrice: timeSalePrice,
                          targets: hasVisiblePriceColumnValue ? activePriceColumnTimeSaleTargets : timeSaleTargets,
                          startsAt: value,
                          endsAt: timeSaleEndsAt,
                          timeDisplayMode: timeSaleDisplayMode,
                          badgeText: timeSaleBadgeText,
                          badgeBackgroundColor: timeSaleBadgeBackgroundColor,
                          active: timeSaleActive,
                        },
                      });
                    }}
                  />
                  <ValidatedTextInput
                    form={formId}
                    name="item_time_sale_ends_at"
                    label={timeSaleScheduleType === "daily_window" ? "행사 종료일시" : "종료 일시"}
                    type="datetime-local"
                    defaultValue={timeSaleEndsAt}
                    placeholder="2026-07-07T17:00"
                    onValueChange={(value) => {
                      setTimeSaleEndsAt(value);
                      updateDraftItem({
                        timeSale: {
                          enabled: timeSaleEnabled,
                          name: timeSaleName,
                          salePrice: timeSalePrice,
                          targets: hasVisiblePriceColumnValue ? activePriceColumnTimeSaleTargets : timeSaleTargets,
                          startsAt: timeSaleStartsAt,
                          endsAt: value,
                          timeDisplayMode: timeSaleDisplayMode,
                          badgeText: timeSaleBadgeText,
                          badgeBackgroundColor: timeSaleBadgeBackgroundColor,
                          active: timeSaleActive,
                        },
                      });
                    }}
                  />
                  {basicEditor && timeSaleDisplayField}
                </div>
                {timeSaleScheduleType === "daily_window" ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    <ValidatedTextInput
                      form={formId}
                      name="item_time_sale_daily_start_time"
                      label="매일 시작 시간"
                      type="time"
                      defaultValue={timeSaleDailyStartTime}
                      placeholder="08:00"
                      onValueChange={(value) => {
                        setTimeSaleDailyStartTime(value);
                        updateDraftItem({ timeSale: { dailyStartTime: value } as Partial<ItemTimeSaleDraft> });
                      }}
                    />
                    <ValidatedTextInput
                      form={formId}
                      name="item_time_sale_daily_end_time"
                      label="매일 종료 시간"
                      type="time"
                      defaultValue={timeSaleDailyEndTime}
                      placeholder="10:00"
                      onValueChange={(value) => {
                        setTimeSaleDailyEndTime(value);
                        updateDraftItem({ timeSale: { dailyEndTime: value } as Partial<ItemTimeSaleDraft> });
                      }}
                    />
                  </div>
                ) : null}
                <div className="grid gap-4 md:grid-cols-2">
                  {!basicEditor && timeSaleDisplayField}
                  {timeSaleDisplayTextRequired ? (
                    <ValidatedTextInput
                      form={formId}
                      name="item_time_sale_display_text"
                      label="타임세일 표시 문구"
                      defaultValue={timeSaleDisplayText}
                      placeholder="예: 매일 오전 8시부터 10시까지"
                      maxLength={TIME_SALE_DISPLAY_TEXT_MAX_LENGTH}
                      helperText="타임세일이 적용되는 동안 시계 아이콘과 함께 표시돼요."
                      onValueChange={(value) => {
                        const nextValue = value.replace(/[\r\n]+/g, " ");
                        setTimeSaleDisplayText(nextValue);
                        updateDraftItem({ timeSale: { displayText: nextValue } as Partial<ItemTimeSaleDraft> });
                      }}
                    />
                  ) : null}
                </div>
                {timeSaleDisplayTextRequired ? (
                  <p className="break-keep rounded-none bg-zinc-50 px-4 py-3 text-support font-medium leading-relaxed text-zinc-600">
                    공개 표시 예: [시계] {normalizedTimeSaleDisplayText || "매일 오전 8시부터 10시까지"}
                  </p>
                ) : null}
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="site-section site-editor-subpanel p-4">
                    <Checkbox
                      form={formId}
                      name="item_time_sale_active"
                      label="타임세일 활성화"
                      description="끄면 설정값은 저장하되 공개 메뉴판에서는 비활성 상태로 둘 수 있어요."
                      defaultChecked={timeSaleActive}
                      onCheckedChange={(checked) => {
                        setTimeSaleActive(checked);
                        updateDraftItem({
                          timeSale: {
                            enabled: timeSaleEnabled,
                            name: timeSaleName,
                            salePrice: timeSalePrice,
                            targets: hasVisiblePriceColumnValue ? activePriceColumnTimeSaleTargets : timeSaleTargets,
                            startsAt: timeSaleStartsAt,
                            endsAt: timeSaleEndsAt,
                            timeDisplayMode: timeSaleDisplayMode,
                            badgeText: timeSaleBadgeText,
                            badgeBackgroundColor: timeSaleBadgeBackgroundColor,
                            active: checked,
                          },
                        });
                      }}
                    />
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <ValidatedTextInput
                    form={formId}
                    name="item_time_sale_badge_text"
                    label="타임세일 배지 문구"
                    defaultValue={timeSaleBadgeText}
                    placeholder="타임세일"
                    maxLength={TIME_SALE_BADGE_TEXT_MAX_LENGTH}
                    helperText="메뉴명 옆에 표시할 짧은 문구예요. 예: 타임세일, HAPPY HOUR"
                    onValueChange={(value) => {
                      setTimeSaleBadgeText(value);
                      updateDraftItem({
                        timeSale: {
                          enabled: timeSaleEnabled,
                          name: timeSaleName,
                          salePrice: timeSalePrice,
                          targets: hasVisiblePriceColumnValue ? activePriceColumnTimeSaleTargets : timeSaleTargets,
                          startsAt: timeSaleStartsAt,
                          endsAt: timeSaleEndsAt,
                          timeDisplayMode: timeSaleDisplayMode,
                          badgeText: value,
                          badgeBackgroundColor: timeSaleBadgeBackgroundColor,
                          active: timeSaleActive,
                        },
                      });
                    }}
                  />
                  <div>
                    <FieldLabel>타임세일 배지 배경색</FieldLabel>
                    <div className="mt-2 flex items-center gap-3">
                      <input
                        form={formId}
                        name="item_time_sale_badge_background_color"
                        type="color"
                        value={timeSaleBadgeBackgroundColor}
                        onChange={(event) => {
                          const nextColor = normalizeTimeSaleBadgeBackgroundColor(event.target.value);
                          setTimeSaleBadgeBackgroundColor(nextColor);
                          updateDraftItem({
                            timeSale: {
                              enabled: timeSaleEnabled,
                              name: timeSaleName,
                              salePrice: timeSalePrice,
                              targets: hasVisiblePriceColumnValue ? activePriceColumnTimeSaleTargets : timeSaleTargets,
                              startsAt: timeSaleStartsAt,
                              endsAt: timeSaleEndsAt,
                              timeDisplayMode: timeSaleDisplayMode,
                              badgeText: timeSaleBadgeText,
                              badgeBackgroundColor: nextColor,
                              active: timeSaleActive,
                            },
                          });
                        }}
                        className="h-11 w-16 rounded-none border border-zinc-200 bg-white p-1"
                        aria-label="타임세일 배지 배경색"
                      />
                      <span
                        className="inline-flex rounded-full border px-2.5 py-1 text-support font-medium leading-none"
                        style={{
                          backgroundColor: timeSaleBadgeBackgroundColor,
                          borderColor: timeSaleBadgeBackgroundColor,
                          color: getReadableTextColorForTimeSaleBadge(timeSaleBadgeBackgroundColor),
                        }}
                      >
                        {timeSaleBadgeText || DEFAULT_TIME_SALE_BADGE_TEXT}
                      </span>
                    </div>
                    <p className="mt-2 break-keep type-footnote text-zinc-600">
                      원하는 색을 직접 고를 수 있어요. 텍스트색은 배경 명도에 맞춰 자동으로 조정돼요.
                    </p>
                  </div>
                </div>
                </>
              ) : (
                <p className="break-keep text-support font-medium leading-relaxed text-zinc-600">
                  타임세일을 켜면 할인가와 마감 표시 방식을 저장할 수 있어요.
                </p>
              )}
            </div>
          )}
        </section>
      )}

      {canEditPortionLabel && (
        <section className="site-section site-editor-subpanel p-4">
          <h4 className="type-label text-zinc-950">제공량</h4>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <ValidatedTextInput
              form={formId}
              name="item_portion_label"
              label="제공량 표시 문구"
              defaultValue={portionLabelValue}
              placeholder="예: 150g, 1인분, 2pcs, 355ml, Small"
              maxLength={MENU_FIELD_LIMITS.menuItems.portionLabel}
              helperText="용량, 중량, 구성 정보를 짧게 입력하세요."
              onValueChange={(value) => {
                setPortionLabelValue(value);
                updateDraftItem({ portionLabel: value });
              }}
            />
            <div className="site-section site-editor-subpanel p-4">
              <Checkbox
                form={formId}
                name="item_portion_visible"
                label="공개 메뉴판에 제공량 표시"
                defaultChecked={Boolean(portionVisibleValue && hasPortionData)}
                canTurnOn={hasPortionData}
                blockedMessage="제공량 표시 문구를 먼저 입력해 주세요."
                onCheckedChange={(checked) => {
                  setPortionVisibleValue(checked);
                  updateDraftItem({ portionVisible: checked });
                }}
              />
            </div>
          </div>
        </section>
      )}

      {capabilities.itemTraits && (
        <section className="site-section site-editor-subpanel p-4">
          <h4 className="type-label text-zinc-950">맛/특징 지표</h4>
          <div className="site-section site-editor-subpanel mt-4 p-4">
            <Checkbox
              form={formId}
              name="item_traits_visible"
              label="공개 메뉴판에 맛/특징 지표 표시"
              defaultChecked={Boolean(traitsVisibleValue && hasTraitData)}
              canTurnOn={hasTraitData}
              blockedMessage="맛/특징 지표를 1개 이상 입력해 주세요."
              onCheckedChange={(checked) => {
                setTraitsVisibleValue(checked);
                updateDraftItem({ traitsVisible: checked });
              }}
            />
          </div>
          <MenuItemTraitSlots formId={formId} traits={traits} draftTraits={draftItem?.traitDrafts} onTraitLabelChange={handleTraitLabelChange} />
        </section>
      )}

      {!basicEditor && itemImageSection}

      <MenuEditorFormActions dock={basicEditor} pending={finalSavePending} dirty={itemFormDirty || hasPendingItemChanges} formId={formId}>
        {draftOnly ? (
          <>
            <SubmitButton
              type="button"
              tone="final" data-editor-save-action
              disabled={finalSavePending || (basicEditor ? itemDraftSaveDisabled : itemApplyDisabled)}
              onClick={() => {
                setAttemptedItemSubmit(true);
                if (basicEditor ? itemDraftSaveDisabled : itemApplyDisabled) return;
                applyCurrentItemDraft();
                if (basicEditor) onFinalSave?.();
              }}
            >
              {basicEditor ? finalSavePending ? "저장 중..." : "저장" : itemDraftActionLabel}
            </SubmitButton>
            {!basicEditor && onCancel && (
              <button type="button" onClick={onCancel} className="am-btn">
                {cancelLabel}
              </button>
            )}
            {!basicEditor && item && onDraftCopy && (
              <SubmitButton type="button" tone="light" disabled={finalSavePending || itemDraftSaveDisabled} onClick={handleDraftCopy}>
                {labels.itemLabel} 복사
              </SubmitButton>
            )}
            {!basicEditor && deleteAction}

          </>
        ) : (
          <SubmitButton
            form={formId}
            tone="final"
            disabled={nameInvalid || categoryInvalid || (Boolean(item) && !itemFormDirty)}
            onClick={() => {
              setAttemptedItemSubmit(true);
            }}
          >
            수정 내용 반영
          </SubmitButton>
        )}
      <MenuEditorSaveFeedback error={finalSaveError} formId={formId} issues={itemSaveDisabledReason ? [{
        message: itemSaveDisabledReason,
        fieldName: nameInvalid ? "item_name" : categoryInvalid ? "item_category_id" : singlePriceInvalid ? isDirectPriceTextMode ? "item_price_label" : "item_price" : undefined,
      }] : []} />
      </MenuEditorFormActions>

      {draftOnly && !basicEditor && cancelHelperText && <p className="break-keep text-right text-support font-medium leading-relaxed text-zinc-600">{cancelHelperText}</p>}
      {descriptionOverwritePending ? (
        <AmLayer title="기존 설명을 AI 설명으로 바꿀까요?" onClose={() => setDescriptionOverwritePending(false)} busy={isGeneratingDescription} footer={<>
          <button type="button" onClick={() => setDescriptionOverwritePending(false)} className="am-btn">취소</button>
          <button type="button" onClick={() => void runAiDescriptionGeneration()} className="am-btn am-btn-primary" disabled={isGeneratingDescription}>
            {isGeneratingDescription ? <><LoadingSpinner className="h-4 w-4" />작성 중...</> : "AI 설명으로 바꾸기 · 1크레딧"}
          </button>
        </>}>
          <p className="am-dialog-text">{basicEditor ? "지금 설명이 AI가 쓴 설명으로 바뀌어요. 저장해야 손님 메뉴판에 반영돼요." : "현재 입력된 설명이 AI가 작성한 설명으로 바뀌어요. 수정 내용 반영 전까지는 저장 대상에 포함되지 않아요."}</p>
        </AmLayer>
      ) : null}
    </div>
  );
}

function sortCategories(categories: MenuCategory[]) {
  return [...categories].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name, "ko"));
}

function sortItems(items: MenuItem[]) {
  return [...items].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name, "ko"));
}

function traitSummary(traits: MenuItemTrait[]) {
  return traits
    .filter((trait) => trait.visible)
    .slice(0, MENU_LIMITS.maxTraitsPerItem)
    .map((trait) => `${trait.label} ${trait.value}/${trait.max_value}`)
    .join(" · ");
}

function formatPriceOption(option: Pick<MenuItemPriceOption, "price" | "price_label">) {
  if (option.price_label) return option.price_label;
  if (typeof option.price === "number") return new Intl.NumberFormat("ko-KR").format(option.price) + "원";
  return "";
}

function getPriceOptionLimitMessage(labels: TemplateEditorLabels, maxOptions: number) {
  if (maxOptions === 3) {
    return "이 템플릿에서는 옵션별 가격을 최대 3개까지 표시할 수 있어요.";
  }

  return `가격 옵션은 ${labels.itemLabel}당 최대 ${maxOptions}개까지 등록할 수 있어요.`;
}

function priceOptionSummary(options: MenuItemPriceOption[], maxOptions: number = MENU_LIMITS.maxPriceOptionsPerItem) {
  return options
    .filter((option) => option.visible)
    .slice(0, maxOptions)
    .map((option) => `${option.label} ${formatPriceOption(option)}`.trim())
    .join(" · ");
}

function formatDraftPriceOption(option: DraftPriceOption) {
  if (option.priceLabel.trim()) return option.priceLabel.trim();
  const numericPrice = Number(option.price);
  if (Number.isFinite(numericPrice) && option.price.trim()) {
    return new Intl.NumberFormat("ko-KR").format(numericPrice) + "원";
  }
  return option.price.trim();
}

function DraftPriceOptionsEditor({
  options,
  labels,
  label,
  price,
  priceLabel,
  error,
  maxOptions,
  limitMessage,
  onLabelChange,
  onPriceChange,
  onPriceLabelChange,
  onAdd,
  onRemove,
  onOptionChange,
}: {
  options: DraftPriceOption[];
  labels: TemplateEditorLabels;
  label: string;
  price: string;
  priceLabel: string;
  error?: string;
  maxOptions: number;
  limitMessage: string;
  onLabelChange: (value: string) => void;
  onPriceChange: (value: string) => void;
  onPriceLabelChange: (value: string) => void;
  onAdd: () => void;
  onRemove: (optionId: string) => void;
  onOptionChange: (optionId: string, patch: Partial<DraftPriceOption>) => void;
}) {
  const reachedPriceOptionLimit = options.length >= maxOptions;
  const [editingOptionId, setEditingOptionId] = useState<string | null>(null);
  const [editingOptionDraft, setEditingOptionDraft] = useState({
    label: "",
    price: "",
    priceLabel: "",
  });
  const [editingOptionError, setEditingOptionError] = useState("");

  function startEditingOption(option: DraftPriceOption) {
    setEditingOptionId(option.id);
    setEditingOptionDraft({
      label: option.label,
      price: option.price,
      priceLabel: option.priceLabel,
    });
    setEditingOptionError("");
  }

  function cancelEditingOption() {
    setEditingOptionId(null);
    setEditingOptionDraft({ label: "", price: "", priceLabel: "" });
    setEditingOptionError("");
  }

  function completeEditingOption(optionId: string) {
    const nextLabel = editingOptionDraft.label.trim();
    const nextPrice = editingOptionDraft.price.trim();
    const nextPriceLabel = editingOptionDraft.priceLabel.trim();

    if (!nextLabel) {
      setEditingOptionError("옵션명을 입력해 주세요.");
      return;
    }

    if (!nextPrice && !nextPriceLabel) {
      setEditingOptionError("옵션 가격 또는 표시용 가격을 입력해 주세요.");
      return;
    }

    onOptionChange(optionId, {
      label: nextLabel,
      price: nextPrice,
      priceLabel: nextPriceLabel,
    });
    cancelEditingOption();
  }

  return (
    <div className="mt-4 rounded-none bg-zinc-50 p-4">
      <p className={`break-keep text-support font-medium leading-relaxed ${error ? "text-red-600" : "text-zinc-600"}`}>
        {error || limitMessage}
      </p>

      <div className="site-section site-editor-subpanel mt-4 p-4">
        <h5 className="type-label text-zinc-950">새 가격 옵션 추가</h5>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_120px_160px_auto] lg:items-end">
          <div>
            <FieldLabel required>옵션명</FieldLabel>
            <TextInput value={label} onChange={(event) => onLabelChange(event.target.value)} placeholder="HOT" maxLength={MENU_FIELD_LIMITS.menuItemPriceOptions.label} helperText="예: HOT, ICE, 150g" />
          </div>
          <div>
            <FieldLabel required>가격</FieldLabel>
            <TextInput value={price} onChange={(event) => onPriceChange(event.target.value.replace(/[^0-9]/g, ""))} type="number" min={0} step={1} placeholder="4000" helperText="표시용 가격만 쓸 경우 비워둘 수 있어요." />
          </div>
          <div>
            <FieldLabel>{labels.priceLabelLabel}</FieldLabel>
            <TextInput value={priceLabel} onChange={(event) => onPriceLabelChange(event.target.value)} placeholder={labels.priceLabelPlaceholder} maxLength={MENU_FIELD_LIMITS.menuItemPriceOptions.priceLabel} helperText="있으면 이 문구를 우선 표시해요." />
          </div>
          <div className="flex flex-col gap-2">
            <SubmitButton type="button" tone="light" disabled={reachedPriceOptionLimit} onClick={onAdd}>
              추가
            </SubmitButton>
          </div>
        </div>
      </div>

      <div className="mt-5">
        <h5 className="type-label text-zinc-950">옵션 목록</h5>
        <p className="mt-1 break-keep text-support font-medium text-zinc-600">추가된 옵션은 기본 보기 상태로 표시돼요. 값을 바꾸려면 해당 옵션의 수정 버튼을 눌러주세요.</p>
        <div className="mt-3 space-y-3">
          {options.map((option) => {
            const isEditing = editingOptionId === option.id;
            const displayPrice = formatDraftPriceOption(option);

            if (isEditing) {
              return (
                <div key={option.id} className="site-section site-editor-subpanel p-4">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_120px_160px_auto] lg:items-end">
                    <div>
                      <FieldLabel required>옵션명</FieldLabel>
                      <TextInput
                        value={editingOptionDraft.label}
                        onChange={(event) => setEditingOptionDraft((currentDraft) => ({ ...currentDraft, label: event.target.value }))}
                        placeholder="HOT"
                        maxLength={MENU_FIELD_LIMITS.menuItemPriceOptions.label}
                      />
                    </div>
                    <div>
                      <FieldLabel>가격</FieldLabel>
                      <TextInput
                        value={editingOptionDraft.price}
                        onChange={(event) => setEditingOptionDraft((currentDraft) => ({ ...currentDraft, price: event.target.value.replace(/[^0-9]/g, "") }))}
                        type="number"
                        min={0}
                        step={1}
                        placeholder="4000"
                      />
                    </div>
                    <div>
                      <FieldLabel>{labels.priceLabelLabel}</FieldLabel>
                      <TextInput
                        value={editingOptionDraft.priceLabel}
                        onChange={(event) => setEditingOptionDraft((currentDraft) => ({ ...currentDraft, priceLabel: event.target.value }))}
                        placeholder={labels.priceLabelPlaceholder}
                        maxLength={MENU_FIELD_LIMITS.menuItemPriceOptions.priceLabel}
                      />
                    </div>
                    <div className="flex flex-wrap gap-2 lg:flex-nowrap">
                      <button
                        type="button"
                        onClick={() => completeEditingOption(option.id)}
                        className="am-btn am-btn-primary"
                      >
                        수정 완료
                      </button>
                      <button
                        type="button"
                        onClick={cancelEditingOption}
                        className="am-btn"
                      >
                        취소
                      </button>
                    </div>
                  </div>
                  {editingOptionError && <p className="mt-2 text-support font-medium text-red-600">{editingOptionError}</p>}
                </div>
              );
            }

            return (
              <div key={option.id} className="site-section site-editor-subpanel p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-copy font-medium text-zinc-950">
                      {option.label.trim() || "옵션명 없음"}
                      <span className="mx-2 text-zinc-300">·</span>
                      <span className={displayPrice ? "text-zinc-700" : "text-red-600"}>{displayPrice || "가격 미입력"}</span>
                    </p>
                    {option.priceLabel.trim() && option.price.trim() && (
                      <p className="mt-1 text-support font-medium text-zinc-600">가격 {new Intl.NumberFormat("ko-KR").format(Number(option.price))}원</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 sm:flex-nowrap">
                    <button
                      type="button"
                      onClick={() => startEditingOption(option)}
                      className="am-btn"
                    >
                      수정
                    </button>
                    <button type="button" onClick={() => onRemove(option.id)} className="am-btn am-btn-danger">
                      삭제
                    </button>
                  </div>
                </div>
                {!option.label.trim() && <p className="mt-2 text-support font-medium text-red-600">옵션명을 입력해 주세요.</p>}
                {!String(option.price).trim() && !option.priceLabel.trim() && <p className="mt-2 text-support font-medium text-red-600">가격 또는 표시용 가격을 입력해 주세요.</p>}
              </div>
            );
          })}
          {options.length === 0 && <EmptyState>아직 등록된 가격 옵션이 없어요. 위의 “새 가격 옵션 추가”에서 HOT / ICE, Small / Large 같은 옵션을 추가해 주세요.</EmptyState>}
        </div>
      </div>
    </div>
  );
}

/** Leaving unmounts the editor, so its drafts need no clearing. */
function keepDraftsOnLeave() {}

export default function MenuManagementSection({
  menuId,
  templateKey,
  stepLabel,
  basicEditor = false,
  menuPages,
  categories,
  items,
  priceOptions,
  traits,
  capabilities,
  canManageTimeSales = false,
  canManageCategoryPriceColumns = false,
  maxCategoryPriceColumns = 0,
  supportsPriceDisplayMode = false,
  supportsPriceNote = false,
  supportsPriceNoteWithPriceColumns = false,
  priceDisplayMode = "compact_decimal",
  timeSales = [],
  initialMenuWidgets = [],
  menuWidgetCapability = capabilities.menuWidgets,
  canManagePages,
  supportsDisplayPageTypes = false,
  supportsDisplayPromotionPages = false,
  supportsDisplayMenuLayoutTypes = false,
  aiDescriptionUsage,
  aiMenuCleanupUsage,
  badgeStyles: savedBadgeStyles,
  chipEditor: savedChipEditor = NO_CHIP_EDITOR,
  itemImageVisibility = {},
  displayAlbum = false,
  editorLabels,
  starterPreset,
  diningStarterSample,
  canConfigurePcTabletLayoutMode = false,
  pcTabletLayoutMode = DEFAULT_PC_TABLET_LAYOUT_MODE,
  canUseDisplayVideoUpload = false,
  finalSaveMessage,
  finalSaveError,
}: MenuManagementSectionProps) {
  const [basicFinalSavePending, setBasicFinalSavePending] = useState(false);
  const isAubeTable = isAubeTableTemplate(templateKey);
  const supportsOrderCustomization = getDiningTemplateFeatures(templateKey).order;
  const cafeAStarterReset = useCafeAStarterResetCoordinator();
  const finalSaveLabel = "메뉴판 구성 저장";
  const labels = editorLabels ?? getEditorLabelsByTemplateType("menu");
  const initialTimeSaleDraftByItemId = new Map(
    timeSales
      .map((timeSale) => [timeSale.item?.menuItemId ?? "", toItemTimeSaleDraft(timeSale)] as const)
      .filter((entry): entry is [string, ItemTimeSaleDraft] => Boolean(entry[0] && entry[1]))
  );
  const [dismissedFinalSaveError, setDismissedFinalSaveError] = useState<string | null>(null);
  const [localAiDescriptionUsage, setLocalAiDescriptionUsage] = useState({
    used: aiDescriptionUsage.used,
    limit: aiDescriptionUsage.limit,
  });
  const [localAiMenuCleanupUsage, setLocalAiMenuCleanupUsage] = useState({
    used: aiMenuCleanupUsage.used,
    limit: aiMenuCleanupUsage.limit,
  });
  const [isMenuCleanupOpen, setIsMenuCleanupOpen] = useState(false);
  const [menuCleanupText, setMenuCleanupText] = useState("");
  const [menuCleanupResult, setMenuCleanupResult] = useState<AiMenuCleanupResult | null>(null);
  const [isMenuCleanupRunning, setIsMenuCleanupRunning] = useState(false);
  const [isMenuCleanupReplaceConfirming, setIsMenuCleanupReplaceConfirming] = useState(false);
  const [menuCleanupApplyMode, setMenuCleanupApplyMode] = useState<"replace" | "append-current" | "append-new" | null>(null);
  const [pcTabletLayoutModeDraft, setPcTabletLayoutModeDraft] = useState<PcTabletLayoutMode>(() =>
    normalizePcTabletLayoutMode(pcTabletLayoutMode)
  );
  const [priceDisplayModeDraft, setPriceDisplayModeDraft] = useState<PriceDisplayMode>(() =>
    normalizePriceDisplayMode(priceDisplayMode, null)
  );
  const [menuWidgetEditorDraft] = useState<InitialMenuWidgetEditorDraft>(() =>
    createInitialMenuWidgetEditorDraft({
      templateKey,
      pages: menuPages,
      categories,
      widgets: menuWidgetCapability.enabled ? initialMenuWidgets : [],
    })
  );
  const [widgetDraftsById, setWidgetDraftsById] = useState(menuWidgetEditorDraft.widgetDraftsById);
  const [contentBlockDraftsByPageId, setContentBlockDraftsByPageId] = useState(menuWidgetEditorDraft.contentBlockDraftsByPageId);
  const [deletedWidgetIds, setDeletedWidgetIds] = useState<Set<string>>(() => new Set());
  const persistedWidgetImagePathById = useMemo(
    () => new Map(initialMenuWidgets.map((widget) => [widget.id, widget.imagePath] as const)),
    [initialMenuWidgets],
  );
  const widgetDraftCount = Object.keys(widgetDraftsById).length;
  const contentBlockDraftCount = Object.values(contentBlockDraftsByPageId).reduce(
    (count, blocks) => count + blocks.length,
    0
  );
  const menuFinalSaveError =
    !finalSaveMessage && finalSaveError && dismissedFinalSaveError !== finalSaveError
      ? finalSaveError
      : null;
  const [pageBasicDrafts, setPageBasicDrafts] = useState<Record<string, PageBasicDraft>>(() =>
    Object.fromEntries(
      menuPages.map((page) => [
        page.id,
        {
          title: page.title,
          sortOrder: page.sort_order,
          displaySettings: normalizeMenuPageDisplaySettings(page.display_settings),
          layoutColumns: normalizeAubeTableLayoutColumns(page.layout_columns),
          textAlignment: normalizeAubeTableTextAlignment(page.text_alignment),
        },
      ])
    )
  );
  const [categoryBasicDrafts, setCategoryBasicDrafts] = useState<Record<string, CategoryBasicDraft>>(() =>
    Object.fromEntries(categories.map((category) => [category.id, {
      name: category.name,
      sortOrder: category.sort_order,
      allowCourseOrderRequest: category.allow_course_order_request ?? false,
      courseOrderGroups: readCourseOrderGroups(category.course_order_groups),
      coursePrice: category.course_price == null ? "" : String(category.course_price),
      coursePriceLabel: category.course_price_label ?? "",
      coursePriceVisible: category.course_price_visible ?? true,
      coursePriceDescription: category.course_price_description ?? "",
      coursePriceDescriptionVisible: category.course_price_description_visible ?? true,
    }]))
  );
  const [itemBasicDrafts, setItemBasicDrafts] = useState<Record<string, ItemBasicDraft>>(() =>
    Object.fromEntries(
      items.map((item) => [
        item.id,
        {
          name: item.name,
          setName: item.set_name ?? "",
          categoryId: item.category_id ?? undefined,
          pageId: item.menu_page_id ?? undefined,
          isNew: false,
          description: item.description ?? "",
          originInfo: item.origin_info ?? "",
          price: item.price == null ? "" : String(item.price),
          priceLabel: item.price_label ?? "",
          singlePriceInputMode: getSinglePriceInputMode(null, item),
          priceNote: item.price_note ?? "",
          badgeLabel: getMenuItemBadgeLabel(item) ?? "",
          visible: item.visible,
          sortOrder: item.sort_order,
          imageEnabled: itemImageVisibility[item.id] !== false,
          imageUrl: item.image_url,
          imagePath: item.image_path,
          priceVisible: item.price_visible,
          portionLabel: item.portion_label ?? "",
          portionVisible: item.portion_visible,
          traitsVisible: item.traits_visible,
          traitDrafts: toItemTraitDrafts(traits.filter((trait) => trait.menu_item_id === item.id)),
          priceColumnValues: normalizeItemPriceColumnValueDrafts(item.priceColumnValues),
          timeSale: initialTimeSaleDraftByItemId.get(item.id),
          isSoldOut: item.is_sold_out,
        },
      ])
    )
  );
  const [pendingItemDrafts, setPendingItemDrafts] = useState<Record<string, ItemBasicDraft>>({});
  // A chip colour belongs to its kind, so an unsaved choice shows on every menu with that chip.
  const { badgeStyles, chipEditor: badgeChipEditor } = useMemo(() => {
    const drafts = Object.values({ ...itemBasicDrafts, ...pendingItemDrafts }).filter(draft => draft?.badgeStyleKey && draft.badgeTextColor);
    if (!drafts.length) return { badgeStyles: savedBadgeStyles, chipEditor: savedChipEditor };
    if (savedChipEditor.dining) return { badgeStyles: savedBadgeStyles, chipEditor: { ...savedChipEditor, dining: { ...savedChipEditor.dining, styles: { ...savedChipEditor.dining.styles,
      ...Object.fromEntries(drafts.map(draft => [draft.badgeStyleKey, { background_color: draft.badgeBackgroundColor || undefined, text_color: draft.badgeTextColor, border_color: draft.badgeBorderColor }])) } } } };
    return { badgeStyles: { ...savedBadgeStyles, ...Object.fromEntries(drafts.map(draft => [draft.badgeStyleKey, { background_color: draft.badgeBackgroundColor, text_color: draft.badgeTextColor }])) } as BadgeStyles, chipEditor: savedChipEditor };
  }, [itemBasicDrafts, pendingItemDrafts, savedBadgeStyles, savedChipEditor]);
  // A new 타임 세일 starts in the colour this menu's sale chips already have; saved and chosen colours stay as they are.
  const chipEditor = useMemo(() => ({
    ...badgeChipEditor,
    sale: pickNewSaleChip({
      shared: savedChipEditor.sale,
      sales: Object.values({ ...itemBasicDrafts, ...pendingItemDrafts }).flatMap(draft => draft?.timeSale ? [draft.timeSale] : []),
      sampleBackground: starterPreset?.time_sales?.[0]?.badge_background_color,
    }),
  }), [badgeChipEditor, itemBasicDrafts, pendingItemDrafts, savedChipEditor, starterPreset]);
  const [menuManagementDirtyState, setMenuManagementDirtyState] = useState({
    dirty: Boolean(finalSaveError && !finalSaveMessage),
    saveMessage: finalSaveMessage ?? null,
  });
  const menuManagementDirty =
    menuManagementDirtyState.saveMessage === (finalSaveMessage ?? null)
      ? menuManagementDirtyState.dirty
      : Boolean(finalSaveError && !finalSaveMessage);
  const canConfigureDisplayPages = canManagePages && supportsDisplayPageTypes;
  const [deletedPageIds, setDeletedPageIds] = useState<Set<string>>(() => new Set());
  const [deletedCategoryIds, setDeletedCategoryIds] = useState<Set<string>>(() => new Set());
  const [deletedItemIds, setDeletedItemIds] = useState<Set<string>>(() => new Set());
  /*
   * Unsaved-change baseline (Basic 메뉴판 구성, 2026-12-02): draft maps replace an entry's object only when it is
   * edited, so comparing references against this snapshot finds what changed since the last saved state. The snapshot
   * is retaken whenever the server data or the save result changes (after a save or a reload).
   */
  const changeBaselineDeps = [items, categories, menuPages, initialMenuWidgets, finalSaveMessage] as const;
  const takeChangeSnapshot = () => ({
    deps: changeBaselineDeps,
    items: itemBasicDrafts,
    categories: categoryBasicDrafts,
    pages: pageBasicDrafts,
    widgets: widgetDraftsById,
    blocks: contentBlockDraftsByPageId,
    deletedItems: deletedItemIds,
    deletedCategories: deletedCategoryIds,
    deletedPages: deletedPageIds,
    deletedWidgets: deletedWidgetIds,
    layout: pcTabletLayoutModeDraft,
    priceDisplay: priceDisplayModeDraft,
  });
  const [changeBaseline, setChangeBaseline] = useState(takeChangeSnapshot);
  if (changeBaselineDeps.some((value, index) => value !== changeBaseline.deps[index])) setChangeBaseline(takeChangeSnapshot());
  const draftedPages = useMemo(
    () => {
      const existingPages = menuPages
        .filter((page) => !deletedPageIds.has(page.id))
        .map((page) => {
          const draft = pageBasicDrafts[page.id];
          return {
            ...page,
            title: draft?.title ?? page.title,
            description: draft?.description ?? page.description,
            description_visible: draft?.descriptionVisible ?? page.description_visible,
            display_settings: draft?.displaySettings ?? normalizeMenuPageDisplaySettings(page.display_settings),
            visible: draft?.visible ?? page.visible,
            sort_order: draft?.sortOrder ?? page.sort_order,
            layout_columns: draft?.layoutColumns ?? normalizeAubeTableLayoutColumns(page.layout_columns),
            text_alignment: draft?.textAlignment ?? normalizeAubeTableTextAlignment(page.text_alignment),
          };
        });
      const createdPages: MenuPage[] = Object.entries(pageBasicDrafts)
        .filter(([id, draft]) => draft.isNew && !deletedPageIds.has(id))
        .map(([id, draft]) => ({
          id,
          title: draft.title,
          description: draft.description ?? null,
          description_visible: draft.descriptionVisible ?? false,
          display_settings: draft.displaySettings ?? DEFAULT_MENU_PAGE_DISPLAY_SETTINGS,
          legacy_section_key: null,
          visible: draft.visible ?? true,
          sort_order: draft.sortOrder,
          created_at: "",
          layout_columns: draft.layoutColumns ?? 1,
          text_alignment: draft.textAlignment ?? "left",
        }));

      return [...existingPages, ...createdPages];
    },
    [deletedPageIds, menuPages, pageBasicDrafts]
  );
  const draftedCategories = useMemo(
    () => {
      const existingCategories = categories
        .filter((category) => !deletedCategoryIds.has(category.id) && (!category.menu_page_id || !deletedPageIds.has(category.menu_page_id)))
        .map((category) => ({
          ...category,
          name: categoryBasicDrafts[category.id]?.name ?? category.name,
          description: categoryBasicDrafts[category.id]?.description ?? category.description,
          description_visible: categoryBasicDrafts[category.id]?.descriptionVisible ?? category.description_visible,
          visible: categoryBasicDrafts[category.id]?.visible ?? category.visible,
          sort_order: categoryBasicDrafts[category.id]?.sortOrder ?? category.sort_order,
          priceColumns: categoryBasicDrafts[category.id]?.priceColumns ?? normalizeCategoryPriceColumnDrafts(category.priceColumns),
          allow_course_order_request: categoryBasicDrafts[category.id]?.allowCourseOrderRequest ?? category.allow_course_order_request,
          course_order_groups: categoryBasicDrafts[category.id]?.courseOrderGroups ?? category.course_order_groups,
          course_price: categoryBasicDrafts[category.id]?.coursePrice !== undefined
            ? categoryBasicDrafts[category.id]?.coursePrice?.trim() ? Number(categoryBasicDrafts[category.id]?.coursePrice) : null
            : category.course_price ?? null,
          course_price_label: categoryBasicDrafts[category.id]?.coursePriceLabel !== undefined
            ? categoryBasicDrafts[category.id]?.coursePriceLabel?.trim() || null
            : category.course_price_label || null,
          course_price_visible: categoryBasicDrafts[category.id]?.coursePriceVisible ?? category.course_price_visible ?? true,
          course_price_description: categoryBasicDrafts[category.id]?.coursePriceDescription !== undefined
            ? categoryBasicDrafts[category.id]?.coursePriceDescription?.trim() || null
            : category.course_price_description || null,
          course_price_description_visible: categoryBasicDrafts[category.id]?.coursePriceDescriptionVisible ?? category.course_price_description_visible ?? true,
        }));
      const createdCategories: MenuCategory[] = Object.entries(categoryBasicDrafts)
        .filter(([id, draft]) => draft.isNew && draft.pageId && !deletedCategoryIds.has(id) && !deletedPageIds.has(draft.pageId))
        .map(([id, draft]) => ({
          id,
          menu_page_id: draft.pageId ?? "",
          name: draft.name,
          description: draft.description ?? null,
          description_visible: draft.descriptionVisible ?? false,
          section_key: null,
          sort_order: draft.sortOrder,
          visible: draft.visible ?? true,
          priceColumns: normalizeCategoryPriceColumnDrafts(draft.priceColumns),
          allow_course_order_request: draft.allowCourseOrderRequest ?? false,
          course_order_groups: draft.courseOrderGroups ?? [],
          course_price: draft.coursePrice?.trim() ? Number(draft.coursePrice) : null,
          course_price_label: draft.coursePriceLabel?.trim() || null,
          course_price_visible: draft.coursePriceVisible ?? true,
          course_price_description: draft.coursePriceDescription?.trim() || null,
          course_price_description_visible: draft.coursePriceDescriptionVisible ?? true,
        }));

      return [...existingCategories, ...createdCategories];
    },
    [categories, categoryBasicDrafts, deletedCategoryIds, deletedPageIds]
  );
  const draftedItems = useMemo(
    () => {
      const deletedCategoryIdSet = new Set([
        ...Array.from(deletedCategoryIds),
        ...categories.filter((category) => category.menu_page_id && deletedPageIds.has(category.menu_page_id)).map((category) => category.id),
      ]);
      const existingDraftedItems = items.filter((item) => {
        if (deletedItemIds.has(item.id)) return false;
        if (item.category_id && deletedCategoryIdSet.has(item.category_id)) return false;
        if (!item.category_id && item.menu_page_id && deletedPageIds.has(item.menu_page_id)) return false;
        return true;
      }).map((item) => {
        const draft = itemBasicDrafts[item.id];
        if (!draft) return item;
        const numericPrice = draft.price.trim() ? Number(draft.price) : null;
        const nextImageUrl = draft.imageAction === "delete" ? null : draft.imageUrl ?? item.image_url;
        const nextImagePath = draft.imageAction === "delete" ? null : draft.imagePath ?? item.image_path;
        return {
          ...item,
          category_id: isAubeTable ? draft.categoryId || null : draft.categoryId ?? item.category_id,
          menu_page_id: draft.pageId ?? item.menu_page_id ?? null,
          name: draft.name,
          set_name: draft.setName.trim() ? draft.setName : null,
          description: draft.description.trim() ? draft.description : null,
          origin_info: draft.originInfo.trim() ? draft.originInfo : null,
          price: Number.isFinite(numericPrice) ? numericPrice : item.price,
          price_label: draft.priceLabel.trim() ? draft.priceLabel : null,
          price_note: draft.priceNote?.trim() ? draft.priceNote : null,
          portion_label: capabilities.itemPortionLabel ? (draft.portionLabel?.trim() ? draft.portionLabel : null) : item.portion_label,
          badge_label: draft.badgeLabel.trim() ? draft.badgeLabel : null,
          badge_type: getBadgeStyleKey(draft.badgeLabel),
          recommended: Boolean(draft.badgeLabel.trim()),
          is_best: draft.badgeLabel === "BEST",
          is_sold_out: draft.isSoldOut ?? item.is_sold_out,
          visible: draft.visible,
          sort_order: draft.sortOrder,
          image_url: nextImageUrl,
          image_path: nextImagePath,
          price_visible: draft.priceVisible ?? item.price_visible,
          portion_visible: capabilities.itemPortionLabel ? (draft.portionVisible ?? item.portion_visible) : item.portion_visible,
          traits_visible: draft.traitsVisible ?? item.traits_visible,
        };
      });
      const createdDraftItems: MenuItem[] = Object.entries(itemBasicDrafts)
        .filter(
          ([, draft]) =>
            draft.isNew &&
            ((Boolean(draft.categoryId) && !deletedCategoryIdSet.has(draft.categoryId ?? "")) ||
              (isAubeTable && Boolean(draft.pageId) && !deletedPageIds.has(draft.pageId ?? "")))
        )
        .map(([id, draft]) => {
          const numericPrice = draft.price.trim() ? Number(draft.price) : null;
          const badgeLabel = draft.badgeLabel.trim() ? draft.badgeLabel : null;
          return {
            id,
            category_id: draft.categoryId ?? null,
            menu_page_id: draft.pageId ?? null,
            name: draft.name,
            set_name: draft.setName.trim() ? draft.setName : null,
            description: draft.description.trim() ? draft.description : null,
            price: Number.isFinite(numericPrice) && numericPrice != null ? numericPrice : 0,
            price_label: draft.priceLabel.trim() ? draft.priceLabel : null,
            price_note: draft.priceNote?.trim() ? draft.priceNote : null,
            price_visible: draft.priceVisible ?? true,
            portion_label: capabilities.itemPortionLabel && draft.portionLabel?.trim() ? draft.portionLabel : null,
            portion_visible: capabilities.itemPortionLabel ? (draft.portionVisible ?? true) : false,
            image_url: draft.imageUrl ?? null,
            image_path: draft.imagePath ?? null,
            badge_label: badgeLabel,
            badge_type: getBadgeStyleKey(badgeLabel),
            recommended: Boolean(badgeLabel),
            origin_info: draft.originInfo.trim() ? draft.originInfo : null,
            is_best: badgeLabel === "BEST",
            is_sold_out: draft.isSoldOut ?? false,
            traits_visible: draft.traitsVisible ?? true,
            visible: draft.visible,
            sort_order: draft.sortOrder,
          };
        });

      return [...existingDraftedItems, ...createdDraftItems];
    },
    [capabilities.itemPortionLabel, categories, deletedCategoryIds, deletedItemIds, deletedPageIds, isAubeTable, items, itemBasicDrafts]
  );
  const savedTimeSaleDraftCount = useMemo(() => {
    if (!canManageTimeSales) return 0;

    const visibleDraftedItemIds = new Set(draftedItems.map((item) => item.id));
    return Object.entries(itemBasicDrafts).filter(
      ([itemId, draft]) => visibleDraftedItemIds.has(itemId) && countsTowardTimeSaleLimit(draft.timeSale)
    ).length;
  }, [canManageTimeSales, draftedItems, itemBasicDrafts]);
  const timeSaleLimitExceeded = canManageTimeSales && savedTimeSaleDraftCount > MAX_TIME_SALES_PER_MENU_SITE;
  const timeSaleLimitMessage = `한 메뉴판에는 타임세일을 최대 ${MAX_TIME_SALES_PER_MENU_SITE}개까지 등록할 수 있어요. 사용하지 않는 타임세일을 정리한 후 다시 저장해 주세요.`;
  const sortedPages = useMemo(() => sortMenuPages(draftedPages), [draftedPages]);
  const firstVisiblePageId = sortedPages.find((page) => page.visible)?.id ?? sortedPages[0]?.id ?? "";
  const firstVisibleCategoryIdForInitialPage = firstVisiblePageId
    ? sortCategories(draftedCategories.filter((category) => category.menu_page_id === firstVisiblePageId)).find((category) => category.visible)?.id ??
      sortCategories(draftedCategories.filter((category) => category.menu_page_id === firstVisiblePageId))[0]?.id ??
      ""
    : "";
  const [selectedPageId, setSelectedPageId] = useState(firstVisiblePageId);
  const [editingPageId, setEditingPageId] = useState("");
  const [editingCategoryId, setEditingCategoryId] = useState("");
  const [editingItemId, setEditingItemId] = useState("");
  const [itemEditorEntryMode, setItemEditorEntryMode] = useState<"list" | "edit">("list");
  const [isCreatingPage, setIsCreatingPage] = useState(false);
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [isCreatingItem, setIsCreatingItem] = useState(false);
  const [draftTarget, setDraftTarget] = useState<DraftTarget | null>(null);
  const { ask: askDiscard, dialog: discardDialog } = useAmAsk();
  const discardAccepted = useRef(false);
  const [expandedPageIds, setExpandedPageIds] = useState<Set<string>>(() => new Set(firstVisiblePageId ? [firstVisiblePageId] : []));
  const [expandedCategoryIds, setExpandedCategoryIds] = useState<Set<string>>(() => new Set(firstVisibleCategoryIdForInitialPage ? [firstVisibleCategoryIdForInitialPage] : []));
  const [dragState, setDragState] = useState<DragState>(null);
  const [confirmingDeleteKey, setConfirmingDeleteKey] = useState("");
  const [pageDraftFeedback, setPageDraftFeedback] = useState("");
  const [categoryDraftFeedback, setCategoryDraftFeedback] = useState("");
  const [itemDraftFeedback, setItemDraftFeedback] = useState("");
  const [isSampleResetConfirming, setIsSampleResetConfirming] = useState(false);
  const [isSampleResetApplying, setIsSampleResetApplying] = useState(false);
  const [hasRestoredBuilderState, setHasRestoredBuilderState] = useState(false);
  const newItemFormRef = useRef<HTMLDivElement | null>(null);
  const structureRef = useRef<HTMLElement>(null);
  const mobileItemOrigin = useRef<{ scrollY: number; trigger: HTMLElement | null } | null>(null);

  function getDraftedPageDisplaySettings(page?: MenuPage | null) {
    return normalizeMenuPageDisplaySettings(page ? pageBasicDrafts[page.id]?.displaySettings ?? page.display_settings : null);
  }

  function getPromotionPageCountWithPatch(pageId: string | null, displaySettings: MenuPageDisplaySettings) {
    return sortedPages.filter((page) => {
      if (page.id === pageId || deletedPageIds.has(page.id)) return false;
      return isPromotionDisplayPage(getDraftedPageDisplaySettings(page));
    }).length + (isPromotionDisplayPage(displaySettings) ? 1 : 0);
  }

  const effectiveSelectedPageId = canManagePages ? selectedPageId : firstVisiblePageId;
  const selectedPage = sortedPages.find((page) => page.id === effectiveSelectedPageId) ?? sortedPages.find((page) => page.visible) ?? sortedPages[0] ?? null;
  const visiblePageId = selectedPage?.id ?? "";
  const selectedPageDisplaySettings = getDraftedPageDisplaySettings(selectedPage);
  const selectedPageIsPromotion = canConfigureDisplayPages && isPromotionDisplayPage(selectedPageDisplaySettings);
  const supportsDisplayMenuQualityWarnings = Boolean(
    canConfigureDisplayPages &&
    capabilities.categoryPriceOptionColumns &&
    capabilities.priceOptions &&
    !capabilities.itemDescription &&
    !capabilities.itemPortionLabel &&
    !capabilities.splitImageText &&
    !capabilities.promotionText
  );

  // Renewal Dining structure (2026-12-03): one kind of group, shown as 코스 when it carries a course price.
  function getDraftedDiningPageColumns(page: MenuPage) {
    return pageBasicDrafts[page.id]?.layoutColumns ?? normalizeAubeTableLayoutColumns(page.layout_columns);
  }
  function getDraftedDiningPageAlignment(page: MenuPage) {
    return pageBasicDrafts[page.id]?.textAlignment ?? normalizeAubeTableTextAlignment(page.text_alignment);
  }
  function isDiningCourse(category: MenuCategory) {
    return isDiningCourseCategory(category, categoryBasicDrafts[category.id]);
  }
  function getDiningPageParts(pageId: string): DiningPagePart[] {
    const pageCategories = sortCategories(draftedCategories.filter((category) => category.menu_page_id === pageId));
    const categoryById = new Map(pageCategories.map((category) => [category.id, category]));
    const parts: DiningPagePart[] = [];
    for (const block of getStructureContentBlocksForPage(pageId, pageCategories)) {
      if (block.blockType === "widget") {
        if (!menuWidgetCapability.enabled) continue;
        const widget = widgetDraftsById[block.id] ?? null;
        parts.push({ kind: "widget", id: block.id, name: getMenuWidgetEditorDisplayName(widget), hidden: block.visible === false || widget?.visible === false });
        continue;
      }
      const category = categoryById.get(block.id);
      if (!category) continue;
      const count = draftedItems.filter((item) => item.category_id === category.id).length;
      const course = isDiningCourse(category);
      parts.push({
        kind: course ? "course" : "category", id: category.id, name: category.name, hidden: category.visible === false,
        meta: `메뉴 ${count}${course && category.course_price != null ? ` · ${category.course_price.toLocaleString("ko-KR")}원` : ""}`,
      });
    }
    for (const item of sortItems(draftedItems.filter((item) => !item.category_id && item.menu_page_id === pageId))) {
      parts.push({
        kind: "item", id: item.id, name: pendingItemDrafts[item.id]?.name || item.name, hidden: item.visible === false,
        meta: item.price_visible !== false && Number(item.price) > 0 ? `${Number(item.price).toLocaleString("ko-KR")}원` : undefined,
      });
    }
    return parts;
  }
  const categoriesForPage =
    visiblePageId && !selectedPageIsPromotion
      ? sortCategories(draftedCategories.filter((category) => category.menu_page_id === visiblePageId))
      : [];
  const getPageDisplayQuality = (page: MenuPage) => {
    const settings = getDraftedPageDisplaySettings(page);
    if (!supportsDisplayMenuQualityWarnings || settings.pageType !== "menu") return null;
    const quality = getDisplayMenuPageQuality({
      album: displayAlbum,
      layoutType: settings.menuLayoutType === "split_image_menu" ? "split_image_menu" : "full_menu",
      categories: draftedCategories.filter((category) => category.menu_page_id === page.id),
      items: draftedItems,
    });
    return quality.level === "ok" ? null : quality;
  };
  const selectedPageDisplayQuality = selectedPage ? getPageDisplayQuality(selectedPage) : null;

  const [selectedCategoryId, setSelectedCategoryId] = useState(firstVisibleCategoryIdForInitialPage);
  const [selectedWidgetId, setSelectedWidgetId] = useState("");
  const [activeWidgetEditor, setActiveWidgetEditor] = useState<WidgetEditorState | null>(null);
  const hasWidgetSelection = Boolean(selectedWidgetId || activeWidgetEditor);
  const selectedCategory =
    selectedPageIsPromotion || hasWidgetSelection
      ? null
      : categoriesForPage.find((category) => category.id === selectedCategoryId) ??
        (!canManagePages ? categoriesForPage.find((category) => category.visible) ?? categoriesForPage[0] : draftedCategories.find((category) => category.id === selectedCategoryId)) ??
        null;
  const visibleCategoryId = selectedCategory?.id ?? "";
  const itemsForCategory = sortItems(draftedItems.filter((item) => item.category_id === visibleCategoryId));
  const directItemsForSelectedPage = sortItems(
    draftedItems.filter((item) => !item.category_id && item.menu_page_id === visiblePageId)
  );
  const selectedEditingItem = editingItemId ? draftedItems.find((item) => item.id === editingItemId) ?? null : null;
  const selectedWidgetDraft = selectedWidgetId ? widgetDraftsById[selectedWidgetId] ?? null : null;
  const usesCategoryPriceOptionColumns = Boolean(capabilities.categoryPriceOptionColumns && capabilities.priceOptions);
  const usesLegacyCategoryPriceOptionColumns = usesCategoryPriceOptionColumns && !canManageCategoryPriceColumns;
  const maxCategoryPriceOptionColumns = capabilities.maxPriceOptionsPerItem ?? MENU_LIMITS.maxPriceOptionsPerItem;
  const getCategoryPriceColumns = useCallback((categoryId: string) => {
    const draftColumns = categoryBasicDrafts[categoryId]?.priceColumns;
    if (draftColumns !== undefined) {
      return normalizeCategoryPriceColumnDrafts(draftColumns);
    }

    const category = draftedCategories.find((entry) => entry.id === categoryId) ?? categories.find((entry) => entry.id === categoryId);
    return normalizeCategoryPriceColumnDrafts(category?.priceColumns);
  }, [categories, categoryBasicDrafts, draftedCategories]);
  /** Price shown in the structure list: the first column price where a category uses option columns, else the menu's own price. */
  const getListPrice = (item: MenuItem) => {
    const values = canManageCategoryPriceColumns && item.category_id
      ? getItemPriceColumnValuesForColumns(itemBasicDrafts[item.id]?.priceColumnValues ?? item.priceColumnValues, getCategoryPriceColumns(item.category_id))
      : [];
    return Number(values.find((value) => value.price)?.price ?? item.price);
  };
  const getCategoryPriceOptionLabels = useCallback((categoryId: string) => {
    const draftLabels = categoryBasicDrafts[categoryId]?.priceOptionLabels;
    if (draftLabels !== undefined) {
      return normalizeDraftPriceOptionLabels(draftLabels, maxCategoryPriceOptionColumns);
    }

    const labels = new Map<string, { label: string; count: number; firstSortOrder: number }>();
    const categoryItems = sortItems(draftedItems.filter((item) => item.category_id === categoryId));
    for (const item of categoryItems) {
      const draftOptions = itemBasicDrafts[item.id]?.priceOptions;
      const sourceOptions = draftOptions
        ? draftOptions.map((option) => ({ label: option.label, sort_order: option.sortOrder }))
        : priceOptions.filter((option) => option.menu_item_id === item.id && option.visible);
      for (const option of sourceOptions.sort((left, right) => (left.sort_order ?? 0) - (right.sort_order ?? 0))) {
        const label = option.label.trim();
        if (!label) continue;
        const key = label.toLocaleUpperCase("ko-KR");
        const current = labels.get(key);
        if (current) {
          current.count += 1;
          current.firstSortOrder = Math.min(current.firstSortOrder, option.sort_order ?? 0);
        } else {
          labels.set(key, { label, count: 1, firstSortOrder: option.sort_order ?? 0 });
        }
      }
    }

    return normalizeDraftPriceOptionLabels(
      Array.from(labels.values())
        .sort((left, right) => left.firstSortOrder - right.firstSortOrder || right.count - left.count)
        .map((option) => option.label),
      maxCategoryPriceOptionColumns
    );
  }, [categoryBasicDrafts, draftedItems, itemBasicDrafts, maxCategoryPriceOptionColumns, priceOptions]);
  const getCategoryPriceOptionsForItem = useCallback((item: MenuItem, draft: ItemBasicDraft | undefined, categoryLabels: string[]) => {
    if (!usesLegacyCategoryPriceOptionColumns || categoryLabels.length === 0) return draft?.priceOptions;

    const draftOptions = draft?.priceOptions ?? [];
    const sourceOptions = draftOptions.length > 0
      ? draftOptions
      : priceOptions.filter((option) => option.menu_item_id === item.id && option.visible);
    const sourceOptionsByColumn = [...sourceOptions].sort((left, right) => getPriceOptionSortOrder(left) - getPriceOptionSortOrder(right));
    const sourceOptionByLabel = new Map(
      sourceOptionsByColumn.map((option) => [option.label.trim().toLocaleUpperCase("ko-KR"), option])
    );
    const canFallbackByColumnIndex = sourceOptionsByColumn.length === categoryLabels.length;

    return categoryLabels.map((label, index) =>
      toDraftPriceOptionFromColumn(
        label,
        index,
        sourceOptionByLabel.get(label.toLocaleUpperCase("ko-KR")) ?? (canFallbackByColumnIndex ? sourceOptionsByColumn[index] : undefined)
      )
    );
  }, [priceOptions, usesLegacyCategoryPriceOptionColumns]);
  // The old Dining layout listed pages in a tab row above the tree, so the tree held only the selected page.
  // The renewal editor has no tab row: its tree is the page list and must show every page.
  const visibleStructurePages = canManagePages
    ? isAubeTable && selectedPage && !basicEditor
      ? [selectedPage]
      : sortedPages
    : selectedPage ? [selectedPage] : [];
  const pageLimit = isAubeTable ? AUBE_TABLE_MAX_MENU_PAGES : MENU_LIMITS.maxPagesPerSite;
  const reachedPageLimit = sortedPages.length >= pageLimit;
  const reachedCategoryLimit = categoriesForPage.length >= MENU_LIMITS.maxCategoriesPerPage;
  const reachedItemsPerCategoryLimit = itemsForCategory.length >= MENU_LIMITS.maxItemsPerCategory;
  const reachedItemsPerSiteLimit = draftedItems.length >= MENU_LIMITS.maxItemsPerSite;
  const reachedItemLimit = reachedItemsPerCategoryLimit || reachedItemsPerSiteLimit;
  const maxMenuWidgetsPerPage = menuWidgetCapability.enabled
    ? menuWidgetCapability.maxPerPage || MAX_MENU_WIDGETS_PER_PAGE
    : 0;
  const widgetCountForVisiblePage = menuWidgetCapability.enabled && visiblePageId
    ? Object.values(widgetDraftsById).filter((widget) => widget.menuPageId === visiblePageId && !deletedWidgetIds.has(widget.id)).length
    : 0;
  const reachedWidgetLimit = menuWidgetCapability.enabled && widgetCountForVisiblePage >= maxMenuWidgetsPerPage;
  const isItemSelected = Boolean(editingItemId || isCreatingItem);
  const isWidgetSelected = hasWidgetSelection;
  const hasActiveWidgetEditorChanges = Boolean(activeWidgetEditor && hasWidgetEditorChanges(activeWidgetEditor));
  const isCategorySelected = Boolean(selectedCategory && !isItemSelected && !isWidgetSelected);
  const showCategorySettings = basicEditor ? isCategorySelected : Boolean(editingCategoryId && selectedCategory);
  const isPageSelectedOnly = Boolean(selectedPage && !visibleCategoryId && !isItemSelected && !isWidgetSelected);
  const hasNoSelection = !selectedPage && !visibleCategoryId && !isItemSelected && !isWidgetSelected;
  const shouldShowPageCreateButton = canManagePages && !isItemSelected && (hasNoSelection || isPageSelectedOnly || isCategorySelected);
  const shouldShowCategoryCreateButton = Boolean(selectedPage && !selectedPageIsPromotion && (basicEditor || (!isItemSelected && !isWidgetSelected && (isPageSelectedOnly || isCategorySelected))));
  const shouldShowItemCreateButton = Boolean(selectedCategory && (isCategorySelected || Boolean(editingItemId)));
  const shouldShowWidgetCreateButton = Boolean(menuWidgetCapability.enabled && selectedPage && !selectedPageIsPromotion && (basicEditor || !isItemSelected));
  const selectedOrderMoveTarget = (() => {
    if (editingItemId) {
      const selectedItem = draftedItems.find((item) => item.id === editingItemId);
      const categoryId = selectedItem?.category_id ?? "";
      const siblingIds = categoryId ? sortItems(draftedItems.filter((item) => item.category_id === categoryId)).map((item) => item.id) : [];
      return { type: "item" as const, label: labels.itemLabel, selectedId: editingItemId, siblingIds };
    }

    if (selectedWidgetDraft) {
      const pageBlocks = contentBlockDraftsByPageId[selectedWidgetDraft.menuPageId] ?? [];
      return {
        type: "contentBlock" as const,
        label: "콘텐츠",
        selectedId: createMenuContentSortableId({ blockType: "widget", id: selectedWidgetDraft.id }),
        siblingIds: orderWidgetContentBlocks(pageBlocks, widgetDraftsById, templateKey).map((block) => createMenuContentSortableId(block)),
      };
    }

    if (selectedCategory) {
      const pageId = selectedCategory.menu_page_id ?? visiblePageId;
      if (menuWidgetCapability.enabled) {
        const pageBlocks = contentBlockDraftsByPageId[pageId] ?? [];
        return {
          type: "contentBlock" as const,
          label: "콘텐츠",
          selectedId: createMenuContentSortableId({ blockType: "category", id: selectedCategory.id }),
          siblingIds: orderWidgetContentBlocks(pageBlocks, widgetDraftsById, templateKey).map((block) => createMenuContentSortableId(block)),
        };
      }
      const siblingIds = pageId ? sortCategories(draftedCategories.filter((category) => category.menu_page_id === pageId)).map((category) => category.id) : [];
      return { type: "category" as const, label: labels.categoryLabel, selectedId: selectedCategory.id, siblingIds };
    }

    if (canManagePages && selectedPage) {
      return { type: "page" as const, label: labels.pageLabel, selectedId: selectedPage.id, siblingIds: sortedPages.map((page) => page.id) };
    }

    return null;
  })();
  const selectedOrderMoveIndex = selectedOrderMoveTarget
    ? selectedOrderMoveTarget.siblingIds.findIndex((id) => id === selectedOrderMoveTarget.selectedId)
    : -1;
  const selectedOrderMoveBlockedByWidgetEditor =
    hasActiveWidgetEditorChanges && selectedOrderMoveTarget?.type === "contentBlock";
  const canMoveSelectedOrderUp = selectedOrderMoveIndex > 0 && !selectedOrderMoveBlockedByWidgetEditor;
  const canMoveSelectedOrderDown =
    selectedOrderMoveTarget != null &&
    !selectedOrderMoveBlockedByWidgetEditor &&
    selectedOrderMoveIndex >= 0 &&
    selectedOrderMoveIndex < selectedOrderMoveTarget.siblingIds.length - 1;
  const pageBasicDraftPayload = useMemo(
    () =>
      JSON.stringify(
        sortedPages.map((page) => {
          const draft = pageBasicDrafts[page.id];
          return {
            id: page.id,
            isNew: Boolean(draft?.isNew),
            title: draft?.title ?? page.title,
            description: draft?.description ?? page.description ?? "",
            descriptionVisible: draft?.descriptionVisible ?? page.description_visible,
            displaySettings: normalizeMenuPageDisplaySettings(draft?.displaySettings ?? page.display_settings),
            layoutColumns: draft?.layoutColumns ?? normalizeAubeTableLayoutColumns(page.layout_columns),
            textAlignment: draft?.textAlignment ?? normalizeAubeTableTextAlignment(page.text_alignment),
            visible: draft?.visible ?? page.visible,
            sortOrder: draft?.sortOrder ?? page.sort_order,
          };
        })
      ),
    [pageBasicDrafts, sortedPages]
  );
  const categoryBasicDraftPayload = useMemo(
    () =>
      JSON.stringify(
        draftedCategories.map((category) => ({
          id: category.id,
          isNew: Boolean(categoryBasicDrafts[category.id]?.isNew),
          pageId: categoryBasicDrafts[category.id]?.pageId ?? category.menu_page_id,
          name: categoryBasicDrafts[category.id]?.name ?? category.name,
          description: categoryBasicDrafts[category.id]?.description ?? category.description ?? "",
          descriptionVisible: categoryBasicDrafts[category.id]?.descriptionVisible ?? category.description_visible,
          visible: categoryBasicDrafts[category.id]?.visible ?? category.visible,
          sortOrder: categoryBasicDrafts[category.id]?.sortOrder ?? category.sort_order,
          priceOptionLabels: usesLegacyCategoryPriceOptionColumns ? getCategoryPriceOptionLabels(category.id) : undefined,
          priceColumns: canManageCategoryPriceColumns ? getCategoryPriceColumns(category.id) : undefined,
          allowCourseOrderRequest: isAubeTable ? categoryBasicDrafts[category.id]?.allowCourseOrderRequest : undefined,
          courseOrderGroups: isAubeTable ? categoryBasicDrafts[category.id]?.courseOrderGroups : undefined,
          coursePrice: isAubeTable ? (categoryBasicDrafts[category.id]?.coursePrice ?? (category.course_price == null ? "" : String(category.course_price))) : undefined,
          // Renewal Dining editor: a course edited here always shows its number price (no free-text price label, no hidden price).
          coursePriceLabel: isAubeTable ? (basicEditor && categoryBasicDrafts[category.id] && isDiningCourseCategory(category, categoryBasicDrafts[category.id]) ? "" : categoryBasicDrafts[category.id]?.coursePriceLabel ?? category.course_price_label ?? "") : undefined,
          coursePriceVisible: isAubeTable ? (basicEditor && categoryBasicDrafts[category.id] && isDiningCourseCategory(category, categoryBasicDrafts[category.id]) ? true : categoryBasicDrafts[category.id]?.coursePriceVisible ?? category.course_price_visible ?? true) : undefined,
          coursePriceDescription: isAubeTable ? (categoryBasicDrafts[category.id]?.coursePriceDescription ?? category.course_price_description ?? "") : undefined,
          coursePriceDescriptionVisible: isAubeTable ? (categoryBasicDrafts[category.id]?.coursePriceDescriptionVisible ?? category.course_price_description_visible ?? true) : undefined,
        }))
      ),
    [basicEditor, canManageCategoryPriceColumns, categoryBasicDrafts, draftedCategories, getCategoryPriceColumns, getCategoryPriceOptionLabels, isAubeTable, usesLegacyCategoryPriceOptionColumns]
  );
  const itemBasicDraftPayload = useMemo(
    () =>
      JSON.stringify(
        draftedItems
          .filter((item) => items.some((sourceItem) => sourceItem.id === item.id) || Boolean(itemBasicDrafts[item.id]))
          .map((item) => {
            const draft = itemBasicDrafts[item.id];
            const categoryId = draft?.categoryId ?? item.category_id ?? "";
            const categoryPriceOptionLabels = usesLegacyCategoryPriceOptionColumns ? getCategoryPriceOptionLabels(categoryId) : [];
            const categoryPriceOptions = getCategoryPriceOptionsForItem(item, draft, categoryPriceOptionLabels);
            const categoryPriceColumns = canManageCategoryPriceColumns ? getCategoryPriceColumns(categoryId) : [];
            const priceColumnValues = canManageCategoryPriceColumns
              ? getItemPriceColumnValuesForColumns(draft?.priceColumnValues ?? item.priceColumnValues, categoryPriceColumns)
              : undefined;
            const hasCategoryPriceOptionValue = Boolean(
              categoryPriceOptions?.some((option) => {
                const priceValue = typeof option.price === "string" ? option.price.trim() : String(option.price ?? "").trim();
                return Boolean(priceValue || option.priceLabel.trim());
              })
            );
            return {
              id: item.id,
              isNew: Boolean(draft?.isNew),
              categoryId,
              pageId: draft?.pageId ?? item.menu_page_id ?? "",
              name: draft?.name ?? item.name,
              setName: draft?.setName ?? item.set_name ?? "",
              description: draft?.description ?? item.description ?? "",
              originInfo: draft?.originInfo ?? item.origin_info ?? "",
              price: draft?.price ?? (item.price == null ? "" : String(item.price)),
              priceLabel: draft?.priceLabel ?? item.price_label ?? "",
              singlePriceInputMode: getSinglePriceInputMode(draft, item),
              priceNote: draft?.priceNote ?? item.price_note ?? "",
              orderCustomization: draft?.orderCustomization,
              badgeLabel: draft?.badgeLabel ?? getMenuItemBadgeLabel(item) ?? "",
              visible: draft?.visible ?? item.visible,
              sortOrder: draft?.sortOrder ?? item.sort_order,
              imageEnabled: draft?.imageEnabled,
              imageUrl: draft?.imageUrl ?? item.image_url ?? null,
              imagePath: draft?.imagePath ?? item.image_path ?? null,
              imageAction: draft?.imageAction ?? "keep",
              priceVisible: draft?.priceVisible ?? item.price_visible,
              priceMode: usesLegacyCategoryPriceOptionColumns && hasCategoryPriceOptionValue ? "options" : draft?.priceMode,
              portionLabel: capabilities.itemPortionLabel ? (draft?.portionLabel ?? item.portion_label ?? "") : item.portion_label ?? "",
              portionVisible: capabilities.itemPortionLabel ? (draft?.portionVisible ?? item.portion_visible) : item.portion_visible,
              traitsVisible: draft?.traitsVisible ?? item.traits_visible,
              traitDrafts: draft?.traitDrafts ?? toItemTraitDrafts(traits.filter((trait) => trait.menu_item_id === item.id)),
              priceOptions: canManageCategoryPriceColumns ? undefined : categoryPriceOptions,
              priceColumnValues,
              timeSale: draft?.timeSale,
              isSoldOut: draft?.isSoldOut ?? item.is_sold_out,
              badgeStyleKey: draft?.badgeStyleKey,
              badgeBackgroundColor: draft?.badgeBackgroundColor,
              badgeTextColor: draft?.badgeTextColor,
              badgeBorderColor: draft?.badgeBorderColor,
            };
          })
      ),
    [canManageCategoryPriceColumns, capabilities.itemPortionLabel, draftedItems, getCategoryPriceColumns, getCategoryPriceOptionLabels, getCategoryPriceOptionsForItem, itemBasicDrafts, items, traits, usesLegacyCategoryPriceOptionColumns]
  );
  const deletedPageIdsPayload = useMemo(() => JSON.stringify(Array.from(deletedPageIds)), [deletedPageIds]);
  const deletedCategoryIdsPayload = useMemo(() => JSON.stringify(Array.from(deletedCategoryIds)), [deletedCategoryIds]);
  const deletedItemIdsPayload = useMemo(() => JSON.stringify(Array.from(deletedItemIds)), [deletedItemIds]);
  const menuWidgetFinalSavePayload = useMemo(() => {
    if (!menuWidgetCapability.enabled) return "";
    return JSON.stringify(
      createMenuWidgetFinalSavePayloadFromEditorState({
        templateKey,
        widgetDraftsById,
        deletedWidgetIds,
        contentBlockDraftsByPageId,
      })
    );
  }, [contentBlockDraftsByPageId, deletedWidgetIds, menuWidgetCapability.enabled, widgetDraftsById, templateKey]);
  const cafeAStarterResetFinalSavePayload = useMemo(() => {
    if (!cafeAStarterReset?.snapshot) return "";
    return JSON.stringify(createCafeAStarterResetFinalSavePayload(cafeAStarterReset.snapshot));
  }, [cafeAStarterReset]);
  const timeSaleSavePayload = useMemo(() => {
    if (!canManageTimeSales) return "";

    if (cafeAStarterReset?.snapshot) {
      const payload: MenuTimeSaleSavePayload = {
        schemaVersion: MENU_TIME_SALE_SAVE_PAYLOAD_SCHEMA_VERSION,
        mode: "replace",
        entries: cafeAStarterReset.snapshot.timeSales
          .map(toTimeSaleManagementDraftFromStarterReset)
          .filter(shouldIncludeMenuTimeSaleSaveEntry),
        deletedPromotionIds: [],
      };
      return JSON.stringify(payload);
    }

    const entriesByKey = new Map<string, MenuTimeSaleManagementDraft>();
    timeSales.forEach((timeSale) => {
      const entry = toTimeSaleManagementDraft(timeSale);
      if (!entry) return;
      entriesByKey.set(getTimeSaleManagementEntryKey(entry), entry);
    });

    Object.entries(itemBasicDrafts).forEach(([itemId, draft]) => {
      if (!draft.timeSale) return;
      const entry = toTimeSaleManagementDraftFromItemDraft(itemId, draft.timeSale);
      if (!entry) return;
      entriesByKey.set(getTimeSaleManagementEntryKey(entry), entry);
    });

    const payload: MenuTimeSaleSavePayload = {
      schemaVersion: MENU_TIME_SALE_SAVE_PAYLOAD_SCHEMA_VERSION,
      mode: "merge",
      entries: Array.from(entriesByKey.values()).filter(shouldIncludeMenuTimeSaleSaveEntry),
      deletedPromotionIds: [],
    };

    return JSON.stringify(payload);
  }, [canManageTimeSales, cafeAStarterReset, itemBasicDrafts, timeSales]);

  useEffect(() => {
    if (hasRestoredBuilderState) return;

    const focusedItemId = new URLSearchParams(window.location.search).get("editingItemId") ?? "";
    const savedBuilderState = readMenuBuilderState(menuId);
    const targetEditingItemId = focusedItemId || savedBuilderState.editingItemId || "";
    const savedItem = targetEditingItemId
      ? draftedItems.find((item) => item.id === targetEditingItemId)
      : null;
    const savedItemCategory = savedItem ? draftedCategories.find((category) => category.id === savedItem.category_id) : null;

    const timeoutId = window.setTimeout(() => {
      if (savedItem && savedItemCategory) {
        if (savedItemCategory.menu_page_id) setSelectedPageId(savedItemCategory.menu_page_id);
        setSelectedCategoryId(savedItemCategory.id);
        setEditingItemId(savedItem.id);
        setExpandedPageIds(new Set(savedItemCategory.menu_page_id ? [savedItemCategory.menu_page_id] : []));
        setExpandedCategoryIds(new Set([savedItemCategory.id]));
        setHasRestoredBuilderState(true);
        return;
      }

      const nextPageId =
        canManagePages && savedBuilderState.selectedPageId && sortedPages.some((page) => page.id === savedBuilderState.selectedPageId)
          ? savedBuilderState.selectedPageId
          : sortedPages.find((page) => page.visible)?.id ?? sortedPages[0]?.id ?? "";
      const categoriesForNextPage = nextPageId
        ? sortCategories(draftedCategories.filter((category) => category.menu_page_id === nextPageId))
        : [];
      const nextCategoryId =
        savedBuilderState.selectedCategoryId && categoriesForNextPage.some((category) => category.id === savedBuilderState.selectedCategoryId)
          ? savedBuilderState.selectedCategoryId
          : categoriesForNextPage.find((category) => category.visible)?.id ?? categoriesForNextPage[0]?.id ?? "";

      setSelectedPageId(nextPageId);
      setSelectedCategoryId(nextCategoryId);
      setExpandedPageIds(new Set(nextPageId ? [nextPageId] : []));
      setExpandedCategoryIds(new Set(nextCategoryId ? [nextCategoryId] : []));
      setHasRestoredBuilderState(true);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [canManagePages, draftedCategories, draftedItems, hasRestoredBuilderState, menuId, sortedPages]);

  useEffect(() => {
    try {
      writeCompatibleSessionStorage(
        window.sessionStorage,
        artimenuSessionStorageKeys.menuEditorBuilder(menuId),
        JSON.stringify({
          selectedPageId: visiblePageId,
          selectedCategoryId: visibleCategoryId,
          editingItemId,
        })
      );
    } catch {
      // Session storage can be unavailable in private browsing or strict modes.
    }
  }, [menuId, visiblePageId, visibleCategoryId, editingItemId]);

  useEffect(() => {
    if (!isCreatingItem) return;

    const formElement = newItemFormRef.current;
    if (!formElement) return;

    formElement.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const nameInput = formElement.querySelector<HTMLInputElement>('input[name="item_name"]');
    window.setTimeout(() => nameInput?.focus(), 120);
  }, [isCreatingItem]);

  useLayoutEffect(() => {
    const origin = mobileItemOrigin.current;
    if (editingItemId || !origin) return;
    mobileItemOrigin.current = null;
    if (!window.matchMedia(MOBILE_ITEM_EDITOR_QUERY).matches) return;

    const returnTarget = origin.trigger?.isConnected ? origin.trigger : structureRef.current;
    returnTarget?.focus({ preventScroll: true });
    window.scrollTo({ top: origin.scrollY, behavior: "instant" });
  }, [editingItemId]);

  function clearFinalSaveSummary() {
    if (finalSaveError) setDismissedFinalSaveError(finalSaveError);
  }

  function markMenuManagementDirty() {
    clearFinalSaveSummary();
    setMenuManagementDirtyState({ dirty: true, saveMessage: finalSaveMessage ?? null });
  }

  const markMenuManagementApplied = useCallback((successMessage: string) => {
    setMenuManagementDirtyState({ dirty: false, saveMessage: successMessage });
  }, []);

  function requestBasicFinalSave() {
    if (basicFinalSavePending) return;
    if (isAubeTable && basicEditor) {
      // A 코스 is ordered as a whole for its price, so an edited course needs a price above 0 before saving.
      const unpricedCourse = draftedCategories.find((category) => categoryBasicDrafts[category.id] && isDiningCourse(category) && !(Number(category.course_price) > 0));
      if (unpricedCourse) {
        toast.error(`'${unpricedCourse.name}' 코스의 가격을 입력해 주세요. 가격 없이 쓰려면 종류를 일반 카테고리로 바꿔 주세요.`);
        selectCategory(unpricedCourse.menu_page_id ?? visiblePageId, unpricedCourse.id);
        return;
      }
      // A course's order options are checked before saving (empty names, duplicates), like a menu item's.
      for (const category of draftedCategories) {
        const groups = categoryBasicDrafts[category.id]?.courseOrderGroups;
        if (!groups?.length || !isDiningCourse(category)) continue;
        try { parseCourseOrderGroups(groups); } catch (error) {
          toast.error(`'${category.name}' 코스의 주문 옵션: ${error instanceof Error ? error.message : "설정을 확인해 주세요."}`);
          selectCategory(category.menu_page_id ?? visiblePageId, category.id);
          return;
        }
      }
      // Outside a priced course a menu is ordered for its own price, so an edited menu there needs one (a 0원 menu would
      // show no price yet be orderable for free, e.g. after moving it out of a course).
      const pricedCourseIds = new Set(draftedCategories.filter((category) => isDiningCourse(category) && Number(category.course_price) > 0).map((category) => category.id));
      const unpricedItemId = Array.from(new Set([...Object.keys(itemBasicDrafts), ...Object.keys(pendingItemDrafts)])).find((id) => {
        const draft = pendingItemDrafts[id] ?? itemBasicDrafts[id];
        if (!draft || deletedItemIds.has(id)) return false;
        if (draft.categoryId && pricedCourseIds.has(draft.categoryId)) return false;
        if (draft.priceVisible === false || draft.priceLabel.trim()) return false;
        // Read option prices the way the save does: Glass / Bottle style columns fall back to the saved option prices
        // when the draft holds none of its own.
        const sourceItem = draftedItems.find((item) => item.id === id);
        const optionPrices = sourceItem
          ? getCategoryPriceOptionsForItem(sourceItem, draft, usesLegacyCategoryPriceOptionColumns ? getCategoryPriceOptionLabels(draft.categoryId ?? sourceItem.category_id ?? "") : [])
          : draft.priceOptions;
        if (optionPrices?.some((option) => Number(option.price) > 0 || option.priceLabel.trim())) return false;
        // Categories with price option columns (e.g. Glass / Bottle) keep their prices in priceColumnValues, not priceOptions.
        if (draft.priceColumnValues?.some((value) => Number(value.price) > 0)) return false;
        return !(Number(draft.price) > 0);
      });
      if (unpricedItemId) {
        const draft = pendingItemDrafts[unpricedItemId] ?? itemBasicDrafts[unpricedItemId];
        toast.error(`'${draft.name || "이름 없는 메뉴"}'의 가격을 입력해 주세요. 코스 밖의 메뉴는 이 가격으로 주문돼요.`);
        selectItem(draft.pageId ?? visiblePageId, draft.categoryId ?? "", unpricedItemId);
        return;
      }
      // Same for untouched menus of a group that was just changed from 코스 to 일반 카테고리.
      const unpricedMovedItem = draftedItems.find((item) => item.category_id && categoryBasicDrafts[item.category_id] && !pricedCourseIds.has(item.category_id)
        && !itemBasicDrafts[item.id] && !pendingItemDrafts[item.id] && item.price_visible !== false && !item.price_label?.trim()
        && !priceOptions.some((option) => option.menu_item_id === item.id) && !(Number(item.price) > 0));
      if (unpricedMovedItem) {
        toast.error(`'${unpricedMovedItem.name}'의 가격을 입력해 주세요. 일반 카테고리의 메뉴는 이 가격으로 주문돼요.`);
        selectItem(unpricedMovedItem.menu_page_id ?? visiblePageId, unpricedMovedItem.category_id ?? "", unpricedMovedItem.id);
        return;
      }
    }
    if (canManageCategoryPriceColumns) {
      // An edited menu in a category with option columns needs at least one column price (a menu that only has an old
      // base price keeps it until its columns are filled).
      const unpricedItemId = Object.entries({ ...itemBasicDrafts, ...pendingItemDrafts }).find(([id, draft]) => {
        if (!draft || deletedItemIds.has(id)) return false;
        const savedItem = items.find((entry) => entry.id === id);
        const values = getItemPriceColumnValuesForColumns(draft.priceColumnValues ?? savedItem?.priceColumnValues, getCategoryPriceColumns(draft.categoryId ?? savedItem?.category_id ?? ""));
        return values.length > 0
          && getOptionColumnPriceState({ values, savedValues: savedItem?.priceColumnValues, basePrice: draft.price, basePriceLabel: draft.priceLabel }) === "missing";
      })?.[0];
      if (unpricedItemId) {
        const draft = pendingItemDrafts[unpricedItemId] ?? itemBasicDrafts[unpricedItemId];
        toast.error(`'${draft.name || "이름 없는 메뉴"}'의 옵션별 가격을 하나 이상 입력해 주세요.`);
        selectItem(draft.pageId ?? visiblePageId, draft.categoryId ?? "", unpricedItemId);
        return;
      }
    }
    setBasicFinalSavePending(true);
    setItemBasicDrafts(current => ({
      ...current,
      ...Object.fromEntries(Object.entries(pendingItemDrafts).filter(([id]) => id !== editingItemId)),
    }));
    requestAnimationFrame(() => {
      const form = document.getElementById(`menu-management-final-save-${menuId}`) as HTMLFormElement | null;
      if (form) form.requestSubmit();
      else setBasicFinalSavePending(false);
    });
  }

  function updatePcTabletLayoutModeDraft(nextMode: PcTabletLayoutMode) {
    setPcTabletLayoutModeDraft(nextMode);
    markMenuManagementDirty();
  }

  function updatePriceDisplayModeDraft(nextMode: PriceDisplayMode) {
    setPriceDisplayModeDraft(nextMode);
    markMenuManagementDirty();
  }

  function resetModes() {
    clearFinalSaveSummary();
    setEditingPageId("");
    setEditingCategoryId("");
    setEditingItemId("");
    setSelectedWidgetId("");
    setActiveWidgetEditor(null);
    setItemEditorEntryMode("list");
    setIsCreatingPage(false);
    setIsCreatingCategory(false);
    setIsCreatingItem(false);
    setDraftTarget(null);
    setConfirmingDeleteKey("");
    setPageDraftFeedback("");
    setCategoryDraftFeedback("");
    setItemDraftFeedback("");
  }

  function closeMenuCleanupDialog() {
    setIsMenuCleanupOpen(false);
    setMenuCleanupResult(null);
    setIsMenuCleanupRunning(false);
    setIsMenuCleanupReplaceConfirming(false);
    setMenuCleanupApplyMode(null);
  }

  async function runAiMenuCleanup() {
    const rawText = menuCleanupText.trim();

    if (!rawText) {
      toast.error("정리할 메뉴 내용을 입력해 주세요.");
      return;
    }

    if (rawText.length < 8) {
      toast.error("정리할 메뉴 내용을 조금 더 입력해 주세요.");
      return;
    }

    if (rawText.length > 4000) {
      toast.error("입력 내용이 너무 길어요. 4,000자 이하로 입력해 주세요.");
      return;
    }

    if (localAiMenuCleanupUsage.used >= localAiMenuCleanupUsage.limit) {
      toast.error(`AI 크레딧이 부족해요. AI 메뉴 정리는 3크레딧이 필요해요. 현재 보유 AI 크레딧: ${Math.max(0, localAiMenuCleanupUsage.limit - localAiMenuCleanupUsage.used)}개`);
      return;
    }

    setIsMenuCleanupRunning(true);

    try {
      const result = await generateAiMenuCleanupAction({
        menuId,
        rawText,
        serviceType: labels.itemLabel === "서비스" ? "service" : "menu",
      });

      if (!result.ok) {
        toast.error(result.message);
        if (result.usage) setLocalAiMenuCleanupUsage(result.usage);
        return;
      }

      setMenuCleanupResult(result.data);
      setLocalAiMenuCleanupUsage(result.usage);
      toast.success(result.message);
    } catch {
      toast.error("AI 메뉴 정리 중 오류가 발생했어요. 다시 시도해 주세요.");
    } finally {
      setIsMenuCleanupRunning(false);
    }
  }

  function getCleanedAiMenuCategories() {
    return (menuCleanupResult?.categories ?? [])
      .map((category) => ({
        ...category,
        name: category.name.trim(),
        description: category.description.trim(),
        items: category.items.filter((item) => item.name.trim()),
      }))
      .filter((category) => category.name && category.items.length > 0);
  }

  function getAiCleanupItemDraft(item: AiMenuCleanupItem, categoryId: string, sortOrder: number): ItemBasicDraft {
    const price = typeof item.price === "number" && Number.isFinite(item.price) ? String(Math.max(0, Math.floor(item.price))) : "";
    const priceLabel = item.price_label.trim() || (price ? "" : "문의");

    return {
      categoryId,
      isNew: true,
      imageUrl: null,
      imagePath: null,
      imageAction: "keep",
      name: item.name.trim().slice(0, MENU_FIELD_LIMITS.menuItems.name),
      setName: "",
      description: capabilities.itemDescription ? item.description.trim().slice(0, MENU_FIELD_LIMITS.menuItems.description) : "",
      originInfo: "",
      price,
      priceLabel: priceLabel.slice(0, MENU_FIELD_LIMITS.menuItems.priceLabel),
      badgeLabel: capabilities.itemBadges ? item.badge_label.trim().slice(0, MENU_BADGE_MAX_LENGTH) : "",
      visible: true,
      sortOrder,
      priceVisible: true,
      portionLabel: "",
      portionVisible: false,
      traitsVisible: false,
      traitDrafts: [],
    };
  }

  function getAiCleanupItemDraftWithName(item: AiMenuCleanupItem, categoryId: string, sortOrder: number, name: string): ItemBasicDraft {
    return {
      ...getAiCleanupItemDraft(item, categoryId, sortOrder),
      name: name.slice(0, MENU_FIELD_LIMITS.menuItems.name),
    };
  }

  function validateAiMenuCleanupResultForApply(categoriesToApply: AiMenuCleanupCategory[]) {
    const itemCount = categoriesToApply.reduce((count, category) => count + category.items.length, 0);
    if (categoriesToApply.length === 0 || itemCount === 0) {
      toast.error("메뉴 관리에 적용할 항목이 없어요.");
      return false;
    }

    if (categoriesToApply.length > MENU_LIMITS.maxCategoriesPerPage) {
      toast.error(`AI 정리 결과의 ${josa(labels.categoryLabel, "이")} ${categoriesToApply.length}개예요. ${josa(labels.categoryLabel, "은")} 최대 ${MENU_LIMITS.maxCategoriesPerPage}개까지 등록할 수 있어요.`);
      return false;
    }

    const overflowingCategory = categoriesToApply.find((category) => category.items.length > MENU_LIMITS.maxItemsPerCategory);
    if (overflowingCategory) {
      toast.error(`"${overflowingCategory.name}"에는 ${josa(labels.itemLabel, "을")} 최대 ${MENU_LIMITS.maxItemsPerCategory}개까지 추가할 수 있어요.`);
      return false;
    }

    if (itemCount > MENU_LIMITS.maxItemsPerSite) {
      toast.error(`한 메뉴판에는 ${josa(labels.itemLabel, "을")} 최대 ${MENU_LIMITS.maxItemsPerSite}개까지 등록할 수 있어요.`);
      return false;
    }

    return true;
  }

  function applyAiMenuCleanupAppendResult() {
    if (menuCleanupApplyMode) return;
    setMenuCleanupApplyMode("append-current");
    const categoriesToAdd = getCleanedAiMenuCategories();
    if (!validateAiMenuCleanupResultForApply(categoriesToAdd)) {
      setMenuCleanupApplyMode(null);
      return;
    }

    const itemsToAddCount = categoriesToAdd.reduce((count, category) => count + category.items.length, 0);
    const targetPage = selectedPage ?? sortedPages.find((page) => page.visible) ?? sortedPages[0] ?? null;
    const shouldCreatePage = !targetPage;
    if (shouldCreatePage && sortedPages.length >= MENU_LIMITS.maxPagesPerSite) {
      toast.error(`${josa(labels.pageLabel, "은")} 최대 ${MENU_LIMITS.maxPagesPerSite}개까지 추가할 수 있어요.`);
      setMenuCleanupApplyMode(null);
      return;
    }

    const targetPageId = targetPage?.id ?? `temp-page-ai-cleanup-${Date.now()}`;
    const targetPageCategories = sortCategories(draftedCategories.filter((category) => category.menu_page_id === targetPageId));
    const nextCategoryCount = targetPageCategories.length + categoriesToAdd.length;
    if (nextCategoryCount > MENU_LIMITS.maxCategoriesPerPage) {
      toast.error(`현재 메뉴판에는 카테고리를 최대 ${MENU_LIMITS.maxCategoriesPerPage}개까지 등록할 수 있어요. 현재 ${targetPageCategories.length}개가 등록되어 있고, AI 정리 결과 ${categoriesToAdd.length}개를 추가하면 총 ${nextCategoryCount}개가 돼요.`);
      setMenuCleanupApplyMode(null);
      return;
    }

    if (draftedItems.length + itemsToAddCount > MENU_LIMITS.maxItemsPerSite) {
      toast.error(`한 메뉴판에는 ${josa(labels.itemLabel, "을")} 최대 ${MENU_LIMITS.maxItemsPerSite}개까지 등록할 수 있어요.`);
      setMenuCleanupApplyMode(null);
      return;
    }

    const seed = Date.now();
    const newCategoryIds = categoriesToAdd.map((_, index) => `temp-category-ai-cleanup-${seed}-${index + 1}`);
    const categoryNamesForAppend = targetPageCategories.map((category) => category.name);
    const categoriesWithUniqueNames = categoriesToAdd.map((category) => {
      const uniqueName = getUniqueName(category.name, categoryNamesForAppend);
      categoryNamesForAppend.push(uniqueName);
      return { ...category, name: uniqueName };
    });

    if (shouldCreatePage) {
      setPageBasicDrafts((currentDrafts) => ({
        ...currentDrafts,
        [targetPageId]: {
          isNew: true,
          title: labels.pageLabel === "가격표 페이지" ? "가격표" : "메뉴",
          description: "",
          descriptionVisible: false,
          visible: true,
          sortOrder: 0,
          displaySettings: DEFAULT_MENU_PAGE_DISPLAY_SETTINGS,
        },
      }));
    }

    setCategoryBasicDrafts((currentDrafts) => {
      const nextDrafts = { ...currentDrafts };
      targetPageCategories.forEach((category, index) => {
        nextDrafts[category.id] = {
          isNew: nextDrafts[category.id]?.isNew,
          pageId: nextDrafts[category.id]?.pageId ?? category.menu_page_id ?? undefined,
          name: nextDrafts[category.id]?.name ?? category.name,
          description: nextDrafts[category.id]?.description ?? category.description ?? "",
          descriptionVisible: nextDrafts[category.id]?.descriptionVisible ?? category.description_visible,
          visible: nextDrafts[category.id]?.visible ?? category.visible,
          sortOrder: index + categoriesToAdd.length,
        };
      });

      categoriesWithUniqueNames.forEach((category, index) => {
        nextDrafts[newCategoryIds[index]] = {
          isNew: true,
          pageId: targetPageId,
          name: category.name,
          description: capabilities.categoryDescription ? category.description : "",
          descriptionVisible: Boolean(capabilities.categoryDescription && category.description),
          visible: true,
          sortOrder: index,
        };
      });

      return nextDrafts;
    });

    setItemBasicDrafts((currentDrafts) => {
      const nextDrafts = { ...currentDrafts };

      categoriesWithUniqueNames.forEach((category, categoryIndex) => {
        const categoryId = newCategoryIds[categoryIndex];
        const itemNamesForCategory: string[] = [];
        category.items.forEach((item, itemIndex) => {
          const itemId = `temp-item-ai-cleanup-${seed}-${categoryIndex + 1}-${itemIndex + 1}`;
          const itemName = getUniqueName(item.name, itemNamesForCategory);
          itemNamesForCategory.push(itemName);
          nextDrafts[itemId] = getAiCleanupItemDraftWithName(item, categoryId, itemIndex, itemName);
        });
      });

      return nextDrafts;
    });

    setContentBlockDraftsByPageId((currentDrafts) => {
      const withPage = shouldCreatePage ? addPageContentBlockList(currentDrafts, targetPageId) : currentDrafts;
      return prependCategoryContentBlocks(withPage, {
        pageId: targetPageId,
        categories: newCategoryIds.map((categoryId) => ({ id: categoryId, visible: true })),
      });
    });

    resetModes();
    setSelectedPageId(targetPageId);
    setSelectedCategoryId(newCategoryIds[0] ?? "");
    setExpandedPageIds(new Set([targetPageId]));
    setExpandedCategoryIds(new Set(newCategoryIds[0] ? [newCategoryIds[0]] : []));
    markMenuManagementDirty();
    closeMenuCleanupDialog();
    toast.success("AI가 정리한 메뉴가 현재 메뉴판에 임시 추가됐어요. 저장 후 공개 메뉴판에 반영돼요.");
  }

  function applyAiMenuCleanupNewPageResult() {
    if (!canManagePages) return;
    if (menuCleanupApplyMode) return;
    setMenuCleanupApplyMode("append-new");
    const categoriesToAdd = getCleanedAiMenuCategories();
    if (!validateAiMenuCleanupResultForApply(categoriesToAdd)) {
      setMenuCleanupApplyMode(null);
      return;
    }

    if (sortedPages.length >= MENU_LIMITS.maxPagesPerSite) {
      toast.error(`${josa(labels.pageLabel, "은")} 최대 ${MENU_LIMITS.maxPagesPerSite}개까지 추가할 수 있어요.`);
      setMenuCleanupApplyMode(null);
      return;
    }

    const seed = Date.now();
    const pageId = `temp-page-ai-cleanup-new-${seed}`;
    const pageTitle = getUniqueName("AI 정리 메뉴", sortedPages.map((page) => getMenuPageTitle(page)));
    const newCategoryIds = categoriesToAdd.map((_, index) => `temp-category-ai-cleanup-new-${seed}-${index + 1}`);
    const categoryNamesForNewPage: string[] = [];
    const categoriesWithUniqueNames = categoriesToAdd.map((category) => {
      const uniqueName = getUniqueName(category.name, categoryNamesForNewPage);
      categoryNamesForNewPage.push(uniqueName);
      return { ...category, name: uniqueName };
    });

    setPageBasicDrafts((currentDrafts) => ({
      ...sortedPages.reduce<Record<string, PageBasicDraft>>((drafts, page, index) => {
        drafts[page.id] = {
          isNew: currentDrafts[page.id]?.isNew,
          title: currentDrafts[page.id]?.title ?? page.title,
          description: currentDrafts[page.id]?.description ?? page.description ?? "",
          descriptionVisible: currentDrafts[page.id]?.descriptionVisible ?? page.description_visible,
          visible: currentDrafts[page.id]?.visible ?? page.visible,
          sortOrder: index + 1,
          displaySettings: currentDrafts[page.id]?.displaySettings ?? normalizeMenuPageDisplaySettings(page.display_settings),
        };
        return drafts;
      }, {}),
      [pageId]: {
        isNew: true,
        title: pageTitle,
        description: "",
        descriptionVisible: false,
        visible: true,
        sortOrder: 0,
        displaySettings: DEFAULT_MENU_PAGE_DISPLAY_SETTINGS,
      },
    }));

    setCategoryBasicDrafts((currentDrafts) => {
      const nextDrafts = { ...currentDrafts };
      categoriesWithUniqueNames.forEach((category, index) => {
        nextDrafts[newCategoryIds[index]] = {
          isNew: true,
          pageId,
          name: category.name,
          description: capabilities.categoryDescription ? category.description : "",
          descriptionVisible: Boolean(capabilities.categoryDescription && category.description),
          visible: true,
          sortOrder: index,
        };
      });
      return nextDrafts;
    });

    setItemBasicDrafts((currentDrafts) => {
      const nextDrafts = { ...currentDrafts };
      categoriesWithUniqueNames.forEach((category, categoryIndex) => {
        const categoryId = newCategoryIds[categoryIndex];
        const itemNamesForCategory: string[] = [];
        category.items.forEach((item, itemIndex) => {
          const itemId = `temp-item-ai-cleanup-new-${seed}-${categoryIndex + 1}-${itemIndex + 1}`;
          const itemName = getUniqueName(item.name, itemNamesForCategory);
          itemNamesForCategory.push(itemName);
          nextDrafts[itemId] = getAiCleanupItemDraftWithName(item, categoryId, itemIndex, itemName);
        });
      });
      return nextDrafts;
    });

    setContentBlockDraftsByPageId((currentDrafts) =>
      addPageContentBlockList(
        currentDrafts,
        pageId,
        createCategoryContentBlocksForPage(
          pageId,
          newCategoryIds.map((categoryId, index) => ({
            id: categoryId,
            menuPageId: pageId,
            sortOrder: index,
            visible: true,
          })),
        ),
      )
    );

    resetModes();
    setSelectedPageId(pageId);
    setSelectedCategoryId(newCategoryIds[0] ?? "");
    setExpandedPageIds(new Set([pageId]));
    setExpandedCategoryIds(new Set(newCategoryIds[0] ? [newCategoryIds[0]] : []));
    markMenuManagementDirty();
    closeMenuCleanupDialog();
    toast.success("AI가 정리한 메뉴가 새 페이지에 임시 추가됐어요. 저장 후 공개 메뉴판에 반영돼요.");
  }

  function applyAiMenuCleanupReplaceResult() {
    if (menuCleanupApplyMode) return;
    setMenuCleanupApplyMode("replace");
    const categoriesToReplace = getCleanedAiMenuCategories();
    if (!validateAiMenuCleanupResultForApply(categoriesToReplace)) {
      setMenuCleanupApplyMode(null);
      return;
    }

    const seed = Date.now();
    const pageId = `temp-page-ai-cleanup-replace-${seed}`;
    const pageTitle = selectedPage ? getMenuPageTitle(selectedPage) : labels.pageLabel === "가격표 페이지" ? "가격표" : "메뉴 페이지 1";
    const nextPageDrafts: Record<string, PageBasicDraft> = {
      [pageId]: {
        isNew: true,
        title: pageTitle || "메뉴 페이지 1",
        description: "",
        descriptionVisible: false,
        visible: true,
        sortOrder: 0,
        displaySettings: DEFAULT_MENU_PAGE_DISPLAY_SETTINGS,
      },
    };
    const nextCategoryDrafts: Record<string, CategoryBasicDraft> = {};
    const nextItemDrafts: Record<string, ItemBasicDraft> = {};
    const firstCategoryId = categoriesToReplace.length > 0 ? `temp-category-ai-cleanup-replace-${seed}-1` : "";

    categoriesToReplace.forEach((category, categoryIndex) => {
      const categoryId = `temp-category-ai-cleanup-replace-${seed}-${categoryIndex + 1}`;
      nextCategoryDrafts[categoryId] = {
        isNew: true,
        pageId,
        name: category.name,
        description: capabilities.categoryDescription ? category.description : "",
        descriptionVisible: Boolean(capabilities.categoryDescription && category.description),
        visible: true,
        sortOrder: categoryIndex,
      };

      category.items.forEach((item, itemIndex) => {
        const itemId = `temp-item-ai-cleanup-replace-${seed}-${categoryIndex + 1}-${itemIndex + 1}`;
        nextItemDrafts[itemId] = getAiCleanupItemDraft(item, categoryId, itemIndex);
      });
    });

    setPageBasicDrafts(nextPageDrafts);
    setCategoryBasicDrafts(nextCategoryDrafts);
    setItemBasicDrafts(nextItemDrafts);
    setPendingItemDrafts({});
    setWidgetDraftsById({});
    setContentBlockDraftsByPageId(
      createCategoryOnlyContentBlockDraftsByPageId({
        pages: [{ id: pageId }],
        categories: Object.entries(nextCategoryDrafts).map(([id, draft]) => ({
          id,
          menuPageId: draft.pageId ?? "",
          sortOrder: draft.sortOrder,
          visible: draft.visible ?? true,
        })),
      })
    );
    setDeletedWidgetIds(new Set(Object.keys(widgetDraftsById)));
    setDeletedPageIds(new Set(menuPages.map((page) => page.id)));
    setDeletedCategoryIds(new Set(categories.map((category) => category.id)));
    setDeletedItemIds(new Set(items.map((item) => item.id)));
    resetModes();
    setSelectedPageId(pageId);
    setSelectedCategoryId(firstCategoryId);
    setExpandedPageIds(new Set([pageId]));
    setExpandedCategoryIds(new Set(firstCategoryId ? [firstCategoryId] : []));
    markMenuManagementDirty();
    closeMenuCleanupDialog();
    toast.success("AI가 정리한 메뉴로 임시 교체됐어요. 저장 후 공개 메뉴판에 반영돼요.");
  }

  /** Asks in our popup before unfinished input is lost. Returns false while asking; `proceed` runs the same action again on yes. */
  function confirmDiscardDraft(proceed: () => void): boolean {
    if (discardAccepted.current) return true;
    let message: string | null = null;
    if (activeWidgetEditor && hasWidgetEditorChanges(activeWidgetEditor)) {
      message = "저장하지 않은 위젯 수정 내용이 있어요. 이동하면 입력한 내용이 사라져요.";
      if (basicEditor) {
        // Like menus and categories, a complete widget keeps its edits when you move on; only an incomplete one asks.
        const draft = cloneMenuWidgetDraft(activeWidgetEditor.draft);
        draft.settings.placement = getEffectiveWidgetPlacement(templateKey, draft.settings.placement);
        if (validateMenuWidgetDraft(draft).valid && commitActiveWidgetEditor(false)) return true;
        message = "이 위젯에는 아직 채워야 할 내용이 있어요. 이동하면 입력한 내용이 사라져요.";
      }
    } else if (draftTarget) {
      message = "저장하지 않은 새 항목이 있어요. 이동하면 입력한 내용이 사라져요.";
    }
    if (!message) return true;
    void askDiscard({ title: "저장하지 않고 이동할까요?", message, confirmLabel: "저장하지 않고 이동", cancelLabel: "계속 편집" }).then(ok => {
      if (!ok) return;
      discardAccepted.current = true;
      try { proceed(); } finally { discardAccepted.current = false; }
    });
    return false;
  }

  function updateDraftTitle(title: string) {
    clearFinalSaveSummary();
    setDraftTarget((currentDraft) => (currentDraft ? { ...currentDraft, title } : currentDraft));
  }

  function updateDraftTargetDetails(patch: Partial<PageBasicDraft & CategoryBasicDraft>) {
    clearFinalSaveSummary();
    setDraftTarget((currentDraft) => (currentDraft ? { ...currentDraft, ...patch } : currentDraft));
  }

  function updatePageBasicDraft(pageId: string, patch: Partial<PageBasicDraft>) {
    clearFinalSaveSummary();
    const sourcePage = draftedPages.find((page) => page.id === pageId) ?? menuPages.find((page) => page.id === pageId);
    setPageBasicDrafts((currentDrafts) => ({
      ...currentDrafts,
      [pageId]: {
        isNew: currentDrafts[pageId]?.isNew,
        title: currentDrafts[pageId]?.title ?? sourcePage?.title ?? "",
        description: currentDrafts[pageId]?.description ?? sourcePage?.description ?? "",
        descriptionVisible: currentDrafts[pageId]?.descriptionVisible ?? sourcePage?.description_visible ?? false,
        visible: currentDrafts[pageId]?.visible ?? sourcePage?.visible ?? true,
        sortOrder: currentDrafts[pageId]?.sortOrder ?? sourcePage?.sort_order ?? 0,
        displaySettings: currentDrafts[pageId]?.displaySettings ?? normalizeMenuPageDisplaySettings(sourcePage?.display_settings),
        ...patch,
      },
    }));
  }

  function updateCategoryBasicDraft(categoryId: string, patch: Partial<CategoryBasicDraft>) {
    clearFinalSaveSummary();
    if (basicEditor) markMenuManagementDirty();
    const sourceCategory = draftedCategories.find((category) => category.id === categoryId) ?? categories.find((category) => category.id === categoryId);
    const currentPageId = categoryBasicDrafts[categoryId]?.pageId ?? sourceCategory?.menu_page_id ?? visiblePageId;
    if (patch.pageId && patch.pageId !== currentPageId) {
      setContentBlockDraftsByPageId((currentDrafts) =>
        moveCategoryContentBlock(currentDrafts, {
          categoryId,
          targetPageId: patch.pageId ?? "",
          visible: patch.visible ?? categoryBasicDrafts[categoryId]?.visible ?? sourceCategory?.visible ?? true,
        })
      );
    } else if (patch.visible != null) {
      setContentBlockDraftsByPageId((currentDrafts) =>
        updateCategoryContentBlockVisibility(currentDrafts, {
          categoryId,
          visible: patch.visible ?? true,
        })
      );
    }
    setCategoryBasicDrafts((currentDrafts) => ({
      ...currentDrafts,
      [categoryId]: {
        isNew: currentDrafts[categoryId]?.isNew,
        name: currentDrafts[categoryId]?.name ?? sourceCategory?.name ?? "",
        pageId: currentDrafts[categoryId]?.pageId ?? sourceCategory?.menu_page_id ?? visiblePageId,
        description: currentDrafts[categoryId]?.description ?? sourceCategory?.description ?? "",
        descriptionVisible: currentDrafts[categoryId]?.descriptionVisible ?? sourceCategory?.description_visible ?? false,
        visible: currentDrafts[categoryId]?.visible ?? sourceCategory?.visible ?? true,
        sortOrder: currentDrafts[categoryId]?.sortOrder ?? sourceCategory?.sort_order ?? 0,
        priceOptionLabels: currentDrafts[categoryId]?.priceOptionLabels,
        allowCourseOrderRequest: currentDrafts[categoryId]?.allowCourseOrderRequest ?? sourceCategory?.allow_course_order_request,
        courseOrderGroups: currentDrafts[categoryId]?.courseOrderGroups ?? readCourseOrderGroups(sourceCategory?.course_order_groups),
        ...patch,
      },
    }));
  }

  function getItemDraftBase(itemId: string): ItemBasicDraft {
    const committedDraft = itemBasicDrafts[itemId];
    if (committedDraft) return committedDraft;

    const sourceItem = items.find((item) => item.id === itemId) ?? draftedItems.find((item) => item.id === itemId);
    return {
      categoryId: sourceItem?.category_id ?? visibleCategoryId ?? undefined,
      pageId: sourceItem?.menu_page_id ?? visiblePageId ?? undefined,
      isNew: false,
      imageUrl: sourceItem?.image_url ?? null,
      imagePath: sourceItem?.image_path ?? null,
      imageAction: "keep",
      name: sourceItem?.name ?? "",
      setName: sourceItem?.set_name ?? "",
      description: sourceItem?.description ?? "",
      originInfo: sourceItem?.origin_info ?? "",
      price: sourceItem?.price == null ? "" : String(sourceItem.price),
      priceLabel: sourceItem?.price_label ?? "",
      priceNote: sourceItem?.price_note ?? "",
      badgeLabel: sourceItem ? getMenuItemBadgeLabel(sourceItem) ?? "" : "",
      visible: sourceItem?.visible ?? true,
      sortOrder: sourceItem?.sort_order ?? itemsForCategory.length,
      priceVisible: sourceItem?.price_visible ?? true,
      portionLabel: sourceItem?.portion_label ?? "",
      portionVisible: sourceItem?.portion_visible ?? true,
      traitsVisible: sourceItem?.traits_visible ?? true,
      traitDrafts: toItemTraitDrafts(traits.filter((trait) => trait.menu_item_id === itemId)),
      priceOptions: priceOptions.filter((option) => option.menu_item_id === itemId).sort((a, b) => a.sort_order - b.sort_order).map(toDraftPriceOption),
      priceColumnValues: normalizeItemPriceColumnValueDrafts(sourceItem?.priceColumnValues),
      timeSale: itemBasicDrafts[itemId]?.timeSale,
    };
  }

  function buildItemOrderDraft(id: string, sortOrder: number, fallbackCategoryId?: string, sourceDrafts?: Record<string, ItemBasicDraft>): ItemBasicDraft {
    const existingDraft = sourceDrafts?.[id] ?? itemBasicDrafts[id];
    const sourceItem = draftedItems.find((entry) => entry.id === id) ?? items.find((entry) => entry.id === id);

    return {
      categoryId: existingDraft?.categoryId ?? sourceItem?.category_id ?? fallbackCategoryId,
      pageId: existingDraft?.pageId ?? sourceItem?.menu_page_id ?? visiblePageId ?? undefined,
      isNew: existingDraft?.isNew ?? false,
      imageUrl: existingDraft?.imageUrl ?? sourceItem?.image_url ?? null,
      imageEnabled: existingDraft?.imageEnabled,
      imagePath: existingDraft?.imagePath ?? sourceItem?.image_path ?? null,
      imageAction: existingDraft?.imageAction ?? "keep",
      name: existingDraft?.name ?? sourceItem?.name ?? "",
      setName: existingDraft?.setName ?? sourceItem?.set_name ?? "",
      description: existingDraft?.description ?? sourceItem?.description ?? "",
      originInfo: existingDraft?.originInfo ?? sourceItem?.origin_info ?? "",
      price: existingDraft?.price ?? (sourceItem?.price == null ? "" : String(sourceItem.price)),
      priceLabel: existingDraft?.priceLabel ?? sourceItem?.price_label ?? "",
      priceNote: existingDraft?.priceNote ?? sourceItem?.price_note ?? "",
      orderCustomization: existingDraft?.orderCustomization,
      badgeLabel: existingDraft?.badgeLabel ?? (sourceItem ? getMenuItemBadgeLabel(sourceItem) ?? "" : ""),
      visible: existingDraft?.visible ?? sourceItem?.visible ?? true,
      sortOrder,
      priceVisible: existingDraft?.priceVisible ?? sourceItem?.price_visible ?? true,
      portionLabel: existingDraft?.portionLabel ?? sourceItem?.portion_label ?? "",
      portionVisible: existingDraft?.portionVisible ?? sourceItem?.portion_visible ?? true,
      traitsVisible: existingDraft?.traitsVisible ?? sourceItem?.traits_visible ?? true,
      traitDrafts: existingDraft?.traitDrafts ?? toItemTraitDrafts(traits.filter((trait) => trait.menu_item_id === id)),
      priceOptions: existingDraft?.priceOptions ?? priceOptions.filter((option) => option.menu_item_id === id).sort((a, b) => a.sort_order - b.sort_order).map(toDraftPriceOption),
      priceColumnValues: existingDraft?.priceColumnValues ?? normalizeItemPriceColumnValueDrafts(sourceItem?.priceColumnValues),
      timeSale: existingDraft?.timeSale,
      badgeStyleKey: existingDraft?.badgeStyleKey,
      badgeBackgroundColor: existingDraft?.badgeBackgroundColor,
      badgeTextColor: existingDraft?.badgeTextColor,
      badgeBorderColor: existingDraft?.badgeBorderColor,
    };
  }

  function updatePendingItemDraft(itemId: string, patch: Partial<ItemBasicDraft>) {
    clearFinalSaveSummary();
    setItemDraftFeedback("");
    if (patch.badgeStyleKey) setItemBasicDrafts(currentDrafts => withoutOtherChipDrafts(currentDrafts, itemId, patch.badgeStyleKey));
    setPendingItemDrafts((currentDrafts) => ({
      ...withoutOtherChipDrafts(currentDrafts, itemId, patch.badgeStyleKey),
      [itemId]: {
        ...getItemDraftBase(itemId),
        ...currentDrafts[itemId],
        ...patch,
      },
    }));
  }

  function commitPendingItemDraft(itemId: string, commitPatch?: Partial<ItemBasicDraft>) {
    clearFinalSaveSummary();
    const appliedMessage = `수정 내용이 임시 반영됐어요. ${finalSaveLabel} 후 공개 메뉴판에 반영돼요.`;
    const pendingDraft = pendingItemDrafts[itemId]
      ? { ...pendingItemDrafts[itemId], ...commitPatch }
      : commitPatch
        ? { ...getItemDraftBase(itemId), ...commitPatch }
        : undefined;
    const isNewDraftCommit = !itemBasicDrafts[itemId];
    if (!pendingDraft) {
      if (itemBasicDrafts[itemId]) {
        const committedCategoryId = itemBasicDrafts[itemId]?.categoryId;
        if (committedCategoryId) setSelectedCategoryId(committedCategoryId);
        setIsCreatingItem(false);
        if (!basicEditor) toast.success(appliedMessage);
      }
      return;
    }

    const committedDraft = {
      ...getItemDraftBase(itemId),
      ...pendingDraft,
      sortOrder: isNewDraftCommit ? 0 : pendingDraft.sortOrder,
    };
    markMenuManagementDirty();

    setItemBasicDrafts((currentDrafts) => {
      const nextDrafts = { ...currentDrafts };

      if (isNewDraftCommit && committedDraft.categoryId) {
        sortItems(draftedItems.filter((item) => item.category_id === committedDraft.categoryId)).forEach((item, index) => {
          nextDrafts[item.id] = buildItemOrderDraft(item.id, index + 1, committedDraft.categoryId, nextDrafts);
        });
      }

      nextDrafts[itemId] = committedDraft;
      return nextDrafts;
    });
    setPendingItemDrafts((currentDrafts) => {
      const nextDrafts = { ...currentDrafts };
      delete nextDrafts[itemId];
      return nextDrafts;
    });
    setIsCreatingItem(false);
    const categoryId = committedDraft.categoryId;
    if (categoryId) {
      const committedCategory = draftedCategories.find((category) => category.id === categoryId);
      if (committedCategory) {
        if (committedCategory.menu_page_id) setSelectedPageId(committedCategory.menu_page_id);
        const pageId = committedCategory.menu_page_id;
        if (pageId) setExpandedPageIds((expanded) => new Set(basicEditor ? [...expanded, pageId] : [pageId]));
        else if (!basicEditor) setExpandedPageIds(new Set());
      }
      setSelectedCategoryId(categoryId);
      setExpandedCategoryIds((expanded) => new Set(basicEditor ? [...expanded, categoryId] : [categoryId]));
    }
    if (isNewDraftCommit) {
      setEditingItemId("");
      setDraftTarget(null);
    }
    setConfirmingDeleteKey("");
    const message = isNewDraftCommit
      ? `${labels.itemLabel === "서비스" ? "서비스가" : "아이템이"} 임시 추가됐어요. ${finalSaveLabel} 후 공개 메뉴판에 반영돼요.`
      : appliedMessage;
    if (!basicEditor) toast.success(message);
  }

  function toggleExpandedPage(pageId: string) {
    const isExpanded = expandedPageIds.has(pageId);

    setExpandedPageIds((currentIds) => {
      const nextIds = new Set(currentIds);
      if (isExpanded) {
        nextIds.delete(pageId);
      } else {
        nextIds.add(pageId);
      }
      return nextIds;
    });

    if (isExpanded) {
      const pageCategoryIds = new Set(draftedCategories.filter((category) => category.menu_page_id === pageId).map((category) => category.id));
      setExpandedCategoryIds((currentIds) => {
        const nextIds = new Set(currentIds);
        pageCategoryIds.forEach((categoryId) => nextIds.delete(categoryId));
        return nextIds;
      });

      const selectedChildIsInPage = Boolean(visibleCategoryId && pageCategoryIds.has(visibleCategoryId));
      const editingItemIsInPage = Boolean(
        editingItemId &&
        draftedItems.some((item) => item.id === editingItemId && item.category_id && pageCategoryIds.has(item.category_id))
      );
      if (selectedChildIsInPage || editingItemIsInPage) {
        resetModes();
        setSelectedPageId(pageId);
        setSelectedCategoryId("");
      }
    }
  }

  function toggleExpandedCategory(categoryId: string) {
    const isExpanded = expandedCategoryIds.has(categoryId);

    setExpandedCategoryIds((currentIds) => {
      const nextIds = new Set(currentIds);
      if (isExpanded) {
        nextIds.delete(categoryId);
      } else {
        nextIds.add(categoryId);
      }
      return nextIds;
    });

    if (isExpanded && editingItemId && draftedItems.some((item) => item.id === editingItemId && item.category_id === categoryId)) {
      resetModes();
      const category = draftedCategories.find((entry) => entry.id === categoryId);
      if (category?.menu_page_id) setSelectedPageId(category.menu_page_id);
      setSelectedCategoryId(categoryId);
    }
  }

  function moveId(ids: string[], draggedId: string, targetId: string) {
    if (draggedId === targetId) return ids;
    const nextIds = ids.filter((id) => id !== draggedId);
    const targetIndex = nextIds.indexOf(targetId);
    if (targetIndex < 0) return ids;
    nextIds.splice(targetIndex, 0, draggedId);
    return nextIds;
  }

  function applyPageOrderDraft(orderedIds: string[]) {
    markMenuManagementDirty();
    setPageBasicDrafts((currentDrafts) => {
      const nextDrafts = { ...currentDrafts };
      orderedIds.forEach((id, index) => {
        const page = menuPages.find((entry) => entry.id === id);
        nextDrafts[id] = {
          title: nextDrafts[id]?.title ?? page?.title ?? "",
          description: nextDrafts[id]?.description ?? page?.description ?? "",
          descriptionVisible: nextDrafts[id]?.descriptionVisible ?? page?.description_visible ?? false,
          visible: nextDrafts[id]?.visible ?? page?.visible ?? true,
          sortOrder: index,
          isNew: nextDrafts[id]?.isNew,
          displaySettings: nextDrafts[id]?.displaySettings ?? normalizeMenuPageDisplaySettings(page?.display_settings),
        };
      });
      return nextDrafts;
    });
  }

  function applyCategoryOrderDraft(orderedIds: string[], pageId = visiblePageId) {
    markMenuManagementDirty();
    setContentBlockDraftsByPageId((currentDrafts) =>
      reorderCategoryContentBlocks(currentDrafts, {
        pageId,
        orderedCategoryIds: orderedIds,
      })
    );
    setCategoryBasicDrafts((currentDrafts) => {
      const nextDrafts = { ...currentDrafts };
      orderedIds.forEach((id, index) => {
        const category = categories.find((entry) => entry.id === id);
        nextDrafts[id] = {
          isNew: nextDrafts[id]?.isNew,
          pageId: nextDrafts[id]?.pageId ?? category?.menu_page_id ?? pageId,
          name: nextDrafts[id]?.name ?? category?.name ?? "",
          description: nextDrafts[id]?.description ?? category?.description ?? "",
          descriptionVisible: nextDrafts[id]?.descriptionVisible ?? category?.description_visible ?? false,
          visible: nextDrafts[id]?.visible ?? category?.visible ?? true,
          sortOrder: index,
          priceOptionLabels: nextDrafts[id]?.priceOptionLabels,
          priceColumns: nextDrafts[id]?.priceColumns ?? normalizeCategoryPriceColumnDrafts(category?.priceColumns),
        };
      });
      return nextDrafts;
    });
  }

  function syncContentBlockSortOrders(blocks: readonly MenuEditorContentBlockDraft[], pageId: string) {
    setCategoryBasicDrafts((currentDrafts) => {
      const nextDrafts = { ...currentDrafts };
      blocks.forEach((block) => {
        if (block.blockType !== "category") return;
        const category = draftedCategories.find((entry) => entry.id === block.id) ?? categories.find((entry) => entry.id === block.id);
        nextDrafts[block.id] = {
          isNew: nextDrafts[block.id]?.isNew,
          pageId: nextDrafts[block.id]?.pageId ?? category?.menu_page_id ?? pageId,
          name: nextDrafts[block.id]?.name ?? category?.name ?? "",
          description: nextDrafts[block.id]?.description ?? category?.description ?? "",
          descriptionVisible: nextDrafts[block.id]?.descriptionVisible ?? category?.description_visible ?? false,
          visible: nextDrafts[block.id]?.visible ?? category?.visible ?? block.visible,
          sortOrder: block.sortOrder,
          priceOptionLabels: nextDrafts[block.id]?.priceOptionLabels,
          priceColumns: nextDrafts[block.id]?.priceColumns ?? normalizeCategoryPriceColumnDrafts(category?.priceColumns),
        };
      });
      return nextDrafts;
    });

    setWidgetDraftsById((currentDrafts) => {
      let changed = false;
      const nextDrafts = { ...currentDrafts };
      blocks.forEach((block) => {
        if (block.blockType !== "widget") return;
        const draft = nextDrafts[block.id];
        if (!draft) return;
        changed = true;
        nextDrafts[block.id] = {
          ...draft,
          menuPageId: pageId,
          sortOrder: block.sortOrder,
        };
      });
      return changed ? nextDrafts : currentDrafts;
    });

    setActiveWidgetEditor((currentEditor) => {
      if (!currentEditor) return currentEditor;
      const activeWidgetBlock = blocks.find((block) => block.blockType === "widget" && block.id === currentEditor.draft.id);
      if (!activeWidgetBlock) return currentEditor;
      return {
        ...currentEditor,
        draft: {
          ...currentEditor.draft,
          menuPageId: pageId,
          sortOrder: activeWidgetBlock.sortOrder,
        },
        baseDraft: currentEditor.baseDraft
          ? {
              ...currentEditor.baseDraft,
              menuPageId: pageId,
              sortOrder: activeWidgetBlock.sortOrder,
            }
          : currentEditor.baseDraft,
      };
    });
  }

  function applyItemOrderDraft(orderedIds: string[]) {
    markMenuManagementDirty();
    setItemBasicDrafts((currentDrafts) => {
      const nextDrafts = { ...currentDrafts };
      orderedIds.forEach((id, index) => {
        nextDrafts[id] = buildItemOrderDraft(id, index, undefined, nextDrafts);
      });
      return nextDrafts;
    });
  }

  function handlePageDrop(targetPageId: string) {
    if (!canManagePages) return;
    if (dragState?.type !== "page") return;
    const orderedIds = moveId(sortedPages.map((page) => page.id), dragState.id, targetPageId);
    setDragState(null);
    applyPageOrderDraft(orderedIds);
  }

  function handleContentBlockDrop(pageId: string, targetSortableId: MenuContentSortableId) {
    if (dragState?.type !== "contentBlock" || dragState.pageId !== pageId) return;
    const result = reorderMenuEditorContentBlocks(contentBlockDraftsByPageId, {
      menuPageId: pageId,
      templateKey, widgetDraftsById,
      activeSortableId: dragState.sortableId,
      overSortableId: targetSortableId,
    });
    setDragState(null);
    if (!result.ok || !result.changed) return;
    setContentBlockDraftsByPageId(result.state);
    syncContentBlockSortOrders(result.blocks, pageId);
    markMenuManagementDirty();
  }

  function handleItemDrop(categoryId: string, targetItemId: string) {
    if (dragState?.type !== "item" || dragState.categoryId !== categoryId) return;
    // categoryId "" = Dining menus placed on the page without a category; they reorder among their own page.
    const draggedPageId = draftedItems.find((item) => item.id === dragState.id)?.menu_page_id;
    const categoryItemIds = sortItems(draftedItems.filter((item) => categoryId ? item.category_id === categoryId : !item.category_id && item.menu_page_id === draggedPageId)).map((item) => item.id);
    const orderedIds = moveId(categoryItemIds, dragState.id, targetItemId);
    setDragState(null);
    applyItemOrderDraft(orderedIds);
  }

  function moveSelectedOrder(direction: -1 | 1) {
    if (!selectedOrderMoveTarget) return;
    const currentIndex = selectedOrderMoveTarget.siblingIds.findIndex((id) => id === selectedOrderMoveTarget.selectedId);
    const nextIndex = currentIndex + direction;
    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= selectedOrderMoveTarget.siblingIds.length) return;

    const orderedIds = [...selectedOrderMoveTarget.siblingIds];
    [orderedIds[currentIndex], orderedIds[nextIndex]] = [orderedIds[nextIndex], orderedIds[currentIndex]];

    if (selectedOrderMoveTarget.type === "page") {
      applyPageOrderDraft(orderedIds);
    } else if (selectedOrderMoveTarget.type === "contentBlock") {
      const pageId = selectedWidgetDraft?.menuPageId ?? selectedCategory?.menu_page_id ?? visiblePageId;
      const result = reorderMenuEditorContentBlocks(contentBlockDraftsByPageId, {
        menuPageId: pageId,
        templateKey, widgetDraftsById,
        activeSortableId: selectedOrderMoveTarget.selectedId,
        overSortableId: selectedOrderMoveTarget.siblingIds[nextIndex],
      });
      if (result.ok && result.changed) {
        setContentBlockDraftsByPageId(result.state);
        syncContentBlockSortOrders(result.blocks, pageId);
        markMenuManagementDirty();
      }
    } else if (selectedOrderMoveTarget.type === "category") {
      applyCategoryOrderDraft(orderedIds, selectedCategory?.menu_page_id ?? visiblePageId);
    } else {
      applyItemOrderDraft(orderedIds);
    }

    toast.success("순서가 변경됐어요. 하단의 메뉴판 구성 저장을 눌러야 공개 메뉴판에 반영돼요.");
  }

  function getSelectedTopLevelBlockIdForWidgetInsert() {
    const pageBlocks = contentBlockDraftsByPageId[visiblePageId] ?? [];

    if (selectedWidgetId && pageBlocks.some((block) => block.blockType === "widget" && block.id === selectedWidgetId)) {
      return selectedWidgetId;
    }

    if (visibleCategoryId && pageBlocks.some((block) => block.blockType === "category" && block.id === visibleCategoryId)) {
      return visibleCategoryId;
    }

    return null;
  }

  function getWidgetCountForPage(pageId: string) {
    if (!pageId) return 0;
    return Object.values(widgetDraftsById).filter((widget) => widget.menuPageId === pageId && !deletedWidgetIds.has(widget.id)).length;
  }

  function getPersistedWidgetImagePath(widgetId: string) {
    return persistedWidgetImagePathById.get(widgetId) ?? null;
  }

  function getWidgetDraftImageIsUnsaved(draft: MenuWidgetDraft | null | undefined, baseDraft: MenuWidgetDraft | null | undefined) {
    if (!draft?.imagePath) return false;
    const persistedPath = getPersistedWidgetImagePath(draft.id);
    if (draft.imagePath === persistedPath) return false;
    if (baseDraft?.imagePath === draft.imagePath) return false;
    return true;
  }

  async function cleanupUnsavedWidgetImagePath(draft: MenuWidgetDraft | null | undefined, imagePath: string | null | undefined) {
    if (!draft || !imagePath) return;
    if (imagePath === getPersistedWidgetImagePath(draft.id)) return;

    try {
      await fetch("/api/menu-widget-images", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          menuSiteId: menuId,
          menuPageId: draft.menuPageId,
          widgetId: draft.id,
          imagePath,
        }),
      });
    } catch {
      // Temporary cleanup is best-effort; final-save cleanup remains the source of truth.
    }
  }

  function updateActiveWidgetEditorDraft(nextDraft: MenuWidgetDraft) {
    nextDraft = { ...nextDraft, settings: { ...nextDraft.settings, placement: getEffectiveWidgetPlacement(templateKey, nextDraft.settings.placement) } };
    setActiveWidgetEditor((currentEditor) => {
      if (!currentEditor) return currentEditor;

      const previousImagePath = currentEditor.draft.imagePath;
      if (
        previousImagePath &&
        previousImagePath !== nextDraft.imagePath &&
        previousImagePath !== getPersistedWidgetImagePath(currentEditor.draft.id) &&
        previousImagePath !== currentEditor.baseDraft?.imagePath
      ) {
        void cleanupUnsavedWidgetImagePath(currentEditor.draft, previousImagePath);
      }

      return { ...currentEditor, draft: nextDraft };
    });
  }

  function createPendingWidgetDraft(mode: "create" | "copy", type: MenuWidgetType, source?: MenuWidgetDraft) {
    if (!visiblePageId || selectedPageIsPromotion) return;
    if (getWidgetCountForPage(visiblePageId) >= maxMenuWidgetsPerPage) {
      toast.error(`한 페이지에는 위젯을 최대 ${maxMenuWidgetsPerPage}개까지 등록할 수 있어요.`);
      return;
    }
    if (!confirmDiscardDraft(() => createPendingWidgetDraft(mode, type, source))) return;

    const widgetId = window.crypto?.randomUUID?.();
    if (!widgetId) {
      toast.error("위젯 ID를 생성하지 못했어요. 브라우저를 새로고침한 뒤 다시 시도해 주세요.");
      return;
    }

    const afterBlockId = mode === "copy" && source ? source.id : getSelectedTopLevelBlockIdForWidgetInsert();
    const baseDraft = source
      ? {
          ...source,
          id: widgetId,
          title: buildCopiedMenuWidgetTitle(source.title),
          imageUrl: null,
          imagePath: null,
        }
      : createDefaultMenuWidgetDraft(type, {
          id: widgetId,
          menuPageId: visiblePageId,
          sortOrder: 0,
        });

    baseDraft.settings = { ...baseDraft.settings, placement: getEffectiveWidgetPlacement(templateKey, baseDraft.settings.placement) };
    resetModes();
    setSelectedPageId(visiblePageId);
    setSelectedCategoryId("");
    setSelectedWidgetId(widgetId);
    setExpandedPageIds(new Set([visiblePageId]));
    setActiveWidgetEditor({
      mode,
      draft: {
        ...baseDraft,
        menuPageId: visiblePageId,
      },
      baseDraft: null,
      afterBlockId,
    });
  }

  function startCreateWidget() {
    const defaultType = menuWidgetCapability.supportedTypes[0] ?? "image";
    createPendingWidgetDraft("create", defaultType);
  }

  function startEditWidget(widgetId: string) {
    if (!confirmDiscardDraft(() => startEditWidget(widgetId))) return;
    const draft = widgetDraftsById[widgetId];
    if (!draft) return;

    resetModes();
    setSelectedPageId(draft.menuPageId);
    setSelectedCategoryId("");
    setSelectedWidgetId(widgetId);
    setExpandedPageIds(new Set([draft.menuPageId]));
    setActiveWidgetEditor({
      mode: "edit",
      draft: cloneMenuWidgetDraft(draft),
      baseDraft: cloneMenuWidgetDraft(draft),
      afterBlockId: null,
    });
  }

  function copyWidgetDraft(widgetId: string) {
    const source = activeWidgetEditor?.draft.id === widgetId
      ? activeWidgetEditor.draft
      : widgetDraftsById[widgetId];
    if (!source) return;
    createPendingWidgetDraft("copy", source.type, source);
  }

  function commitActiveWidgetEditor(showFeedback = true) {
    if (!activeWidgetEditor) return false;

    const draft = cloneMenuWidgetDraft(activeWidgetEditor.draft);
    draft.settings.placement = getEffectiveWidgetPlacement(templateKey, draft.settings.placement);
    const validation = validateMenuWidgetDraft(draft);
    if (!validation.valid) {
      toast.error(validation.errors[0]?.message ?? "위젯 내용을 확인해 주세요.");
      return false;
    }

    const pageWidgetCount = getWidgetCountForPage(draft.menuPageId);
    const isNewWidget = !widgetDraftsById[draft.id];
    if (isNewWidget && pageWidgetCount >= maxMenuWidgetsPerPage) {
      toast.error(`한 페이지에는 위젯을 최대 ${maxMenuWidgetsPerPage}개까지 등록할 수 있어요.`);
      return false;
    }

    setWidgetDraftsById((currentDrafts) => ({
      ...currentDrafts,
      [draft.id]: draft,
    }));
    const nextContentBlockDrafts = activeWidgetEditor.mode === "edit"
      ? updateWidgetContentBlockVisibility(contentBlockDraftsByPageId, {
          widgetId: draft.id,
          visible: draft.visible,
        })
      : addWidgetContentBlock(contentBlockDraftsByPageId, {
        pageId: draft.menuPageId,
        widgetId: draft.id,
        visible: draft.visible,
        afterBlockId: activeWidgetEditor.afterBlockId,
      });
    nextContentBlockDrafts[draft.menuPageId] = orderWidgetContentBlocks(nextContentBlockDrafts[draft.menuPageId] ?? [], { ...widgetDraftsById, [draft.id]: draft }, templateKey);
    setContentBlockDraftsByPageId(nextContentBlockDrafts);
    syncContentBlockSortOrders(nextContentBlockDrafts[draft.menuPageId] ?? [], draft.menuPageId);
    setDeletedWidgetIds((currentIds) => {
      if (!currentIds.has(draft.id)) return currentIds;
      const nextIds = new Set(currentIds);
      nextIds.delete(draft.id);
      return nextIds;
    });
    setSelectedPageId(draft.menuPageId);
    setSelectedCategoryId("");
    setSelectedWidgetId(draft.id);
    setActiveWidgetEditor({
      mode: "edit",
      draft,
      baseDraft: cloneMenuWidgetDraft(draft),
      afterBlockId: null,
    });
    markMenuManagementDirty();
    if (showFeedback) toast.success("위젯 내용이 임시 반영됐어요. 저장 후 공개 메뉴판에 반영돼요.");
    return true;
  }

  function cancelActiveWidgetEditor() {
    if (activeWidgetEditor && getWidgetDraftImageIsUnsaved(activeWidgetEditor.draft, activeWidgetEditor.baseDraft)) {
      void cleanupUnsavedWidgetImagePath(activeWidgetEditor.draft, activeWidgetEditor.draft.imagePath);
    }

    const nextSelectedWidgetId = activeWidgetEditor?.mode === "edit" ? activeWidgetEditor.draft.id : "";
    setActiveWidgetEditor(null);
    setConfirmingDeleteKey("");
    setSelectedWidgetId(nextSelectedWidgetId);
  }

  function deleteWidgetDraft(widgetId: string) {
    const draft = widgetDraftsById[widgetId] ?? activeWidgetEditor?.draft;
    if (!draft) return;

    if (draft.imagePath && draft.imagePath !== getPersistedWidgetImagePath(widgetId)) {
      void cleanupUnsavedWidgetImagePath(draft, draft.imagePath);
    }

    setWidgetDraftsById((currentDrafts) => {
      const nextDrafts = { ...currentDrafts };
      delete nextDrafts[widgetId];
      return nextDrafts;
    });
    const nextContentBlockDrafts = removeWidgetContentBlock(contentBlockDraftsByPageId, widgetId);
    setContentBlockDraftsByPageId(nextContentBlockDrafts);
    syncContentBlockSortOrders(nextContentBlockDrafts[draft.menuPageId] ?? [], draft.menuPageId);
    if (persistedWidgetImagePathById.has(widgetId)) {
      setDeletedWidgetIds((currentIds) => new Set(currentIds).add(widgetId));
    }
    setActiveWidgetEditor(null);
    setSelectedWidgetId("");
    setConfirmingDeleteKey("");
    markMenuManagementDirty();
    toast.success("위젯이 임시 삭제됐어요. 저장 후 공개 메뉴판에 반영돼요.");
  }

  function startCreatePage() {
    if (!canManagePages) return;
    if (reachedPageLimit) return;
    if (!confirmDiscardDraft(() => startCreatePage())) return;
    resetModes();
    if (basicEditor) {
      addPageDraft(`새 ${labels.pageLabel} ${sortedPages.length + 1}`, DEFAULT_MENU_PAGE_DISPLAY_SETTINGS);
      return;
    }
    setDraftTarget({
      type: "page",
      title: "",
      displaySettings: canConfigureDisplayPages ? DEFAULT_MENU_PAGE_DISPLAY_SETTINGS : undefined,
    });
    setIsCreatingPage(true);
  }

  function startEditPage(pageId: string) {
    if (!canManagePages) return;
    if (!confirmDiscardDraft(() => startEditPage(pageId))) return;
    resetModes();
    setEditingPageId(pageId);
  }

  // Shared by the old "페이지 추가" form and the renewal editor's + 페이지 (which adds the page right away).
  function addPageDraft(title: string, displaySettings: MenuPageDisplaySettings, extra?: { description?: string; descriptionVisible?: boolean; visible?: boolean; layoutColumns?: 1 | 2; textAlignment?: "left" | "center" }) {
    const draftCount = Object.values(pageBasicDrafts).filter((draft) => draft.isNew).length;
    const draftId = `temp-page-${draftCount + 1}`;
    setPageBasicDrafts((currentDrafts) => ({
      ...(basicEditor ? currentDrafts : {}),
      ...(basicEditor ? [] : sortedPages).reduce<Record<string, PageBasicDraft>>((drafts, page, index) => {
        drafts[page.id] = {
          title: currentDrafts[page.id]?.title ?? page.title,
          description: currentDrafts[page.id]?.description ?? page.description ?? "",
          descriptionVisible: currentDrafts[page.id]?.descriptionVisible ?? page.description_visible,
          visible: currentDrafts[page.id]?.visible ?? page.visible,
          sortOrder: index + 1,
          isNew: currentDrafts[page.id]?.isNew,
          displaySettings: currentDrafts[page.id]?.displaySettings ?? normalizeMenuPageDisplaySettings(page.display_settings),
          layoutColumns: currentDrafts[page.id]?.layoutColumns ?? normalizeAubeTableLayoutColumns(page.layout_columns),
          textAlignment: currentDrafts[page.id]?.textAlignment ?? normalizeAubeTableTextAlignment(page.text_alignment),
        };
        return drafts;
      }, {}),
      [draftId]: {
        isNew: true,
        title,
        description: extra?.description ?? "",
        descriptionVisible: extra?.descriptionVisible ?? false,
        visible: extra?.visible ?? true,
        sortOrder: basicEditor ? Math.max(0, ...sortedPages.map((page) => page.sort_order ?? 0)) + 1 : 0,
        displaySettings,
        layoutColumns: extra?.layoutColumns ?? 1,
        textAlignment: extra?.textAlignment ?? "left",
      },
    }));
    setSelectedPageId(draftId);
    setSelectedCategoryId("");
    setExpandedPageIds(new Set([draftId]));
    setExpandedCategoryIds(new Set());
    setContentBlockDraftsByPageId((currentDrafts) => addPageContentBlockList(currentDrafts, draftId));
    setDraftTarget(null);
    setIsCreatingPage(false);
    markMenuManagementDirty();
    if (basicEditor) {
      setEditingPageId(draftId);
      return;
    }
    toast.success(`${josa(labels.pageLabel, "이")} 임시 추가됐어요. 저장 후 공개 메뉴판에 반영돼요.`);
  }

  function commitPageDraft() {
    if (!canManagePages) return;
    if (isCreatingPage) {
      const title = draftTarget?.type === "page" ? draftTarget.title.trim() : "";
      if (!title) return;
      const displaySettings =
        canConfigureDisplayPages && draftTarget?.type === "page"
          ? normalizeMenuPageDisplaySettings(draftTarget.displaySettings)
          : DEFAULT_MENU_PAGE_DISPLAY_SETTINGS;
      if (
        canConfigureDisplayPages &&
        isPromotionDisplayPage(displaySettings) &&
        getPromotionPageCountWithPatch(null, displaySettings) > MENU_LIMITS.maxPromotionPagesPerSite
      ) {
        setPageDraftFeedback(`프로모션 페이지는 최대 ${MENU_LIMITS.maxPromotionPagesPerSite}개까지 추가할 수 있어요.`);
        return;
      }
      addPageDraft(title, displaySettings, draftTarget?.type === "page" ? draftTarget : undefined);
      return;
    }

    if (editingPageId) {
      const displaySettings = getDraftedPageDisplaySettings(selectedPage);
      if (
        canConfigureDisplayPages &&
        isPromotionDisplayPage(displaySettings) &&
        getPromotionPageCountWithPatch(editingPageId, displaySettings) > MENU_LIMITS.maxPromotionPagesPerSite
      ) {
        setPageDraftFeedback(`프로모션 페이지는 최대 ${MENU_LIMITS.maxPromotionPagesPerSite}개까지 추가할 수 있어요.`);
        return;
      }
      if (canConfigureDisplayPages && isPromotionDisplayPage(displaySettings)) {
        setSelectedCategoryId("");
        setEditingCategoryId("");
        setEditingItemId("");
        setExpandedCategoryIds(new Set());
      }
      markMenuManagementDirty();
      const message = "수정 내용이 임시 반영됐어요. 저장 후 공개 메뉴판에 반영돼요.";
      toast.success(message);
    }
  }

  function startCreateCategory() {
    if (!visiblePageId || selectedPageIsPromotion || reachedCategoryLimit) return;
    if (!confirmDiscardDraft(() => startCreateCategory())) return;
    resetModes();
    if (basicEditor) {
      // Same as + 메뉴 / + 페이지: the row appears in the structure at once and is renamed in the pane.
      addCategoryDraft(visiblePageId, `새 ${labels.categoryLabel} ${categoriesForPage.length + 1}`);
      return;
    }
    setDraftTarget({ type: "category", pageId: visiblePageId, title: "" });
    setIsCreatingCategory(true);
  }

  function startEditCategory(categoryId: string) {
    if (!confirmDiscardDraft(() => startEditCategory(categoryId))) return;
    resetModes();
    setEditingCategoryId(categoryId);
  }

  // Shared by the old "카테고리 추가" form and the renewal editor's + 카테고리, which adds the row right away (2026-12-03).
  function addCategoryDraft(pageId: string, title: string, source?: Extract<DraftTarget, { type: "category" }>) {
    const draftCount = Object.values(categoryBasicDrafts).filter((draft) => draft.isNew).length;
    const draftId = `temp-category-${draftCount + 1}`;
    // The renewal editor leaves the other categories untouched, so only the new row counts as an unsaved change.
    setCategoryBasicDrafts((currentDrafts) => ({
      ...currentDrafts,
      ...(basicEditor ? [] : categoriesForPage).reduce<Record<string, CategoryBasicDraft>>((drafts, category, index) => {
        drafts[category.id] = {
          isNew: currentDrafts[category.id]?.isNew,
          pageId: currentDrafts[category.id]?.pageId ?? category.menu_page_id ?? undefined,
          name: currentDrafts[category.id]?.name ?? category.name,
          description: currentDrafts[category.id]?.description ?? category.description ?? "",
          descriptionVisible: currentDrafts[category.id]?.descriptionVisible ?? category.description_visible,
          visible: currentDrafts[category.id]?.visible ?? category.visible,
          sortOrder: index + 1,
          priceColumns: currentDrafts[category.id]?.priceColumns ?? normalizeCategoryPriceColumnDrafts(category.priceColumns),
          allowCourseOrderRequest: currentDrafts[category.id]?.allowCourseOrderRequest ?? category.allow_course_order_request,
          courseOrderGroups: currentDrafts[category.id]?.courseOrderGroups ?? readCourseOrderGroups(category.course_order_groups),
          coursePrice: currentDrafts[category.id]?.coursePrice ?? (category.course_price == null ? "" : String(category.course_price)),
          coursePriceLabel: currentDrafts[category.id]?.coursePriceLabel ?? category.course_price_label ?? "",
          coursePriceVisible: currentDrafts[category.id]?.coursePriceVisible ?? category.course_price_visible ?? true,
          coursePriceDescription: currentDrafts[category.id]?.coursePriceDescription ?? category.course_price_description ?? "",
          coursePriceDescriptionVisible:
            currentDrafts[category.id]?.coursePriceDescriptionVisible ?? category.course_price_description_visible ?? true,
        };
        return drafts;
      }, {}),
      [draftId]: {
        isNew: true,
        pageId,
        name: title,
        description: source?.description ?? "",
        descriptionVisible: source?.descriptionVisible ?? false,
        visible: source?.visible ?? true,
        sortOrder: basicEditor ? Math.max(0, ...categoriesForPage.map((category) => category.sort_order ?? 0)) + 1 : 0,
        priceOptionLabels: source?.priceOptionLabels ?? undefined,
        priceColumns: source ? normalizeCategoryPriceColumnDrafts(source.priceColumns) : undefined,
        allowCourseOrderRequest: source?.allowCourseOrderRequest ?? false,
        courseOrderGroups: source?.courseOrderGroups ?? [],
        coursePrice: source?.coursePrice ?? "",
        coursePriceLabel: source?.coursePriceLabel ?? "",
        coursePriceVisible: source?.coursePriceVisible ?? true,
        coursePriceDescription: source?.coursePriceDescription ?? "",
        coursePriceDescriptionVisible:
          source?.coursePriceDescriptionVisible ?? true,
      },
    }));
    setContentBlockDraftsByPageId((currentDrafts) =>
      addCategoryContentBlock(currentDrafts, {
        pageId,
        categoryId: draftId,
        visible: source?.visible ?? true,
      })
    );
    setSelectedPageId(pageId);
    setSelectedCategoryId(draftId);
    setExpandedPageIds((expanded) => new Set(basicEditor ? [...expanded, pageId] : [pageId]));
    setExpandedCategoryIds((expanded) => new Set(basicEditor ? [...expanded, draftId] : [draftId]));
    setDraftTarget(null);
    setIsCreatingCategory(false);
    markMenuManagementDirty();
    if (basicEditor) {
      setEditingCategoryId(draftId);
      return;
    }
    toast.success(`${josa(labels.categoryLabel, "이")} 임시 추가됐어요. 저장 후 공개 메뉴판에 반영돼요.`);
  }

  function commitCategoryDraft() {
    if (isCreatingCategory) {
      const title = draftTarget?.type === "category" ? draftTarget.title.trim() : "";
      const pageId = draftTarget?.type === "category" ? draftTarget.pageId : visiblePageId;
      if (!title || !pageId) return;
      addCategoryDraft(pageId, title, draftTarget?.type === "category" ? draftTarget : undefined);
      return;
    }

    if (editingCategoryId) {
      markMenuManagementDirty();
      const message = "수정 내용이 임시 반영됐어요. 저장 후 공개 메뉴판에 반영돼요.";
      if (!basicEditor) toast.success(message);
    }
  }

  function startCreateItem() {
    // 새 메뉴는 항상 카테고리 안에 만든다. 예전에 저장된 단독 메뉴는 편집만 가능하다.
    if (!visibleCategoryId || !visiblePageId || selectedPageIsPromotion || reachedItemLimit) return;
    if (!confirmDiscardDraft(() => startCreateItem())) return;
    resetModes();
    setExpandedPageIds(new Set([visiblePageId]));
    setExpandedCategoryIds(new Set([visibleCategoryId]));
    const targetKey = visibleCategoryId;
    const draftCount = Object.keys(itemBasicDrafts).filter((id) => id.startsWith(`temp-item-new-${targetKey}-`)).length;
    const draftId = `temp-item-new-${targetKey}-${draftCount + 1}`;
    const draftName = labels.itemLabel === "서비스" ? "새 서비스" : "새 메뉴 아이템";
    const newDraft: ItemBasicDraft = {
    categoryId: visibleCategoryId,
    pageId: visiblePageId,
    isNew: true,
    name: draftName,
    setName: "",
    description: "",
    originInfo: "",
    price: "",
    priceLabel: "",
    badgeLabel: "",
    imageUrl: null,
    imagePath: null,
    imageAction: "keep",
    visible: true,
    isSoldOut: false,
    sortOrder: 0,
    priceVisible: true,
    portionLabel: "",
    portionVisible: true,
    traitsVisible: true,
    traitDrafts: [],
  };
    if (basicEditor) {
      // Renewal editor (2026-12-03): like + 카테고리 / + 페이지 / + 위젯, the new menu shows up in the structure at once
      // (last in its category) and is edited in place; there is no separate "추가" step.
      const siblingOrders = draftedItems.filter((item) => item.category_id === visibleCategoryId).map((item) => item.sort_order ?? 0);
      setItemBasicDrafts((currentDrafts) => ({ ...currentDrafts, [draftId]: { ...newDraft, sortOrder: Math.max(0, ...siblingOrders) + 1 } }));
      setExpandedPageIds((expanded) => new Set([...expanded, visiblePageId]));
      setExpandedCategoryIds((expanded) => new Set([...expanded, visibleCategoryId]));
      markMenuManagementDirty();
      setEditingItemId(draftId);
      return;
    }
    setPendingItemDrafts((currentDrafts) => ({ ...currentDrafts, [draftId]: newDraft }));
    setEditingItemId(draftId);
    setIsCreatingItem(true);
  }

  function removeCreatedItemDraft(itemId: string) {
    setPendingItemDrafts((currentDrafts) => {
      const nextDrafts = { ...currentDrafts };
      delete nextDrafts[itemId];
      return nextDrafts;
    });
    setItemBasicDrafts((currentDrafts) => {
      const nextDrafts = { ...currentDrafts };
      delete nextDrafts[itemId];
      return nextDrafts;
    });
  }

  function cancelPendingItemDraft(itemId: string) {
    removeCreatedItemDraft(itemId);
    resetModes();
  }

  function markItemDeleted(itemId: string) {
    markMenuManagementDirty();
    const draft = itemBasicDrafts[itemId];
    if (draft?.isNew) {
      removeCreatedItemDraft(itemId);
      return;
    }

    setDeletedItemIds((currentIds) => new Set(currentIds).add(itemId));
  }

  function deleteItemDraft(itemId: string) {
    const item = draftedItems.find((entry) => entry.id === itemId);
    const draft = itemBasicDrafts[itemId];
    markItemDeleted(itemId);
    setConfirmingDeleteKey("");
    if (editingItemId === itemId) {
      setEditingItemId("");
      if (item?.category_id) {
        const itemCategory = draftedCategories.find((category) => category.id === item.category_id);
        if (itemCategory) {
          if (itemCategory.menu_page_id) setSelectedPageId(itemCategory.menu_page_id);
          setExpandedPageIds(new Set(itemCategory.menu_page_id ? [itemCategory.menu_page_id] : []));
        }
        setSelectedCategoryId(item.category_id);
        setExpandedCategoryIds(new Set([item.category_id]));
      }
    }
    const isCopiedDraft = draft?.isNew && (itemId.startsWith("temp-item-copy-") || itemId.startsWith("temp-item-category-copy-") || itemId.startsWith("temp-item-page-copy-"));
    const message = isCopiedDraft
      ? `복사본 ${josa(labels.itemLabel, "이")} 임시 삭제됐어요. 저장 후 공개 메뉴판에 반영돼요.`
      : `${josa(labels.itemLabel, "이")} 임시 삭제됐어요. 저장 후 공개 메뉴판에 반영돼요.`;
    toast.success(message);
  }

  function deleteCategoryDraft(categoryId: string) {
    markMenuManagementDirty();
    const category = categories.find((entry) => entry.id === categoryId) ?? draftedCategories.find((entry) => entry.id === categoryId);
    const pageId = category?.menu_page_id ?? visiblePageId;
    draftedItems.filter((item) => item.category_id === categoryId).forEach((item) => markItemDeleted(item.id));
    const isCopiedDraft = categoryBasicDrafts[categoryId]?.isNew && (categoryId.startsWith("temp-category-copy-") || categoryId.startsWith("temp-category-page-copy-"));
    if (categoryBasicDrafts[categoryId]?.isNew) {
      setCategoryBasicDrafts((currentDrafts) => {
        const nextDrafts = { ...currentDrafts };
        delete nextDrafts[categoryId];
        return nextDrafts;
      });
    } else {
      setDeletedCategoryIds((currentIds) => new Set(currentIds).add(categoryId));
    }
    setContentBlockDraftsByPageId((currentDrafts) => removeCategoryContentBlock(currentDrafts, categoryId));
    const message = isCopiedDraft
      ? `복사본 ${josa(labels.categoryLabel, "이")} 임시 삭제됐어요. 저장 후 공개 메뉴판에 반영돼요.`
      : `${josa(labels.categoryLabel, "이")} 임시 삭제됐어요. 저장 후 공개 메뉴판에 반영돼요.`;
    toast.success(message);
    setConfirmingDeleteKey("");
    setEditingCategoryId("");
    setEditingItemId("");
    if (pageId) setSelectedPageId(pageId);
    const nextCategories = pageId
      ? sortCategories(draftedCategories.filter((entry) => entry.menu_page_id === pageId && entry.id !== categoryId))
      : [];
    const nextCategoryId = nextCategories.find((entry) => entry.visible)?.id ?? nextCategories[0]?.id ?? "";
    setSelectedCategoryId(nextCategoryId);
    setExpandedPageIds(new Set(pageId ? [pageId] : []));
    setExpandedCategoryIds(new Set(nextCategoryId ? [nextCategoryId] : []));
  }

  function deletePageDraft(pageId: string) {
    if (!canManagePages) return;
    markMenuManagementDirty();
    const remainingPages = sortedPages.filter((page) => page.id !== pageId);
    const categoryIds = draftedCategories.filter((category) => category.menu_page_id === pageId).map((category) => category.id);
    categoryIds.forEach((categoryId) => {
      draftedItems.filter((item) => item.category_id === categoryId).forEach((item) => markItemDeleted(item.id));
    });
    draftedItems
      .filter((item) => !item.category_id && item.menu_page_id === pageId)
      .forEach((item) => markItemDeleted(item.id));
    setCategoryBasicDrafts((currentDrafts) => {
      const nextDrafts = { ...currentDrafts };
      categoryIds.forEach((categoryId) => {
        if (nextDrafts[categoryId]?.isNew) delete nextDrafts[categoryId];
      });
      return nextDrafts;
    });
    setDeletedCategoryIds((currentIds) => {
      const nextIds = new Set(currentIds);
      categoryIds.forEach((categoryId) => {
        if (!categoryBasicDrafts[categoryId]?.isNew) nextIds.add(categoryId);
      });
      return nextIds;
    });
    if (pageBasicDrafts[pageId]?.isNew) {
      setPageBasicDrafts((currentDrafts) => {
        const nextDrafts = { ...currentDrafts };
        delete nextDrafts[pageId];
        return nextDrafts;
      });
    } else {
      setDeletedPageIds((currentIds) => new Set(currentIds).add(pageId));
    }
    setContentBlockDraftsByPageId((currentDrafts) => removePageContentBlockList(currentDrafts, pageId));
    setConfirmingDeleteKey("");
    resetModes();
    const isCopiedDraft = pageBasicDrafts[pageId]?.isNew && pageId.startsWith("temp-page-copy-");
    const message = isCopiedDraft
      ? `복사본 ${josa(labels.pageLabel, "이")} 임시 삭제됐어요. 저장 후 공개 메뉴판에 반영돼요.`
      : `${josa(labels.pageLabel, "이")} 임시 삭제됐어요. 저장 후 공개 메뉴판에 반영돼요.`;
    toast.success(message);

    const nextPageId = remainingPages.find((page) => page.visible)?.id ?? remainingPages[0]?.id ?? "";
    setSelectedPageId(nextPageId);
    const nextCategories = nextPageId ? sortCategories(draftedCategories.filter((category) => category.menu_page_id === nextPageId)) : [];
    const nextCategoryId = nextCategories.find((category) => category.visible)?.id ?? nextCategories[0]?.id ?? "";
    setSelectedCategoryId(nextCategoryId);
    setExpandedPageIds(new Set(nextPageId ? [nextPageId] : []));
    setExpandedCategoryIds(new Set(nextCategoryId ? [nextCategoryId] : []));
  }

  function getPageCopyDisabledReason(pageId: string) {
    if (reachedPageLimit) {
      return `${josa(labels.pageLabel, "은")} 최대 ${isAubeTable ? AUBE_TABLE_MAX_MENU_PAGES : MENU_LIMITS.maxPagesPerSite}개까지 추가할 수 있어요.`;
    }

    const sourcePage = sortedPages.find((page) => page.id === pageId);
    const sourceDisplaySettings = getDraftedPageDisplaySettings(sourcePage);
    if (
      canConfigureDisplayPages &&
      isPromotionDisplayPage(sourceDisplaySettings) &&
      getPromotionPageCountWithPatch(null, sourceDisplaySettings) > MENU_LIMITS.maxPromotionPagesPerSite
    ) {
      return `프로모션 페이지는 최대 ${MENU_LIMITS.maxPromotionPagesPerSite}개까지 추가할 수 있어요.`;
    }

    if (canConfigureDisplayPages && isPromotionDisplayPage(sourceDisplaySettings)) return "";

    if (pageHasWidgetContentBlocks(contentBlockDraftsByPageId, pageId)) {
      return "위젯이 포함된 페이지 복사는 위젯 편집 연결 후 지원돼요.";
    }

    const sourceCategories = draftedCategories.filter((category) => category.menu_page_id === pageId);
    if (sourceCategories.length > MENU_LIMITS.maxCategoriesPerPage) {
      return `복사할 ${labels.pageLabel}의 ${labels.categoryLabel} 수가 최대 개수를 초과해요.`;
    }

    const sourceCategoryIds = new Set(sourceCategories.map((category) => category.id));
    const sourceItems = draftedItems.filter(
      (item) =>
        (item.category_id && sourceCategoryIds.has(item.category_id)) ||
        (isAubeTable && !item.category_id && item.menu_page_id === pageId)
    );
    if (draftedItems.length + sourceItems.length > MENU_LIMITS.maxItemsPerSite) {
      return `한 메뉴판에는 ${josa(labels.itemLabel, "을")} 최대 ${MENU_LIMITS.maxItemsPerSite}개까지 등록할 수 있어요.`;
    }

    const overflowingCategory = sourceCategories.find(
      (category) => draftedItems.filter((item) => item.category_id === category.id).length > MENU_LIMITS.maxItemsPerCategory
    );
    if (overflowingCategory) {
      return `복사할 ${labels.categoryLabel}의 ${labels.itemLabel} 수가 최대 개수를 초과해요.`;
    }

    return "";
  }

  function copyPageDraft(pageId: string) {
    if (!canManagePages) return;
    const disabledReason = getPageCopyDisabledReason(pageId);
    if (disabledReason) {
      setPageDraftFeedback(disabledReason);
      return;
    }

    const sourcePage = sortedPages.find((page) => page.id === pageId);
    if (!sourcePage) return;

    const sourceDisplaySettings = getDraftedPageDisplaySettings(sourcePage);
    const sourcePageIsPromotion = canConfigureDisplayPages && isPromotionDisplayPage(sourceDisplaySettings);
    const sourceCategories = sourcePageIsPromotion ? [] : sortCategories(draftedCategories.filter((category) => category.menu_page_id === pageId));
    const copyCount = Object.keys(pageBasicDrafts).filter((id) => id.startsWith(`temp-page-copy-${pageId}-`)).length;
    const draftPageId = `temp-page-copy-${pageId}-${copyCount + 1}`;
    const categoryIdMap = new Map<string, string>();
    const copiedPriceColumns = new Map(sourceCategories.map(category =>
      [category.id, copyCategoryPriceColumnDrafts(getCategoryPriceColumns(category.id))]
    ));
    const existingPageNames = sortedPages.map((page) => getMenuPageTitle(page));

    sourceCategories.forEach((category) => {
      const draftCategoryId = `temp-category-page-copy-${pageId}-${category.id}-${copyCount + 1}`;
      categoryIdMap.set(category.id, draftCategoryId);
    });

    setPageBasicDrafts((currentDrafts) => {
      const nextDrafts = { ...currentDrafts };
      sortedPages.forEach((page, index) => {
        nextDrafts[page.id] = {
          isNew: nextDrafts[page.id]?.isNew,
          title: nextDrafts[page.id]?.title ?? page.title,
          description: nextDrafts[page.id]?.description ?? page.description ?? "",
          descriptionVisible: nextDrafts[page.id]?.descriptionVisible ?? page.description_visible,
          visible: nextDrafts[page.id]?.visible ?? page.visible,
          sortOrder: index + 1,
          displaySettings: nextDrafts[page.id]?.displaySettings ?? normalizeMenuPageDisplaySettings(page.display_settings),
          layoutColumns: nextDrafts[page.id]?.layoutColumns ?? normalizeAubeTableLayoutColumns(page.layout_columns),
          textAlignment: nextDrafts[page.id]?.textAlignment ?? normalizeAubeTableTextAlignment(page.text_alignment),
        };
      });
      nextDrafts[draftPageId] = {
        isNew: true,
        title: getCopyName(getMenuPageTitle(sourcePage), existingPageNames),
        description: sourcePage.description ?? "",
        descriptionVisible: sourcePage.description_visible,
        visible: sourcePage.visible,
        sortOrder: 0,
        displaySettings: sourceDisplaySettings,
        layoutColumns: normalizeAubeTableLayoutColumns(sourcePage.layout_columns),
        textAlignment: normalizeAubeTableTextAlignment(sourcePage.text_alignment),
      };
      return nextDrafts;
    });

    setCategoryBasicDrafts((currentDrafts) => {
      const nextDrafts = { ...currentDrafts };
      const copiedCategoryNames: string[] = [];
      sourceCategories.forEach((category, index) => {
        const draftCategoryId = categoryIdMap.get(category.id);
        if (!draftCategoryId) return;
        const copiedCategoryName = getCopyName(currentDrafts[category.id]?.name ?? category.name, copiedCategoryNames);
        copiedCategoryNames.push(copiedCategoryName);
        nextDrafts[draftCategoryId] = {
          isNew: true,
          pageId: draftPageId,
          name: copiedCategoryName,
          description: currentDrafts[category.id]?.description ?? category.description ?? "",
          descriptionVisible: currentDrafts[category.id]?.descriptionVisible ?? category.description_visible,
          visible: currentDrafts[category.id]?.visible ?? category.visible,
          sortOrder: index,
          priceOptionLabels: currentDrafts[category.id]?.priceOptionLabels ?? getCategoryPriceOptionLabels(category.id),
          priceColumns: copiedPriceColumns.get(category.id)?.columns,
          allowCourseOrderRequest: currentDrafts[category.id]?.allowCourseOrderRequest ?? category.allow_course_order_request,
          courseOrderGroups: currentDrafts[category.id]?.courseOrderGroups ?? readCourseOrderGroups(category.course_order_groups),
          coursePrice: currentDrafts[category.id]?.coursePrice ?? (category.course_price == null ? "" : String(category.course_price)),
          coursePriceLabel: currentDrafts[category.id]?.coursePriceLabel ?? category.course_price_label ?? "",
          coursePriceVisible: currentDrafts[category.id]?.coursePriceVisible ?? category.course_price_visible ?? true,
          coursePriceDescription: currentDrafts[category.id]?.coursePriceDescription ?? category.course_price_description ?? "",
          coursePriceDescriptionVisible:
            currentDrafts[category.id]?.coursePriceDescriptionVisible ?? category.course_price_description_visible ?? true,
        };
      });
      return nextDrafts;
    });

    setItemBasicDrafts((currentDrafts) => {
      const nextDrafts = { ...currentDrafts };
      sourceCategories.forEach((category) => {
        const draftCategoryId = categoryIdMap.get(category.id);
        const priceColumnCopy = copiedPriceColumns.get(category.id);
        if (!draftCategoryId || !priceColumnCopy) return;

        const sourceItems = sortItems(draftedItems.filter((item) => item.category_id === category.id));
        const copiedItemNames: string[] = [];
        sourceItems.forEach((item, index) => {
          const sourceDraft = currentDrafts[item.id];
          const draftItemId = `temp-item-page-copy-${pageId}-${category.id}-${item.id}-${copyCount + 1}`;
          const copiedItemName = getCopyName(sourceDraft?.name ?? item.name, copiedItemNames);
          copiedItemNames.push(copiedItemName);
          nextDrafts[draftItemId] = {
            categoryId: draftCategoryId,
            isNew: true,
            imageUrl: sourceDraft?.imageUrl ?? item.image_url ?? null,
            imageEnabled: sourceDraft?.imageEnabled,
            imagePath: sourceDraft?.imagePath ?? item.image_path ?? null,
            imageAction: sourceDraft?.imageAction ?? "keep",
            name: copiedItemName,
            setName: sourceDraft?.setName ?? item.set_name ?? "",
            description: sourceDraft?.description ?? item.description ?? "",
            originInfo: sourceDraft?.originInfo ?? item.origin_info ?? "",
            price: sourceDraft?.price ?? (item.price == null ? "" : String(item.price)),
            priceLabel: sourceDraft?.priceLabel ?? item.price_label ?? "",
            priceNote: sourceDraft?.priceNote ?? item.price_note ?? "",
            ...copyScopedItemOptions(item, sourceDraft, priceColumnCopy.idMap),
            badgeLabel: sourceDraft?.badgeLabel ?? (capabilities.itemBadges ? getMenuItemBadgeLabel(item) ?? "" : ""),
            visible: sourceDraft?.visible ?? item.visible,
            isSoldOut: false,
            sortOrder: index,
            priceVisible: sourceDraft?.priceVisible ?? item.price_visible,
            portionLabel: sourceDraft?.portionLabel ?? item.portion_label ?? "",
            portionVisible: sourceDraft?.portionVisible ?? item.portion_visible,
            traitsVisible: sourceDraft?.traitsVisible ?? item.traits_visible,
            traitDrafts: copyItemTraitDrafts(sourceDraft?.traitDrafts ?? toItemTraitDrafts(traits.filter((trait) => trait.menu_item_id === item.id))),
            priceOptions: sourceDraft?.priceOptions ?? priceOptions.filter((option) => option.menu_item_id === item.id).sort((a, b) => a.sort_order - b.sort_order).map(toDraftPriceOption),
            badgeStyleKey: sourceDraft?.badgeStyleKey,
            badgeBackgroundColor: sourceDraft?.badgeBackgroundColor,
            badgeTextColor: sourceDraft?.badgeTextColor, badgeBorderColor: sourceDraft?.badgeBorderColor,
          };
        });
      });
      const sourceDirectItems = sortItems(
        draftedItems.filter((item) => !item.category_id && item.menu_page_id === pageId)
      );
      sourceDirectItems.forEach((item, index) => {
        const sourceDraft = currentDrafts[item.id];
        const draftItemId = `temp-item-page-copy-${pageId}-direct-${item.id}-${copyCount + 1}`;
        nextDrafts[draftItemId] = {
          categoryId: undefined,
          pageId: draftPageId,
          isNew: true,
          imageUrl: sourceDraft?.imageUrl ?? item.image_url ?? null,
          imageEnabled: sourceDraft?.imageEnabled,
          imagePath: sourceDraft?.imagePath ?? item.image_path ?? null,
          imageAction: sourceDraft?.imageAction ?? "keep",
          name: sourceDraft?.name ?? item.name,
          setName: sourceDraft?.setName ?? item.set_name ?? "",
          description: sourceDraft?.description ?? item.description ?? "",
          originInfo: sourceDraft?.originInfo ?? item.origin_info ?? "",
          price: sourceDraft?.price ?? (item.price == null ? "" : String(item.price)),
          priceLabel: sourceDraft?.priceLabel ?? item.price_label ?? "",
          priceNote: sourceDraft?.priceNote ?? item.price_note ?? "",
          orderCustomization: sourceDraft?.orderCustomization ?? readMenuOrderCustomization(item.order_customization),
          badgeLabel: sourceDraft?.badgeLabel ?? (capabilities.itemBadges ? getMenuItemBadgeLabel(item) ?? "" : ""),
          visible: sourceDraft?.visible ?? item.visible,
          isSoldOut: false,
          sortOrder: index,
          priceVisible: sourceDraft?.priceVisible ?? item.price_visible,
          portionLabel: sourceDraft?.portionLabel ?? item.portion_label ?? "",
          portionVisible: sourceDraft?.portionVisible ?? item.portion_visible,
          traitsVisible: sourceDraft?.traitsVisible ?? item.traits_visible,
          traitDrafts: copyItemTraitDrafts(sourceDraft?.traitDrafts ?? toItemTraitDrafts(traits.filter((trait) => trait.menu_item_id === item.id))),
          priceOptions: sourceDraft?.priceOptions ?? priceOptions.filter((option) => option.menu_item_id === item.id).sort((a, b) => a.sort_order - b.sort_order).map(toDraftPriceOption),
          priceColumnValues: [],
        };
      });
      return nextDrafts;
    });

    setContentBlockDraftsByPageId((currentDrafts) => {
      const copiedCategoryBlocks = sourceCategories.flatMap((category) => {
        const draftCategoryId = categoryIdMap.get(category.id);
        if (!draftCategoryId) return [];
        return [{
          id: draftCategoryId,
          menuPageId: draftPageId,
          sortOrder: category.sort_order ?? 0,
          visible: category.visible,
        }];
      });
      return addPageContentBlockList(currentDrafts, draftPageId, createCategoryContentBlocksForPage(draftPageId, copiedCategoryBlocks));
    });

    resetModes();
    setSelectedPageId(draftPageId);
    setSelectedCategoryId("");
    setEditingPageId(draftPageId);
    setExpandedPageIds(new Set([draftPageId]));
    setExpandedCategoryIds(new Set());
    markMenuManagementDirty();
    const message = `${josa(labels.pageLabel, "이")} 임시 복사됐어요. 저장 후 공개 메뉴판에 반영돼요.`;
    toast.success(message);
  }

  function copyItemDraft(itemId: string, draftPatch?: Partial<ItemBasicDraft>) {
    const sourceItem = draftedItems.find((item) => item.id === itemId);
    if (!sourceItem || (!sourceItem.category_id && !(isAubeTable && sourceItem.menu_page_id))) return;
    if (reachedItemsPerSiteLimit) return;

    const categoryItems = sortItems(
      sourceItem.category_id
        ? draftedItems.filter((item) => item.category_id === sourceItem.category_id)
        : draftedItems.filter((item) => !item.category_id && item.menu_page_id === sourceItem.menu_page_id)
    );
    if (categoryItems.length >= MENU_LIMITS.maxItemsPerCategory) return;

    const copyCount = Object.keys(itemBasicDrafts).filter((id) => id.startsWith(`temp-item-copy-${itemId}-`)).length;
    const draftId = `temp-item-copy-${itemId}-${copyCount + 1}`;
    const nextOrderedIds = [draftId, ...categoryItems.map((item) => item.id)];
    const sourceDraft = draftPatch ? { ...itemBasicDrafts[itemId], ...draftPatch } : itemBasicDrafts[itemId];
    const sourceCustomization = sourceDraft?.orderCustomization ?? readMenuOrderCustomization(sourceItem.order_customization);
    const copiedOrderFields = sourceCustomization.priceColumnIds || sourceCustomization.groups?.some(group => group.priceColumnIds)
      ? copyScopedItemOptions(sourceItem, sourceDraft, new Map(
          getCategoryPriceColumns(sourceDraft?.categoryId ?? sourceItem.category_id ?? "")
            .flatMap(column => column.visible && column.id ? [[column.id, column.id] as const] : [])
        ))
      : {
          orderCustomization: sourceCustomization,
          priceColumnValues: copyItemPriceColumnValueDrafts(sourceDraft?.priceColumnValues ?? sourceItem.priceColumnValues),
        };

    setItemBasicDrafts((currentDrafts) => {
      const copiedDraft: ItemBasicDraft = {
        categoryId: sourceDraft?.categoryId ?? sourceItem.category_id ?? undefined,
        pageId: sourceDraft?.pageId ?? sourceItem.menu_page_id ?? undefined,
        isNew: true,
        imageUrl: sourceDraft?.imageUrl ?? sourceItem.image_url,
        imageEnabled: sourceDraft?.imageEnabled,
        imagePath: sourceDraft?.imagePath ?? sourceItem.image_path,
        imageAction: sourceDraft?.imageAction ?? "keep",
        name: getCopyName(sourceDraft?.name ?? sourceItem.name, categoryItems.map((item) => item.name)),
        setName: sourceDraft?.setName ?? sourceItem.set_name ?? "",
        description: sourceDraft?.description ?? sourceItem.description ?? "",
        originInfo: sourceDraft?.originInfo ?? sourceItem.origin_info ?? "",
        price: sourceDraft?.price ?? (sourceItem.price == null ? "" : String(sourceItem.price)),
        priceLabel: sourceDraft?.priceLabel ?? sourceItem.price_label ?? "",
        priceNote: sourceDraft?.priceNote ?? sourceItem.price_note ?? "",
        ...copiedOrderFields,
        badgeLabel: sourceDraft?.badgeLabel ?? (capabilities.itemBadges ? getMenuItemBadgeLabel(sourceItem) ?? "" : ""),
        visible: sourceDraft?.visible ?? sourceItem.visible,
        isSoldOut: false,
        sortOrder: 0,
        priceVisible: sourceDraft?.priceVisible ?? sourceItem.price_visible,
        priceMode: sourceDraft?.priceMode,
        portionLabel: sourceDraft?.portionLabel ?? sourceItem.portion_label ?? "",
        portionVisible: sourceDraft?.portionVisible ?? sourceItem.portion_visible,
        traitsVisible: sourceDraft?.traitsVisible ?? sourceItem.traits_visible,
        traitDrafts: copyItemTraitDrafts(sourceDraft?.traitDrafts ?? toItemTraitDrafts(traits.filter((trait) => trait.menu_item_id === sourceItem.id))),
        priceOptions: sourceDraft?.priceOptions ?? priceOptions.filter((option) => option.menu_item_id === sourceItem.id).sort((a, b) => a.sort_order - b.sort_order).map(toDraftPriceOption),
        badgeStyleKey: sourceDraft?.badgeStyleKey,
        badgeBackgroundColor: sourceDraft?.badgeBackgroundColor,
        badgeTextColor: sourceDraft?.badgeTextColor, badgeBorderColor: sourceDraft?.badgeBorderColor,
      };
      const nextDrafts = {
        ...currentDrafts,
        [draftId]: copiedDraft,
      };

      nextOrderedIds.forEach((id, index) => {
        nextDrafts[id] = buildItemOrderDraft(id, index, sourceItem.category_id ?? undefined, nextDrafts);
      });

      return nextDrafts;
    });

    const sourceCategory = draftedCategories.find((category) => category.id === sourceItem.category_id);
    if (sourceCategory) {
      if (sourceCategory.menu_page_id) setSelectedPageId(sourceCategory.menu_page_id);
      setSelectedCategoryId(sourceCategory.id);
      setExpandedPageIds(new Set(sourceCategory.menu_page_id ? [sourceCategory.menu_page_id] : []));
      setExpandedCategoryIds(new Set([sourceCategory.id]));
    } else if (sourceItem.menu_page_id) {
      setSelectedPageId(sourceItem.menu_page_id);
      setSelectedCategoryId("");
      setExpandedPageIds(new Set([sourceItem.menu_page_id]));
      setExpandedCategoryIds(new Set());
    }
    setEditingItemId(draftId);
    setItemEditorEntryMode("list");
    setIsCreatingItem(false);
    setConfirmingDeleteKey("");
    markMenuManagementDirty();
    const message = `${josa(labels.itemLabel, "이")} 임시 복사됐어요. 저장 후 공개 메뉴판에 반영돼요.`;
    toast.success(message);
  }

  function copyCategoryDraft(categoryId: string) {
    const sourceCategory = draftedCategories.find((category) => category.id === categoryId);
    if (!sourceCategory) return;

    const pageId = sourceCategory.menu_page_id;
    if (!pageId) return;
    const pageCategories = sortCategories(draftedCategories.filter((category) => category.menu_page_id === pageId));
    if (pageCategories.length >= MENU_LIMITS.maxCategoriesPerPage) {
      setCategoryDraftFeedback(`이 ${labels.pageLabel}에는 ${josa(labels.categoryLabel, "을")} 최대 ${MENU_LIMITS.maxCategoriesPerPage}개까지 추가할 수 있어요.`);
      return;
    }

    const sourceItems = sortItems(draftedItems.filter((item) => item.category_id === sourceCategory.id));
    if (sourceItems.length > MENU_LIMITS.maxItemsPerCategory) {
      setCategoryDraftFeedback(`복사할 ${labels.categoryLabel}의 ${labels.itemLabel} 수가 최대 개수를 초과해요.`);
      return;
    }
    if (draftedItems.length + sourceItems.length > MENU_LIMITS.maxItemsPerSite) {
      setCategoryDraftFeedback(`한 메뉴판에는 ${josa(labels.itemLabel, "을")} 최대 ${MENU_LIMITS.maxItemsPerSite}개까지 등록할 수 있어요.`);
      return;
    }

    const copyCount = Object.keys(categoryBasicDrafts).filter((id) => id.startsWith(`temp-category-copy-${categoryId}-`)).length;
    const draftCategoryId = `temp-category-copy-${categoryId}-${copyCount + 1}`;
    const existingCategoryNames = pageCategories.map((category) => category.name);
    const priceColumnCopy = copyCategoryPriceColumnDrafts(getCategoryPriceColumns(sourceCategory.id));

    setCategoryBasicDrafts((currentDrafts) => {
      const nextDrafts = { ...currentDrafts };
      pageCategories.forEach((category, index) => {
        nextDrafts[category.id] = {
          ...nextDrafts[category.id],
          isNew: nextDrafts[category.id]?.isNew,
          pageId: nextDrafts[category.id]?.pageId ?? category.menu_page_id ?? undefined,
          name: nextDrafts[category.id]?.name ?? category.name,
          description: nextDrafts[category.id]?.description ?? category.description ?? "",
          descriptionVisible: nextDrafts[category.id]?.descriptionVisible ?? category.description_visible,
          visible: nextDrafts[category.id]?.visible ?? category.visible,
          sortOrder: index + 1,
          priceOptionLabels: nextDrafts[category.id]?.priceOptionLabels ?? getCategoryPriceOptionLabels(category.id),
          priceColumns: nextDrafts[category.id]?.priceColumns ?? getCategoryPriceColumns(category.id),
        };
      });
      nextDrafts[draftCategoryId] = {
        isNew: true,
        pageId,
        name: getCopyName(sourceCategory.name, existingCategoryNames),
        description: sourceCategory.description ?? "",
        descriptionVisible: sourceCategory.description_visible,
        visible: sourceCategory.visible,
        sortOrder: 0,
        priceOptionLabels: getCategoryPriceOptionLabels(sourceCategory.id),
        priceColumns: priceColumnCopy.columns,
        allowCourseOrderRequest: sourceCategory.allow_course_order_request,
        courseOrderGroups: readCourseOrderGroups(sourceCategory.course_order_groups),
      };
      return nextDrafts;
    });

    setItemBasicDrafts((currentDrafts) => {
      const nextDrafts = { ...currentDrafts };
      const copiedItemNames: string[] = [];
      sourceItems.forEach((item, index) => {
        const sourceDraft = currentDrafts[item.id];
        const draftItemId = `temp-item-category-copy-${categoryId}-${item.id}-${copyCount + 1}`;
        const copiedItemName = getCopyName(sourceDraft?.name ?? item.name, copiedItemNames);
        copiedItemNames.push(copiedItemName);
        nextDrafts[draftItemId] = {
          categoryId: draftCategoryId,
          isNew: true,
          imageUrl: sourceDraft?.imageUrl ?? item.image_url ?? null,
          imageEnabled: sourceDraft?.imageEnabled,
          imagePath: sourceDraft?.imagePath ?? item.image_path ?? null,
          imageAction: sourceDraft?.imageAction ?? "keep",
          name: copiedItemName,
          setName: sourceDraft?.setName ?? item.set_name ?? "",
          description: sourceDraft?.description ?? item.description ?? "",
          originInfo: sourceDraft?.originInfo ?? item.origin_info ?? "",
          price: sourceDraft?.price ?? (item.price == null ? "" : String(item.price)),
          priceLabel: sourceDraft?.priceLabel ?? item.price_label ?? "",
          priceNote: sourceDraft?.priceNote ?? item.price_note ?? "",
          ...copyScopedItemOptions(item, sourceDraft, priceColumnCopy.idMap),
          badgeLabel: sourceDraft?.badgeLabel ?? (capabilities.itemBadges ? getMenuItemBadgeLabel(item) ?? "" : ""),
          visible: sourceDraft?.visible ?? item.visible,
          isSoldOut: false,
          sortOrder: index,
          priceVisible: sourceDraft?.priceVisible ?? item.price_visible,
          portionLabel: sourceDraft?.portionLabel ?? item.portion_label ?? "",
          portionVisible: sourceDraft?.portionVisible ?? item.portion_visible,
          traitsVisible: sourceDraft?.traitsVisible ?? item.traits_visible,
          traitDrafts: copyItemTraitDrafts(sourceDraft?.traitDrafts ?? toItemTraitDrafts(traits.filter((trait) => trait.menu_item_id === item.id))),
          priceOptions: sourceDraft?.priceOptions ?? priceOptions.filter((option) => option.menu_item_id === item.id).sort((a, b) => a.sort_order - b.sort_order).map(toDraftPriceOption),
          badgeStyleKey: sourceDraft?.badgeStyleKey,
          badgeBackgroundColor: sourceDraft?.badgeBackgroundColor,
          badgeTextColor: sourceDraft?.badgeTextColor, badgeBorderColor: sourceDraft?.badgeBorderColor,
        };
      });
      return nextDrafts;
    });

    setContentBlockDraftsByPageId((currentDrafts) =>
      copyCategoryContentBlock(currentDrafts, {
        pageId,
        categoryId: draftCategoryId,
        visible: sourceCategory.visible,
      })
    );

    resetModes();
    setSelectedPageId(pageId);
    setSelectedCategoryId(draftCategoryId);
    setEditingCategoryId(draftCategoryId);
    setExpandedPageIds(new Set([pageId]));
    setExpandedCategoryIds(new Set([draftCategoryId]));
    markMenuManagementDirty();
    const message = `${josa(labels.categoryLabel, "이")} 임시 복사됐어요. 저장 후 공개 메뉴판에 반영돼요.`;
    toast.success(message);
  }

  function rememberMobileItemOrigin(trigger?: HTMLElement) {
    if (!basicEditor || !window.matchMedia(MOBILE_ITEM_EDITOR_QUERY).matches || mobileItemOrigin.current) return;
    mobileItemOrigin.current = { scrollY: window.scrollY, trigger: trigger ?? null };
  }

  function startEditItem(itemId: string, trigger?: HTMLElement) {
    if (!confirmDiscardDraft(() => startEditItem(itemId, trigger))) return;
    rememberMobileItemOrigin(trigger);
    const item = draftedItems.find((entry) => entry.id === itemId);
    const category = item?.category_id ? draftedCategories.find((entry) => entry.id === item.category_id) : null;
    resetModes();
    if (category) {
      if (category.menu_page_id) setSelectedPageId(category.menu_page_id);
      const pageId = category.menu_page_id;
      setSelectedCategoryId(category.id);
      if (pageId) setExpandedPageIds((expanded) => new Set(basicEditor ? [...expanded, pageId] : [pageId]));
      else if (!basicEditor) setExpandedPageIds(new Set());
      setExpandedCategoryIds((expanded) => new Set(basicEditor ? [...expanded, category.id] : [category.id]));
    } else if (item?.menu_page_id) {
      setSelectedPageId(item.menu_page_id);
      setSelectedCategoryId("");
      setExpandedPageIds(new Set([item.menu_page_id]));
      setExpandedCategoryIds(new Set());
    }
    setEditingItemId(itemId);
    setItemEditorEntryMode("edit");
  }

  function startConfirmDelete(key: string) {
    if (!confirmDiscardDraft(() => startConfirmDelete(key))) return;
    setConfirmingDeleteKey(key);
  }

  function selectPage(pageId: string) {
    if (!confirmDiscardDraft(() => selectPage(pageId))) return;
    resetModes();
    setSelectedPageId(pageId);
    setSelectedCategoryId("");
    if (basicEditor && canManagePages) {
      setEditingPageId(pageId);
      setExpandedPageIds((current) => new Set([...current, pageId]));
    }
  }

  function selectCategory(pageId: string, categoryId: string) {
    if (!confirmDiscardDraft(() => selectCategory(pageId, categoryId))) return;
    resetModes();
    setSelectedPageId(pageId);
    setSelectedCategoryId(categoryId);
    if (basicEditor) {
      setEditingCategoryId(categoryId);
      setExpandedCategoryIds(current => new Set([...current, categoryId]));
    }
  }

  function selectItem(pageId: string, categoryId: string, itemId: string, trigger?: HTMLElement) {
    if (!confirmDiscardDraft(() => selectItem(pageId, categoryId, itemId, trigger))) return;
    rememberMobileItemOrigin(trigger);
    resetModes();
    setSelectedPageId(pageId);
    setSelectedCategoryId(categoryId);
    setEditingItemId(itemId);
    setItemEditorEntryMode("list");
  }

  function applyCafeAStarterResetSnapshot(snapshot: CafeAStarterResetSnapshot, fallbackPageId = "") {
    const validation = validateCafeAStarterResetSnapshot(snapshot, {
      pageIds: canManagePages ? menuPages.map((page) => page.id) : [],
      categoryIds: categories.map((category) => category.id),
      itemIds: items.map((item) => item.id),
      widgetIds: initialMenuWidgets.map((widget) => widget.id),
    });
    if (!validation.ok) {
      toast.error(`샘플 데이터 검증에 실패했어요: ${validation.errors[0]?.message ?? "starter snapshot을 확인해 주세요."}`);
      return false;
    }

    const pageIdMap = new Map(
      snapshot.pages.map((page, index) => [
        page.id,
        canManagePages ? page.id : index === 0 ? fallbackPageId : page.id,
      ] as const),
    );
    const remapPageId = (pageId: string) => pageIdMap.get(pageId) ?? pageId;
    const nextPageDrafts: Record<string, PageBasicDraft> = canManagePages
      ? Object.fromEntries(
          snapshot.pages.map((page) => [
            page.id,
            {
              isNew: true,
              title: page.title,
              description: capabilities.pageDescription ? page.description : "",
              descriptionVisible: capabilities.pageDescription ? page.descriptionVisible : false,
              visible: page.visible,
              sortOrder: page.sortOrder,
              displaySettings: DEFAULT_MENU_PAGE_DISPLAY_SETTINGS,
            } satisfies PageBasicDraft,
          ]),
        )
      : {};
    const nextCategoryDrafts: Record<string, CategoryBasicDraft> = Object.fromEntries(
      snapshot.categories.map((category) => {
        const allowedPriceColumnIds = new Set(category.priceColumns.map((column) => column.id));
        return [
          category.id,
          {
            isNew: true,
            pageId: remapPageId(category.pageId),
            name: category.name,
            description: capabilities.categoryDescription ? category.description : "",
            descriptionVisible: capabilities.categoryDescription ? category.descriptionVisible : false,
            visible: category.visible,
            sortOrder: category.sortOrder,
            priceColumns: canManageCategoryPriceColumns
              ? category.priceColumns
                  .slice(0, maxCategoryPriceColumns)
                  .map((column) => ({
                    id: column.id,
                    key: column.key || getCategoryPriceColumnKey(column.label, column.sortOrder),
                    label: column.label,
                    visible: column.visible,
                    sortOrder: column.sortOrder,
                  } satisfies CategoryPriceColumnDraft))
              : [],
            priceOptionLabels: usesLegacyCategoryPriceOptionColumns
              ? category.priceColumns
                  .filter((column) => allowedPriceColumnIds.has(column.id) && column.visible)
                  .map((column) => column.label)
              : undefined,
          } satisfies CategoryBasicDraft,
        ] as const;
      }),
    );
    const visiblePriceColumnIds = new Set(
      Object.values(nextCategoryDrafts).flatMap((category) => category.priceColumns?.map((column) => column.id ?? "") ?? []),
    );
    const nextItemDrafts: Record<string, ItemBasicDraft> = Object.fromEntries(
      snapshot.items.map((item) => {
        const priceColumnValues = canManageCategoryPriceColumns
          ? item.priceColumnValues
              .filter((value) => visiblePriceColumnIds.has(value.priceColumnId))
              .map((value) => ({
                id: value.id,
                priceColumnId: value.priceColumnId,
                price: value.price,
                priceLabel: value.priceLabel,
                visible: value.visible,
                sortOrder: value.sortOrder,
              } satisfies ItemPriceColumnValueDraft))
          : [];

        return [
          item.id,
          {
            categoryId: item.categoryId,
            isNew: true,
            imageUrl: capabilities.menuItemImages ? item.imageUrl : null,
            imagePath: capabilities.menuItemImages ? item.imagePath : null,
            imageAction: "keep",
            name: item.name,
            setName: item.setName,
            description: capabilities.itemDescription ? item.description : "",
            originInfo: capabilities.originInfo ? item.originInfo : "",
            price: item.price,
            priceLabel: canManageCategoryPriceColumns ? "" : item.priceLabel,
            singlePriceInputMode: "number",
            priceNote: supportsPriceNote && priceColumnValues.length === 0 ? item.priceNote : "",
            badgeLabel: capabilities.itemBadges ? item.badgeLabel : "",
            visible: item.visible,
            sortOrder: item.sortOrder,
            priceVisible: item.priceVisible,
            portionLabel: capabilities.itemPortionLabel ? item.portionLabel : "",
            portionVisible: capabilities.itemPortionLabel ? item.portionVisible : false,
            traitsVisible: item.traitsVisible,
            traitDrafts: [],
            priceOptions: capabilities.priceOptions && !canManageCategoryPriceColumns ? [] : undefined,
            priceColumnValues,
            isSoldOut: item.isSoldOut,
          } satisfies ItemBasicDraft,
        ] as const;
      }),
    );

    if (canManageTimeSales) {
      snapshot.timeSales.forEach((timeSale) => {
        const ownerItemDraft = nextItemDrafts[timeSale.ownerItemId];
        if (!ownerItemDraft) return;
        const targets = timeSale.targets.map((target) => ({
          targetId: null,
          itemId: target.itemId,
          priceColumnId: target.priceColumnId,
          salePrice: String(target.salePrice),
          salePriceLabel: target.salePriceLabel ?? null,
          visible: target.visible,
        } satisfies ItemTimeSaleTargetDraft));
        ownerItemDraft.timeSale = {
          clientKey: `starter:${timeSale.presetKey}`,
          promotionId: null,
          enabled: true,
          name: timeSale.name || "타임세일",
          salePrice: targets.find((target) => target.priceColumnId === null)?.salePrice ?? targets[0]?.salePrice ?? "",
          targets,
          startsAt: toLocalDateTimeInputValue(timeSale.startsAt),
          endsAt: toLocalDateTimeInputValue(timeSale.endsAt),
          scheduleType: normalizeTimeSaleScheduleType(timeSale.scheduleType),
          dailyStartTime: timeSale.dailyStartTime?.slice(0, 5) ?? "",
          dailyEndTime: timeSale.dailyEndTime?.slice(0, 5) ?? "",
          timeDisplayMode: normalizeTimeSaleDisplayMode(timeSale.timeDisplayMode),
          displayText: timeSale.timeDisplayText ?? "",
          badgeText: timeSale.badgeText,
          badgeBackgroundColor: normalizeTimeSaleBadgeBackgroundColor(timeSale.badgeBackgroundColor),
          badgeTextColor: timeSale.badgeTextColor,
          active: timeSale.active,
        };
      });
    }

    const nextWidgetDraftsById: Record<string, MenuWidgetDraft> = menuWidgetCapability.enabled
      ? Object.fromEntries(
          snapshot.widgets.map((widget) => [
            widget.id,
            {
              ...widget,
              menuPageId: remapPageId(widget.menuPageId),
            },
          ]),
        )
      : {};
    const nextContentBlocksByPageId = menuWidgetCapability.enabled
      ? Object.fromEntries(
          Object.entries(snapshot.mixedContentOrder).map(([pageId, blocks]) => {
            const remappedPageId = remapPageId(pageId);
            return [
              remappedPageId,
              blocks
                .filter((block) => block.blockType === "category" || nextWidgetDraftsById[block.id])
                .map((block, index) => ({
                  ...block,
                  menuPageId: remappedPageId,
                  sortOrder: index,
                })),
            ] as const;
          }),
        )
      : createCategoryOnlyContentBlockDraftsByPageId({
          pages: canManagePages
            ? snapshot.pages.map((page) => ({ id: page.id }))
            : fallbackPageId
              ? [{ id: fallbackPageId }]
              : [],
          categories: Object.entries(nextCategoryDrafts).map(([id, draft]) => ({
            id,
            menuPageId: draft.pageId ?? "",
            sortOrder: draft.sortOrder,
            visible: draft.visible ?? true,
          })),
        });

    const firstPageId = remapPageId(snapshot.pages.find((page) => page.visible)?.id ?? snapshot.pages[0]?.id ?? fallbackPageId);
    const firstCategoryId =
      snapshot.categories.find((category) => category.visible && remapPageId(category.pageId) === firstPageId)?.id ??
      snapshot.categories.find((category) => category.visible)?.id ??
      snapshot.categories[0]?.id ??
      "";
    const firstItemId =
      firstCategoryId
        ? snapshot.items.find((item) => item.visible && item.categoryId === firstCategoryId)?.id ??
          snapshot.items.find((item) => item.categoryId === firstCategoryId)?.id ??
          ""
        : "";

    setPageBasicDrafts(nextPageDrafts);
    setCategoryBasicDrafts(nextCategoryDrafts);
    setItemBasicDrafts(nextItemDrafts);
    setPendingItemDrafts({});
    setWidgetDraftsById(nextWidgetDraftsById);
    setContentBlockDraftsByPageId(nextContentBlocksByPageId);
    setDeletedWidgetIds(new Set(menuWidgetCapability.enabled ? snapshot.deletedWidgetIds : []));
    setDeletedPageIds(canManagePages ? new Set(snapshot.deletedPageIds) : new Set());
    setDeletedCategoryIds(new Set(snapshot.deletedCategoryIds));
    setDeletedItemIds(new Set(snapshot.deletedItemIds));
    resetModes();
    setIsSampleResetConfirming(false);
    setSelectedPageId(firstPageId);
    setSelectedCategoryId(firstCategoryId);
    setEditingItemId(firstItemId);
    setItemEditorEntryMode("list");
    setExpandedPageIds(new Set(firstPageId ? [firstPageId] : []));
    setExpandedCategoryIds(new Set(firstCategoryId ? [firstCategoryId] : []));
    markMenuManagementDirty();
    cafeAStarterReset?.applySnapshot(snapshot);
    toast.success("오브커피 샘플이 임시 상태로 복원됐어요. 메뉴, 대표 영역, 특가세일은 메뉴판 구성 저장 후 반영돼요.");
    return true;
  }

  function resetCafeAMenuManagementToStarterDraft(fixedPageId = "") {
    if (menuWidgetCapability.enabled && !globalThis.crypto?.randomUUID) {
      toast.error("브라우저가 위젯 ID 생성을 지원하지 않아 오브커피 샘플을 복원할 수 없어요.");
      return false;
    }

    const result = buildCafeAStarterResetSnapshot({
      preset: starterPreset as StarterPreset,
      persistedIds: {
        pageIds: canManagePages ? menuPages.map((page) => page.id) : [],
        categoryIds: categories.map((category) => category.id),
        itemIds: items.map((item) => item.id),
        widgetIds: initialMenuWidgets.map((widget) => widget.id),
      },
      idFactory: createCafeAStarterResetClientDraftId,
      now: new Date(),
    });

    if (!result.ok) {
      toast.error(`샘플 데이터 검증에 실패했어요: ${result.errors[0]?.message ?? "starter snapshot을 확인해 주세요."}`);
      return false;
    }

    return applyCafeAStarterResetSnapshot(result.snapshot, fixedPageId);
  }

  function resetMenuManagementToStarterDraft() {
    if (!starterPreset || isSampleResetApplying) return;
    // Dining also uses option columns, so the template itself decides which sample comes back.
    if (isAubeTable) {
      resetDiningToStarterDraft();
      return;
    }
    if (templateKey === "display_menu_a") {
      resetDisplayMenuAToPreviewDraft();
      return;
    }
    const fixedPageId = !canManagePages ? selectedPage?.id ?? firstVisiblePageId : "";
    if (!canManagePages && !fixedPageId) {
      toast.error("기본 메뉴 페이지를 찾을 수 없어 샘플로 되돌릴 수 없어요.");
      return;
    }

    setIsSampleResetApplying(true);
    if (starterPreset.template_key === "cafe_design_a" || starterPreset.template_key === "cafe_mocha_forest_a" || starterPreset.template_key === "cafe_sunday_line_a" || starterPreset.template_key === "cafe_van_gogh_a" || starterPreset.template_key === "restaurant_aonami_a" || starterPreset.template_key === "restaurant_hanago_a" || starterPreset.template_key === "fast_food_pauls_burger_a" || starterPreset.template_key === "restaurant_gnq_a" || starterPreset.template_key === "restaurant_toriclub_a" || starterPreset.template_key === "restaurant_aged_hanwoo_a" || starterPreset.template_key === "cafe_round_focus_a" || starterPreset.template_key === "fast_food_loop_bagel_a") {
      try {
        resetCafeAMenuManagementToStarterDraft(fixedPageId);
      } finally {
        setIsSampleResetApplying(false);
      }
      return;
    }

    const resetSeed = window.crypto?.randomUUID?.() ?? "sample-reset";
    const nextPageDrafts: Record<string, PageBasicDraft> = {};
    const nextCategoryDrafts: Record<string, CategoryBasicDraft> = {};
    const nextItemDrafts: Record<string, ItemBasicDraft> = {};
    const itemDraftIdByName = new Map<string, string>();
    const itemCategoryDraftIdByName = new Map<string, string>();
    const priceColumnDraftIdByCategoryAndKey = new Map<string, string>();
    let firstPageId = "";
    let firstCategoryId = "";

    starterPreset.pages.forEach((page, pageIndex) => {
      const pageId = fixedPageId || `temp-page-sample-${resetSeed}-${pageIndex + 1}`;
      if (!firstPageId) firstPageId = pageId;

      if (canManagePages) {
        nextPageDrafts[pageId] = {
          isNew: true,
          title: page.title,
          description: capabilities.pageDescription ? "" : "",
          descriptionVisible: false,
          visible: true,
          sortOrder: pageIndex,
          displaySettings: DEFAULT_MENU_PAGE_DISPLAY_SETTINGS,
        };
      }

      page.categories.forEach((category, categoryIndex) => {
        const categoryId = `temp-category-sample-${resetSeed}-${pageIndex + 1}-${categoryIndex + 1}`;
        if (!firstCategoryId) firstCategoryId = categoryId;
        const categoryPriceColumnDrafts =
          canManageCategoryPriceColumns
            ? (category.price_columns ?? [])
                .slice(0, maxCategoryPriceColumns)
                .map((column, columnIndex) => {
                  const key = column.key || getCategoryPriceColumnKey(column.label, columnIndex);
                  const columnId = `temp-price-column-sample-${resetSeed}-${pageIndex + 1}-${categoryIndex + 1}-${key}`;
                  priceColumnDraftIdByCategoryAndKey.set(`${categoryId}:${key}`, columnId);
                  return {
                    id: columnId,
                    key,
                    label: column.label,
                    visible: column.visible !== false,
                    sortOrder: columnIndex,
                  } satisfies CategoryPriceColumnDraft;
                })
            : [];

        nextCategoryDrafts[categoryId] = {
          isNew: true,
          pageId,
          name: category.name,
          description: capabilities.categoryDescription ? category.description ?? "" : "",
          descriptionVisible: capabilities.categoryDescription ? Boolean(category.description && (category.description_visible ?? true)) : false,
          visible: true,
          sortOrder: categoryIndex,
          priceColumns: categoryPriceColumnDrafts,
        };

        category.items.forEach((starterItem, itemIndex) => {
          const badgeLabel = capabilities.itemBadges ? starterItem.badge_label ?? (starterItem.recommended ? "추천" : "") : "";
          const itemId = `temp-item-sample-${resetSeed}-${pageIndex + 1}-${categoryIndex + 1}-${itemIndex + 1}`;
          itemDraftIdByName.set(starterItem.name, itemId);
          itemCategoryDraftIdByName.set(starterItem.name, categoryId);
          const priceColumnValues: ItemPriceColumnValueDraft[] =
            canManageCategoryPriceColumns
              ? (starterItem.price_column_values ?? [])
                  .flatMap((value, valueIndex) => {
                    const columnId = priceColumnDraftIdByCategoryAndKey.get(`${categoryId}:${value.key}`);
                    if (!columnId || value.price == null) return [];
                    return [{
                      id: `temp-price-column-value-sample-${resetSeed}-${pageIndex + 1}-${categoryIndex + 1}-${itemIndex + 1}-${value.key}`,
                      priceColumnId: columnId,
                      price: String(value.price),
                      priceLabel: "",
                      visible: value.visible !== false,
                      sortOrder: valueIndex,
                    } satisfies ItemPriceColumnValueDraft];
                  })
              : [];

          nextItemDrafts[itemId] = {
            categoryId,
            isNew: true,
            imageUrl: capabilities.menuItemImages ? starterItem.image_url ?? null : null,
            imagePath: null,
            imageAction: "keep",
            name: starterItem.name,
            setName: starterItem.set_name ?? "",
            description: capabilities.itemDescription ? starterItem.description ?? "" : "",
            originInfo: "",
            price: starterItem.price == null ? "" : String(starterItem.price),
            priceLabel: canManageCategoryPriceColumns ? "" : starterItem.price_label ?? "",
            singlePriceInputMode: "number",
            priceNote: supportsPriceNote && priceColumnValues.length === 0 ? starterItem.price_note ?? "" : "",
            badgeLabel,
            visible: starterPreset.sample_items_visible ?? true,
            sortOrder: itemIndex,
            priceVisible: true,
            portionLabel: capabilities.itemPortionLabel ? starterItem.portion_label ?? "" : "",
            portionVisible: capabilities.itemPortionLabel ? Boolean(starterItem.portion_label) : false,
            traitsVisible: false,
            traitDrafts: [],
            priceOptions: capabilities.priceOptions
              ? starterItem.price_options?.slice(0, capabilities.maxPriceOptionsPerItem ?? MENU_LIMITS.maxPriceOptionsPerItem).map((option, optionIndex) => ({
                  id: `temp-price-option-sample-${resetSeed}-${pageIndex + 1}-${categoryIndex + 1}-${itemIndex + 1}-${optionIndex + 1}`,
                  label: option.label,
                  price: option.price == null ? "" : String(option.price),
                  priceLabel: option.price_label ?? "",
                  visible: true,
                  sortOrder: optionIndex,
                }))
              : undefined,
            priceColumnValues,
          };
        });
      });
    });

    const timeSaleWindowStart = new Date();
    const timeSaleWindowEnd = new Date(timeSaleWindowStart.getTime());
    timeSaleWindowEnd.setDate(timeSaleWindowEnd.getDate() + 30);
    const timeSaleStartsAt = toLocalDateTimeInputValue(timeSaleWindowStart.toISOString());
    const timeSaleEndsAt = toLocalDateTimeInputValue(timeSaleWindowEnd.toISOString());

    (starterPreset.time_sales ?? []).forEach((timeSale) => {
      const firstTarget = timeSale.targets?.[0];
      const ownerItemName = firstTarget?.target_item_name ?? "";
      const ownerItemId = itemDraftIdByName.get(ownerItemName);
      const ownerCategoryId = itemCategoryDraftIdByName.get(ownerItemName);
      if (!ownerItemId || !ownerCategoryId) return;

      const targets: ItemTimeSaleTargetDraft[] = (timeSale.targets ?? [])
        .filter((target) => target.target_item_name === ownerItemName)
        .flatMap((target) => {
          const priceColumnId = target.target_price_column_key
            ? priceColumnDraftIdByCategoryAndKey.get(`${ownerCategoryId}:${target.target_price_column_key}`) ?? null
            : null;
          if (target.target_price_column_key && !priceColumnId) return [];
          return [{
            targetId: null,
            itemId: ownerItemId,
            priceColumnId,
            salePrice: String(target.sale_price),
            salePriceLabel: null,
            visible: true,
          } satisfies ItemTimeSaleTargetDraft];
        });
      if (targets.length === 0) return;

      nextItemDrafts[ownerItemId] = {
        ...nextItemDrafts[ownerItemId],
        timeSale: {
          clientKey: `starter:${timeSale.key ?? ownerItemName}`,
          promotionId: null,
          enabled: true,
          name: timeSale.name || "타임세일",
          salePrice: targets.find((target) => target.priceColumnId === null)?.salePrice ?? targets[0]?.salePrice ?? "",
          targets,
          startsAt: timeSaleStartsAt,
          endsAt: timeSaleEndsAt,
          scheduleType: normalizeTimeSaleScheduleType(timeSale.schedule_type),
          dailyStartTime: timeSale.daily_start_time?.slice(0, 5) ?? "",
          dailyEndTime: timeSale.daily_end_time?.slice(0, 5) ?? "",
          timeDisplayMode: normalizeTimeSaleDisplayMode(timeSale.time_display_mode ?? DEFAULT_TIME_SALE_DISPLAY_MODE),
          displayText: timeSale.time_display_text ?? "",
          badgeText: timeSale.badge_text || DEFAULT_TIME_SALE_BADGE_TEXT,
          badgeBackgroundColor: normalizeTimeSaleBadgeBackgroundColor(timeSale.badge_background_color ?? DEFAULT_TIME_SALE_BADGE_BACKGROUND_COLOR),
          active: true,
        },
      };
    });

    setPageBasicDrafts(canManagePages ? nextPageDrafts : {});
    setCategoryBasicDrafts(nextCategoryDrafts);
    setItemBasicDrafts(nextItemDrafts);
    setPendingItemDrafts({});
    setWidgetDraftsById({});
    setContentBlockDraftsByPageId(
      createCategoryOnlyContentBlockDraftsByPageId({
        pages: canManagePages ? Object.keys(nextPageDrafts).map((id) => ({ id })) : [{ id: fixedPageId }],
        categories: Object.entries(nextCategoryDrafts).map(([id, draft]) => ({
          id,
          menuPageId: draft.pageId ?? "",
          sortOrder: draft.sortOrder,
          visible: draft.visible ?? true,
        })),
      })
    );
    setDeletedWidgetIds(new Set(Object.keys(widgetDraftsById)));
    setDeletedPageIds(canManagePages ? new Set(menuPages.map((page) => page.id)) : new Set());
    setDeletedCategoryIds(new Set(categories.map((category) => category.id)));
    setDeletedItemIds(new Set(items.map((item) => item.id)));
    resetModes();
    setIsSampleResetConfirming(false);
    setSelectedPageId(firstPageId);
    setSelectedCategoryId(firstCategoryId);
    setExpandedPageIds(new Set(firstPageId ? [firstPageId] : []));
    setExpandedCategoryIds(new Set(firstCategoryId ? [firstCategoryId] : []));
    markMenuManagementDirty();
    toast.success("메뉴 관리 내용이 샘플 데이터로 임시 변경됐어요. 저장 후 공개 메뉴판에 반영돼요.");
    setIsSampleResetApplying(false);
  }

  function resetDiningToStarterDraft() {
    if (!diningStarterSample || !canManagePages || !globalThis.crypto?.randomUUID) {
      toast.error("이 템플릿의 샘플을 불러올 수 없어요. 새로고침한 뒤 다시 시도해 주세요.");
      return;
    }

    const next = buildDiningStarterResetDrafts(diningStarterSample, {
      templateKey,
      seed: crypto.randomUUID(),
      createWidgetId: () => crypto.randomUUID(),
      now: new Date(),
      maxPriceOptions: capabilities.maxPriceOptionsPerItem ?? MENU_LIMITS.maxPriceOptionsPerItem,
    });
    const nextItemDrafts: Record<string, ItemBasicDraft> = next.items;
    next.timeSales.forEach((timeSale) => {
      const targets = timeSale.items.map((target) => ({
        targetId: null,
        itemId: target.menuItemId,
        priceColumnId: target.priceColumnId,
        salePrice: String(target.salePrice ?? ""),
        salePriceLabel: target.salePriceLabel,
        visible: target.visible,
      } satisfies ItemTimeSaleTargetDraft));
      nextItemDrafts[timeSale.ownerItemId].timeSale = {
        clientKey: `starter:${timeSale.id}`,
        promotionId: null,
        enabled: true,
        name: timeSale.name,
        salePrice: targets[0].salePrice,
        targets,
        startsAt: toLocalDateTimeInputValue(timeSale.startsAt),
        endsAt: toLocalDateTimeInputValue(timeSale.endsAt),
        scheduleType: normalizeTimeSaleScheduleType(timeSale.scheduleType),
        dailyStartTime: timeSale.dailyStartTime?.slice(0, 5) ?? "",
        dailyEndTime: timeSale.dailyEndTime?.slice(0, 5) ?? "",
        timeDisplayMode: normalizeTimeSaleDisplayMode(timeSale.timeDisplayMode),
        displayText: timeSale.displayText ?? "",
        badgeText: timeSale.badgeText || DEFAULT_TIME_SALE_BADGE_TEXT,
        badgeBackgroundColor: normalizeTimeSaleBadgeBackgroundColor(timeSale.badgeBackgroundColor),
        active: true,
      };
    });

    const firstPageId = Object.keys(next.pages)[0] ?? "";
    const firstCategoryId = Object.entries(next.categories).find(([, category]) => category.pageId === firstPageId)?.[0] ?? "";
    setPageBasicDrafts(next.pages);
    setCategoryBasicDrafts(next.categories);
    setItemBasicDrafts(nextItemDrafts);
    setPendingItemDrafts({});
    setWidgetDraftsById(next.widgetDraftsById);
    setContentBlockDraftsByPageId(next.contentBlockDraftsByPageId);
    setDeletedWidgetIds(new Set(initialMenuWidgets.map((widget) => widget.id)));
    setDeletedPageIds(new Set(menuPages.map((page) => page.id)));
    setDeletedCategoryIds(new Set(categories.map((category) => category.id)));
    setDeletedItemIds(new Set(items.map((item) => item.id)));
    resetModes();
    setIsSampleResetConfirming(false);
    setSelectedPageId(firstPageId);
    setSelectedCategoryId(firstCategoryId);
    setExpandedPageIds(new Set(firstPageId ? [firstPageId] : []));
    setExpandedCategoryIds(new Set(firstCategoryId ? [firstCategoryId] : []));
    markMenuManagementDirty();
    toast.success("메뉴판 구성이 템플릿 샘플로 바뀌었어요. 저장해야 미리보기와 손님 메뉴판에 반영돼요.");
  }

  function resetDisplayMenuAToPreviewDraft() {
    if (isSampleResetApplying) return;

    setIsSampleResetApplying(true);

    const resetSeed = window.crypto?.randomUUID?.() ?? "display-sample-reset";
    const previewData = buildDisplayMenuAPreviewData();
    const sortedPreviewPages = sortMenuPages(previewData.pages.filter((page) => page.visible));
    const previewPageIdMap = new Map(sortedPreviewPages.map((page, pageIndex) => [page.id, `temp-page-sample-${resetSeed}-${pageIndex + 1}`]));
    const previewPageOrderById = new Map(sortedPreviewPages.map((page, pageIndex) => [page.id, pageIndex]));
    const nextPageDrafts: Record<string, PageBasicDraft> = {};
    const nextCategoryDrafts: Record<string, CategoryBasicDraft> = {};
    const nextItemDrafts: Record<string, ItemBasicDraft> = {};
    const priceOptionsByItemId = new Map<string, typeof previewData.priceOptions>();
    const previewItemsByCategoryId = new Map<string, typeof previewData.items>();

    previewData.priceOptions.forEach((option) => {
      const options = priceOptionsByItemId.get(option.menu_item_id) ?? [];
      options.push(option);
      priceOptionsByItemId.set(option.menu_item_id, options);
    });

    previewData.items.forEach((item) => {
      if (!item.category_id) return;
      const categoryItems = previewItemsByCategoryId.get(item.category_id) ?? [];
      categoryItems.push(item);
      previewItemsByCategoryId.set(item.category_id, categoryItems);
    });

    sortedPreviewPages.forEach((page, pageIndex) => {
      const draftPageId = previewPageIdMap.get(page.id);
      if (!draftPageId) return;

      nextPageDrafts[draftPageId] = {
        isNew: true,
        title: page.title,
        description: "",
        descriptionVisible: false,
        visible: true,
        sortOrder: pageIndex,
        displaySettings: normalizeMenuPageDisplaySettings(page.display_settings),
      };
    });

    previewData.categories
      .filter((category) => category.visible)
      .sort((left, right) => {
        const leftPageOrder = previewPageOrderById.get(left.menu_page_id ?? "") ?? Number.MAX_SAFE_INTEGER;
        const rightPageOrder = previewPageOrderById.get(right.menu_page_id ?? "") ?? Number.MAX_SAFE_INTEGER;
        return leftPageOrder - rightPageOrder || (left.sort_order ?? 0) - (right.sort_order ?? 0);
      })
      .forEach((category) => {
        const draftPageId = previewPageIdMap.get(category.menu_page_id ?? "");
        if (!draftPageId) return;

        const categoryIndex = Object.values(nextCategoryDrafts).filter((draft) => draft.pageId === draftPageId).length;
        const draftCategoryId = `temp-category-sample-${resetSeed}-${category.id}`;
        const categoryItems = previewItemsByCategoryId.get(category.id) ?? [];
        const categoryOptionLabelsByKey = new Map<string, { label: string; count: number; firstSortOrder: number }>();
        categoryItems.forEach((item) => {
          (priceOptionsByItemId.get(item.id) ?? [])
            .filter((option) => option.visible)
            .forEach((option) => {
              const label = option.label.trim();
              if (!label) return;
              const key = label.toLocaleUpperCase("ko-KR");
              const current = categoryOptionLabelsByKey.get(key);
              if (current) {
                current.count += 1;
                current.firstSortOrder = Math.min(current.firstSortOrder, option.sort_order ?? 0);
              } else {
                categoryOptionLabelsByKey.set(key, { label, count: 1, firstSortOrder: option.sort_order ?? 0 });
              }
            });
        });
        const categoryOptionLabels = normalizeDraftPriceOptionLabels(
          Array.from(categoryOptionLabelsByKey.values())
            .sort((left, right) => left.firstSortOrder - right.firstSortOrder || right.count - left.count)
            .map((option) => option.label),
          capabilities.maxPriceOptionsPerItem ?? MENU_LIMITS.maxPriceOptionsPerItem
        );

        nextCategoryDrafts[draftCategoryId] = {
          isNew: true,
          pageId: draftPageId,
          name: category.name,
          description: "",
          descriptionVisible: false,
          visible: true,
          sortOrder: categoryIndex,
          priceOptionLabels: categoryOptionLabels,
        };

        categoryItems
          .filter((item) => item.visible)
          .sort((left, right) => (left.sort_order ?? 0) - (right.sort_order ?? 0))
          .forEach((item, itemIndex) => {
            const itemOptions = (priceOptionsByItemId.get(item.id) ?? [])
              .filter((option) => option.visible)
              .sort((left, right) => (left.sort_order ?? 0) - (right.sort_order ?? 0));

            nextItemDrafts[`temp-item-sample-${resetSeed}-${item.id}`] = {
              categoryId: draftCategoryId,
              isNew: true,
              imageUrl: null,
              imagePath: null,
              imageAction: "keep",
              name: item.name,
              setName: item.set_name ?? "",
              description: "",
              originInfo: "",
              price: item.price == null ? "" : String(item.price),
              priceLabel: item.price_label ?? "",
              priceNote: "",
              badgeLabel: capabilities.itemBadges ? getMenuItemBadgeLabel(item) ?? "" : "",
              visible: true,
              sortOrder: itemIndex,
              priceVisible: item.price_visible,
              portionLabel: "",
              portionVisible: false,
              traitsVisible: false,
              traitDrafts: [],
              priceOptions: itemOptions.length > 0
                ? itemOptions.slice(0, capabilities.maxPriceOptionsPerItem ?? MENU_LIMITS.maxPriceOptionsPerItem).map((option, optionIndex) => ({
                    id: `temp-price-option-sample-${resetSeed}-${item.id}-${optionIndex + 1}`,
                    label: option.label,
                    price: option.price == null ? "" : String(option.price),
                    priceLabel: option.price_label ?? "",
                    visible: true,
                    sortOrder: option.sort_order ?? optionIndex,
                  }))
                : undefined,
            };
          });
      });

    const preferredPreviewPage = sortedPreviewPages.find((page) => {
      const settings = normalizeMenuPageDisplaySettings(page.display_settings);
      return settings.pageType === "menu" && settings.menuLayoutType === "full_menu";
    }) ?? sortedPreviewPages.find((page) => normalizeMenuPageDisplaySettings(page.display_settings).pageType === "menu") ?? sortedPreviewPages[0] ?? null;
    const firstPageId = preferredPreviewPage ? previewPageIdMap.get(preferredPreviewPage.id) ?? "" : "";
    const firstCategoryId = Object.entries(nextCategoryDrafts).find(([, draft]) => draft.pageId === firstPageId)?.[0] ?? Object.keys(nextCategoryDrafts)[0] ?? "";

    setPageBasicDrafts(nextPageDrafts);
    setCategoryBasicDrafts(nextCategoryDrafts);
    setItemBasicDrafts(nextItemDrafts);
    setPendingItemDrafts({});
    setWidgetDraftsById({});
    setContentBlockDraftsByPageId(
      createCategoryOnlyContentBlockDraftsByPageId({
        pages: Object.keys(nextPageDrafts).map((id) => ({ id })),
        categories: Object.entries(nextCategoryDrafts).map(([id, draft]) => ({
          id,
          menuPageId: draft.pageId ?? "",
          sortOrder: draft.sortOrder,
          visible: draft.visible ?? true,
        })),
      })
    );
    setDeletedWidgetIds(new Set(Object.keys(widgetDraftsById)));
    setDeletedPageIds(new Set(menuPages.map((page) => page.id)));
    setDeletedCategoryIds(new Set(categories.map((category) => category.id)));
    setDeletedItemIds(new Set(items.map((item) => item.id)));
    resetModes();
    setIsSampleResetConfirming(false);
    setSelectedPageId(firstPageId);
    setSelectedCategoryId(firstCategoryId);
    setExpandedPageIds(new Set(firstPageId ? [firstPageId] : []));
    setExpandedCategoryIds(new Set(firstCategoryId ? [firstCategoryId] : []));
    markMenuManagementDirty();
    toast.success("디스플레이 샘플 데이터가 임시 변경됐어요. 저장 후 미리보기와 공개 메뉴판에 반영돼요.");
    setIsSampleResetApplying(false);
  }

  const selectedPageCopyDisabledReason = selectedPage ? getPageCopyDisabledReason(selectedPage.id) : "";
  const sampleResetDisabledReason = starterPreset ? "" : "이 템플릿의 샘플 데이터를 찾을 수 없어요.";
  const aiMenuCleanupCategories = getCleanedAiMenuCategories();
  const aiMenuCleanupCategoryCount = aiMenuCleanupCategories.length;
  const aiMenuCleanupTargetPage = selectedPage ?? sortedPages.find((page) => page.visible) ?? sortedPages[0] ?? null;
  const aiMenuCleanupTargetPageCategoryCount = aiMenuCleanupTargetPage
    ? draftedCategories.filter((category) => category.menu_page_id === aiMenuCleanupTargetPage.id).length
    : 0;
  const aiMenuCleanupCurrentPageTotal = aiMenuCleanupTargetPageCategoryCount + aiMenuCleanupCategoryCount;
  const aiMenuCleanupResultFitsOnePage =
    aiMenuCleanupCategoryCount > 0 && aiMenuCleanupCategoryCount <= MENU_LIMITS.maxCategoriesPerPage;
  const aiMenuCleanupCurrentPageBlocked =
    Boolean(menuCleanupResult && aiMenuCleanupTargetPage && aiMenuCleanupCurrentPageTotal > MENU_LIMITS.maxCategoriesPerPage);
  const aiMenuCleanupNewPageBlocked = Boolean(menuCleanupResult && (!canManagePages || sortedPages.length >= MENU_LIMITS.maxPagesPerSite));
  const aiMenuCleanupTooManyCategories = Boolean(menuCleanupResult && aiMenuCleanupCategoryCount > MENU_LIMITS.maxCategoriesPerPage);
  const renderedContentBlockCount = visibleStructurePages.reduce((count, page) => {
    if (canConfigureDisplayPages && isPromotionDisplayPage(getDraftedPageDisplaySettings(page))) return count;
    const pageCategories = sortCategories(draftedCategories.filter((category) => category.menu_page_id === page.id));
    return count + getStructureContentBlocksForPage(page.id, pageCategories).length;
  }, 0);
  const renderedWidgetRowCount = menuWidgetCapability.enabled
    ? visibleStructurePages.reduce((count, page) => {
        if (canConfigureDisplayPages && isPromotionDisplayPage(getDraftedPageDisplaySettings(page))) return count;
        const pageCategories = sortCategories(draftedCategories.filter((category) => category.menu_page_id === page.id));
        return count + getStructureContentBlocksForPage(page.id, pageCategories).filter((block) => block.blockType === "widget").length;
      }, 0)
    : 0;

  function getStructureContentBlocksForPage(pageId: string, pageCategories: typeof draftedCategories): MenuEditorContentBlockDraft[] {
    if (menuWidgetCapability.enabled) {
      const blocks = contentBlockDraftsByPageId[pageId];
      if (blocks) return orderWidgetContentBlocks(blocks, widgetDraftsById, templateKey);
    }

    return createCategoryContentBlocksForPage(
      pageId,
      pageCategories.map((category) => ({
        id: category.id,
        menuPageId: category.menu_page_id ?? "",
        sortOrder: category.sort_order ?? 0,
        visible: category.visible,
      })),
    );
  }

  const structureHelp = (
    <HelpTooltip label="메뉴판 구조 도움말">
      {canManagePages
        ? `${labels.pageLabel} 안에 ${josa(labels.categoryLabel, "이")} 있고, ${labels.categoryLabel} 안에 ${josa(labels.itemLabel, "이")} 들어가요.`
        : `${labels.categoryLabel} 안에 ${josa(labels.itemLabel, "이")} 들어가요.`} 왼쪽 순서 이동 아이콘을 드래그하거나, 선택한 줄의 위/아래 버튼으로 순서를 바꿀 수 있어요. 페이지를 닫으면 하위 카테고리와 메뉴 아이템이 접혀서 숨겨져요. 변경사항은 저장 후 공개 메뉴판에 반영돼요.
    </HelpTooltip>
  );
  const menuCleanupButton = (
    <button
      type="button"
      onClick={() => {
        setMenuCleanupResult(null);
        setIsMenuCleanupOpen(true);
      }}
      disabled={localAiMenuCleanupUsage.used >= localAiMenuCleanupUsage.limit}
      aria-label={basicEditor ? "AI 메뉴 정리 · 3크레딧" : undefined}
      title={basicEditor ? "AI 메뉴 정리 · 3크레딧" : undefined}
      className={basicEditor ? "am-btn am-btn-ai am-btn-sm" : "am-btn"}
    >
      {basicEditor && <Sparkles size={16} aria-hidden="true" />}
      {basicEditor ? "AI 정리" : "AI 메뉴 정리 · 3크레딧"}
    </button>
  );
  // Renewal tree (2026-12-04): the selected row carries its own ↑↓ instead of a separate "선택한 항목 순서" row.
  const showRowMoveControls = basicEditor && selectedOrderMoveTarget != null && selectedOrderMoveIndex >= 0 && selectedOrderMoveTarget.siblingIds.length > 1;
  const rowMoveControls = showRowMoveControls ? (
    <span className="am-tree-move" role="group" aria-label={`선택한 ${selectedOrderMoveTarget.label} 순서`}
      onClick={(event) => event.stopPropagation()} onPointerUp={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
      <button type="button" onClick={() => moveSelectedOrder(-1)} disabled={!canMoveSelectedOrderUp} aria-label="위로 이동" title="위로 이동">
        <ArrowUp size={14} aria-hidden="true" />
      </button>
      <button type="button" onClick={() => moveSelectedOrder(1)} disabled={!canMoveSelectedOrderDown} aria-label="아래로 이동" title="아래로 이동">
        <ArrowDown size={14} aria-hidden="true" />
      </button>
    </span>
  ) : null;
  function openUnsavedChange(change: MenuEditorChange) {
    const target = change.target;
    if (target?.type === "item") selectItem(target.pageId ?? "", target.categoryId ?? "", change.id);
    else if (target?.type === "category") selectCategory(target.pageId ?? "", change.id);
    else if (target?.type === "widget") startEditWidget(change.id);
    else if (target?.type === "page") selectPage(change.id);
  }
  const unsavedChanges: MenuEditorChange[] = [];
  if (basicEditor) {
    const base = changeBaseline;
    const itemById = new Map(draftedItems.map(item => [item.id, item]));
    const categoryById = new Map(draftedCategories.map(category => [category.id, category]));
    const baseItemName = (id: string) => base.items[id]?.name ?? items.find(item => item.id === id)?.name ?? "";
    for (const id of new Set([...Object.keys(itemBasicDrafts), ...Object.keys(pendingItemDrafts), ...deletedItemIds])) {
      if (deletedItemIds.has(id)) {
        if (!base.deletedItems.has(id) && id in base.items) unsavedChanges.push({ key: `item:${id}`, id, kind: "메뉴", status: "삭제", label: baseItemName(id) });
        continue;
      }
      const item = itemById.get(id);
      if (!item) continue;
      const status = !(id in base.items) ? "추가" : pendingItemDrafts[id] || itemBasicDrafts[id] !== base.items[id] ? "수정" : null;
      if (status) unsavedChanges.push({ key: `item:${id}`, id, kind: labels.itemLabel, status, label: pendingItemDrafts[id]?.name || item.name, target: { type: "item", pageId: item.menu_page_id ?? "", categoryId: item.category_id ?? "" } });
    }
    for (const id of new Set([...Object.keys(categoryBasicDrafts), ...deletedCategoryIds])) {
      if (deletedCategoryIds.has(id)) {
        if (!base.deletedCategories.has(id) && id in base.categories) unsavedChanges.push({ key: `category:${id}`, id, kind: labels.categoryLabel, status: "삭제", label: base.categories[id]?.name ?? "" });
        continue;
      }
      const category = categoryById.get(id);
      if (!category) continue;
      const status = !(id in base.categories) ? "추가" : categoryBasicDrafts[id] !== base.categories[id] ? "수정" : null;
      if (status) unsavedChanges.push({ key: `category:${id}`, id, kind: labels.categoryLabel, status, label: category.name, target: { type: "category", pageId: category.menu_page_id ?? "" } });
    }
    for (const id of new Set([...Object.keys(widgetDraftsById), ...deletedWidgetIds])) {
      if (deletedWidgetIds.has(id)) {
        if (!base.deletedWidgets.has(id) && id in base.widgets) unsavedChanges.push({ key: `widget:${id}`, id, kind: "위젯", status: "삭제", label: base.widgets[id]?.title || "위젯" });
        continue;
      }
      const widget = widgetDraftsById[id];
      const status = !(id in base.widgets) ? "추가" : widget !== base.widgets[id] ? "수정" : null;
      if (status) unsavedChanges.push({ key: `widget:${id}`, id, kind: "위젯", status, label: widget.title || "위젯", target: { type: "widget" } });
    }
    if (activeWidgetEditor && hasWidgetEditorChanges(activeWidgetEditor) && !unsavedChanges.some(change => change.key === `widget:${activeWidgetEditor.draft.id}`)) {
      const draft = activeWidgetEditor.draft;
      unsavedChanges.push({ key: `widget:${draft.id}`, id: draft.id, kind: "위젯", status: draft.id in base.widgets ? "수정" : "추가", label: draft.title || "위젯", target: { type: "widget" } });
    }
    // Pages (Display): added, edited and deleted pages are all listed, and a row opens its page pane.
    for (const id of new Set([...Object.keys(pageBasicDrafts), ...deletedPageIds])) {
      if (deletedPageIds.has(id)) {
        if (!base.deletedPages.has(id) && (id in base.pages || menuPages.some(page => page.id === id))) unsavedChanges.push({ key: `page:${id}`, id, kind: "페이지", status: "삭제", label: base.pages[id]?.title || menuPages.find(page => page.id === id)?.title || "메뉴 페이지" });
        continue;
      }
      // Single-page services never list an untouched page; only page-managing editors count a first edit.
      const status = pageBasicDrafts[id].isNew && !(id in base.pages) ? "추가"
        : id in base.pages ? (pageBasicDrafts[id] !== base.pages[id] ? "수정" : null)
        : canManagePages ? "수정" : null;
      if (status) unsavedChanges.push({ key: `page:${id}`, id, kind: "페이지", status, label: pageBasicDrafts[id].title || "메뉴 페이지", target: canManagePages ? { type: "page" } : undefined });
    }
    if (contentBlockDraftsByPageId !== base.blocks && !unsavedChanges.some(change => change.status !== "수정")) {
      unsavedChanges.push({ key: "order", id: "order", kind: "순서", status: "수정", label: `${labels.categoryLabel}·위젯 순서` });
    }
    if (pcTabletLayoutModeDraft !== base.layout) unsavedChanges.push({ key: "layout", id: "layout", kind: "설정", status: "수정", label: "PC·태블릿 배치" });
    if (priceDisplayModeDraft !== base.priceDisplay) unsavedChanges.push({ key: "price-display", id: "price-display", kind: "설정", status: "수정", label: "가격 표시 형식" });
  }
  const unsavedIds = new Set(unsavedChanges.filter(change => change.status !== "삭제").map(change => change.id));
  // Leaving 메뉴판 구성 (another step, the site header, back, closing the tab) with unsaved drafts asks first.
  useUnsavedChanges({ dirty: basicEditor && unsavedChanges.length > 0, pending: basicFinalSavePending, discard: keepDraftsOnLeave });
  const sampleResetButton = basicEditor ? (
    <button type="button" className="am-savebar-link" onClick={() => setIsSampleResetConfirming(true)} disabled={Boolean(sampleResetDisabledReason)} title={sampleResetDisabledReason || undefined}>
      <RotateCcw size={16} aria-hidden="true" />템플릿 샘플로 되돌리기
    </button>
  ) : (
    <button
      type="button"
      onClick={() => setIsSampleResetConfirming(true)}
      disabled={Boolean(sampleResetDisabledReason)}
      title={sampleResetDisabledReason || undefined}
      className="am-btn"
    >
      템플릿 샘플로 되돌리기
    </button>
  );
  const registeredItemsList = (
      <div className={basicEditor ? "site-editor-registered-items" : "mt-4 grid gap-3"}>
        {itemsForCategory.map((item) => (
          <MenuItemCard
            supportsOrderCustomization={supportsOrderCustomization}
            basicEditor={basicEditor}
            key={item.id}
            menuId={menuId}
            categories={categoriesForPage}
            item={item}
            draftItem={itemBasicDrafts[item.id]}
            committedDraftItem={itemBasicDrafts[item.id]}
            hasPendingItemChanges={Boolean(pendingItemDrafts[item.id])}
            onDraftItemChange={(patch) => updatePendingItemDraft(item.id, patch)}
            onDraftCommit={(patch) => commitPendingItemDraft(item.id, patch)}
            draftOnly
            priceOptions={priceOptions.filter((option) => option.menu_item_id === item.id)}
            categoryPriceOptionLabels={getCategoryPriceOptionLabels(item.category_id ?? "")}
            traits={traits.filter((trait) => trait.menu_item_id === item.id)}
            capabilities={capabilities}
            canManageTimeSales={canManageTimeSales}
            canManageCategoryPriceColumns={canManageCategoryPriceColumns}
            supportsPriceDisplayMode={supportsPriceDisplayMode}
            supportsPriceNote={supportsPriceNote}
            supportsPriceNoteWithPriceColumns={supportsPriceNoteWithPriceColumns}
            priceDisplayMode={priceDisplayModeDraft}
            onPriceDisplayModeChange={updatePriceDisplayModeDraft}
            aiDescriptionUsage={localAiDescriptionUsage}
            onAiDescriptionUsageChange={setLocalAiDescriptionUsage}
            badgeStyles={badgeStyles}
            labels={labels}
            allowDirectItem={isAubeTable && !item.category_id}
            selectedPageId={visiblePageId}
            cancelLabel="목록으로"
            isEditing={false}
            isConfirmingDelete={confirmingDeleteKey === `item:${item.id}`}
            onEdit={(trigger) => startEditItem(item.id, trigger)}
            onCancel={resetModes}
            onCancelDelete={() => setConfirmingDeleteKey("")}
            onRequestDelete={() => startConfirmDelete(`item:${item.id}`)}
            onConfirmDelete={() => deleteItemDraft(item.id)}
            onCopy={() => copyItemDraft(item.id)}
          />
        ))}
      </div>
  );
  const registeredItems = basicEditor ? (
    <AmCard title={`이 ${isAubeTable && selectedCategory && isDiningCourse(selectedCategory) ? "코스" : labels.categoryLabel}의 ${labels.itemLabel}`} count={itemsForCategory.length} data-editor-registered-items=""
      tools={<button type="button" className="am-btn am-btn-sm" disabled={reachedItemsPerSiteLimit} onClick={() => startCreateItem()}>+ {labels.itemLabel}</button>}>
      {itemsForCategory.length > 0 ? (
        <ul className="am-list">
          {itemsForCategory.map((item) => (
            <li key={item.id}>
              <button type="button" className="am-list-row" onClick={(event) => startEditItem(item.id, event.currentTarget)}>
                <span className="am-tree-thumb" aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {item.image_url ? <img src={item.image_url} alt="" /> : null}
                </span>
                <span className="am-list-name">{item.name}</span>
                {item.is_sold_out ? <span className="am-tag" data-tone="sold">품절</span>
                  : !item.visible ? <span className="am-tag" data-tone="neutral">숨김</span>
                  : item.price_visible !== false && getListPrice(item) > 0 ? <span className="am-tree-price">{getListPrice(item).toLocaleString("ko-KR")}</span>
                  : null}
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : <p className="am-note">아직 등록된 {josa(labels.itemLabel, "이")} 없어요.</p>}
    </AmCard>
  ) : itemsForCategory.length > 0 && (
    <section className="site-content-divider site-stack-block">
      <h3 className="type-item-title text-zinc-950">등록된 {labels.itemPluralLabel}</h3>
      {registeredItemsList}
    </section>
  );
  const pcTabletLayoutSettings = canConfigurePcTabletLayoutMode && basicEditor ? (
    <>
      <span className="am-label">PC·태블릿 배치<InfoTooltip label="PC·태블릿 배치 안내">{PC_TABLET_LAYOUT_MODE_OPTIONS.map(option => <span key={option.value} style={{ display: "block" }}>{option.title}: {option.description}</span>)}모바일은 등록 순서대로 표시돼요.</InfoTooltip></span>
      <div className="am-segment" role="group" aria-label="PC·태블릿 배치">
        {PC_TABLET_LAYOUT_MODE_OPTIONS.map((option) => (
          <button key={option.value} type="button" aria-pressed={pcTabletLayoutModeDraft === option.value} onClick={() => updatePcTabletLayoutModeDraft(option.value)}>{option.title.replace(/ 자동 배치| 배치/, "")}</button>
        ))}
      </div>
    </>
  ) : canConfigurePcTabletLayoutMode && (
    <ContentPanel surface="muted">
      <div className="site-action-row">
        <h4 className="type-content-title">PC/태블릿 배치 방식</h4>
        <HelpTooltip label="PC/태블릿 배치 방식 도움말">모바일은 등록 순서대로 표시돼요.</HelpTooltip>
      </div>
      <div className="site-stack-copy">
        {PC_TABLET_LAYOUT_MODE_OPTIONS.map((option) => (
          <button key={option.value} type="button" onClick={() => updatePcTabletLayoutModeDraft(option.value)}
            className="site-choice site-choice-control" aria-pressed={pcTabletLayoutModeDraft === option.value}>
            <span className="site-stack-copy">
              <span className="type-label">{option.title}</span>
              <span className="type-body-sm site-copy-muted">{option.description}</span>
            </span>
          </button>
        ))}
      </div>
    </ContentPanel>
  );

  return (
    <MenuEditorDirtyContext.Provider value={menuManagementDirty || Object.keys(pendingItemDrafts).length > 0}>
    <MenuEditorWorkspaceActionsContext.Provider value={sampleResetButton}>
    <MenuEditorChangesContext.Provider value={basicEditor ? { changes: unsavedChanges, onSelect: openUnsavedChange } : null}>
    <AmFieldsContext.Provider value={basicEditor}><ChipEditorContext.Provider value={chipEditor}>
    <div
      className="space-y-6"
      data-menu-widgets-enabled={menuWidgetCapability.enabled ? "true" : "false"}
      data-widget-draft-count={widgetDraftCount}
      data-content-block-draft-count={contentBlockDraftCount}
      data-deleted-widget-draft-count={deletedWidgetIds.size}
      data-rendered-widget-row-count={renderedWidgetRowCount}
      data-rendered-content-block-count={renderedContentBlockCount}
      data-basic-editor-management={basicEditor ? "" : undefined}
      data-editor-dirty={menuManagementDirty || Object.keys(pendingItemDrafts).length > 0 ? "true" : "false"}
    >
      <section className={basicEditor ? "am-menu-root" : "site-card site-editor-panel p-5 sm:p-6"}>
        {!basicEditor && <div className="mb-6 border-b border-zinc-100 pb-5 sm:mb-8 sm:pb-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <h2 className="type-subsection-title flex min-w-0 items-center gap-2">
                <span className="min-w-0 truncate">{labels.itemPluralLabel.includes("서비스") ? "가격표 관리" : "메뉴판 구성"}</span>
                <HelpTooltip label="메뉴판 구성 도움말">
                  변경사항은 편집 화면에 먼저 반영되며, 하단의 {finalSaveLabel}을 눌러야 미리보기와 공개 메뉴판에 반영돼요. 샘플로 되돌리기도 저장 전까지 공개 메뉴판에는 반영되지 않아요.
                </HelpTooltip>
              </h2>
              {!basicEditor && (
                <>
                  <p className="mt-2 break-words text-copy font-semibold leading-relaxed text-zinc-600">
                    {labels.pageLabel}, {labels.categoryLabel}, {josa(labels.itemPluralLabel, "을")} 관리해요.
                  </p>
                  <p className="mt-3 break-keep rounded-none border border-zinc-100 bg-zinc-50 px-4 py-3 text-support font-medium leading-relaxed text-zinc-600">
                    메뉴명, 가격, 원산지, 알레르기, 이벤트 정보는 실제 매장 운영 기준과 일치하는지 반드시 확인해 주세요. 잘못 입력된 정보로 인한 소비자 분쟁은 메뉴판 운영자에게 책임이 있어요.
                  </p>
                </>
              )}
            </div>
            {!basicEditor && (
              <div className="shrink-0">
                <div className="flex flex-col gap-3 sm:items-end">
                  {menuCleanupButton}
                  <p className="max-w-xs break-keep text-right text-support font-medium leading-relaxed text-zinc-600">
                    AI가 생성한 문구와 번역은 참고용 초안이에요. 공개 전 실제 메뉴 정보와 일치하는지 직접 확인해 주세요.
                  </p>
                  <div className="w-full min-w-56">
                    <AiUsageMeter label="AI 메뉴 정리" used={localAiMenuCleanupUsage.used} limit={localAiMenuCleanupUsage.limit} compact />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>}

        {isAubeTable && canManagePages && !basicEditor ? (
          <nav className="sticky top-16 z-20 -mx-2 mb-6 overflow-x-auto border-y border-zinc-100 bg-white px-2 py-3" aria-label="다이닝 메뉴 설정">
            <div className="flex min-w-max items-center gap-2">
              <a
                href={`/mypage/menus/${menuId}/edit?tab=cover`}
                className="am-btn"
              >
                커버
              </a>
              {sortedPages.map((page, index) => (
                <div
                  key={page.id}
                  className={`flex items-center rounded-full border ${page.id === selectedPage?.id ? "border-zinc-950 bg-zinc-950 text-white" : "border-zinc-200 bg-white text-zinc-600"}`}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={() => handlePageDrop(page.id)}
                >
                  <button
                    type="button"
                    draggable
                    onDragStart={(event) => {
                      event.stopPropagation();
                      setDragState({ type: "page", id: page.id });
                    }}
                    className="site-icon-control cursor-grab text-zinc-600 active:cursor-grabbing"
                    aria-label={`${page.title || `메뉴 페이지 ${index + 1}`} 순서 이동`}
                  >
                    <DragHandleIcon />
                  </button>
                  <button type="button" onClick={() => selectPage(page.id)} className="max-w-44 truncate py-2 pl-1 pr-4 text-support font-medium">
                    {page.title || `메뉴 페이지 ${index + 1}`}
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={startCreatePage}
                disabled={reachedPageLimit}
                className="am-btn am-btn-icon am-btn-ghost"
                aria-label="메뉴 페이지 추가"
                title={`메뉴 페이지는 최대 ${AUBE_TABLE_MAX_MENU_PAGES}개까지 추가할 수 있어요.`}
              >
                +
              </button>
            </div>
          </nav>
        ) : null}

        <div className={basicEditor ? "am-menu-grid" : "site-editor-menu-grid grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start"}>
          <aside ref={structureRef} tabIndex={basicEditor ? -1 : undefined} aria-label={basicEditor ? "메뉴판 구조" : undefined} className={basicEditor ? "am-tree" : "site-editor-panel min-w-0 p-4 lg:sticky lg:top-24"}>
            <div className={basicEditor ? "am-tree-head" : "mb-4 min-w-0"}>
              {basicEditor ? (
                <AmTreeHeading title="메뉴판 구성" shortTitle="구조" step={stepLabel?.replace(/\s*단계$/, "")} help={structureHelp} />
              ) : (
              <h3 className="type-content-title mt-1 flex min-w-0 items-center gap-2 text-zinc-950">
                <span className="min-w-0 truncate">메뉴판 구조</span>
                <HelpTooltip label="메뉴판 구조 도움말">
                  {canManagePages
                    ? `${labels.pageLabel} 안에 ${josa(labels.categoryLabel, "이")} 있고, ${labels.categoryLabel} 안에 ${josa(labels.itemLabel, "이")} 들어가요.`
                    : `${labels.categoryLabel} 안에 ${josa(labels.itemLabel, "이")} 들어가요.`} 왼쪽 순서 이동 아이콘을 드래그하거나, 아래의 위/아래 버튼으로 선택한 항목의 순서를 바꿀 수 있어요. 페이지를 닫으면 하위 카테고리와 메뉴 아이템이 접혀서 숨겨져요. 변경사항은 저장 후 공개 메뉴판에 반영돼요.
                </HelpTooltip>
              </h3>
              )}
              {basicEditor && menuCleanupButton}
            </div>
            {!basicEditor && pcTabletLayoutSettings && <div className="mb-4">{pcTabletLayoutSettings}</div>}
            <div className={basicEditor ? "am-tree-tools" : "site-action-row"} data-editor-structure-tools={basicEditor ? "" : undefined} data-distribution={basicEditor ? undefined : "end"}>
              {shouldShowPageCreateButton && (
                <button
                  type="button"
                  onClick={startCreatePage}
                  disabled={reachedPageLimit}
                  className={basicEditor ? "am-btn am-btn-sm" : "am-btn"}
                >
                  + {labels.pageLabel}
                </button>
              )}
              {shouldShowCategoryCreateButton && (
                <button
                  type="button"
                  onClick={startCreateCategory}
                  disabled={reachedCategoryLimit}
                  className={basicEditor ? "am-btn am-btn-sm" : "am-btn"}
                >
                  + {labels.categoryLabel}
                </button>
              )}
              {shouldShowWidgetCreateButton && (
                <button
                  type="button"
                  onClick={startCreateWidget}
                  disabled={reachedWidgetLimit}
                  title={reachedWidgetLimit ? `한 페이지에는 위젯을 최대 ${maxMenuWidgetsPerPage}개까지 등록할 수 있어요.` : undefined}
                  className={basicEditor ? "am-btn am-btn-sm" : "am-btn"}
                >
                  + 위젯
                </button>
              )}
              {shouldShowItemCreateButton && (
                <button
                  type="button"
                  onClick={() => startCreateItem()}
                  disabled={reachedItemLimit}
                  className={basicEditor ? "am-btn am-btn-sm" : "am-btn"}
                >
                  + {basicEditor ? "메뉴" : labels.itemLabel}
                </button>
              )}
            </div>
            {hasActiveWidgetEditorChanges && (
              basicEditor ? <p className="am-tree-note" role="status"><Info size={16} aria-hidden="true" />위젯 수정을 저장한 뒤 순서를 바꿀 수 있어요.</p> : <p className="site-notice site-notice-warning mt-3 px-3 py-2 text-support font-medium leading-relaxed">
                현재 위젯의 수정 내용을 반영하거나 취소한 뒤 순서를 변경해 주세요.
              </p>
            )}
            {!basicEditor && menuWidgetCapability.enabled && (
              <p className="mt-3 text-support font-semibold leading-relaxed text-zinc-600">
                {isAubeTable ? "위젯은 페이지 안에서 카테고리 앞·사이·뒤로 이동할 수 있어요. 코스 제목부터 마지막 아이템까지는 하나의 카테고리로 유지돼요." : "위젯은 카테고리처럼 맨 위·카테고리 사이·맨 아래로 자유롭게 이동할 수 있어요."}
              </p>
            )}

            {sortedPages.length === 0 ? (
              <div className="mt-6 grid gap-3">
                {canManagePages && draftTarget?.type === "page" && <DraftNameInput value={draftTarget.title} onChange={updateDraftTitle} placeholder={labels.pageLabel === "가격표 페이지" ? "새 가격표 페이지명 입력" : "새 페이지명 입력"} level="page" />}
                <EmptyState>{josa(labels.pageLabel, "이")} 없어요</EmptyState>
              </div>
            ) : (
              <div className={basicEditor ? "grid gap-1.5" : "mt-5 grid gap-1.5"} data-editor-structure-tree={basicEditor ? "" : undefined}>
                {canManagePages && draftTarget?.type === "page" && <DraftNameInput value={draftTarget.title} onChange={updateDraftTitle} placeholder={labels.pageLabel === "가격표 페이지" ? "새 가격표 페이지명 입력" : "새 페이지명 입력"} level="page" />}
                {visibleStructurePages.map((page) => {
                  const pageDisplaySettings = getDraftedPageDisplaySettings(page);
                  const pageIsPromotion = canConfigureDisplayPages && isPromotionDisplayPage(pageDisplaySettings);
                  const pageCategories = pageIsPromotion ? [] : sortCategories(draftedCategories.filter((category) => category.menu_page_id === page.id));
                  const pageCategoryById = new Map(pageCategories.map((category) => [category.id, category]));
                  const savedContentBlocks = pageIsPromotion ? [] : getStructureContentBlocksForPage(page.id, pageCategories);
                  // Renewal editor (2026-12-03): a widget being created shows up in the structure at once, at the place
                  // it will be inserted, like new menus and categories. It joins the saved drafts once it is valid.
                  const pendingWidgetEditor = basicEditor && activeWidgetEditor && activeWidgetEditor.mode !== "edit"
                    && activeWidgetEditor.draft.menuPageId === page.id && !widgetDraftsById[activeWidgetEditor.draft.id] ? activeWidgetEditor : null;
                  const pageContentBlocks = pendingWidgetEditor
                    ? addWidgetContentBlock({ [page.id]: savedContentBlocks }, { pageId: page.id, widgetId: pendingWidgetEditor.draft.id, visible: pendingWidgetEditor.draft.visible, afterBlockId: pendingWidgetEditor.afterBlockId })[page.id] ?? savedContentBlocks
                    : savedContentBlocks;
                  const pageDirectItems = isAubeTable
                    ? sortItems(draftedItems.filter((item) => !item.category_id && item.menu_page_id === page.id))
                    : [];
                  const pageActive = page.id === visiblePageId && !visibleCategoryId && !editingItemId && !isWidgetSelected;
                  const pageCanCollapse = canManagePages && !pageIsPromotion && (pageContentBlocks.length > 0 || pageDirectItems.length > 0);
                  const pageExpanded = expandedPageIds.has(page.id);
                  return (
                    <div
                      key={page.id}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={() => {
                        if (canManagePages) handlePageDrop(page.id);
                      }}
                      className={basicEditor ? "min-w-0" : "min-w-0 overflow-hidden"}
                      >
                      {canManagePages && basicEditor && (
                        <div className="am-tree-row am-tree-page" data-active={pageActive ? "true" : undefined} data-unsaved={unsavedIds.has(page.id) ? "true" : undefined}>
                          <button type="button" draggable data-icon-size="compact" className="site-icon-control inline-flex shrink-0 cursor-grab select-none items-center justify-center active:cursor-grabbing"
                            aria-label={`${labels.pageLabel} 순서 이동`} onClick={(event) => event.stopPropagation()}
                            onDragStart={(event) => { event.stopPropagation(); setDragState({ type: "page", id: page.id }); }}>
                            <DragHandleIcon />
                          </button>
                          <button type="button" className="am-tree-page-main" onClick={() => selectPage(page.id)}>
                            {canConfigureDisplayPages && <DisplayPageSketchIcon kind={getDisplayPageSketch(pageDisplaySettings)} />}
                            {isAubeTable && <DiningPageSketchIcon columns={getDraftedDiningPageColumns(page)} />}
                            <span className="am-tree-page-copy">
                              <span className="am-tree-page-name">{getMenuPageTitle(page)}</span>
                              {canConfigureDisplayPages && <span className="am-tree-page-meta">{getDisplayPageMeta(pageDisplaySettings)}</span>}
                              {isAubeTable && <span className="am-tree-page-meta">{getDiningPageMeta(getDraftedDiningPageColumns(page), getDraftedDiningPageAlignment(page))}</span>}
                            </span>
                          </button>
                          {getPageDisplayQuality(page)?.level === "tooMany" && <span className="am-tree-warn" role="img" aria-label="메뉴가 많아 글자가 작아져요" title="메뉴가 많아 글자가 작아져요"><Info size={14} aria-hidden="true" /></span>}
                          {unsavedIds.has(page.id) && <span className="am-unsaved-dot" role="img" aria-label="저장 안 됨" />}
                          {pageActive && rowMoveControls}
                          {pageCanCollapse && <span className="am-tree-count">{pageCategories.length}</span>}
                          {pageCanCollapse && (
                            <button type="button" aria-expanded={pageExpanded} aria-label={pageExpanded ? "페이지 접기" : "페이지 펼치기"}
                              onClick={(event) => { event.stopPropagation(); toggleExpandedPage(page.id); }}>
                              {pageExpanded ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
                            </button>
                          )}
                        </div>
                      )}
                      {canManagePages && !basicEditor && <div className={`flex min-w-0 items-center gap-1 rounded-none border px-2 py-2 transition ${pageActive ? "border-zinc-950 bg-zinc-950 text-white" : "border-zinc-100 bg-white text-zinc-800 hover:border-zinc-200 hover:bg-zinc-100"}`}>
                        <button
                          type="button"
                          draggable
                          onDragStart={(event) => {
                            event.stopPropagation();
                            setDragState({ type: "page", id: page.id });
                          }}
                          onClick={(event) => event.stopPropagation()}
                          data-icon-size={basicEditor ? "compact" : undefined} className={`site-icon-control inline-flex shrink-0 cursor-grab select-none items-center justify-center active:cursor-grabbing ${pageActive ? "text-zinc-300 hover:text-white" : "text-zinc-300 hover:text-zinc-600"} `}
                          aria-label={`${labels.pageLabel} 순서 이동`}
                        >
                          <DragHandleIcon />
                        </button>
                        <button
                          type="button"
                          onClick={() => selectPage(page.id)}
                          className="min-w-0 flex-1 text-left text-copy font-medium"
                        >
                          <span className="block truncate">{getMenuPageTitle(page)}</span>
                          {canConfigureDisplayPages && (
                            <span className={`mt-0.5 block truncate text-support font-medium ${pageActive ? "text-zinc-300" : "text-zinc-600"}`}>
                              {getDisplayPageTypeLabel(pageDisplaySettings.pageType)}
                              {pageDisplaySettings.pageType === "menu" && pageDisplaySettings.menuLayoutType
                                ? ` · ${getDisplayMenuLayoutTypeLabel(pageDisplaySettings.menuLayoutType)}`
                                : ""}
                            </span>
                          )}
                        </button>
                        {pageCanCollapse && (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              toggleExpandedPage(page.id);
                            }}
                            className="shrink-0 rounded-none px-1 text-support font-medium"
                            aria-expanded={pageExpanded}
                            aria-label={pageExpanded ? "페이지 접기" : "페이지 펼치기"}
                          >
                            {pageExpanded ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
                          </button>
                        )}
                      </div>}
                      {!pageIsPromotion && pageExpanded && <div className={canManagePages ? basicEditor ? "am-tree-page-children" : "mt-1.5 grid min-w-0 gap-1 border-l border-zinc-200 pl-3" : "grid min-w-0 gap-1"}>
                        {draftTarget?.type === "category" && draftTarget.pageId === page.id && (
                          <DraftNameInput
                            value={draftTarget.title}
                            onChange={updateDraftTitle}
                            placeholder={labels.categoryLabel === "서비스 그룹" ? "새 서비스 그룹명 입력" : "새 카테고리명 입력"}
                            level="category"
                          />
                        )}
                        {basicEditor && pageDirectItems.length > 0 && (
                          <div className="am-tree-items" data-dining-direct-items="">
                            <p className="am-tree-group-label">단독 메뉴</p>
                            {pageDirectItems.map((item) => (
                              <div key={item.id} role="button" tabIndex={0}
                                onDragOver={(event) => event.preventDefault()}
                                onDrop={() => handleItemDrop("", item.id)}
                                onPointerUp={(event) => { if (event.pointerType === "mouse" && event.button !== 0) return; selectItem(page.id, "", item.id, event.currentTarget); }}
                                onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectItem(page.id, "", item.id, event.currentTarget); } }}
                                data-active={item.id === editingItemId ? "true" : undefined}
                                data-unsaved={unsavedIds.has(item.id) ? "true" : undefined}
                                className="am-tree-row am-tree-item">
                                <button type="button" draggable data-icon-size="compact" aria-label={`${labels.itemLabel} 순서 이동`}
                                  onDragStart={(event) => { event.stopPropagation(); setDragState({ type: "item", id: item.id, categoryId: "" }); }}
                                  onClick={(event) => event.stopPropagation()} onPointerUp={(event) => event.stopPropagation()}
                                  className="site-icon-control inline-flex shrink-0 cursor-grab select-none items-center justify-center text-zinc-300 hover:text-zinc-600 active:cursor-grabbing">
                                  <DragHandleIcon />
                                </button>
                                <span className="am-tree-thumb" aria-hidden="true">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  {item.image_url ? <img src={item.image_url} alt="" /> : null}
                                </span>
                                <span className="min-w-0 flex-1 truncate text-left">{pendingItemDrafts[item.id]?.name || item.name}</span>
                                {unsavedIds.has(item.id) && <span className="am-unsaved-dot" role="img" aria-label="저장 안 됨" />}
                                {item.id === editingItemId && rowMoveControls}
                                {item.is_sold_out ? <span className="am-tag" data-tone="sold">품절</span>
                                  : !item.visible ? <span className="am-tag" data-tone="neutral">숨김</span>
                                  : item.price_visible !== false && getListPrice(item) > 0 ? <span className="am-tree-price">{getListPrice(item).toLocaleString("ko-KR")}</span>
                                  : null}
                              </div>
                            ))}
                          </div>
                        )}
                        {!basicEditor && pageDirectItems.length > 0 && (
                          <div className="mb-1 grid min-w-0 gap-1 rounded-none bg-white p-2">
                            <p className="px-2 text-support font-medium uppercase tracking-[0.08em] text-zinc-600">단독 메뉴</p>
                            {pageDirectItems.map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => selectItem(page.id, "", item.id)}
                                className={`min-w-0 truncate rounded-none ${basicEditor ? "site-editor-tree-row" : "px-3 py-1.5"} text-left text-support font-semibold transition ${
                                  item.id === editingItemId ? basicEditor ? "bg-zinc-950 text-white" : "bg-zinc-100 text-zinc-950" : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-800"
                                }`}
                              >
                                {item.name}
                              </button>
                            ))}
                          </div>
                        )}
                        {pageContentBlocks.map((block) => {
                          const contentSortableId = createMenuContentSortableId(block);
                          const contentDragDisabled = hasActiveWidgetEditorChanges;
                          if (block.blockType === "widget") {
                            if (!menuWidgetCapability.enabled) return null;
                            return (
                              <MenuWidgetStructureRow
                                basic={basicEditor}
                                key={`widget:${block.id}`}
                                block={block}
                                widget={(basicEditor && activeWidgetEditor?.draft.id === block.id ? activeWidgetEditor.draft : widgetDraftsById[block.id]) ?? null}
                                selected={block.id === selectedWidgetId}
                                moveControls={block.id === selectedWidgetId ? rowMoveControls : null}
                                unsaved={basicEditor && unsavedIds.has(block.id)}
                                dragDisabled={contentDragDisabled || pendingWidgetEditor?.draft.id === block.id}
                                onSelect={() => { if (pendingWidgetEditor?.draft.id !== block.id) startEditWidget(block.id); }}
                                onDragStart={() => setDragState({ type: "contentBlock", sortableId: contentSortableId, pageId: page.id })}
                                onDrop={() => handleContentBlockDrop(page.id, contentSortableId)}
                              />
                            );
                          }

                          const category = pageCategoryById.get(block.id);
                          if (!category) return null;
                          const categoryItems = sortItems(draftedItems.filter((item) => item.category_id === category.id));
                          const categoryActive = category.id === visibleCategoryId && !editingItemId && !isWidgetSelected;
                          const categoryCanCollapse = categoryItems.length > 0;
                          const categoryExpanded = expandedCategoryIds.has(category.id);
                          return (
                            <div
                              key={category.id}
                              onDragOver={(event) => event.preventDefault()}
                              onDrop={() => handleContentBlockDrop(page.id, contentSortableId)}
                              className="min-w-0"
                            >
                              <div
                                data-active={basicEditor && categoryActive ? "true" : undefined}
                                data-unsaved={basicEditor && unsavedIds.has(category.id) ? "true" : undefined}
                                className={basicEditor ? "am-tree-row am-tree-cat" : `flex min-w-0 items-center gap-1 rounded-none px-2 py-1.5 transition ${
                                  categoryActive ? "bg-zinc-950 text-white" : "text-zinc-600 hover:bg-zinc-100"
                                }`}
                              >
                                <button
                                  type="button"
                                  draggable={!contentDragDisabled}
                                  onDragStart={(event) => {
                                    event.stopPropagation();
                                    if (contentDragDisabled) {
                                      event.preventDefault();
                                      return;
                                    }
                                    setDragState({ type: "contentBlock", sortableId: contentSortableId, pageId: page.id });
                                  }}
                                  onClick={(event) => event.stopPropagation()}
                                  data-icon-size={basicEditor ? "compact" : undefined} className={`site-icon-control inline-flex shrink-0 select-none items-center justify-center ${
                                    contentDragDisabled
                                      ? "cursor-not-allowed text-zinc-200"
                                      : categoryActive
                                        ? "cursor-grab text-zinc-300 hover:text-white active:cursor-grabbing"
                                        : "cursor-grab text-zinc-300 hover:text-zinc-600 active:cursor-grabbing"
                                  } `}
                                  aria-label={`${labels.categoryLabel} 순서 이동`}
                                >
                                  <DragHandleIcon />
                                </button>
                                <button type="button" onClick={() => selectCategory(page.id, category.id)} className="flex min-w-0 flex-1 items-center gap-1 text-left text-support font-medium">
                                  <span className="min-w-0 truncate">{category.name}</span>
                                  {basicEditor && isAubeTable && isDiningCourse(category) && <span className="am-tag" data-tone="course">코스</span>}
                                  {basicEditor && unsavedIds.has(category.id) && <span className="am-unsaved-dot" role="img" aria-label="저장 안 됨" />}
                                  {basicEditor ? <span className="am-tree-count">{categoryItems.length}</span> : <span className={`shrink-0 ${categoryActive ? "text-zinc-300" : "text-zinc-600"}`}>({categoryItems.length})</span>}
                                </button>
                                {categoryActive && rowMoveControls}
                                {categoryCanCollapse && (
                                  <button
                                    type="button"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      toggleExpandedCategory(category.id);
                                    }}
                                    className="shrink-0 rounded-none px-1 text-support font-medium"
                                    aria-expanded={categoryExpanded}
                                    aria-label={categoryExpanded ? `${labels.categoryLabel} 접기` : `${labels.categoryLabel} 펼치기`}
                                  >
                                    {categoryExpanded ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
                                  </button>
                                )}
                              </div>
                              {categoryExpanded && categoryItems.length > 0 && (
                                <div className={basicEditor ? "am-tree-items" : "ml-3 mt-1 grid min-w-0 gap-1 border-l border-zinc-100 pl-3"}>
                                  {categoryItems.map((item) => (
                                    <div
                                      key={item.id}
                                      onDragOver={(event) => event.preventDefault()}
                                      onDrop={() => handleItemDrop(category.id, item.id)}
                                      onPointerUp={(event) => {
                                        if (event.pointerType === "mouse" && event.button !== 0) return;
                                        selectItem(page.id, category.id, item.id, event.currentTarget);
                                      }}
                                      onKeyDown={(event) => {
                                        if (event.key === "Enter" || event.key === " ") {
                                          event.preventDefault();
                                          selectItem(page.id, category.id, item.id, event.currentTarget);
                                        }
                                      }}
                                      role="button"
                                      tabIndex={0}
                                      data-active={basicEditor && item.id === editingItemId ? "true" : undefined}
                                      data-unsaved={basicEditor && unsavedIds.has(item.id) ? "true" : undefined}
                                      className={basicEditor ? "am-tree-row am-tree-item" : `flex min-w-0 cursor-pointer items-center gap-1 rounded-none px-3 py-1.5 text-left text-support font-semibold transition ${
                                        item.id === editingItemId ? "bg-zinc-100 text-zinc-950" : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-700"
                                      }`}
                                    >
                                      <button
                                        type="button"
                                        draggable
                                        onDragStart={(event) => {
                                          event.stopPropagation();
                                          setDragState({ type: "item", id: item.id, categoryId: category.id });
                                        }}
                                        onClick={(event) => event.stopPropagation()}
                                        onPointerUp={(event) => event.stopPropagation()}
                                        data-icon-size={basicEditor ? "compact" : undefined} className="site-icon-control inline-flex shrink-0 cursor-grab select-none items-center justify-center text-zinc-300 hover:text-zinc-600 active:cursor-grabbing"
                                        aria-label={`${labels.itemLabel} 순서 이동`}
                                      >
                                        <DragHandleIcon />
                                      </button>
                                      {basicEditor && (
                                        <span className="am-tree-thumb" aria-hidden="true">
                                          {/* eslint-disable-next-line @next/next/no-img-element */}
                                          {item.image_url ? <img src={item.image_url} alt="" /> : null}
                                        </span>
                                      )}
                                      <span className="min-w-0 flex-1 truncate text-left">
                                        {(basicEditor && pendingItemDrafts[item.id]?.name) || item.name}
                                      </span>
                                      {basicEditor && unsavedIds.has(item.id) && <span className="am-unsaved-dot" role="img" aria-label="저장 안 됨" />}
                                      {basicEditor && item.id === editingItemId && rowMoveControls}
                                      {basicEditor && (
                                        item.is_sold_out ? <span className="am-tag" data-tone="sold">품절</span>
                                          : !item.visible ? <span className="am-tag" data-tone="neutral">숨김</span>
                                          : item.price_visible !== false && getListPrice(item) > 0 ? <span className="am-tree-price">{getListPrice(item).toLocaleString("ko-KR")}</span>
                                          : null
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>}
                    </div>
                  );
                })}
              </div>
            )}
            {!basicEditor && <div className="mt-3 flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => moveSelectedOrder(-1)}
                disabled={!canMoveSelectedOrderUp}
                aria-label="위로 이동"
                title="위로 이동"
                className="am-btn am-btn-icon am-btn-ghost"
              >
                <ArrowUp size={16} className="inline-block align-text-bottom" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => moveSelectedOrder(1)}
                disabled={!canMoveSelectedOrderDown}
                aria-label="아래로 이동"
                title="아래로 이동"
                className="am-btn am-btn-icon am-btn-ghost"
              >
                <ArrowDown size={16} className="inline-block align-text-bottom" aria-hidden="true" />
              </button>
            </div>}
            {basicEditor && pcTabletLayoutSettings && <div className="am-tree-layout">{pcTabletLayoutSettings}</div>}
          </aside>

          <section className={basicEditor ? "am-menu-editor" : "site-card site-editor-panel site-card-compact min-w-0 p-4 lg:p-6"}>
            {basicEditor && isAubeTable && canManagePages && selectedPage && isPageSelectedOnly && !isCreatingPage && !isCreatingCategory ? (
              <DisplayPagePaneHost open={editingPageId === selectedPage.id}>
                <DiningPagePane
                  key={selectedPage.id}
                  pageId={selectedPage.id}
                  pageLabel={labels.pageLabel}
                  title={pageBasicDrafts[selectedPage.id]?.title ?? selectedPage.title}
                  description={pageBasicDrafts[selectedPage.id]?.description ?? selectedPage.description ?? ""}
                  descriptionVisible={pageBasicDrafts[selectedPage.id]?.descriptionVisible ?? selectedPage.description_visible ?? false}
                  supportsDescription={capabilities.pageDescription}
                  columns={getDraftedDiningPageColumns(selectedPage)}
                  alignment={getDraftedDiningPageAlignment(selectedPage)}
                  onChange={(patch) => { updatePageBasicDraft(selectedPage.id, patch); markMenuManagementDirty(); }}
                  parts={getDiningPageParts(selectedPage.id)}
                  onSelectPart={(part) => {
                    if (part.kind === "widget") startEditWidget(part.id);
                    else if (part.kind === "item") selectItem(selectedPage.id, "", part.id);
                    else selectCategory(selectedPage.id, part.id);
                  }}
                  onAddCategory={startCreateCategory}
                  onAddWidget={menuWidgetCapability.enabled ? startCreateWidget : undefined}
                  addCategoryDisabledReason={reachedCategoryLimit ? `이 ${labels.pageLabel}에는 ${josa(labels.categoryLabel, "을")} 최대 ${MENU_LIMITS.maxCategoriesPerPage}개까지 추가할 수 있어요.` : undefined}
                  addWidgetDisabledReason={reachedWidgetLimit ? `한 페이지에는 위젯을 최대 ${maxMenuWidgetsPerPage}개까지 등록할 수 있어요.` : undefined}
                  onBack={resetModes}
                  actions={<>
                    <button type="button" className="am-btn am-btn-sm" disabled={Boolean(selectedPageCopyDisabledReason)} title={selectedPageCopyDisabledReason || undefined}
                      aria-label={`${labels.pageLabel} 복사`} onClick={() => copyPageDraft(selectedPage.id)}>복사</button>
                    <DraftDeleteConfirmButton label={`${labels.pageLabel} 삭제`}
                      title={`${josa(labels.pageLabel, "을")} 삭제할까요?`}
                      description={`이 ${labels.pageLabel}에 포함된 ${labels.categoryLabel}와 ${labels.itemLabel}도 함께 삭제돼요. 저장 전까지 실제 데이터에는 반영되지 않아요.`}
                      disabledReason={sortedPages.length <= 1 ? `최소 1개의 ${josa(labels.pageLabel, "은")} 필요해요.` : undefined}
                      isConfirming={confirmingDeleteKey === `page:${selectedPage.id}`}
                      onRequestConfirm={() => startConfirmDelete(`page:${selectedPage.id}`)}
                      onConfirm={() => deletePageDraft(selectedPage.id)}
                      onCancel={() => setConfirmingDeleteKey("")}
                    />
                  </>}
                />
              </DisplayPagePaneHost>
            ) : basicEditor && canManagePages && selectedPage && isPageSelectedOnly && !isCreatingPage && !isCreatingCategory ? (
              <DisplayPagePaneHost open={editingPageId === selectedPage.id}>
                <DisplayPagePane
                  key={selectedPage.id}
                  menuId={menuId}
                  pageId={selectedPage.id}
                  pageLabel={labels.pageLabel}
                  persisted={!selectedPage.id.startsWith("temp-")}
                  title={pageBasicDrafts[selectedPage.id]?.title ?? selectedPage.title}
                  settings={selectedPageDisplaySettings}
                  onTitleChange={(title) => { updatePageBasicDraft(selectedPage.id, { title }); markMenuManagementDirty(); }}
                  onSettingsChange={(displaySettings) => {
                    if (isPromotionDisplayPage(displaySettings) && !selectedPageIsPromotion &&
                      getPromotionPageCountWithPatch(selectedPage.id, displaySettings) > MENU_LIMITS.maxPromotionPagesPerSite) {
                      setPageDraftFeedback(`프로모션 페이지는 최대 ${MENU_LIMITS.maxPromotionPagesPerSite}개까지 만들 수 있어요.`);
                      return;
                    }
                    setPageDraftFeedback("");
                    updatePageBasicDraft(selectedPage.id, { displaySettings });
                    markMenuManagementDirty();
                  }}
                  supportsPromotionPages={canConfigureDisplayPages && supportsDisplayPromotionPages}
                  supportsLayoutTypes={canConfigureDisplayPages && supportsDisplayMenuLayoutTypes}
                  supportsSplitImageText={capabilities.splitImageText}
                  supportsPromotionText={capabilities.promotionText}
                  canUseVideoUpload={canUseDisplayVideoUpload}
                  otherPagesVideoCount={getUploadedDisplayVideoPaths(sortedPages
                    .filter((page) => page.id !== selectedPage.id && !deletedPageIds.has(page.id))
                    .map((page) => getDraftedPageDisplaySettings(page))).size}
                  typeError={pageDraftFeedback || undefined}
                  qualityNotice={selectedPageDisplayQuality ? <DisplayMenuQualityNoticeBox quality={selectedPageDisplayQuality} /> : null}
                  categories={categoriesForPage.map((category) => ({ id: category.id, name: category.name, itemCount: draftedItems.filter((item) => item.category_id === category.id).length }))}
                  onSelectCategory={(categoryId) => selectCategory(selectedPage.id, categoryId)}
                  onAddCategory={startCreateCategory}
                  addCategoryDisabledReason={reachedCategoryLimit ? `이 ${labels.pageLabel}에는 ${josa(labels.categoryLabel, "을")} 최대 ${MENU_LIMITS.maxCategoriesPerPage}개까지 추가할 수 있어요.` : undefined}
                  onBack={resetModes}
                  actions={<>
                    <button type="button" className="am-btn am-btn-sm" disabled={Boolean(selectedPageCopyDisabledReason)} title={selectedPageCopyDisabledReason || undefined}
                      aria-label={`${labels.pageLabel} 복사`} onClick={() => copyPageDraft(selectedPage.id)}>복사</button>
                    <DraftDeleteConfirmButton label={`${labels.pageLabel} 삭제`}
                      title={`${josa(labels.pageLabel, "을")} 삭제할까요?`}
                      description={`이 ${labels.pageLabel}에 포함된 ${labels.categoryLabel}과 ${labels.itemLabel}도 함께 삭제돼요. 저장 전까지 실제 데이터에는 반영되지 않아요.`}
                      disabledReason={sortedPages.length <= 1 ? `최소 1개의 ${josa(labels.pageLabel, "은")} 필요해요.` : undefined}
                      isConfirming={confirmingDeleteKey === `page:${selectedPage.id}`}
                      onRequestConfirm={() => startConfirmDelete(`page:${selectedPage.id}`)}
                      onConfirm={() => deletePageDraft(selectedPage.id)}
                      onCancel={() => setConfirmingDeleteKey("")}
                    />
                  </>}
                />
              </DisplayPagePaneHost>
            ) : canManagePages && isCreatingPage ? (
              <div>
                <PanelHeader title={`새 ${labels.pageLabel} 추가`} description={`${josa(labels.pageLabel, "을")} 추가하면 왼쪽 구조 트리에 새 구역이 생길어요.`} />
                <MenuPageForm
                  menuId={menuId}
                  count={sortedPages.length}
                  formId="menu-page-form-new"
                  labels={labels}
                  draftOnly
                  draftTitle={draftTarget?.type === "page" ? draftTarget.title : undefined}
                  onDraftTitleChange={updateDraftTitle}
                  onDraftChange={updateDraftTargetDetails}
                  onDraftCommit={commitPageDraft}
                  onCancel={resetModes}
                  draftActionLabel={`${labels.pageLabel} 추가`}
                  draftFeedback={pageDraftFeedback}
                  supportsDescription={capabilities.pageDescription}
                  supportsDisplaySettings={canConfigureDisplayPages}
                  supportsDisplayPromotionPages={supportsDisplayPromotionPages}
                  supportsDisplayMenuLayoutTypes={supportsDisplayMenuLayoutTypes}
                  supportsSplitImageText={capabilities.splitImageText}
                  supportsPromotionText={capabilities.promotionText}
                  displaySettingsDraft={draftTarget?.type === "page" ? draftTarget.displaySettings : undefined}
                  canUseDisplayVideoUpload={canUseDisplayVideoUpload}
                  supportsAubeTablePageSettings={isAubeTable}
                />
              </div>
            ) : canManagePages && editingPageId && selectedPage ? (
              <div>
                {(() => {
                  const isCopiedPage = selectedPage.id.startsWith("temp-page-copy-");
                  return (
                    <>
                <PanelHeader
                  title={`${labels.pageLabel} 수정`}
                  description={
                    capabilities.pageDescription
                      ? `${labels.pageLabel}의 이름, 설명, 표시 여부를 수정해요.`
                      : `${labels.pageLabel}의 이름과 표시 여부를 수정해요.`
                  }
                />
                <MenuPageForm
                  key={selectedPage.id}
                  menuId={menuId}
                  page={selectedPage}
                  count={sortedPages.length}
                  formId={`menu-page-form-${selectedPage.id}`}
                  labels={labels}
                  draftOnly
                  draftTitle={pageBasicDrafts[selectedPage.id]?.title ?? selectedPage.title}
                  onDraftTitleChange={(title) => updatePageBasicDraft(selectedPage.id, { title })}
                  onDraftChange={(patch) => updatePageBasicDraft(selectedPage.id, patch)}
                  onDraftCommit={commitPageDraft}
                  onCancel={resetModes}
                  cancelLabel={isCopiedPage ? "목록으로" : "취소"}
                  draftActionLabel="수정 내용 반영"
                  draftFeedback={pageDraftFeedback}
                  supportsDescription={capabilities.pageDescription}
                  supportsDisplaySettings={canConfigureDisplayPages}
                  supportsDisplayPromotionPages={supportsDisplayPromotionPages}
                  supportsDisplayMenuLayoutTypes={supportsDisplayMenuLayoutTypes}
                  supportsSplitImageText={capabilities.splitImageText}
                  supportsPromotionText={capabilities.promotionText}
                  displaySettingsDraft={pageBasicDrafts[selectedPage.id]?.displaySettings ?? normalizeMenuPageDisplaySettings(selectedPage.display_settings)}
                  displayQualityNotice={
                    selectedPageDisplayQuality ? <DisplayMenuQualityNoticeBox quality={selectedPageDisplayQuality} /> : null
                  }
                  canUseDisplayVideoUpload={canUseDisplayVideoUpload}
                  supportsAubeTablePageSettings={isAubeTable}
                  deleteAction={
                    <DraftDeleteConfirmButton label={`${labels.pageLabel} 삭제`}
                      title={isCopiedPage ? "이 복사본을 삭제할까요?" : `${josa(labels.pageLabel, "을")} 삭제할까요?`}
                      description={
                        isCopiedPage
                          ? "삭제해도 하단의 저장을 누르기 전까지 공개 메뉴판에는 반영되지 않아요."
                          : `이 페이지에 포함된 ${labels.categoryLabel}과 ${labels.itemLabel}도 함께 삭제돼요. 저장 전까지 실제 데이터에는 반영되지 않아요.`
                      }
                      disabledReason={sortedPages.length <= 1 ? `최소 1개의 ${josa(labels.pageLabel, "은")} 필요해요.` : undefined}
                      isConfirming={confirmingDeleteKey === `page:${selectedPage.id}`}
                      onRequestConfirm={() => startConfirmDelete(`page:${selectedPage.id}`)}
                      onConfirm={() => deletePageDraft(selectedPage.id)}
                      onCancel={() => setConfirmingDeleteKey("")}
                    />
                  }
                />
                    </>
                  );
                })()}
              </div>
            ) : activeWidgetEditor ? (
              <MenuWidgetDraftEditor
                mode={activeWidgetEditor.mode}
                basicEditor={basicEditor}
                finalSavePending={basicFinalSavePending}
                  finalSaveError={basicEditor ? menuFinalSaveError || (timeSaleLimitExceeded ? timeSaleLimitMessage : null) : undefined}
                finalSaveDisabled={timeSaleLimitExceeded || (!menuManagementDirty && !hasWidgetEditorChanges(activeWidgetEditor))}
                onFinalSave={() => {
                  if (!basicFinalSavePending && commitActiveWidgetEditor(false)) requestBasicFinalSave();
                }}
                menuSiteId={menuId}
                draft={activeWidgetEditor.draft}
                persistedImagePath={getPersistedWidgetImagePath(activeWidgetEditor.draft.id)}
                widgetCount={getWidgetCountForPage(activeWidgetEditor.draft.menuPageId) + (widgetDraftsById[activeWidgetEditor.draft.id] ? 0 : 1)}
                maxWidgetCount={maxMenuWidgetsPerPage}
                isConfirmingDelete={confirmingDeleteKey === `widget:${activeWidgetEditor.draft.id}`}
                hasChanges={hasWidgetEditorChanges(activeWidgetEditor)}
                onChange={updateActiveWidgetEditorDraft}
                onSave={() => { commitActiveWidgetEditor(); }}
                onCancel={cancelActiveWidgetEditor}
                onCopy={activeWidgetEditor.mode === "edit" ? () => copyWidgetDraft(activeWidgetEditor.draft.id) : undefined}
                onRequestDelete={activeWidgetEditor.mode === "edit" ? () => setConfirmingDeleteKey(`widget:${activeWidgetEditor.draft.id}`) : undefined}
                onCancelDelete={() => setConfirmingDeleteKey("")}
                onConfirmDelete={() => deleteWidgetDraft(activeWidgetEditor.draft.id)}
              />
            ) : selectedWidgetDraft ? (
              <div>
                <PanelHeader
                  title="위젯"
                  description="위젯은 카테고리와 같은 최상위 콘텐츠예요. 수정 내용은 하단의 메뉴판 구성 저장 후 공개 메뉴판에 반영돼요."
                />
                <div className="site-section site-editor-subpanel grid gap-4 p-5 md:grid-cols-2">
                  <DetailValue label="위젯 유형">{selectedWidgetDraft.type === "image" ? "이미지" : selectedWidgetDraft.type === "text" ? "텍스트" : "이미지 + 텍스트"}</DetailValue>
                  <DetailValue label="메뉴판 표시">{selectedWidgetDraft.visible ? "표시함" : "표시 안 함"}</DetailValue>
                  {(selectedWidgetDraft.type === "text" || selectedWidgetDraft.type === "image_text") && (
                    <>
                      <DetailValue label="제목">{selectedWidgetDraft.title}</DetailValue>
                      <div className="md:col-span-2">
                        <DetailValue label="본문">{selectedWidgetDraft.description}</DetailValue>
                      </div>
                    </>
                  )}
                  {(selectedWidgetDraft.type === "image" || selectedWidgetDraft.type === "image_text") && (
                    <>
                      <DetailValue label="이미지">{selectedWidgetDraft.imageUrl || selectedWidgetDraft.imagePath ? "등록됨" : "없음"}</DetailValue>
                      <DetailValue label="이미지 비율">{selectedWidgetDraft.settings.aspectRatio}</DetailValue>
                      <DetailValue label="이미지 맞춤">{MENU_WIDGET_OBJECT_FIT_LABELS[selectedWidgetDraft.settings.objectFit]}</DetailValue>
                      <DetailValue label="이미지 기준 위치">
                        {MENU_WIDGET_OBJECT_POSITION_LABELS[selectedWidgetDraft.settings.objectPosition ?? "center"]}
                      </DetailValue>
                    </>
                  )}
                </div>
                <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => copyWidgetDraft(selectedWidgetDraft.id)}
                    disabled={widgetCountForVisiblePage >= maxMenuWidgetsPerPage}
                    className="am-btn mr-auto"
                  >
                    위젯 복사
                  </button>
                  <button type="button" onClick={() => startEditWidget(selectedWidgetDraft.id)} className="am-btn">
                    수정
                  </button>
                  {confirmingDeleteKey === `widget:${selectedWidgetDraft.id}` ? (
                    <span className="flex flex-wrap items-center justify-end gap-2">
                      <span className="text-support font-medium text-red-600">이 위젯을 삭제할까요?</span>
                      <button type="button" onClick={() => deleteWidgetDraft(selectedWidgetDraft.id)} className="am-btn am-btn-danger-fill">위젯 삭제</button>
                      <button type="button" onClick={() => setConfirmingDeleteKey("")} className="am-btn">취소</button>
                    </span>
                  ) : (
                    <button type="button" onClick={() => startConfirmDelete(`widget:${selectedWidgetDraft.id}`)} className="am-btn am-btn-danger">
                      위젯 삭제
                    </button>
                  )}
                </div>
              </div>
            ) : isCreatingCategory && selectedPage ? (
              <div data-basic-category-pane={basicEditor ? "" : undefined}>
                {!basicEditor && <PanelHeader
                  title={`새 ${labels.categoryLabel} 추가`}
                  description={
                    canManagePages
                      ? `${getMenuPageTitle(selectedPage)} 안에 새 ${josa(labels.categoryLabel, "을")} 추가해요.`
                      : `메뉴판에 새 ${josa(labels.categoryLabel, "을")} 추가해요.`
                  }
                />}
                <MenuCategoryForm
                  menuId={menuId}
                  pageId={selectedPage.id}
                  formId="menu-category-form-new"
                  basicEditor={basicEditor}
                  onFinalSave={requestBasicFinalSave}
                  finalSavePending={basicFinalSavePending}
                  finalSaveError={basicEditor ? menuFinalSaveError || (timeSaleLimitExceeded ? timeSaleLimitMessage : null) : undefined}
                  labels={labels}
                  draftOnly
                  draftName={draftTarget?.type === "category" ? draftTarget.title : undefined}
                  priceOptionLabels={draftTarget?.type === "category" ? draftTarget.priceOptionLabels : []}
                  priceColumns={draftTarget?.type === "category" ? draftTarget.priceColumns : []}
                  supportsDescription={capabilities.categoryDescription}
                  supportsCourseFields={isAubeTable}
                  supportCategoryPriceOptionColumns={usesLegacyCategoryPriceOptionColumns}
                  supportBasicPriceColumns={canManageCategoryPriceColumns}
                  maxPriceOptionColumns={maxCategoryPriceOptionColumns}
                  maxCategoryPriceColumns={maxCategoryPriceColumns}
                  onDraftNameChange={updateDraftTitle}
                  onDraftChange={updateDraftTargetDetails}
                  onDraftCommit={commitCategoryDraft}
                  draftActionLabel={`${labels.categoryLabel} 추가`}
                  draftFeedback={categoryDraftFeedback}
                  onCancel={resetModes}
                />
              </div>
            ) : showCategorySettings && selectedCategory ? (
              <div data-basic-category-pane={basicEditor ? "" : undefined}>
                {(() => {
                  const isCopiedCategory = selectedCategory.id.startsWith("temp-category-copy-") || selectedCategory.id.startsWith("temp-category-page-copy-");
                  return (
                    <>
                {!basicEditor && <PanelHeader
                  title={`${labels.categoryLabel} 수정`}
                  description={
                    capabilities.categoryDescription
                      ? `${labels.categoryLabel}의 이름, 설명, 표시 여부를 수정해요.`
                      : `${labels.categoryLabel}의 이름과 표시 여부를 수정해요.`
                  }
                />}
                <MenuCategoryForm
                  key={selectedCategory.id}
                  menuId={menuId}
                  pageId={selectedPage?.id ?? selectedCategory.menu_page_id}
                  category={selectedCategory}
                  categoryOrder={categoriesForPage.map(category => category.id)}
                  onCategoryOrderChange={index => {
                    const ids = categoriesForPage.map(category => category.id).filter(id => id !== selectedCategory.id);
                    ids.splice(index, 0, selectedCategory.id);
                    applyCategoryOrderDraft(ids);
                  }}
                  formId={`menu-category-form-${selectedCategory.id}`}
                  basicEditor={basicEditor}
                  onFinalSave={requestBasicFinalSave}
                  finalSavePending={basicFinalSavePending}
                  finalSaveError={basicEditor ? menuFinalSaveError || (timeSaleLimitExceeded ? timeSaleLimitMessage : null) : undefined}
                  labels={labels}
                  draftOnly
                  draftName={categoryBasicDrafts[selectedCategory.id]?.name ?? selectedCategory.name}
                  priceOptionLabels={getCategoryPriceOptionLabels(selectedCategory.id)}
                  priceColumns={getCategoryPriceColumns(selectedCategory.id)}
                  supportsDescription={capabilities.categoryDescription}
                  supportsCourseFields={isAubeTable}
                  courseKind={isAubeTable ? isDiningCourse(selectedCategory) : undefined}
                  supportCategoryPriceOptionColumns={usesLegacyCategoryPriceOptionColumns}
                  supportBasicPriceColumns={canManageCategoryPriceColumns}
                  maxPriceOptionColumns={maxCategoryPriceOptionColumns}
                  maxCategoryPriceColumns={maxCategoryPriceColumns}
                  onDraftNameChange={(name) => updateCategoryBasicDraft(selectedCategory.id, { name })}
                  onDraftChange={(patch) => updateCategoryBasicDraft(selectedCategory.id, patch)}
                  onDraftCommit={commitCategoryDraft}
                  draftActionLabel="수정 내용 반영"
                  draftFeedback={categoryDraftFeedback}
                  onCancel={resetModes}
                  cancelLabel={isCopiedCategory ? "목록으로" : "취소"}
                  beforeActions={basicEditor ? registeredItems : undefined}
                  copyAction={basicEditor ? (
                    <button type="button" className="am-btn am-btn-sm" aria-label={`${labels.categoryLabel} 복사`} disabled={reachedCategoryLimit || reachedItemsPerSiteLimit} onClick={() => copyCategoryDraft(selectedCategory.id)}>
                      복사
                    </button>
                  ) : undefined}
                  deleteAction={
                    <DraftDeleteConfirmButton label={`${labels.categoryLabel} 삭제`}
                      title={isCopiedCategory ? "이 복사본을 삭제할까요?" : `${josa(labels.categoryLabel, "을")} 삭제할까요?`}
                      description={
                        isCopiedCategory
                          ? "삭제해도 하단의 저장을 누르기 전까지 공개 메뉴판에는 반영되지 않아요."
                          : `이 ${labels.categoryLabel}에 포함된 ${labels.itemLabel}도 함께 삭제돼요. 저장 전까지 실제 데이터에는 반영되지 않아요.`
                      }
                      isConfirming={confirmingDeleteKey === `category:${selectedCategory.id}`}
                      onRequestConfirm={() => startConfirmDelete(`category:${selectedCategory.id}`)}
                      onConfirm={() => deleteCategoryDraft(selectedCategory.id)}
                      onCancel={() => setConfirmingDeleteKey("")}
                    />
                  }
                  cancelHelperText={
                    isCopiedCategory
                      ? "목록으로 돌아가도 복사본은 삭제되지 않아요. 복사본을 없애려면 삭제 버튼을 사용해 주세요."
                      : undefined
                  }
                />
                    </>
                  );
                })()}
              </div>
            ) : (selectedCategory || (isAubeTable && editingItemId && pendingItemDrafts[editingItemId]?.pageId === visiblePageId)) && isCreatingItem ? (
              <BasicItemEditorPortal enabled={basicEditor}>
              <div ref={newItemFormRef} data-basic-item-editor={basicEditor ? "" : undefined} className={basicEditor ? "am-item-editor" : "site-management-scope fixed inset-0 z-50 overflow-y-auto bg-white p-5 lg:static lg:p-0"}>
                {!basicEditor && <PanelHeader
                  title={`새 ${labels.itemLabel} 추가`}
                  description={
                    selectedCategory
                      ? `현재 선택한 ${labels.categoryLabel}에 새 ${josa(labels.itemLabel, "을")} 추가해요.`
                      : `현재 메뉴 페이지에 코스 없이 표시되는 새 ${josa(labels.itemLabel, "을")} 추가해요.`
                  }
                />}
                <MenuItemForm
                  supportsOrderCustomization={supportsOrderCustomization}
                  basicEditor={basicEditor}
                  onFinalSave={requestBasicFinalSave}
                  finalSavePending={basicFinalSavePending}
                  finalSaveError={basicEditor ? menuFinalSaveError || (timeSaleLimitExceeded ? timeSaleLimitMessage : null) : undefined}
                  menuId={menuId}
                  categories={categoriesForPage}
                  capabilities={capabilities}
                  aiDescriptionUsage={localAiDescriptionUsage}
                  onAiDescriptionUsageChange={setLocalAiDescriptionUsage}
                  badgeStyles={badgeStyles}
                  labels={labels}
                  itemCount={selectedCategory ? itemsForCategory.length : directItemsForSelectedPage.length}
                  selectedCategoryId={selectedCategory?.id ?? ""}
                  selectedPageId={visiblePageId}
                  categoryPriceOptionLabels={selectedCategory ? getCategoryPriceOptionLabels(selectedCategory.id) : []}
                  canManageTimeSales={canManageTimeSales}
                  canManageCategoryPriceColumns={canManageCategoryPriceColumns}
                  supportsPriceDisplayMode={supportsPriceDisplayMode}
                  supportsPriceNote={supportsPriceNote}
                  supportsPriceNoteWithPriceColumns={supportsPriceNoteWithPriceColumns}
                  priceDisplayMode={priceDisplayModeDraft}
                  onPriceDisplayModeChange={updatePriceDisplayModeDraft}
                  draftOnly
                  draftItem={editingItemId ? pendingItemDrafts[editingItemId] : undefined}
                  draftName={editingItemId ? pendingItemDrafts[editingItemId]?.name : undefined}
                  hasPendingItemChanges={Boolean(editingItemId && pendingItemDrafts[editingItemId])}
                  onDraftNameChange={(name) => {
                    if (editingItemId) updatePendingItemDraft(editingItemId, { name });
                  }}
                  onDraftItemChange={(patch) => {
                    if (editingItemId) updatePendingItemDraft(editingItemId, patch);
                  }}
                  onDraftCommit={(patch) => {
                    if (editingItemId) commitPendingItemDraft(editingItemId, patch);
                  }}
                  onDraftCommitMessageClear={() => setItemDraftFeedback("")}
                  onCancel={() => {
                    if (editingItemId) cancelPendingItemDraft(editingItemId);
                  }}
                />
                {itemDraftFeedback && (
                  <p className="site-notice site-notice-success mt-3 px-4 py-3 text-right text-support font-medium leading-relaxed">
                    {itemDraftFeedback}
                  </p>
                )}
              </div>
              </BasicItemEditorPortal>
            ) : editingItemId && selectedEditingItem ? (
              <div>
                <MenuItemCard
                  supportsOrderCustomization={supportsOrderCustomization}
                  key={selectedEditingItem.id}
                  menuId={menuId}
                  categories={categoriesForPage}
                  item={selectedEditingItem}
                  draftItem={pendingItemDrafts[selectedEditingItem.id] ?? itemBasicDrafts[selectedEditingItem.id]}
                  committedDraftItem={itemBasicDrafts[selectedEditingItem.id]}
                  hasPendingItemChanges={Boolean(pendingItemDrafts[selectedEditingItem.id])}
                  onDraftItemChange={(patch) => updatePendingItemDraft(selectedEditingItem.id, patch)}
                  onDraftCommit={(patch) => commitPendingItemDraft(selectedEditingItem.id, patch)}
                  onDraftCommitMessageClear={() => setItemDraftFeedback("")}
                  draftOnly
                  priceOptions={priceOptions.filter((option) => option.menu_item_id === selectedEditingItem.id)}
                  categoryPriceOptionLabels={getCategoryPriceOptionLabels(selectedEditingItem.category_id ?? "")}
                  traits={traits.filter((trait) => trait.menu_item_id === selectedEditingItem.id)}
                  capabilities={capabilities}
                  canManageTimeSales={canManageTimeSales}
                  canManageCategoryPriceColumns={canManageCategoryPriceColumns}
                  supportsPriceDisplayMode={supportsPriceDisplayMode}
                  supportsPriceNote={supportsPriceNote}
                  supportsPriceNoteWithPriceColumns={supportsPriceNoteWithPriceColumns}
                  priceDisplayMode={priceDisplayModeDraft}
                  onPriceDisplayModeChange={updatePriceDisplayModeDraft}
                  aiDescriptionUsage={localAiDescriptionUsage}
                  onAiDescriptionUsageChange={setLocalAiDescriptionUsage}
                  badgeStyles={badgeStyles}
                  labels={labels}
                  allowDirectItem={isAubeTable && !selectedEditingItem.category_id}
                  selectedPageId={selectedEditingItem.menu_page_id ?? visiblePageId}
                  isEditing
                  basicEditor={basicEditor}
                  onFinalSave={requestBasicFinalSave}
                  finalSavePending={basicFinalSavePending}
                  finalSaveError={basicEditor ? menuFinalSaveError || (timeSaleLimitExceeded ? timeSaleLimitMessage : null) : undefined}
                  cancelLabel={basicEditor || itemEditorEntryMode === "list" ? "목록으로" : "취소"}
                  isConfirmingDelete={confirmingDeleteKey === `item:${selectedEditingItem.id}`}
                  onEdit={(trigger) => startEditItem(selectedEditingItem.id, trigger)}
                  onCancel={resetModes}
                  onCancelDelete={() => setConfirmingDeleteKey("")}
                  onRequestDelete={() => startConfirmDelete(`item:${selectedEditingItem.id}`)}
                  onConfirmDelete={() => deleteItemDraft(selectedEditingItem.id)}
                  onCopy={() => copyItemDraft(selectedEditingItem.id)}
                />
                {itemDraftFeedback && (
                  <p className="site-notice site-notice-success mt-3 px-4 py-3 text-right text-support font-medium leading-relaxed">
                    {itemDraftFeedback}
                  </p>
                )}
              </div>
            ) : !basicEditor && selectedCategory ? (
              <div>
                <PanelHeader
                  title={selectedCategory.name}
                  description={`${labels.categoryLabel} 정보를 확인하고, 이 그룹의 ${josa(labels.itemPluralLabel, "을")} 관리해요.`}
                />
                <div className="site-section site-editor-subpanel grid gap-4 p-5 md:grid-cols-2">
                  <DetailValue label={`${labels.categoryLabel} 이름`}>{selectedCategory.name}</DetailValue>
                  {canManagePages && selectedPage && <DetailValue label="연결 페이지 이름">{getMenuPageTitle(selectedPage)}</DetailValue>}
                  <DetailValue label="정렬 순서">{selectedCategory.sort_order}</DetailValue>
                  {capabilities.categoryDescription && <DetailValue label="설명 표시">{selectedCategory.description_visible ? "사용함" : "사용 안 함"}</DetailValue>}
                  <DetailValue label="메뉴판 표시">{selectedCategory.visible ? "표시" : "숨김"}</DetailValue>
                  {usesLegacyCategoryPriceOptionColumns && (
                    <DetailValue label="가격 옵션 열">{getCategoryPriceOptionLabels(selectedCategory.id).join(" / ") || "입력 전"}</DetailValue>
                  )}
                  {capabilities.categoryDescription && (
                    <div className="md:col-span-2">
                      <DetailValue label={`${labels.categoryLabel} 설명`}>{selectedCategory.description}</DetailValue>
                    </div>
                  )}
                </div>
                <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                      onClick={() => startCreateItem()}
                    disabled={reachedItemLimit}
                    title={
                      reachedItemsPerCategoryLimit
                        ? `이 ${labels.categoryLabel}에는 ${josa(labels.itemLabel, "을")} 최대 ${MENU_LIMITS.maxItemsPerCategory}개까지 추가할 수 있어요.`
                        : reachedItemsPerSiteLimit
                        ? `한 메뉴판에는 ${josa(labels.itemLabel, "을")} 최대 ${MENU_LIMITS.maxItemsPerSite}개까지 등록할 수 있어요.`
                        : undefined
                    }
                    className="am-btn am-btn-primary mr-auto"
                  >
                    + {labels.itemLabel} 추가
                  </button>
                  <button type="button" onClick={() => startEditCategory(selectedCategory.id)} className="am-btn">
                    수정
                  </button>
                  <button
                    type="button"
                    onClick={() => copyCategoryDraft(selectedCategory.id)}
                    disabled={reachedCategoryLimit || reachedItemsPerSiteLimit}
                    title={
                      reachedCategoryLimit
                        ? `${canManagePages ? `이 ${labels.pageLabel}` : "이 메뉴판"}에는 ${josa(labels.categoryLabel, "을")} 최대 ${MENU_LIMITS.maxCategoriesPerPage}개까지 추가할 수 있어요.`
                        : reachedItemsPerSiteLimit
                        ? `한 메뉴판에는 ${josa(labels.itemLabel, "을")} 최대 ${MENU_LIMITS.maxItemsPerSite}개까지 등록할 수 있어요.`
                        : undefined
                    }
                    className="am-btn"
                  >
                    {labels.categoryLabel} 복사
                  </button>
                  <DraftDeleteConfirmButton label={`${labels.categoryLabel} 삭제`}
                    title={`${josa(labels.categoryLabel, "을")} 삭제할까요?`}
                    description={`이 ${labels.categoryLabel}에 포함된 ${labels.itemLabel}도 함께 삭제돼요. 저장 전까지 실제 데이터에는 반영되지 않아요.`}
                    isConfirming={confirmingDeleteKey === `category:${selectedCategory.id}`}
                    onRequestConfirm={() => startConfirmDelete(`category:${selectedCategory.id}`)}
                    onConfirm={() => deleteCategoryDraft(selectedCategory.id)}
                    onCancel={() => setConfirmingDeleteKey("")}
                  />
                </div>
                {categoryDraftFeedback && (
                  <p className="site-notice site-notice-success mt-3 px-4 py-3 text-right text-support font-medium leading-relaxed">
                    {categoryDraftFeedback}
                  </p>
                )}
                {(reachedCategoryLimit || reachedItemsPerSiteLimit) && (
                  <p className="mt-3 rounded-none bg-zinc-50 px-4 py-3 text-right text-support font-medium leading-relaxed text-zinc-600">
                    {reachedCategoryLimit
                      ? `${canManagePages ? `이 ${labels.pageLabel}` : "이 메뉴판"}에는 ${josa(labels.categoryLabel, "을")} 최대 ${MENU_LIMITS.maxCategoriesPerPage}개까지 추가할 수 있어요.`
                      : `한 메뉴판에는 ${josa(labels.itemLabel, "을")} 최대 ${MENU_LIMITS.maxItemsPerSite}개까지 등록할 수 있어요.`}
                  </p>
                )}
                {registeredItems}
              </div>
            ) : canManagePages && selectedPage ? (
              <div>
                <PanelHeader
                  title={
                    selectedPageIsPromotion ? (
                      <span className="inline-flex min-w-0 items-center gap-2">
                        <span className="min-w-0 truncate">{getMenuPageTitle(selectedPage)}</span>
                        <HelpTooltip label="프로모션 페이지 도움말">
                          <PromotionPageHelpText />
                        </HelpTooltip>
                      </span>
                    ) : (
                      getMenuPageTitle(selectedPage)
                    )
                  }
                  description={`${labels.pageLabel} 정보를 확인해요.`}
                />
                <div className="site-section site-editor-subpanel grid gap-4 p-5 md:grid-cols-2">
                  <DetailValue label="페이지 이름">{selectedPage.title}</DetailValue>
                  {canConfigureDisplayPages && (
                    <>
                      <DetailValue label="페이지 유형">{getDisplayPageTypeLabel(selectedPageDisplaySettings.pageType)}</DetailValue>
                      {selectedPageDisplaySettings.pageType === "menu" && selectedPageDisplaySettings.menuLayoutType && (
                        <DetailValue label="화면 구성">{getDisplayMenuLayoutTypeLabel(selectedPageDisplaySettings.menuLayoutType)}</DetailValue>
                      )}
                    </>
                  )}
                  <DetailValue label={`${labels.categoryLabel} 수`}>{categoriesForPage.length}개</DetailValue>
                  <DetailValue label={`${labels.itemLabel} 수`}>
                    {draftedItems.filter(
                      (item) =>
                        categoriesForPage.some((category) => category.id === item.category_id) ||
                        (isAubeTable && !item.category_id && item.menu_page_id === visiblePageId)
                    ).length}개
                  </DetailValue>
                  <DetailValue label="정렬 순서">{selectedPage.sort_order}</DetailValue>
                  {capabilities.pageDescription && (
                    <>
                      <DetailValue label="설명 표시">{selectedPage.description_visible ? "사용함" : "사용 안 함"}</DetailValue>
                      <div className="md:col-span-2">
                        <DetailValue label="페이지 설명">{selectedPage.description}</DetailValue>
                      </div>
                    </>
                  )}
                </div>
                {selectedPageDisplayQuality ? (
                  <div className="mt-4">
                    <DisplayMenuQualityNoticeBox quality={selectedPageDisplayQuality} />
                  </div>
                ) : null}
                <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
                  {!selectedPageIsPromotion && (
                    <button
                      type="button"
                      onClick={startCreateCategory}
                      disabled={reachedCategoryLimit}
                      title={
                        reachedCategoryLimit
                          ? `이 ${labels.pageLabel}에는 ${josa(labels.categoryLabel, "을")} 최대 ${MENU_LIMITS.maxCategoriesPerPage}개까지 추가할 수 있어요.`
                          : undefined
                      }
                      className="am-btn am-btn-primary mr-auto"
                    >
                      + {labels.categoryLabel} 추가
                    </button>
                  )}
                  <button type="button" onClick={() => startEditPage(selectedPage.id)} className="am-btn">
                    수정
                  </button>
                  <button
                    type="button"
                    onClick={() => copyPageDraft(selectedPage.id)}
                    disabled={Boolean(selectedPageCopyDisabledReason)}
                    className="am-btn"
                    title={selectedPageCopyDisabledReason || undefined}
                  >
                    {labels.pageLabel} 복사
                  </button>
                  <DraftDeleteConfirmButton label={`${labels.pageLabel} 삭제`}
                    title={`${josa(labels.pageLabel, "을")} 삭제할까요?`}
                    description={`이 페이지에 포함된 ${labels.categoryLabel}과 ${labels.itemLabel}도 함께 삭제돼요. 저장 전까지 실제 데이터에는 반영되지 않아요.`}
                    disabledReason={sortedPages.length <= 1 ? `최소 1개의 ${josa(labels.pageLabel, "은")} 필요해요.` : undefined}
                    isConfirming={confirmingDeleteKey === `page:${selectedPage.id}`}
                    onRequestConfirm={() => startConfirmDelete(`page:${selectedPage.id}`)}
                    onConfirm={() => deletePageDraft(selectedPage.id)}
                    onCancel={() => setConfirmingDeleteKey("")}
                  />
                </div>
                {selectedPageCopyDisabledReason && (
                  <p className="mt-3 rounded-none bg-zinc-50 px-4 py-3 text-right text-support font-medium leading-relaxed text-zinc-600">
                    {selectedPageCopyDisabledReason}
                  </p>
                )}
                {pageDraftFeedback && (
                  <p className="site-notice site-notice-success mt-3 px-4 py-3 text-right text-support font-medium leading-relaxed">
                    {pageDraftFeedback}
                  </p>
                )}
              </div>
            ) : !canManagePages && selectedPage ? (
              <EmptyState>
                {categoriesForPage.length > 0
                  ? `왼쪽에서 ${labels.categoryLabel} 또는 ${josa(labels.itemLabel, "을")} 선택해 수정할 수 있어요.`
                  : `${josa(labels.categoryLabel, "을")} 추가해 메뉴를 구성해 주세요.`}
              </EmptyState>
            ) : (
              <EmptyState>{josa(labels.pageLabel, "을")} 선택하거나 새로 추가해 주세요.</EmptyState>
            )}
          </section>
        </div>
        <div className="mt-6" data-editor-management-save={basicEditor ? "" : undefined}>
          <form id={`menu-management-final-save-${menuId}`} action={basicEditor ? async formData => {
            try { await saveMenuManagementBasicDraftAction(formData); }
            finally { setBasicFinalSavePending(false); }
          } : saveMenuManagementBasicDraftAction}>
            <HiddenMenuId menuId={menuId} />
            <input type="hidden" name="page_basic_drafts" value={pageBasicDraftPayload} />
            <input type="hidden" name="category_basic_drafts" value={categoryBasicDraftPayload} />
            <input type="hidden" name="item_basic_drafts" value={itemBasicDraftPayload} />
            <input type="hidden" name="deleted_page_ids" value={deletedPageIdsPayload} />
            <input type="hidden" name="deleted_category_ids" value={deletedCategoryIdsPayload} />
            <input type="hidden" name="deleted_item_ids" value={deletedItemIdsPayload} />
            {menuWidgetCapability.enabled && (
              <input type="hidden" name="menuWidgetFinalSavePayload" value={menuWidgetFinalSavePayload} />
            )}
            {canManageTimeSales ? (
              <input type="hidden" name={MENU_TIME_SALE_SAVE_PAYLOAD_FIELD} value={timeSaleSavePayload} />
            ) : null}
            {cafeAStarterResetFinalSavePayload ? (
              <input type="hidden" name="cafeAStarterResetFinalSavePayload" value={cafeAStarterResetFinalSavePayload} />
            ) : null}
            {canConfigurePcTabletLayoutMode && (
              <input type="hidden" name="pc_tablet_layout_mode" value={pcTabletLayoutModeDraft} />
            )}
            {supportsPriceDisplayMode && (
              <input type="hidden" name="price_display_mode" value={priceDisplayModeDraft} />
            )}

            {(!basicEditor || (!showCategorySettings && !editingItemId && !isCreatingCategory && !isCreatingItem && !activeWidgetEditor)) && <FinalActionRow pending={basicEditor ? basicFinalSavePending : undefined} dirty={basicEditor ? menuManagementDirty : undefined}>
              {basicEditor ? (
                // Renewal: the same 저장 as the item/category panes, so the course-price check runs before submitting.
                <SubmitButton type="button" tone="final" data-editor-save-action disabled={basicFinalSavePending || !menuManagementDirty || timeSaleLimitExceeded}
                  onClick={requestBasicFinalSave}>
                  {basicFinalSavePending ? "저장 중..." : "저장"}
                </SubmitButton>
              ) : (
                <SubmitButton tone="final" disabled={!menuManagementDirty || timeSaleLimitExceeded} onSuccessfulSubmit={markMenuManagementApplied}>
                  {finalSaveLabel}
                </SubmitButton>
              )}
              <MenuEditorSaveFeedback error={menuFinalSaveError} issues={timeSaleLimitExceeded ? [{ message: timeSaleLimitMessage }] : []} />
            </FinalActionRow>}
          </form>
        </div>
        {isMenuCleanupOpen && (
          <AmLayer title="AI 메뉴 정리 · 3크레딧" subtitle="메뉴 이름, 가격, 설명을 붙여넣으면 AI가 카테고리와 메뉴 아이템으로 정리해요." size="wide" onClose={closeMenuCleanupDialog} busy={isMenuCleanupRunning || Boolean(menuCleanupApplyMode)} footer={<>
            <button type="button" onClick={closeMenuCleanupDialog} disabled={isMenuCleanupRunning || Boolean(menuCleanupApplyMode)} className="am-btn am-push-start">취소</button>
            {menuCleanupResult ? (
              <>
                <button type="button" onClick={() => setMenuCleanupResult(null)} disabled={Boolean(menuCleanupApplyMode)} className="am-btn">다시 정리하기</button>
                <button type="button" onClick={applyAiMenuCleanupAppendResult} disabled={!aiMenuCleanupResultFitsOnePage || aiMenuCleanupCurrentPageBlocked || Boolean(menuCleanupApplyMode)} className="am-btn">
                  {menuCleanupApplyMode === "append-current" ? <><LoadingSpinner className="h-4 w-4" />추가 중...</> : "현재 메뉴판에 추가"}
                </button>
                {canManagePages && <button type="button" onClick={applyAiMenuCleanupNewPageResult} disabled={!aiMenuCleanupResultFitsOnePage || aiMenuCleanupNewPageBlocked || Boolean(menuCleanupApplyMode)} className="am-btn">
                  {menuCleanupApplyMode === "append-new" ? <><LoadingSpinner className="h-4 w-4" />추가 중...</> : "새 페이지에 추가"}
                </button>}
                <button type="button" disabled={!aiMenuCleanupResultFitsOnePage || Boolean(menuCleanupApplyMode)} onClick={() => setIsMenuCleanupReplaceConfirming(true)} className="am-btn am-btn-primary">현재 메뉴를 AI 결과로 교체</button>
              </>
            ) : (
              <button type="button" disabled={isMenuCleanupRunning || localAiMenuCleanupUsage.used >= localAiMenuCleanupUsage.limit} onClick={() => void runAiMenuCleanup()} className="am-btn am-btn-primary">
                {isMenuCleanupRunning ? <><LoadingSpinner className="h-4 w-4" />정리 중...</> : "AI로 정리하기"}
              </button>
            )}
          </>}>
            <div className="am-cleanup-meter">
              <AiUsageMeter label="AI 메뉴 정리" used={localAiMenuCleanupUsage.used} limit={localAiMenuCleanupUsage.limit} compact />
            </div>
            <div className="am-field">
              <div className="am-label-row">
                <span className="am-label"><label htmlFor="menu-cleanup-text">메뉴 내용</label></span>
                <span className="am-counter">{menuCleanupText.length} / 4000</span>
              </div>
              <textarea
                id="menu-cleanup-text"
                value={menuCleanupText}
                maxLength={4000}
                disabled={isMenuCleanupRunning}
                placeholder={`아메리카노 4,500원\n카페라떼 5,000원\n바닐라라떼 5,500원\n레몬에이드 6,000원\n바스크 치즈케이크 6,500원\n\n또는:\n커피: 아메리카노 4500, 라떼 5000\n디저트: 치즈케이크 6500, 티라미수 7000`}
                onChange={(event) => setMenuCleanupText(event.target.value)}
                className="am-textarea am-cleanup-text"
              />
            </div>
            <p className="am-fine">AI 결과는 참고용 초안이에요. 공개 전에 실제 메뉴와 맞는지 확인해 주세요. 주민등록번호, 카드번호, 계좌번호, 민감정보, 다른 사람의 개인정보는 넣지 마세요.</p>

            {menuCleanupResult ? (
              <AmLayerSection title="정리 결과 미리보기">
                {menuCleanupResult.categories.map((category, categoryIndex) => (
                  <div key={`${category.name}-${categoryIndex}`} className="am-cleanup-category">
                    <p className="am-cleanup-name">{category.name}</p>
                    {category.description ? <p className="am-fine">{category.description}</p> : null}
                    <ul className="am-cleanup-items">
                      {category.items.map((item, itemIndex) => (
                        <li key={`${item.name}-${itemIndex}`}>
                          <span className="am-cleanup-item">
                            <b>{item.name}</b>
                            <span>{item.price_label || (item.price == null ? "문의" : `${new Intl.NumberFormat("ko-KR").format(item.price)}원`)}</span>
                          </span>
                          {item.description ? <span className="am-fine">{item.description}</span> : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </AmLayerSection>
            ) : isMenuCleanupRunning ? (
              <AmNotice tone="info" role="status">AI가 메뉴 목록을 카테고리와 아이템으로 정리하고 있어요.</AmNotice>
            ) : null}

            {menuCleanupResult ? (
              <AmLayerSection title="어떻게 적용할까요?">
                {aiMenuCleanupTooManyCategories ? (
                  <AmNotice tone="error" role="alert">AI 정리 결과의 카테고리가 {MENU_LIMITS.maxCategoriesPerPage}개를 넘어요. 입력 내용이나 카테고리 수를 줄여 다시 정리해 주세요.</AmNotice>
                ) : aiMenuCleanupCurrentPageBlocked ? (
                  <AmNotice tone="warning">
                    현재 메뉴판에는 카테고리를 최대 {MENU_LIMITS.maxCategoriesPerPage}개까지 등록할 수 있어요. 지금 {aiMenuCleanupTargetPageCategoryCount}개가 있고, AI 정리 결과 {aiMenuCleanupCategoryCount}개를 더하면 {aiMenuCleanupCurrentPageTotal}개가 돼요. {canManagePages ? "새 페이지에 추가하거나, 현재 메뉴를 AI 결과로 교체할 수 있어요." : "현재 메뉴를 AI 결과로 교체할 수 있어요."}
                  </AmNotice>
                ) : null}
                <ul className="am-cleanup-ways">
                  <li><b>현재 메뉴를 AI 결과로 교체</b><span>처음 세팅할 때 추천해요. 지금 메뉴 구조가 AI 결과로 바뀌어요.</span></li>
                  <li><b>현재 메뉴판에 추가</b><span>지금 메뉴판은 그대로 두고 새 항목으로 더해요. 기존 카테고리와 합치지 않아요.</span></li>
                  {canManagePages && <li><b>새 페이지에 추가</b><span>새 페이지를 만들어 그 아래에 더해요.</span></li>}
                </ul>
                <p className="am-fine">저장 전까지 손님 메뉴판에는 반영되지 않아요.</p>
              </AmLayerSection>
            ) : null}
            {isMenuCleanupReplaceConfirming ? (
              <AmLayer level={2} size="md" title="현재 메뉴를 AI 결과로 교체할까요?" onClose={() => setIsMenuCleanupReplaceConfirming(false)} busy={Boolean(menuCleanupApplyMode)} footer={<>
                <button type="button" onClick={() => setIsMenuCleanupReplaceConfirming(false)} disabled={Boolean(menuCleanupApplyMode)} className="am-btn">취소</button>
                <button type="button" onClick={applyAiMenuCleanupReplaceResult} disabled={Boolean(menuCleanupApplyMode)} className="am-btn am-btn-danger-fill">
                  {menuCleanupApplyMode === "replace" ? <><LoadingSpinner className="h-4 w-4" />교체 중...</> : "AI 결과로 교체"}
                </button>
              </>}>
                <p className="am-dialog-text">지금 메뉴판 구성의 페이지, 카테고리, 메뉴 아이템이 AI가 정리한 결과로 바뀌어요.</p>
                <p className="am-dialog-text">저장 전까지 미리보기와 손님 메뉴판에는 반영되지 않아요. 저장하지 않고 나가면 기존 내용이 그대로 남아요.</p>
              </AmLayer>
            ) : null}
          </AmLayer>
        )}
        {isSampleResetConfirming && (
          <AmLayer title="메뉴판 구성을 템플릿 샘플로 되돌릴까요?" size="md" onClose={() => setIsSampleResetConfirming(false)} busy={isSampleResetApplying} footer={<>
            <button type="button" onClick={() => setIsSampleResetConfirming(false)} disabled={isSampleResetApplying} className="am-btn">취소</button>
            <button type="button" onClick={resetMenuManagementToStarterDraft} disabled={isSampleResetApplying} className="am-btn am-btn-danger-fill">
              {isSampleResetApplying ? <><LoadingSpinner className="h-4 w-4" />적용 중...</> : "샘플로 되돌리기"}
            </button>
          </>}>
            <p className="am-dialog-text">지금 편집 중인 페이지, 카테고리, 메뉴 아이템이 템플릿 샘플로 바뀌어요. 위젯, 표시 순서, 타임 세일 설정도 샘플 상태로 돌아가요.</p>
            <p className="am-dialog-text">저장 전까지 미리보기와 손님 메뉴판에는 반영되지 않아요.</p>
          </AmLayer>
        )}
      </section>
    </div>
    {discardDialog}
    </ChipEditorContext.Provider></AmFieldsContext.Provider>
    </MenuEditorChangesContext.Provider>
    </MenuEditorWorkspaceActionsContext.Provider>
    </MenuEditorDirtyContext.Provider>
  );
}

function MenuItemCard({
  supportsOrderCustomization,
  menuId,
  categories,
  item,
  priceOptions,
  categoryPriceOptionLabels = [],
  traits,
  capabilities,
  canManageTimeSales = false,
  canManageCategoryPriceColumns = false,
  supportsPriceDisplayMode = false,
  supportsPriceNote = false,
  supportsPriceNoteWithPriceColumns = false,
  priceDisplayMode,
  onPriceDisplayModeChange,
  aiDescriptionUsage,
  onAiDescriptionUsageChange,
  badgeStyles,
  labels,
  basicEditor = false,
  onFinalSave,
  finalSavePending = false,
  finalSaveError,
  cancelLabel,
  draftItem,
  committedDraftItem,
  hasPendingItemChanges = false,
  onDraftItemChange,
  onDraftCommit,
  onDraftCommitMessageClear,
  draftOnly = false,
  isEditing,
  isConfirmingDelete,
  onEdit,
  onCancel,
  onCancelDelete,
  onRequestDelete,
  onConfirmDelete,
  onCopy,
  allowDirectItem = false,
  selectedPageId = "",
}: {
  menuId: string;
  categories: MenuCategory[];
  item: MenuItem;
  priceOptions: MenuItemPriceOption[];
  categoryPriceOptionLabels?: string[];
  traits: MenuItemTrait[];
  capabilities: TemplateCapabilities;
  canManageTimeSales?: boolean;
  canManageCategoryPriceColumns?: boolean;
  supportsPriceDisplayMode?: boolean;
  supportsPriceNote?: boolean;
  supportsPriceNoteWithPriceColumns?: boolean;
  priceDisplayMode?: PriceDisplayMode;
  onPriceDisplayModeChange?: (mode: PriceDisplayMode) => void;
  aiDescriptionUsage: { used: number; limit: number };
  onAiDescriptionUsageChange: (usage: { used: number; limit: number }) => void;
  badgeStyles: BadgeStyles;
  labels: TemplateEditorLabels;
  basicEditor?: boolean;
  onFinalSave?: () => void;
  finalSavePending?: boolean;
  finalSaveError?: string | null;
  cancelLabel: string;
  draftItem?: ItemBasicDraft;
  committedDraftItem?: ItemBasicDraft;
  hasPendingItemChanges?: boolean;
  onDraftItemChange?: (patch: Partial<ItemBasicDraft>) => void;
  onDraftCommit?: (patch?: Partial<ItemBasicDraft>) => void;
  onDraftCommitMessageClear?: () => void;
  draftOnly?: boolean;
  isEditing: boolean;
  isConfirmingDelete: boolean;
  onEdit: (trigger: HTMLElement) => void;
  onCancel: () => void;
  onCancelDelete: () => void;
  onRequestDelete: () => void;
  onConfirmDelete: () => void;
  onCopy: (draftPatch?: Partial<ItemBasicDraft>) => void;
  allowDirectItem?: boolean;
  supportsOrderCustomization: boolean;
  selectedPageId?: string;
}) {
  const badgeLabel = capabilities.itemBadges ? getMenuItemBadgeLabel(item) : null;
  const badgeStyle = badgeLabel ? badgeStyles[getBadgeLabelStyleKey(item)] : null;
  const usesFixedBadgePreviewStyle = capabilities.itemBadgeColorControl === false;
  const price = formatMenuPrice(item);
  const portion = capabilities.itemPortionLabel ? formatPortionLabel(item) : "";
  const priceOptionText = capabilities.priceOptions ? priceOptionSummary(priceOptions, capabilities.maxPriceOptionsPerItem) : "";
  const traitText = capabilities.itemTraits ? traitSummary(traits) : "";
  const [priceMode, setPriceMode] = useState<PriceMode>(
    draftItem?.priceMode ?? (capabilities.priceOptions && priceOptions.some((option) => option.visible) ? "options" : "single")
  );
  const returnButtonRef = useRef<HTMLButtonElement>(null);
  const [mobileEditor, setMobileEditor] = useState(false);
  useEffect(() => {
    if (!basicEditor) return;
    const query = window.matchMedia(MOBILE_ITEM_EDITOR_QUERY);
    const update = () => setMobileEditor(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [basicEditor]);
  useLayoutEffect(() => {
    if (basicEditor && isEditing && window.matchMedia(MOBILE_ITEM_EDITOR_QUERY).matches) {
      returnButtonRef.current?.focus({ preventScroll: true });
    }
  }, [basicEditor, isEditing, mobileEditor]);

  const isCopiedDraftItem =
    item.id.startsWith("temp-item-copy-") ||
    item.id.startsWith("temp-item-category-copy-") ||
    item.id.startsWith("temp-item-page-copy-");

  const content = (
    <article
      className={isEditing ? basicEditor ? "am-item-editor" : "site-management-scope fixed inset-0 z-50 overflow-y-auto bg-white p-5 lg:static lg:rounded-none lg:border lg:border-zinc-100 lg:p-5" : basicEditor ? "site-editor-registered-item" : "rounded-none border border-zinc-100 p-4"}
      data-basic-item-editor={basicEditor && isEditing ? "" : undefined}
    >
      {isEditing ? (
        <>
          {!basicEditor && <div className="mb-4 min-w-0 border-b border-zinc-100 pb-4">
            <h4 className="type-content-title mt-1 line-clamp-2 break-words">{labels.itemLabel} 수정</h4>
            <button ref={returnButtonRef} type="button" onClick={onCancel} className="am-btn mt-3 lg:hidden">
              {isCopiedDraftItem ? "목록으로" : cancelLabel}
            </button>
          </div>}
          <MenuItemForm
            editBackRef={basicEditor ? returnButtonRef : undefined}
            supportsOrderCustomization={supportsOrderCustomization}
            basicEditor={basicEditor}
            onFinalSave={onFinalSave}
            finalSavePending={finalSavePending}
            finalSaveError={finalSaveError}
            menuId={menuId}
            categories={categories}
            capabilities={capabilities}
            aiDescriptionUsage={aiDescriptionUsage}
            onAiDescriptionUsageChange={onAiDescriptionUsageChange}
            badgeStyles={badgeStyles}
            labels={labels}
            item={item}
            draftItem={draftItem}
            committedDraftItem={committedDraftItem}
            hasPendingItemChanges={hasPendingItemChanges}
            categoryPriceOptionLabels={categoryPriceOptionLabels}
            onDraftItemChange={onDraftItemChange}
            onDraftCommit={onDraftCommit}
            onDraftCommitMessageClear={onDraftCommitMessageClear}
            onDraftCopy={onCopy}
            draftOnly={draftOnly}
            itemCount={0}
            selectedCategoryId={item.category_id ?? ""}
            selectedPageId={selectedPageId || item.menu_page_id || ""}
            allowDirectItem={allowDirectItem}
            priceOptions={priceOptions}
            traits={traits}
            priceMode={priceMode}
            onPriceModeChange={setPriceMode}
            canManageTimeSales={canManageTimeSales}
            canManageCategoryPriceColumns={canManageCategoryPriceColumns}
            supportsPriceDisplayMode={supportsPriceDisplayMode}
            supportsPriceNote={supportsPriceNote}
            supportsPriceNoteWithPriceColumns={supportsPriceNoteWithPriceColumns}
            priceDisplayMode={priceDisplayMode}
            onPriceDisplayModeChange={onPriceDisplayModeChange}
            onCancel={onCancel}
            cancelLabel={isCopiedDraftItem ? "목록으로" : cancelLabel}
            deleteAction={
              <DraftDeleteConfirmButton label={`${labels.itemLabel} 삭제`}
                title={isCopiedDraftItem ? "이 복사본을 삭제할까요?" : `이 ${josa(labels.itemLabel, "을")} 삭제할까요?`}
                description={
                  isCopiedDraftItem
                    ? "삭제해도 하단의 저장을 누르기 전까지 공개 메뉴판에는 반영되지 않아요."
                    : labels.itemLabel === "서비스"
                    ? "저장을 누르기 전까지는 실제 가격표에 반영되지 않아요."
                    : "저장을 누르기 전까지는 실제 메뉴판에 반영되지 않아요."
                }
                isConfirming={isConfirmingDelete}
                onRequestConfirm={onRequestDelete}
                onConfirm={onConfirmDelete}
                onCancel={onCancelDelete}
              />
            }
            cancelHelperText={
              isCopiedDraftItem
                ? "목록으로 돌아가도 복사본은 삭제되지 않아요. 복사본을 없애려면 삭제 버튼을 사용해 주세요."
                : undefined
            }
          />
        </>
      ) : (
      <div className="flex min-w-0 flex-col justify-between gap-3 md:flex-row md:items-start">
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h3 className="type-item-title min-w-0 max-w-full truncate text-zinc-950">{item.name}</h3>
            {badgeLabel && badgeStyle && (
              <span
                className={
                  usesFixedBadgePreviewStyle
                    ? "max-w-full truncate rounded-full border border-zinc-950 bg-white px-2.5 py-0.5 text-support font-medium uppercase tracking-[0.04em] text-zinc-950"
                    : "max-w-full truncate rounded-full px-3 py-1 text-support font-medium"
                }
                style={usesFixedBadgePreviewStyle ? undefined : getBadgeStyleCss(badgeStyle)}
              >
                {badgeLabel}
              </span>
            )}
            {!item.visible && <Badge>숨김</Badge>}
          </div>
          <p className="mt-1 break-words text-copy font-semibold text-zinc-600">
            {[portion, priceOptionText || price, item.recommended ? "추천" : null].filter(Boolean).join(" · ") || "표시 정보 없음"}
          </p>
          {traitText && <p className="mt-2 break-words text-support font-medium text-zinc-600">{traitText}</p>}
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-3">
          <button type="button" onClick={(event) => onEdit(event.currentTarget)} className="am-btn">
            수정
          </button>
          <SubmitButton type="button" tone="light" onClick={() => onCopy()}>
            {labels.itemLabel} 복사
          </SubmitButton>
          <DraftDeleteConfirmButton label={`${labels.itemLabel} 삭제`}
            title={`이 ${josa(labels.itemLabel, "을")} 삭제할까요?`}
            description={labels.itemLabel === "서비스" ? "저장을 누르기 전까지는 실제 가격표에 반영되지 않아요." : "저장을 누르기 전까지는 실제 메뉴판에 반영되지 않아요."}
            isConfirming={isConfirmingDelete}
            onRequestConfirm={onRequestDelete}
            onConfirm={onConfirmDelete}
            onCancel={onCancelDelete}
          />
        </div>
      </div>
      )}
    </article>
  );
  return basicEditor && isEditing && mobileEditor ? createPortal(content, document.querySelector(".am.am-editor") ?? document.body) : content;
}

function MenuItemTraitSlots({
  formId,
  traits,
  draftTraits,
  onTraitLabelChange,
}: {
  formId: string;
  traits: MenuItemTrait[];
  draftTraits?: ItemTraitDraft[];
  onTraitLabelChange?: (index: number, value: string) => void;
}) {
  const orderedTraits = draftTraits?.length ? [...draftTraits].sort((a, b) => a.sortOrder - b.sortOrder) : toItemTraitDrafts(traits);
  const slots = Array.from({ length: MENU_LIMITS.maxTraitsPerItem }, (_, index) => orderedTraits[index] ?? null);
  const [slotLabelValues, setSlotLabelValues] = useState(() => slots.map((trait) => trait?.label ?? ""));

  function handleSlotLabelChange(index: number, value: string) {
    setSlotLabelValues((currentValues) => {
      const nextValues = [...currentValues];
      nextValues[index] = value;
      return nextValues;
    });
    onTraitLabelChange?.(index, value);
  }

  return (
    <div className="mt-4 grid gap-3">
      <p className="break-keep text-support font-semibold leading-relaxed text-zinc-600">
        지표명을 비워두면 저장하지 않아요. 강도는 1/5부터 5/5까지 선택할 수 있어요.
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        {slots.map((trait, index) => {
          const slotNumber = index + 1;
          const slotLabel = slotLabelValues[index] ?? "";
          const hasSlotLabel = Boolean(slotLabel.trim());

          return (
            <div key={slotNumber} className="rounded-none border border-zinc-100 bg-zinc-50 p-4">
              <input type="hidden" name={`trait_slot_${index}_id`} value={trait?.id ?? ""} form={formId} />
              <input type="hidden" name={`trait_slot_${index}_sort_order`} value={index} form={formId} />
              <div className="flex items-center justify-between gap-3">
                <h5 className="type-label text-zinc-950">지표 {slotNumber}</h5>
                <SwitchField
                  name={`trait_slot_${index}_visible`}
                  form={formId}
                  label="표시"
                  defaultChecked={Boolean((trait?.visible ?? false) && hasSlotLabel)}
                  canTurnOn={hasSlotLabel}
                  blockedMessage="지표명을 먼저 입력해 주세요."
                  onText="표시 중"
                  offText="숨김"
                />
              </div>
              <div className="mt-4 grid gap-3">
                <div>
                  <FieldLabel>지표명</FieldLabel>
                  <TextInput
                    name={`trait_slot_${index}_label`}
                    form={formId}
                    defaultValue={trait?.label ?? ""}
                    placeholder={index === 0 ? "산미" : "고소함"}
                    maxLength={MENU_FIELD_LIMITS.menuItemTraits.label}
                    helperText="예: 산미, 바디감, 단맛, 고소함, 진함, 부드러움"
                    onChange={(event) => handleSlotLabelChange(index, event.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel>강도 1~5</FieldLabel>
                  <Select name={`trait_slot_${index}_value`} form={formId} defaultValue={String(trait?.value ?? MENU_FIELD_LIMITS.menuItemTraits.minValue)}>
                    {[1, 2, 3, 4, 5].map((value) => (
                      <option key={value} value={value}>
                        {value}/5
                      </option>
                    ))}
                  </Select>
                  <p className="mt-2 break-keep type-footnote text-zinc-600">값이 높을수록 특징이 강하게 표시돼요.</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {traits.length > MENU_LIMITS.maxTraitsPerItem && (
        <p className="break-keep text-support font-medium leading-relaxed text-amber-700">
          기존 지표가 {MENU_LIMITS.maxTraitsPerItem}개를 초과해도 삭제하지 않아요. 편집 화면과 공개 메뉴판에는 정렬순서 기준 앞 {MENU_LIMITS.maxTraitsPerItem}개만 사용돼요.
        </p>
      )}
    </div>
  );
}
