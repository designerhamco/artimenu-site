"use client";

import "./step-up.css";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { normalizeCodeInput, stepUpGraceLabel, type StepUpMethod, type StepUpScope } from "@/lib/account-step-up";

/**
 * 6자리 코드 칸 (보안 3단계, 2026-12-10). 한 개의 숫자 입력(키패드·붙여 넣기·메일 자동 채우기)을
 * 여섯 칸으로 보여 준다. 6자리를 다 넣으면 onComplete가 불린다.
 */
export function AmCodeInput({ value, onChange, onComplete, invalid = false, disabled = false, label, autoFocus = false }: {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  invalid?: boolean;
  disabled?: boolean;
  label: string;
  autoFocus?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (autoFocus && !disabled) inputRef.current?.focus(); }, [autoFocus, disabled]);
  const active = Math.min(value.length, 5);
  return (
    <div className="am-code" data-focused={focused ? "" : undefined} data-invalid={invalid ? "" : undefined} data-disabled={disabled ? "" : undefined}>
      {Array.from({ length: 6 }, (_, index) => (
        <span key={index} className="am-code-cell" aria-hidden="true" data-active={index === active ? "" : undefined}>{value[index] ?? ""}</span>
      ))}
      <input
        ref={inputRef}
        className="am-code-input"
        aria-label={label}
        aria-invalid={invalid || undefined}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        maxLength={6}
        value={value}
        disabled={disabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={event => {
          const next = normalizeCodeInput(event.target.value);
          onChange(next);
          if (next.length === 6 && next !== value) onComplete?.(next);
        }}
      />
    </div>
  );
}

type StatusPayload = { ok: boolean; verified?: boolean; email?: string | null; totpEnabled?: boolean; message?: string };

function formatClock(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/**
 * 중요한 작업 전 본인 확인 (보안 3단계, 2026-12-10, Reauth 시안).
 * `const stepUp = useStepUp();` → `if (await stepUp.ensure("회원 탈퇴")) …` 그리고 `{stepUp.dialog}`를 그린다.
 * 지금 세션이 10분 안에 확인을 마쳤으면 창 없이 바로 true. 서버도 같은 기록을 다시 확인한다.
 * `ensure(purpose, "staff")`: 직원 관리 묶음은 1시간 (2026-12-16). 창과 확인 뒤 안내가 그 시간을 말해 준다.
 */
export function useStepUp() {
  const [purpose, setPurpose] = useState<string | null>(null);
  const [scope, setScope] = useState<StepUpScope>("default");
  const [status, setStatus] = useState<StatusPayload | null>(null);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);
  const checkingRef = useRef(false);

  const finish = useCallback((value: boolean) => {
    if (value) toast.success(`본인 확인을 마쳤어요. ${stepUpGraceLabel(scope)} 다시 묻지 않아요.`, { duration: 4_500 });
    resolverRef.current?.(value);
    resolverRef.current = null;
    setPurpose(null);
  }, [scope]);

  const ensure = useCallback(async (nextPurpose: string, nextScope: StepUpScope = "default") => {
    if (checkingRef.current || resolverRef.current) return false;
    checkingRef.current = true;
    let payload: StatusPayload = { ok: false };
    try {
      const response = await fetch(nextScope === "staff" ? "/api/account/step-up?scope=staff" : "/api/account/step-up", { cache: "no-store" });
      payload = await response.json().catch(() => ({ ok: false })) as StatusPayload;
    } catch {
      payload = { ok: false };
    } finally {
      checkingRef.current = false;
    }
    if (payload.ok && payload.verified) return true;
    setStatus(payload);
    return new Promise<boolean>(resolve => {
      resolverRef.current = resolve;
      setScope(nextScope);
      setPurpose(nextPurpose);
    });
  }, []);

  const dialog = purpose ? (
    <StepUpDialog
      purpose={purpose}
      scope={scope}
      email={status?.email ?? null}
      totpEnabled={Boolean(status?.totpEnabled)}
      onDone={finish}
    />
  ) : null;

  return { ensure, dialog };
}

