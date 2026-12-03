/**
 * Saved Dining design editor (2026-12-03): the editor toolbar turns the framed menu's pages. Only a framed preview
 * (`mode="preview"`, `embedded=1`, not detached) answers; public menus never receive these messages.
 */
export const DINING_PREVIEW_STATE = "artimenu:dining-preview-state";
export const DINING_PREVIEW_SELECT = "artimenu:dining-preview-select";
export const DINING_PREVIEW_REQUEST = "artimenu:dining-preview-request";

export type DiningPreviewState = {
  /** 0-based position among the navigation units (cover first when enabled). */
  index: number;
  labels: string[];
  /** 1-based position among the visible pages, absent on the cover. */
  page?: number;
};
