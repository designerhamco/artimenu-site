/**
 * 보안 3단계 (2026-12-10): 인증 앱 2단계 인증을 켠 사람이 로그인 후 코드를 넣기 전(aal1)에
 * 막는 경로. 화면은 /login/verify로 보내고, API는 401로 거절한다. 손님 메뉴판·주문·대기판과
 * 웹훅·크론은 막지 않는다(세션이 없거나 사장님 계정 화면이 아니다).
 */
export const MFA_VERIFY_PATH = "/login/verify";

const GATED_PAGE_PREFIXES = ["/mypage", "/admin", "/apply", "/staff"] as const;
const GATED_API_PREFIXES = [
  "/api/account",
  "/api/admin",
  "/api/ai-credits",
  "/api/alimtalk",
  "/api/business",
  "/api/business-subscriptions",
  "/api/menu-design",
  "/api/menu-images",
  "/api/menu-sites",
  "/api/menu-thumbnails",
  "/api/menu-videos",
  "/api/menu-widget-images",
  "/api/notifications",
  "/api/payment",
  "/api/template-favorites",
] as const;

function matches(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function mfaGateFor(pathname: string): "page" | "api" | null {
  if (GATED_API_PREFIXES.some(prefix => matches(pathname, prefix))) return "api";
  if (GATED_PAGE_PREFIXES.some(prefix => matches(pathname, prefix))) return "page";
  return null;
}

export function needsMfaVerification(level: { currentLevel: string | null; nextLevel: string | null } | null | undefined) {
  return level?.currentLevel === "aal1" && level.nextLevel === "aal2";
}
