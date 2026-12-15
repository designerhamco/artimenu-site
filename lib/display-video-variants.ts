/*
 * Display promotion videos in two sizes (2026-12-14, user: "두 벌로 만들어줘").
 *
 * An FHD screen (LG StanbyME) showed a blank page for the 4K starter video while PCs played it, so the saved address
 * now points at a 1080p file every device can decode, and screens that really have 4K pixels get the larger file.
 * The saved `videoUrl` never changes: the larger file is found from this list, so purchased menus need no migration.
 * Videos an owner uploads have one size and play as uploaded.
 */

/** Saved address (1080p) → the same video in 4K. */
export const DISPLAY_VIDEO_LARGE_VARIANTS: Readonly<Record<string, string>> = Object.freeze({
  "/menu-templates/display_menu_a/summer-blue-dessert-promo.mp4": "/menu-templates/display_menu_a/summer-blue-dessert-promo-4k.mp4",
});

/** Physical pixels across the screen from which the 4K file is worth its weight (QHD and up). */
export const DISPLAY_VIDEO_LARGE_MIN_SCREEN_WIDTH = 2560;

/**
 * The file to play on this screen. `screenWidth` is the screen's physical width (CSS width × device pixel ratio);
 * unknown or smaller screens keep the saved 1080p address. TV browsers that report 1920 on a 4K panel also get 1080p,
 * which the TV upscales: playing always wins over sharpness.
 */
export function getDisplayVideoSource(videoUrl: string, screenWidth: number | null | undefined) {
  const large = DISPLAY_VIDEO_LARGE_VARIANTS[videoUrl.split("?")[0] ?? videoUrl];
  if (!large || !screenWidth || !Number.isFinite(screenWidth) || screenWidth < DISPLAY_VIDEO_LARGE_MIN_SCREEN_WIDTH) return videoUrl;
  return large;
}
