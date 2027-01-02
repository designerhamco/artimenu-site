/** 휴대폰에서 본인인증·카드 등록·결제 화면에 다녀오는 동안 적던 내용을 이 탭에만 잠깐 둔다. */
const STORAGE_KEY = "artimenu:apply-draft:v1";
const MAX_AGE_MS = 30 * 60 * 1000;
const RETURN_PARAMS = ["identityVerificationId", "identityVerificationTxId", "billingKey", "billingIssueToken", "paymentId", "paymentToken", "txId", "transactionType", "code", "message", "pgCode", "pgMessage"];

type Draft<T> = { userId: string; path: string; savedAt: number; value: T };

export type PortOneReturn = { kind: "identity" | "billing" | "payment"; id: string; failed: boolean };

/**
 * 포트원이 주소 뒤에 붙인 값을 나눈다. 번호가 없으면 평소 방문이다.
 * 카드 등록은 실패해도 billingKey가 함께 오므로 failed를 먼저 봐야 한다.
 */
export function splitPortOneReturn(href: string) {
  const url = new URL(href);
  const identity = url.searchParams.get("identityVerificationId");
  const billing = url.searchParams.get("billingKey");
  const payment = url.searchParams.get("paymentId");
  const id = identity || billing || payment;
  const returned: PortOneReturn | null = id
    ? { kind: identity ? "identity" : billing ? "billing" : "payment", id, failed: Boolean(url.searchParams.get("code")) }
    : null;
  if (returned) RETURN_PARAMS.forEach(name => url.searchParams.delete(name));
  // 포트원은 돌아올 때 주소 값의 순서를 바꾼다. 늘 같은 순서로 맞춰야 적던 내용을 다시 찾는다.
  url.searchParams.sort();
  url.search = url.searchParams.toString();
  url.hash = "";
  return { url: url.toString(), path: url.pathname + url.search, returned };
}

export function saveApplyDraft<T>(userId: string, path: string, value: T) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ userId, path, savedAt: Date.now(), value } satisfies Draft<T>));
  } catch {
    // 저장하지 못해도 인증과 결제 화면은 열 수 있다. 돌아온 뒤 다시 적으면 된다.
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
