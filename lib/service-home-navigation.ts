/** Canonical destinations for the three service cards on the home page. */
export const SERVICE_HOME_SECTIONS = {
  basic: "service-basic",
  dining: "service-dining",
  display: "service-display",
} as const;
export type HomeService = keyof typeof SERVICE_HOME_SECTIONS;
/** Where each service is introduced. The home cards keep their own ids above. */
export const SERVICE_HOME_HREFS = {
  basic: "/basic",
  dining: "/dining",
  display: "/display",
} as const;

/** "주문·주방 관리" on the home page, until it has a page of its own. */
export const HOME_OPERATIONS_ID = "home-operations";
export const HOME_OPERATIONS_HREF = `/#${HOME_OPERATIONS_ID}` as const;

export function isServiceHomeHref(href: unknown): href is `/#${string}` {
  return typeof href === "string" && href.startsWith("/#") && href === HOME_OPERATIONS_HREF;
}

/** Flow anchors, rather than sticky panel bounds, determine the visible section. */
export function activeHomeService(anchors: readonly { id: string; top: number }[], stackBottom: number, headerHeight: number): string | null {
  if (!Number.isFinite(stackBottom) || stackBottom <= headerHeight) return null;
  return anchors.filter(anchor => Number.isFinite(anchor.top) && anchor.top <= headerHeight).at(-1)?.id ?? null;
}
