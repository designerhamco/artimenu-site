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

/** Where 주문·주방 관리 is introduced. The home page keeps its own shorter section below. */
export const OPERATIONS_HREF = "/operations";
/** That section of the home page. */
export const HOME_OPERATIONS_ID = "home-operations";
export const HOME_OPERATIONS_HREF = `/#${HOME_OPERATIONS_ID}` as const;

export function isServiceHomeHref(href: unknown): href is `/#${string}` {
  return typeof href === "string" && href.startsWith("/#") && href === HOME_OPERATIONS_HREF;
}
