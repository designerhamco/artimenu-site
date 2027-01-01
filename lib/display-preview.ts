/** Catalog-only navigation protocol. Public displays never receive preview commands. */
export const DISPLAY_PREVIEW_STATE = "artimenu:display-preview-state";
export const DISPLAY_PREVIEW_SELECT = "artimenu:display-preview-select";
export const DISPLAY_PREVIEW_REQUEST = "artimenu:display-preview-request";

export type DisplayPreviewPage = { id: string; title: string; split: boolean };

export function getDisplayPreviewPageNumber(value: unknown, count: number) {
  const number = Number(Array.isArray(value) ? value[0] : value);
  return count > 0 && Number.isSafeInteger(number) && number >= 1 && number <= count ? number : count > 0 ? 1 : 0;
}

/** The TV canvas a phone scales down when it is held upright (same size as the preview frame's PC screen). */
export const DISPLAY_PHONE_CANVAS = { width: 1440, height: 900 } as const;

/** Upright phones show the whole landscape canvas at the phone's width; sideways the menu uses the phone's own screen. */
export function getDisplayPhoneView(phone: boolean, width: number, height: number) {
  const portrait = phone && height > width;
  return portrait
    ? { phone, portrait, ...DISPLAY_PHONE_CANVAS, scale: width / DISPLAY_PHONE_CANVAS.width }
    : { phone, portrait, width, height, scale: 1 };
}
