import { MENU_PREVIEW_DEVICES, type MenuPreviewDevice } from "./menu-preview-devices";

/** Presentation limits belong to the shared shell, never the menu renderer. */
export const MENU_PREVIEW_PRESENTATION = {
  compactBreakpoint: 768,
  desktop: { widthRatio: 1, heightRatio: 1, maxScale: Infinity },
  tablet: { widthRatio: 1, heightRatio: 1, maxScale: 1.25 },
  mobile: { widthRatio: 1, heightRatio: 1, maxScale: 1.25 },
  compact: { widthRatio: 1, heightRatio: 1, maxScale: 1 },
  compactTablet: { widthRatio: 1, heightRatio: 1, maxScale: 1.25 },
} as const;

export function getMenuPreviewPresentation(viewportWidth?: number, device?: MenuPreviewDevice) {
  if (viewportWidth !== undefined && viewportWidth < MENU_PREVIEW_PRESENTATION.compactBreakpoint) {
    if (device === "tablet") return MENU_PREVIEW_PRESENTATION.compactTablet;
    return device === "mobile" ? MENU_PREVIEW_PRESENTATION.mobile : MENU_PREVIEW_PRESENTATION.compact;
  }
  if (device === "tablet") return MENU_PREVIEW_PRESENTATION.tablet;
  return device === "mobile" ? MENU_PREVIEW_PRESENTATION.mobile : MENU_PREVIEW_PRESENTATION.desktop;
}

/** A phone held sideways is too short for a scaled PC screen, so it keeps the menu at its own size. */
function isSidewaysPhone(width: number, height: number) {
  return width >= MENU_PREVIEW_PRESENTATION.compactBreakpoint && width < 960 && height <= 480;
}

/** The monitor a PC preview stands in (2027-01-03): its bezel, and the stand below it. Measured on the unscaled screen. */
export const PC_PREVIEW_MONITOR = { bezel: 12, wallBezel: 16, stand: 56 } as const;

/** Fit the whole device screen into the canvas; renderer rules stay independent. A wall-mounted Display has no stand. */
export function fitMenuPreviewFrame(available: { width: number; height: number; viewportWidth?: number; viewportHeight?: number; device?: MenuPreviewDevice; wallMounted?: boolean }, frame: { width: number; height: number }) {
  const viewportWidth = available.viewportWidth ?? available.width;
  let border = 10, stand = 0;
  // PC shows the whole screen (1440 by 900, a Display 1920 by 1080) scaled, so a low window or the toolbar never crops the design (2027-01-02).
  if (available.device === "pc") {
    if (isSidewaysPhone(viewportWidth, available.viewportHeight ?? available.height)) {
      return { width: available.width, height: available.height, scale: available.width && available.height ? 1 : 0, displayWidth: available.width, displayHeight: available.height, stand };
    }
    // Phones need every pixel: no monitor around the screen.
    const phone = viewportWidth < MENU_PREVIEW_PRESENTATION.compactBreakpoint;
    border = phone ? 0 : available.wallMounted ? PC_PREVIEW_MONITOR.wallBezel : PC_PREVIEW_MONITOR.bezel;
    stand = phone || available.wallMounted ? 0 : PC_PREVIEW_MONITOR.stand;
  }
  const width = frame.width + border * 2;
  const height = frame.height + border * 2;
  const policy = getMenuPreviewPresentation(available.viewportWidth, available.device);
  // A tablet or phone is never drawn at a larger scale than the PC in the same window, so the devices keep their real size order.
  const pcScale = available.device === "pc" || viewportWidth < MENU_PREVIEW_PRESENTATION.compactBreakpoint ? Infinity : Math.min(
    available.width / (MENU_PREVIEW_DEVICES.pc.width + PC_PREVIEW_MONITOR.bezel * 2),
    available.height / (MENU_PREVIEW_DEVICES.pc.height + PC_PREVIEW_MONITOR.bezel * 2 + PC_PREVIEW_MONITOR.stand),
  );
  const scale = Math.max(0, Math.min(available.width * policy.widthRatio / width, available.height * policy.heightRatio / (height + stand), policy.maxScale, pcScale));
  return { width, height, scale, displayWidth: width * scale, displayHeight: (height + stand) * scale, stand };
}

/** Move a centred device into its own free margin, away from the open 보기 옵션 panel on the left. Its size never changes. */
export function getPreviewOffset(canvasWidth: number, displayWidth: number, panelRight: number) {
  const margin = Math.max(0, (canvasWidth - displayWidth) / 2);
  return Math.min(margin, Math.max(0, panelRight - margin));
}
