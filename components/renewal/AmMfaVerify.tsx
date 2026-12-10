"use client";

import "./renewal.css";
import "./step-up.css";

import Link from "next/link";
import { useState } from "react";

import { amButtonClass } from "@/components/renewal";
import { AmCodeInput } from "@/components/renewal/AmStepUp";
import { createClient } from "@/lib/supabase/client";

/** 로그인 다음 인증 앱 코드 (보안 3단계, 2026-12-10). 맞으면 세션이 aal2가 되고 원래 가려던 곳으로 간다. */
export default function AmMfaVerify({ email, next }: { email: string | null; next: string }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function verify(value = code) {
    if (busy || value.length !== 6) return;
    setBusy(true);
    setError(null);
    try {
      const supabase = createClient();
      const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
      const factor = factors?.totp.find(item => item.status === "verified");
      if (listError || !factor) { setError("인증 앱 정보를 읽지 못했어요. 다시 로그인해 주세요."); return; }
      const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code: value });
      if (verifyError) { setError("코드가 맞지 않아요. 인증 앱의 지금 코드를 넣어 주세요."); setCode(""); return; }
      // Full navigation so the proxy and server components read the upgraded session cookie.
      window.location.assign(next);
    } catch {
      setError("코드를 확인하지 못했어요. 인터넷 연결을 확인해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="am am-mfa-page"><div className="am-mfa-box">
    <form className="am-mfa-form" onSubmit={event => { event.preventDefault(); void verify(); }}>
      <h1 className="am-mfa-title">인증 앱 코드</h1>
      <p className="am-mfa-lead">휴대폰 인증 앱에 보이는 아티메뉴 6자리를 넣어 주세요.</p>
      {email ? <p className="am-mfa-who">{email}</p> : null}
      <AmCodeInput value={code} onChange={value => { setCode(value); if (error) setError(null); }} onComplete={value => void verify(value)} invalid={Boolean(error)} disabled={busy} label="인증 앱 코드 6자리" autoFocus />
      <div className="am-stepup-msg" data-tone={error ? "error" : undefined} role={error ? "alert" : "status"} aria-live="polite">{error ?? "코드는 30초마다 바뀌어요."}</div>
      <button type="submit" className={amButtonClass({ variant: "primary", size: "lg", block: true })} disabled={busy || code.length !== 6}>{busy ? "확인 중…" : "확인"}</button>
    </form>
    <div className="am-mfa-alt">
      <span>휴대폰을 잃어버렸나요? <Link href="/faq" className="am-stepup-link">고객센터에 문의</Link></span>
      <form action="/auth/sign-out" method="post"><button type="submit" className="am-stepup-link am-mfa-out">로그아웃</button></form>
    </div>
    </div></div>
  );
}
