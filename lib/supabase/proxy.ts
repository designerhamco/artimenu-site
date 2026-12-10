import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { CONSENT_PATH, hasCurrentConsent, isConsentGatedPage } from "@/lib/consent-records";
import { MFA_VERIFY_PATH, mfaGateFor, needsMfaVerification } from "@/lib/mfa-gate";

import { requireSupabaseEnv } from "./env";
import type { Database } from "./types";

const SESSION_SYNC_TIMEOUT_MS = 2500;

function withTimeout<T>(promise: PromiseLike<T>, timeoutMs: number, label: string): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error(`${label} timed out after ${timeoutMs}ms`)), timeoutMs);
  });

  return Promise.race([Promise.resolve(promise), timeout]).finally(() => {
    if (timeoutId) clearTimeout(timeoutId);
  });
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const { supabaseUrl, supabaseAnonKey } = requireSupabaseEnv();

  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );

        supabaseResponse = NextResponse.next({
          request,
        });

        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );

        Object.entries(headers).forEach(([key, value]) =>
          supabaseResponse.headers.set(key, value)
        );
      },
    },
  });

  let appMetadata: unknown = undefined;
  try {
    // Keeps the session cookie fresh on every request. getClaims() refreshes an expired session like getUser(),
    // but checks the token against the project's public signing keys instead of calling the Auth server each
    // time (it falls back to that call for tokens it cannot verify locally). This proxy grants no access:
    // pages and actions still verify the user themselves.
    const { data } = await withTimeout(supabase.auth.getClaims(), SESSION_SYNC_TIMEOUT_MS, "Supabase session sync");
    appMetadata = data?.claims ? (data.claims.app_metadata ?? null) : undefined;
  } catch (error) {
    console.warn("[supabase/proxy] session sync skipped", {
      pathname: request.nextUrl.pathname,
      message: error instanceof Error ? error.message : "unknown",
    });
  }

  // 보안 3단계 (2026-12-10): 인증 앱 2단계 인증을 켠 사람은 로그인 후 코드를 넣기 전에는 계정 화면·API를 쓸 수 없다.
  // The level is read from the session cookie (no network). Pages and actions still check the user themselves.
  const gate = mfaGateFor(request.nextUrl.pathname);
  if (gate) {
    try {
      const { data: level } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (needsMfaVerification(level)) {
        const blocked = gate === "api"
          ? NextResponse.json({ ok: false, code: "MFA_REQUIRED", message: "인증 앱 코드를 먼저 넣어 주세요." }, { status: 401 })
          : NextResponse.redirect(new URL(`${MFA_VERIFY_PATH}?next=${encodeURIComponent(`${request.nextUrl.pathname}${request.nextUrl.search}`)}`, request.url));
        supabaseResponse.cookies.getAll().forEach(cookie => blocked.cookies.set(cookie));
        return blocked;
      }
    } catch (error) {
      console.warn("[supabase/proxy] mfa level check skipped", {
        pathname: request.nextUrl.pathname,
        message: error instanceof Error ? error.message : "unknown",
      });
    }
  }

  // 6단계 (2026-12-10): 로그인한 사람이 현재 버전 약관·처리방침에 동의하지 않았으면 계정 화면 전에 /consent로.
  // 동의 표시는 세션 토큰의 app_metadata.consents에서 읽는다(네트워크 없음). 세션을 못 읽었으면 막지 않는다.
  if (appMetadata !== undefined && isConsentGatedPage(request.nextUrl.pathname) && !hasCurrentConsent(appMetadata)) {
    const blocked = NextResponse.redirect(new URL(`${CONSENT_PATH}?next=${encodeURIComponent(`${request.nextUrl.pathname}${request.nextUrl.search}`)}`, request.url));
    supabaseResponse.cookies.getAll().forEach(cookie => blocked.cookies.set(cookie));
    return blocked;
  }

  return supabaseResponse;
}
