/**
 * 약관·개인정보 처리방침 동의 버전 (6단계, 2026-12-10).
 * 문서(lib/legal-documents.ts, app/privacy/page.tsx)를 고쳐 다시 동의를 받아야 하면 여기 버전을 올린다.
 * 올리면 현재 버전에 동의한 기록이 없는 회원은 계정 화면에 들어가기 전에 /consent에서 한 번 동의한다.
 */
export const CONSENT_POLICY_VERSION = {
  terms: "2026-12-10",
  privacy: "2026-12-10",
} as const;

export const CONSENT_PATH = "/consent";

export const CONSENT_RECORD_TYPES = ["terms", "privacy", "marketing"] as const;
export type ConsentRecordType = (typeof CONSENT_RECORD_TYPES)[number];
export type ConsentRecordContext = "sign_up" | "reconsent" | "marketing_settings";

/** 동의를 받기 전에는 들어갈 수 없는 화면. 손님 메뉴판·대기판·공개 페이지는 막지 않는다. */
const CONSENT_GATED_PAGE_PREFIXES = ["/mypage", "/apply", "/staff"] as const;

export function isConsentGatedPage(pathname: string) {
  return CONSENT_GATED_PAGE_PREFIXES.some(prefix => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/** app_metadata.consents에 현재 버전이 적혀 있으면 동의를 마친 것이다 (세션 토큰에 실려 있어 네트워크 없이 읽는다). */
export function hasCurrentConsent(appMetadata: unknown) {
  if (!appMetadata || typeof appMetadata !== "object") return false;
  const consents = (appMetadata as { consents?: unknown }).consents;
  if (!consents || typeof consents !== "object") return false;
  const { terms, privacy } = consents as { terms?: unknown; privacy?: unknown };
  return terms === CONSENT_POLICY_VERSION.terms && privacy === CONSENT_POLICY_VERSION.privacy;
}

/** 이메일 가입 때 현재 버전 약관과 처리방침에 동의했는지 (가입 메타데이터). */
export function signUpAgreedToCurrentVersion(userMetadata: unknown) {
  if (!userMetadata || typeof userMetadata !== "object") return false;
  const meta = userMetadata as Record<string, unknown>;
  return meta.terms_accepted === true
    && meta.privacy_accepted === true
    && meta.terms_version === CONSENT_POLICY_VERSION.terms
    && meta.privacy_version === CONSENT_POLICY_VERSION.privacy;
}

/** 예전에 어느 버전에든 동의한 적이 있는지. 있으면 '약관이 바뀌었어요', 없으면 '처음 동의' 문구를 보여 준다. */
export function hasAnyPreviousConsent(appMetadata: unknown, userMetadata: unknown) {
  const consents = appMetadata && typeof appMetadata === "object" ? (appMetadata as { consents?: unknown }).consents : null;
  if (consents && typeof consents === "object") return true;
  return !!userMetadata && typeof userMetadata === "object" && (userMetadata as Record<string, unknown>).terms_accepted === true;
}
