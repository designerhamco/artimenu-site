/** The Dining introduction alone continues its dark canvas behind the header. */
export function getSiteHeaderSurface(pathname: string): "dark" | "default" {
  return pathname.replace(/\/$/, "") === "/services/dining" ? "dark" : "default";
}

/** Pages whose dark first screen (`data-hero-motion`) starts behind the transparent header. */
export function hasHeroBehindHeader(pathname: string): boolean {
  return pathname === "/" || pathname.replace(/\/$/, "") === "/operations";
}

/** Long introduction pages with the 맨 위로 button above the page corner (2026-12-30). */
const SCROLL_TOP_PAGES = new Set(["/", "/basic", "/dining", "/display", "/operations"]);
export function hasScrollTopButton(pathname: string): boolean {
  return SCROLL_TOP_PAGES.has(pathname.replace(/(.)\/$/, "$1"));
}

/** Change to the solid header when the story's bottom reaches the header's lower edge. */
export function isHomeHeroHeaderOverlay(pathname: string, heroBottom: number | null, headerHeight: number): boolean {
  return hasHeroBehindHeader(pathname) && heroBottom !== null && Number.isFinite(heroBottom) && heroBottom > Math.max(0, headerHeight);
}

/** The dark 주문·주방 관리 section extends behind the fixed header only after reaching the top. */
export function isHomeServiceHeaderOverlay(pathname: string, top: number | null, bottom: number | null, headerHeight: number): boolean {
  // scrollIntoView may round to a whole pixel while layout edges remain fractional.
  const reachesViewportTop = top !== null && Number.isFinite(top) && top < 1;
  return pathname === "/" && reachesViewportTop && bottom !== null && Number.isFinite(bottom) && bottom > Math.max(0, headerHeight);
}
