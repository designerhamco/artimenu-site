import { AsyncLocalStorage } from "node:async_hooks";

/**
 * 손님 메뉴판 읽기 (2027-01-03). DB가 잠깐 느려져 조회가 끊기면 "없음"으로 처리돼 "메뉴판을 찾을 수 없습니다"나
 * 할인 빠진 가격이 나왔다. 이 범위 안의 읽기는 잠깐 뒤 다시 시도하고, 그래도 실패하면 호출한 쪽에 알린다.
 */
type MenuReadScope = { startedAt: number; failed: boolean };

const scopes = new AsyncLocalStorage<MenuReadScope>();
const RETRY_DELAYS_MS = [250, 750];
/** 오래 걸린 조회를 또 기다리게 하지 않는다. 이 뒤로는 화면이 스스로 다시 불러온다. */
const RETRY_WINDOW_MS = 8_000;
/** 없어도 메뉴와 가격은 맞는 것들. 다시 시도는 하지만 화면 전체를 막지는 않는다. */
const OPTIONAL_TABLES = /\/rest\/v1\/(?:menu_widgets|menu_events|menu_chefs|menu_social_links|orders|\w+_translations)$/;

export type MenuRead<T> = { failed: true } | { failed: false; value: T };

export async function readMenu<T>(load: () => Promise<T>): Promise<MenuRead<T>> {
  const parent = scopes.getStore();
  const scope: MenuReadScope = { startedAt: Date.now(), failed: false };
  try {
    const value = await scopes.run(scope, async () => load());
    if (!scope.failed) return { failed: false, value };
  } catch (error) {
    if (!scope.failed) throw error;
  }
  if (parent) parent.failed = true;
  return { failed: true };
}

/** Supabase 클라이언트의 fetch. readMenu 밖에서는 원래 fetch와 똑같다. */
export async function menuReadFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const scope = scopes.getStore();
  const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
  if (!scope || method !== "GET") return fetch(input, init);

  const path = new URL(input instanceof Request ? input.url : input).pathname;
  for (let attempt = 0; ; attempt += 1) {
    let response: Response | null = null;
    let failure: unknown;
    try {
      // React는 한 화면 안의 같은 GET을 기억해 실패한 답도 그대로 돌려준다. signal이 있으면 기억을 쓰지 않는다.
      response = await fetch(input, attempt === 0 ? init : { ...init, signal: init?.signal ?? new AbortController().signal });
    } catch (error) {
      failure = error;
    }
    if (response && response.status < 500) return response;

    const delay = RETRY_DELAYS_MS[attempt];
    if (delay === undefined || Date.now() - scope.startedAt > RETRY_WINDOW_MS) {
      console.warn("[menu-read] read failed", { path, status: response?.status ?? null, attempts: attempt + 1 });
      if (!OPTIONAL_TABLES.test(path)) scope.failed = true;
      if (response) return response;
      throw failure;
    }
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
}
