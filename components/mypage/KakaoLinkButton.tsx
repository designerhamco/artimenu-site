"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { amButtonClass } from "@/components/renewal";
import { createClient } from "@/lib/supabase/client";

const RESULT_PARAM = "kakao";

/**
 * 계정 정보 › 가입 방식: adds Kakao sign-in to the signed-in account (Supabase manual identity linking).
 * Kakao returns through /auth/callback?flow=link, which comes back here with ?kakao=linked or ?kakao=failed.
 */
/** Shows the result once after Kakao sends the user back. Rendered whether or not the button is. */
export function KakaoLinkResult() {
  useEffect(() => {
    const url = new URL(window.location.href);
    const result = url.searchParams.get(RESULT_PARAM);
    if (!result) return;
    if (result === "linked") toast.success("카카오 계정을 연결했어요. 이제 카카오로도 로그인할 수 있어요.");
    else toast.error("카카오 계정을 연결하지 못했어요. 이미 다른 계정에 연결된 카카오 계정일 수 있어요.");
    url.searchParams.delete(RESULT_PARAM);
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, []);
  return null;
}

export default function KakaoLinkButton() {
  const [pending, setPending] = useState(false);

  async function link() {
    if (pending) return;
    setPending(true);
    try {
      const origin = window.location.origin.replace(/\/+$/, "");
      const next = `/mypage?tab=account&${RESULT_PARAM}=linked`;
      const { data, error } = await createClient().auth.linkIdentity({
        provider: "kakao",
        options: { redirectTo: `${origin}/auth/callback?flow=link&next=${encodeURIComponent(next)}`, skipBrowserRedirect: true },
      });
      if (error || !data?.url) throw error ?? new Error("missing url");
      window.location.assign(data.url);
    } catch {
      toast.error("카카오 연결을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.");
      setPending(false);
    }
  }

  return <button type="button" className={amButtonClass({ size: "sm" })} disabled={pending} onClick={link}>{pending ? "카카오로 이동 중..." : "카카오 연결"}</button>;
}
