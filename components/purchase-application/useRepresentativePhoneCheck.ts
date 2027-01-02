"use client";

import { useEffect, useRef, useState } from "react";

import { splitPortOneReturn } from "@/lib/apply-form-draft";

/** slow: 인증 창이 가려졌거나 열리지 않았을 수 있어 다시 열 길을 보여 준다. */
export type PhoneCheckState = { type: "idle" | "differs" } | { type: "checking"; slow?: boolean } | { type: "failed"; message: string };

type CheckResponse = { ok?: boolean; message?: string; identityVerificationId?: string; checkedAt?: string; nameDiffers?: boolean };

const SLOW_MS = 8_000;
const NOT_FINISHED = "인증 창이 닫혔거나 인증이 끝나지 않았어요.";

async function request(method: "POST" | "PATCH", body: object = {}) {
  const response = await fetch("/api/business/representative-check", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(20_000) });
  const result = await response.json() as CheckResponse;
  if (!response.ok || !result.ok) throw new Error(result.message);
  return result;
}

/** 대표자 휴대폰 본인인증. 채널이 없으면 available이 false이고 서류 확인만 쓴다. */
export function useRepresentativePhoneCheck({ storeId, channelKey, onLeave, onStay, onChecked }: {
  storeId: string | null;
  channelKey: string | null;
  /** 인증 화면으로 나가기 직전 */
  onLeave: () => void;
  /** 화면을 떠나지 않고 인증 창이 닫혔을 때 */
  onStay: () => void;
  onChecked: (checkedAt: string) => void;
}) {
  const [state, setState] = useState<PhoneCheckState>({ type: "idle" });

  // 인증 화면에서 뒤로 돌아오면 멈춰 있던 '확인 중'을 푼다.
  useEffect(() => {
    const unfreeze = (event: PageTransitionEvent) => { if (event.persisted) setState({ type: "idle" }); };
    window.addEventListener("pageshow", unfreeze);
    return () => window.removeEventListener("pageshow", unfreeze);
  }, []);

  // 다시 열면 앞서 열었던 창의 결과는 버린다.
  const runRef = useRef(0);
  const waiting = state.type === "checking" && !state.slow;
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setTimeout(() => setState((current) => current.type === "checking" ? { type: "checking", slow: true } : current), SLOW_MS);
    return () => window.clearTimeout(timer);
  }, [waiting]);

  const fail = (error: unknown) => setState({ type: "failed", message: error instanceof Error && error.message ? error.message : "본인인증을 하지 못했어요. 잠시 후 다시 시도해 주세요." });

  async function complete(identityVerificationId: string, failed = false) {
    if (failed) { setState({ type: "failed", message: NOT_FINISHED }); return; }
    setState({ type: "checking" });
    try {
      const result = await request("PATCH", { identityVerificationId });
      if (result.nameDiffers) { setState({ type: "differs" }); return; }
      if (!result.checkedAt) throw new Error();
      setState({ type: "idle" });
      onChecked(result.checkedAt);
    } catch (error) { fail(error); }
  }

  async function start() {
    if (!storeId || !channelKey || (state.type === "checking" && !state.slow)) return;
    const run = ++runRef.current;
    setState({ type: "checking" });
    try {
      const issued = await request("POST");
      if (run !== runRef.current) return;
      if (issued.checkedAt) { setState({ type: "idle" }); onChecked(issued.checkedAt); return; }
      if (!issued.identityVerificationId) throw new Error();
      const PortOne = await import("@portone/browser-sdk/v2");
      if (run !== runRef.current) return;
      onLeave();
      const response = await PortOne.requestIdentityVerification({
        storeId,
        channelKey,
        identityVerificationId: issued.identityVerificationId,
        redirectUrl: splitPortOneReturn(window.location.href).url,
      }).catch((error: unknown) => {
        // 인증 창이 낸 오류 글은 그대로 보여 주지 않는다.
        console.error("[representative-phone-check] window failed", error);
        throw new Error(String(error).includes("팝업")
          ? "팝업이 막혀 인증 창을 열지 못했어요. 주소창 옆에서 팝업을 허용한 뒤 다시 눌러 주세요."
          : "인증 창을 열지 못했어요. 잠시 후 다시 시도해 주세요.");
      });
      if (run !== runRef.current) return;
      // 화면을 옮겨 가는 방식에서는 결과가 오지 않는다. 적던 내용은 돌아와서 꺼낸다.
      if (!response) { setState({ type: "idle" }); return; }
      onStay();
      await complete(issued.identityVerificationId, Boolean(response.code));
    } catch (error) {
      if (run !== runRef.current) return;
      onStay();
      fail(error);
    }
  }

  return { available: Boolean(storeId && channelKey), state, start, complete, reset: () => { runRef.current += 1; setState({ type: "idle" }); } };
}
