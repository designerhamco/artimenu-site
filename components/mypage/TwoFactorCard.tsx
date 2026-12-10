"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { AmNotice, amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { AmCodeInput, useStepUp } from "@/components/renewal/AmStepUp";
import { AmPill, AmSectionTitle } from "@/components/renewal/account";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";

type Enrollment = { factorId: string; qrCode: string; secret: string };

function groupSecret(secret: string) {
  return secret.replace(/(.{4})/g, "$1 ").trim();
}

/**
 * 계정 정보 › 2단계 인증 (보안 3단계, 2026-12-10, Reauth 시안 02). 인증 앱(TOTP) 2단계 인증은 선택 사항.
 * 켜기·끄기 모두 본인 확인을 먼저 거친다. 켠 사람은 로그인할 때 인증 앱 코드를 한 번 더 넣는다.
 */
export default function TwoFactorCard({ enabledAt }: { enabledAt: string | null }) {
  const router = useRouter();
  const stepUp = useStepUp();
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [disableOpen, setDisableOpen] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showQr, setShowQr] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<{ text: string; event: number } | null>(null);
  const enabled = Boolean(enabledAt);

  async function post(path: string, body?: unknown) {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(() => ({})) as Record<string, unknown> & { ok?: boolean; message?: string };
    return { ok: response.ok && Boolean(data.ok), data };
  }

  async function startEnable() {
    if (busy) return;
    if (!(await stepUp.ensure("2단계 인증 켜기"))) return;
    setBusy(true);
    setError(null);
    const { ok, data } = await post("/api/account/mfa/enroll").catch(() => ({ ok: false, data: {} as Record<string, unknown> & { message?: string } }));
    setBusy(false);
    if (!ok) { setToast({ text: data.message ?? "인증 앱 연결을 시작하지 못했어요.", event: Date.now() }); return; }
    setCode("");
    setShowQr(false);
    setCopied(false);
    setEnrollment({ factorId: String(data.factorId), qrCode: String(data.qrCode), secret: String(data.secret) });
  }

  async function confirmEnable(value = code) {
    if (!enrollment || busy || value.length !== 6) return;
    setBusy(true);
    setError(null);
    const { ok, data } = await post("/api/account/mfa/verify", { factorId: enrollment.factorId, code: value }).catch(() => ({ ok: false, data: { message: "인터넷 연결을 확인해 주세요." } as Record<string, unknown> & { message?: string } }));
    setBusy(false);
    if (!ok) { setError(data.message ?? "코드가 맞지 않아요."); return; }
    setEnrollment(null);
    setToast({ text: "2단계 인증을 켰어요. 다음 로그인부터 인증 앱 코드를 넣어요.", event: Date.now() });
    router.refresh();
  }

  async function startDisable() {
    if (busy) return;
    if (!(await stepUp.ensure("2단계 인증 끄기"))) return;
    setError(null);
    setDisableOpen(true);
  }

  async function confirmDisable() {
    if (busy) return;
    setBusy(true);
    setError(null);
    const { ok, data } = await post("/api/account/mfa/unenroll").catch(() => ({ ok: false, data: { message: "인터넷 연결을 확인해 주세요." } as Record<string, unknown> & { message?: string } }));
    setBusy(false);
    if (!ok) { setError(data.message ?? "2단계 인증을 끄지 못했어요."); return; }
    setDisableOpen(false);
    setToast({ text: "2단계 인증을 껐어요.", event: Date.now() });
    router.refresh();
  }

  async function copySecret() {
    if (!enrollment) return;
    try {
      await navigator.clipboard.writeText(enrollment.secret);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="am-card" aria-labelledby="account-mfa-title">
      <ActionFeedbackToast message={toast?.text} eventKey={toast?.event} />
      {stepUp.dialog}
      <div className="am-acc-head">
        <span className="am-acc-title-row">
          <AmSectionTitle id="account-mfa-title">2단계 인증</AmSectionTitle>
          <AmPill tone={enabled ? "success" : "neutral"}>{enabled ? "켜짐" : "꺼짐"}</AmPill>
        </span>
        {enabled
          ? <button type="button" className={amButtonClass({ size: "sm" })} disabled={busy} onClick={() => void startDisable()}>끄기</button>
          : <button type="button" className={amButtonClass({ size: "sm", variant: "primary" })} disabled={busy} onClick={() => void startEnable()}>켜기</button>}
      </div>
      <p className="am-acc-mfa-copy">
        {enabled
          ? <>로그인할 때와 중요한 작업 전에 인증 앱 코드를 넣어요.{enabledAt ? ` ${enabledAt} 켬.` : ""}</>
          : "로그인할 때 비밀번호 다음에 인증 앱의 6자리를 한 번 더 넣어요. 비밀번호가 새도 다른 사람이 들어올 수 없어요."}
      </p>

      <AmDialog
        open={Boolean(enrollment)}
        onOpenChange={next => { if (!next && !busy) setEnrollment(null); }}
        title="2단계 인증 켜기"
        subtitle="휴대폰의 인증 앱으로 연결해요."
        size="lg"
        busy={busy}
        footer={<>
          <button type="button" className={amButtonClass()} disabled={busy} onClick={() => setEnrollment(null)}>취소</button>
          <button type="button" className={amButtonClass({ variant: "primary" })} disabled={busy || code.length !== 6} onClick={() => void confirmEnable()}>{busy ? "확인 중…" : "켜기"}</button>
        </>}
      >
        {enrollment ? (
          <div className="am-stepup">
            <ol className="am-mfa-steps">
              <li className="am-mfa-step"><span className="am-mfa-num" aria-hidden="true">1</span><div><b>인증 앱 설치</b><p>Google Authenticator, Microsoft Authenticator 같은 앱이면 돼요.</p></div></li>
              <li className="am-mfa-step"><span className="am-mfa-num" aria-hidden="true">2</span><div>
                <b>QR 찍기 또는 키 넣기</b>
                <p>앱에서 ‘+’ → QR 스캔. 이 휴대폰으로 보고 있다면 키를 복사해 앱에 넣어요.</p>
                <div className="am-mfa-qr" data-show-qr={showQr ? "" : undefined}>
                  {/* Supabase returns the QR as an SVG data URL. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={enrollment.qrCode} alt="인증 앱에 등록할 QR 코드" />
                  <div className="am-mfa-key">
                    <span>QR이 안 되면 이 키를 넣어요</span>
                    <code>{groupSecret(enrollment.secret)}</code>
                    <span style={{ display: "flex", gap: 12, alignItems: "center" }}>
                      <button type="button" className="am-stepup-link" onClick={() => void copySecret()}>{copied ? "복사했어요" : "키 복사"}</button>
                      <button type="button" className="am-stepup-link am-mfa-qr-toggle" onClick={() => setShowQr(value => !value)}>{showQr ? "QR 접기" : "QR 보기"}</button>
                    </span>
                  </div>
                </div>
              </div></li>
              <li className="am-mfa-step"><span className="am-mfa-num" aria-hidden="true">3</span><div><b>앱의 6자리 넣기</b><p>잘 연결됐는지 확인해요.</p></div></li>
            </ol>
            <div className="am-mfa-code">
              <AmCodeInput value={code} onChange={value => { setCode(value); if (error) setError(null); }} onComplete={value => void confirmEnable(value)} invalid={Boolean(error)} disabled={busy} label="인증 앱 코드 6자리" />
            </div>
            {error ? <div className="am-stepup-msg am-mfa-code" data-tone="error" role="alert">{error}</div> : null}
          </div>
        ) : null}
      </AmDialog>

      <AmDialog
        open={disableOpen}
        onOpenChange={next => { if (!next && !busy) setDisableOpen(false); }}
        title="2단계 인증을 끌까요?"
        subtitle="끄면 로그인할 때 비밀번호만 넣어요."
        size="sm"
        busy={busy}
        footer={<>
          <button type="button" className={amButtonClass()} disabled={busy} onClick={() => setDisableOpen(false)}>취소</button>
          <button type="button" className={amButtonClass({ variant: "danger-fill" })} disabled={busy} onClick={() => void confirmDisable()}>{busy ? "끄는 중…" : "끄기"}</button>
        </>}
      >
        <p className="am-stepup-sent">인증 앱에 남은 아티메뉴 항목은 지워도 돼요.</p>
        {error ? <AmNotice tone="error" role="alert">{error}</AmNotice> : null}
      </AmDialog>
    </section>
  );
}
