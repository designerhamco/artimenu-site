/** 휴대폰에서 본인인증 화면에 다녀오는 동안 적던 내용을 이 탭에만 잠깐 둔다. */
const STORAGE_KEY = "artimenu:apply-draft:v1";
const MAX_AGE_MS = 30 * 60 * 1000;
const RETURN_PARAMS = ["identityVerificationId", "identityVerificationTxId", "transactionType", "code", "message", "pgCode", "pgMessage"];

type Draft<T> = { userId: string; path: string; savedAt: number; value: T };

/** 본인인증이 주소 뒤에 붙인 값을 나눈다. 인증 번호가 없으면 평소 방문이다. */
export function splitIdentityReturn(href: string) {
  const url = new URL(href);
  const identityVerificationId = url.searchParams.get("identityVerificationId");
  const failed = Boolean(url.searchParams.get("code"));
  if (identityVerificationId) RETURN_PARAMS.forEach(name => url.searchParams.delete(name));
  url.search = url.searchParams.toString();
  return { url: url.toString(), path: url.pathname + url.search, returned: identityVerificationId ? { identityVerificationId, failed } : null };
}

export function saveApplyDraft<T>(userId: string, path: string, value: T) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ userId, path, savedAt: Date.now(), value } satisfies Draft<T>));
  } catch {
    // 저장하지 못해도 인증은 할 수 있다. 돌아온 뒤 다시 적으면 된다.
  }
}

export function parseApplyDraft<T>(raw: string | null, userId: string, path: string, now = Date.now()): T | null {
  try {
    const draft = JSON.parse(raw ?? "null") as Draft<T> | null;
    if (!draft || draft.userId !== userId || draft.path !== path || !(now - draft.savedAt < MAX_AGE_MS)) return null;
    return draft.value ?? null;
  } catch {
    return null;
  }
}

/** 한 번 꺼내면 지운다. */
export function takeApplyDraft<T>(userId: string, path: string) {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    window.sessionStorage.removeItem(STORAGE_KEY);
    return parseApplyDraft<T>(raw, userId, path);
  } catch {
    return null;
  }
}
