import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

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

  try {
    // Keeps the session cookie fresh on every request. getClaims() refreshes an expired session like getUser(),
    // but checks the token against the project's public signing keys instead of calling the Auth server each
    // time (it falls back to that call for tokens it cannot verify locally). This proxy grants no access:
    // pages and actions still verify the user themselves.
    await withTimeout(supabase.auth.getClaims(), SESSION_SYNC_TIMEOUT_MS, "Supabase session sync");
  } catch (error) {
    console.warn("[supabase/proxy] session sync skipped", {
      pathname: request.nextUrl.pathname,
      message: error instanceof Error ? error.message : "unknown",
    });
  }

  return supabaseResponse;
}
