/**
 * 계정 이름 (2026-12-13). 왼쪽 위 계정 카드·머리글·편집기 사람 목록에 보이는 이름이다.
 * 담당자 정보의 담당자명(회사 연락 담당자)과는 따로 둔다.
 *
 * 저장: app_metadata.account_name (서버만 쓴다. 카카오 로그인 때 덮어써지는 user_metadata를 피한다).
 * app_metadata.account_name_source: "user"(본인이 바꿈) · "business"(사업자 인증 때 상호로 채움) · "invite"(초대로 가입한 직원, 사장님이 붙인 별명).
 * 직원의 가게 화면 이름은 계정 이름이 아니라 사장님이 붙인 별명(menu_site_members.display_name)이 우선이다.
 */

export const ACCOUNT_NAME_MAX_LENGTH = 20;

export type AccountNameSource = "user" | "business" | "invite";

function readString(source: unknown, key: string) {
  if (!source || typeof source !== "object") return null;
  const value = (source as Record<string, unknown>)[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/** 가입 때 적은 이름(이메일 가입) 또는 카카오 닉네임. */
export function getSignUpName(userMetadata: unknown) {
  for (const key of ["display_name", "full_name", "name", "nickname"]) {
    const value = readString(userMetadata, key);
    if (value) return value;
  }
  return null;
}

export function getStoredAccountName(appMetadata: unknown) {
  return readString(appMetadata, "account_name");
}

export function getAccountNameSource(appMetadata: unknown): AccountNameSource | null {
  const value = readString(appMetadata, "account_name_source");
  return value === "user" || value === "business" || value === "invite" ? value : null;
}

/** 보이는 계정 이름: 저장한 계정 이름 → 상호 → 가입 때 이름(카카오 닉네임). 없으면 null. */
export function resolveAccountName(input: { appMetadata: unknown; userMetadata: unknown; businessName?: string | null }) {
  return getStoredAccountName(input.appMetadata)
    ?? (input.businessName?.trim() || null)
    ?? getSignUpName(input.userMetadata);
}

/** 앞뒤 공백을 빼고 가운데 여러 칸은 한 칸으로. */
export function normalizeAccountName(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

export function validateAccountName(value: string): string | null {
  if (!value) return "계정 이름을 입력해 주세요.";
  if ([...value].length > ACCOUNT_NAME_MAX_LENGTH) return `계정 이름은 ${ACCOUNT_NAME_MAX_LENGTH}자까지 쓸 수 있어요.`;
  if (/[\u0000-\u001f\u007f]/.test(value)) return "쓸 수 없는 문자가 들어 있어요.";
  return null;
}

/** 사업자 인증 때 상호로 채워도 되는지: 본인이 직접 바꾼 이름은 건드리지 않는다. */
export function shouldFillAccountNameFromBusiness(appMetadata: unknown) {
  return getAccountNameSource(appMetadata) !== "user";
}

/**
 * 초대 수락 때 사장님 별명으로 채워도 되는지: 아직 계정 이름이 없고,
 * 초대를 보낸 뒤에 만든 계정(= 이 초대로 처음 가입한 사람)일 때만.
 */
export function shouldFillAccountNameFromInvite(input: { appMetadata: unknown; userCreatedAt: string | null | undefined; invitationCreatedAt: string | null | undefined; nickname: string | null | undefined }) {
  if (!input.nickname?.trim()) return false;
  if (getStoredAccountName(input.appMetadata)) return false;
  const userCreated = Date.parse(input.userCreatedAt ?? "");
  const invited = Date.parse(input.invitationCreatedAt ?? "");
  if (Number.isNaN(userCreated) || Number.isNaN(invited)) return false;
  return userCreated >= invited;
}
