export const MENU_PREVIEW_DEVICES = {
  pc: {
    label: "PC",
    width: 1440,
    height: 900,
  },
  tablet: {
    label: "태블릿",
    width: 820,
    height: 1180,
  },
  mobile: {
    label: "모바일",
    width: 390,
    height: 844,
  },
} as const;

/** A Display plays on a 16:9 TV, so its preview uses the TV's own size instead of the PC screen (2027-01-03). */
export const DISPLAY_PREVIEW_SCREEN = { width: 1920, height: 1080 } as const;

export type MenuPreviewDevice = keyof typeof MENU_PREVIEW_DEVICES;

export const DEFAULT_MENU_PREVIEW_DEVICE: MenuPreviewDevice = "tablet";
export const MENU_PREVIEW_DEVICE_ORDER = ["tablet", "pc", "mobile"] as const satisfies readonly MenuPreviewDevice[];

export function shouldUseMenuPreviewDeviceFrame(templateKey: string | null | undefined) {
  return !isDisplayMenuTemplate(templateKey);
}

export const MENU_PREVIEW_ORIENTATIONS = {
  landscape: "가로",
  portrait: "세로",
} as const;

export type MenuPreviewOrientation = keyof typeof MENU_PREVIEW_ORIENTATIONS;

export const MENU_PREVIEW_PAYMENT_MODES = {
  off: "PG 미사용",
  on: "PG 사용",
} as const;

export type MenuPreviewPaymentMode = keyof typeof MENU_PREVIEW_PAYMENT_MODES;

const SAVED_MENU_PREVIEW_QUERY_KEYS = ["lang", "page", "debugCafeA", "patternBandsPreview"] as const;

// Accept legacy query shapes at callers, but never propagate catalog edits.
export const MENU_PREVIEW_QUERY_KEYS = [
  "lang", "page", "debugCafeA", "callPreview", "orderPreview", "layoutMode",
  "designPreview", "patternBandsPreview", "previewOptions", "albumImageRatio", "logoPreview", "popupPreview",
  "coverImagesPreview", "widgetsPreview", "coverPreview", "featuredPreview", "imagesPreview",
  "pageDescriptionsPreview", "categoryDescriptionsPreview", "secondaryNamesPreview", "descriptionsPreview", "badgesPreview",
  "priceOptionsPreview", "priceNotesPreview", "timeSalesPreview", "soldOutPreview",
] as const;

export type MenuPreviewQuery = Partial<Record<typeof MENU_PREVIEW_QUERY_KEYS[number], string>>;

export type TemplatePreviewQuery = Record<string, string | string[] | undefined>;

export function normalizeMenuPreviewDevice(
  value: string | undefined,
  fallback: MenuPreviewDevice = DEFAULT_MENU_PREVIEW_DEVICE,
): MenuPreviewDevice {
  return value === "pc" || value === "tablet" || value === "mobile" ? value : fallback;
}

/** Only iframe/device previews force a device; standalone views infer their viewport. */
export function getActualMenuPreviewDevice(value: string | undefined): MenuPreviewDevice | undefined {
  return value === "pc" || value === "tablet" || value === "mobile" ? value : undefined;
}

export function normalizeMenuPreviewOrientation(value: string | undefined): MenuPreviewOrientation {
  return value === "portrait" ? "portrait" : "landscape";
}

export function normalizeMenuPreviewPaymentMode(value: string | undefined): MenuPreviewPaymentMode {
  return value === "on" ? "on" : "off";
}

export function getMenuPreviewFrame(device: MenuPreviewDevice, orientation: MenuPreviewOrientation, templateKey?: string | null) {
  if (device === "pc" && isDisplayMenuTemplate(templateKey)) return { ...MENU_PREVIEW_DEVICES.pc, ...DISPLAY_PREVIEW_SCREEN };
  const frame = MENU_PREVIEW_DEVICES[device];

  if (device !== "tablet" || orientation === "portrait") return frame;

  return {
    ...frame,
    width: frame.height,
    height: frame.width,
  };
}