function StepUpDialog({ purpose, scope, email, totpEnabled, onDone }: { purpose: string; scope: StepUpScope; email: string | null; totpEnabled: boolean; onDone: (verified: boolean) => void }) {
  const [method, setMethod] = useState<StepUpMethod>(totpEnabled ? "totp" : "email");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [resendAt, setResendAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [sending, setSending] = useState(false);
  const sentOnce = useRef(false);
  const descriptionId = useId();

  const send = useCallback(async () => {
    setSending(true);
    setError(null);
    setCode("");
    try {
      const response = await fetch("/api/account/step-up/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purpose }),
      });
      const data = await response.json().catch(() => ({})) as { ok?: boolean; message?: string; expiresAt?: number; resendAt?: number; retryAt?: number | null };
      if (!response.ok || !data.ok) {
        setError(data.message ?? "코드를 보내지 못했어요. 잠시 뒤 다시 시도해 주세요.");
        if (data.retryAt) setResendAt(data.retryAt);
        return;
      }
      setExpiresAt(data.expiresAt ?? null);
      setResendAt(data.resendAt ?? null);
    } catch {
      setError("코드를 보내지 못했어요. 인터넷 연결을 확인해 주세요.");
    } finally {
      setSending(false);
      setNow(Date.now());
    }
  }, [purpose]);

  useEffect(() => {
    if (method !== "email" || sentOnce.current) return;
    sentOnce.current = true;
    void send();
  }, [method, send]);

  useEffect(() => {
    if (method !== "email") return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [method]);

  async function verify(value: string) {
    if (busy || value.length !== 6) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/account/step-up/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method, code: value }),
      });
      const data = await response.json().catch(() => ({})) as { ok?: boolean; message?: string };
      if (response.ok && data.ok) { onDone(true); return; }
      setError(data.message ?? "코드를 확인하지 못했어요.");
    } catch {
      setError("코드를 확인하지 못했어요. 인터넷 연결을 확인해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  const expiresIn = expiresAt ? expiresAt - now : null;
  const resendIn = resendAt ? resendAt - now : 0;
  const expired = expiresIn !== null && expiresIn <= 0;

  let message: ReactNode;
  if (method === "totp") {
    message = <><span>코드는 30초마다 바뀌어요.</span><button type="button" className="am-stepup-link" onClick={() => { setMethod("email"); setCode(""); setError(null); }}>이메일로 받기</button></>;
  } else {
    const resend = (
      <button type="button" className="am-stepup-link" disabled={sending || resendIn > 0} onClick={() => void send()}>
        {resendIn > 0 ? `${formatClock(resendIn)} 뒤 다시 보내기` : "다시 보내기"}
      </button>
    );
    message = error ? <><span>{error}</span>{resend}</>
      : sending ? <><span>코드를 보내는 중…</span></>
      : expired ? <><span>코드 유효 시간이 지났어요.</span>{resend}</>
      : <><span>{expiresIn !== null ? `코드 유효 ${formatClock(expiresIn)}` : ""}</span>{resend}</>;
  }
  if (method === "totp" && error) {
    message = <><span>{error}</span><button type="button" className="am-stepup-link" onClick={() => { setMethod("email"); setCode(""); setError(null); }}>이메일로 받기</button></>;
  }

  return (
    <AmDialog
      open
      onOpenChange={next => { if (!next && !busy) onDone(false); }}
      title="본인 확인"
      subtitle={`${purpose} 전에 본인인지 한 번 더 확인할게요.`}
      size="sm"
      busy={busy}
      footer={<>
        <button type="button" className={amButtonClass()} disabled={busy} onClick={() => onDone(false)}>취소</button>
        <button type="button" className={amButtonClass({ variant: "primary" })} disabled={busy || code.length !== 6} onClick={() => void verify(code)}>
          {busy ? "확인 중…" : "확인"}
        </button>
      </>}
    >
      <div className="am-stepup">
        <p className="am-stepup-sent" id={descriptionId}>
          {method === "totp"
            ? <>인증 앱에 보이는 <b>아티메뉴</b> 6자리를 넣어 주세요.</>
            : <>{email ? <b>{email}</b> : "가입한 이메일"}로 6자리 코드를 보냈어요.</>}
        </p>
        <AmCodeInput
          value={code}
          onChange={value => { setCode(value); if (error) setError(null); }}
          onComplete={value => void verify(value)}
          invalid={Boolean(error)}
          disabled={busy}
          label={method === "totp" ? "인증 앱 코드 6자리" : "이메일로 받은 코드 6자리"}
          autoFocus
        />
        <p className="am-stepup-grace">확인하면 <b>{stepUpGraceLabel(scope)}</b> 다시 묻지 않아요.</p>
        <div className="am-stepup-msg" data-tone={error ? "error" : undefined} role={error ? "alert" : "status"} aria-live="polite">{message}</div>
      </div>
    </AmDialog>
  );
}
