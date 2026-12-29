import { HOME_OPERATIONS_HREF, HOME_OPERATIONS_ID, SERVICE_HOME_HREFS } from "./service-home-navigation";
import { SITE_SUPPORT_LINKS } from "./site-support-navigation";
import type { SiteChipTone } from "./site-chip";

export type SiteNavLink = { label: string; href: string };
/** An item with links opens a short list instead of navigating. */
export type SiteNavItem = { label: string; path: string; links?: readonly SiteNavLink[]; sectionId?: string; activePaths?: readonly string[]; disabled?: boolean; chip?: { label: string; tone: SiteChipTone } };

export const SITE_SERVICE_LINKS: readonly SiteNavLink[] = [
  { label: "베이직", href: SERVICE_HOME_HREFS.basic },
  { label: "다이닝", href: SERVICE_HOME_HREFS.dining },
  { label: "디스플레이", href: SERVICE_HOME_HREFS.display },
];

export const SITE_NAV_ITEMS: readonly SiteNavItem[] = [
  { label: "서비스", path: "/#home-services", activePaths: Object.values(SERVICE_HOME_HREFS), links: SITE_SERVICE_LINKS },
  { label: "주문·주방 관리", path: HOME_OPERATIONS_HREF, sectionId: HOME_OPERATIONS_ID },
  { label: "디자인 템플릿", path: "/templates", activePaths: ["/templates"], chip: { label: "만들기", tone: "create" } },
  { label: "요금", path: "/pricing" },
  { label: "고객센터", path: "/faq", activePaths: ["/faq", "/guides", "/support/chat"], links: SITE_SUPPORT_LINKS },
];

export function isSiteNavItemActive(item: SiteNavItem, pathname: string, activeSection: string | null = null) {
  if (item.sectionId) return pathname === "/" && item.sectionId === activeSection;
  return (item.activePaths ?? [item.path]).some(path => pathname === path || pathname.startsWith(`${path}/`));
}

export type NavigationAccount = {
  name: string | null;
  email: string;
  role: "사장" | "직원" | null;
  avatarUrl?: string | null;
  menuCount?: number | null;
  aiCredits?: number | null;
  staffCount?: number | null;
};

/** Display label only; access enforcement stays in the existing server services. */
export function getNavigationRole(sites: readonly { isOwner: boolean; memberRole?: string | null }[]): NavigationAccount["role"] {
  return sites.some(site => site.isOwner) ? "사장" : sites.some(site => !site.isOwner && site.memberRole) ? "직원" : null;
}