export function buildMenuPreviewUrl(
  menuId: string,
  query: MenuPreviewQuery,
  options: {
    device?: MenuPreviewDevice;
    orientation?: MenuPreviewOrientation;
    paymentMode?: MenuPreviewPaymentMode;
    embedded?: boolean;
    detached?: boolean;
    actual?: boolean;
    callPreview?: boolean;
    orderPreview?: boolean;
    layoutMode?: string;
    designEditor?: boolean;
    designReset?: boolean;
    designPreview?: string;
    designReturnDraft?: string;
  } = {},
) {
  const searchParams = new URLSearchParams();

  for (const key of SAVED_MENU_PREVIEW_QUERY_KEYS) {
    const value = query[key];
    if (value && (key !== "patternBandsPreview" || value === "off")) searchParams.set(key, value);
  }
  if (options.device) searchParams.set("device", options.device);
  if (options.device === "tablet" && options.orientation) {
    searchParams.set("orientation", options.orientation);
  }
  if (options.designEditor) {
    searchParams.set("editDesign", "1");
    if (options.designReset) searchParams.set("designReset", "1");
    if (options.designPreview) searchParams.set("designPreview", options.designPreview);
    if (options.designReturnDraft && !options.actual) searchParams.set("designReturnDraft", options.designReturnDraft);
  }
  if (options.actual) searchParams.set("view", "actual");

  if (options.embedded) searchParams.set("embedded", "1");
  if (options.detached) searchParams.set("detached", "1");

  const queryString = searchParams.toString();
  const pathname = `/mypage/menus/${encodeURIComponent(menuId)}/preview`;
  return queryString ? `${pathname}?${queryString}` : pathname;
}

const TEMPLATE_PREVIEW_QUERY_KEYS = [
  "design",
  "designPreview",
  "previewOptions",
  "albumImageRatio",
  "appearanceQa",
  "logoPreview",
  "popupPreview",
  "coverImagesPreview",
  "widgetsPreview",
  "coverPreview",
  "featuredPreview",
  "imagesPreview",
  "pageDescriptionsPreview", "categoryDescriptionsPreview",
  "secondaryNamesPreview",
  "descriptionsPreview",
  "badgesPreview",
  "priceOptionsPreview",
  "priceNotesPreview",
  "timeSalesPreview",
  "soldOutPreview",
  "fontSizeScale",
  "layoutMode",
  "page",
  "qaCase",
  "qaSplitImagePosition",
  "displayImagePosition",
  "footerStress",
  "contentQa",
  "featured",
  "featureQa",
  "copyQa",
  "brewCoverPageQa",
  "brewCoverImageQa",
  "lang",
  "localeQa",
  "pagePresentation",
  "renderMode",
  "orderCallQa",
  "callPreview",
  "orderPreview",
  "pageTest",
  "prepayPreview",
] as const;

export function buildTemplatePreviewUrl(
  templateKey: string,
  query: TemplatePreviewQuery,
  options: {
    device?: MenuPreviewDevice;
    orientation?: MenuPreviewOrientation;
    embedded?: boolean;
    detached?: boolean;
    actual?: boolean;
    callPreview?: boolean;
    orderPreview?: boolean;
    layoutMode?: string;
  } = {},
) {
  const searchParams = new URLSearchParams();

  for (const key of TEMPLATE_PREVIEW_QUERY_KEYS) {
    if (key === "previewOptions" && options.actual) continue;
    const rawValue = query[key];
    const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;
    if (value) searchParams.set(key, value);
  }

  if (options.layoutMode) searchParams.set("layoutMode", options.layoutMode);
  if (options.device) searchParams.set("device", options.device);
  if (options.orderPreview !== undefined) {
    if (options.orderPreview) searchParams.set("orderPreview", "on");
    else searchParams.delete("orderPreview");
  }
  if (options.callPreview !== undefined) {
    if (options.callPreview) searchParams.set("callPreview", "on");
    else searchParams.delete("callPreview");
  }
  if (options.device === "tablet" && options.orientation) {
    searchParams.set("orientation", options.orientation);
  }
  if (options.actual) searchParams.set("view", "actual");
  if (options.embedded) searchParams.set("embedded", "1");
  if (options.detached) searchParams.set("detached", "1");

  const queryString = searchParams.toString();
  const pathname = `/templates/${encodeURIComponent(getTemplatePreviewRouteKey(templateKey))}/preview`;
  return queryString ? `${pathname}?${queryString}` : pathname;
}
import { isDisplayMenuTemplate } from "./display-template-keys";
import { getTemplatePreviewRouteKey } from "@/lib/templates";
