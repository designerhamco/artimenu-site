"use client";
import { useEffect, useEffectEvent, useId, useState, useTransition } from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { amButtonClass, AmField, AmNotice } from "@/components/renewal";
import { AmOpsCard, AmOpsChip, AmOpsSettingRow } from "@/components/renewal/AmOps";
import InfoTooltip from "@/components/ui/InfoTooltip";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import { formatKoreanShortDateTime } from "@/lib/korean-date-time";
import { MERCHANT_TEMPLATE_LABELS, ORDER_READY_TEMPLATE_CONTENT } from "@/lib/order-ready-message";
import { findAlimtalkCategory, type MerchantChannelAction, type MerchantChannelInput, type MerchantChannelPage, type MerchantChannelResult } from "@/lib/merchant-alimtalk-channel";

/**
 * 조리완료 알림톡, store-operations renewal B (OpsSubB canvas frame 13): channel and message as setting rows beside a
 * message example; the connection form when no channel is linked. Same connect/verify/template actions and polling.
 */
export default function OrderReadyNotificationSettings({ initial, action, aside, empty = false }: { /** Connected, but the wallet cannot send (canvas 12-2). */ empty?: boolean; initial: MerchantChannelPage; action?: MerchantChannelAction; /** Shown under the message bubble (오늘 보낸 알림톡). */ aside?: React.ReactNode }) {
  const prefix = useId();
  const [connection, setConnection] = useState(initial.connection);
  const [channelId, setChannelId] = useState(initial.connection?.channelId ?? "");
  const [phone, setPhone] = useState("");
  const [categoryCode, setCategoryCode] = useState(initial.connection?.categoryCode ?? "");
  const [token, setToken] = useState("");
  const [feedback, setFeedback] = useState<MerchantChannelResult>();
  const [notice, setNotice] = useState<{ text: string; event: number }>();
  const [now, setNow] = useState<number | null>(null);
  const [busy, start] = useTransition();
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, []);
  const connected = connection?.state === "connected";
  const template = connection?.template;
  const templateStatus = template?.status ?? "unregistered";
  const templateProblem = templateStatus === "rejected" ? "안내 메시지 심사가 반려됐습니다. 고객지원에 문의해 주세요."
    : templateStatus === "blocked" ? "안내 메시지가 차단되었거나 휴면 상태입니다. 고객지원에 문의해 주세요."
    : templateStatus === "conflict" ? "채널에 등록된 문구가 아티메뉴 안내 문구와 다릅니다. 기존 문구를 덮어쓰지 않았습니다. 고객지원에 문의해 주세요."
    : templateStatus === "unknown" ? "등록 결과를 확인하지 못했습니다. 중복 등록하지 않고 상태만 다시 확인합니다. 계속 같은 상태라면 고객지원에 문의해 주세요."
    : templateStatus === "failed" ? "안내 메시지를 확인하지 못했습니다. 잠시 뒤 다시 확인해 주세요." : null;
  const active = connection && ["pending", "requesting", "verifying"].includes(connection.state);
  const expired = Boolean(active && now && now >= Date.parse(connection!.expiresAt));
  const waiting = Boolean(active && !expired);
  const seconds = now && connection ? Math.min(60, Math.max(0, Math.ceil((Date.parse(connection.requestedAt) + 60_000 - now) / 1_000))) : connection ? 60 : 0;
  const disabled = !initial.available || !action || busy;
  const majors = initial.categories;
  const major = majors.find(row => categoryCode.startsWith(row.code));
  const middle = major?.children.find(row => categoryCode.startsWith(row.code));
  const leaf = findAlimtalkCategory(majors, categoryCode);
  function run(input: MerchantChannelInput, silent = false) {
    if (!action || busy) return;
    setFeedback(undefined);
    start(async () => {
      try {
        const result = await action(input);
        setFeedback(result);
        if (result.connection) {
          setConnection(result.connection);
          setChannelId(result.connection.channelId);
          setCategoryCode(result.connection.categoryCode);
        }
        if (input.intent === "verify") setToken("");
        if (result.connection?.state === "connected") setPhone("");
        if (result.notice && (!silent || result.connection?.template?.status === "approved")) setNotice({ text: result.notice, event: Date.now() });
      } catch { setFeedback({ error: "채널 연결을 처리하지 못했습니다. 다시 시도해 주세요." }); }
    });
  }
  const pollTemplate = useEffectEvent(() => {
    if (!busy && !feedback?.error && document.visibilityState === "visible") run({ intent: "refresh-template" }, true);
  });
  useEffect(() => {
    if (!connected || templateStatus !== "pending" || !action) return;
    const timer = window.setInterval(pollTemplate, 30_000);
    return () => window.clearInterval(timer);
  }, [connected, templateStatus, action]);
  const fieldError = (field: MerchantChannelResult["field"]) => feedback?.field === field ? feedback?.error : undefined;
  const stateLabel = connected ? "연결 완료" : waiting ? "인증 대기" : "미연결";
  const sample = ORDER_READY_TEMPLATE_CONTENT.replace("#{매장명}", "우리 매장").replace("#{룸명}", "홀").replace("#{테이블명}", "테이블 1").replace("#{주문번호}", "123");
  return <section className="am-ops-atk-wrap" aria-label="조리완료 알림톡 채널 설정">
    <ActionFeedbackToast message={notice?.text} eventKey={notice?.event} />
    <AmOpsCard flush title="카카오 채널 연결" meta={<span role="status"><AmOpsChip tone={connected && empty ? "danger" : connected ? "success" : waiting ? "info" : "neutral"}>{connected && empty ? "충전금 없음 · 발송 멈춤" : stateLabel}</AmOpsChip></span>}
      help={<span className="am-ops-help"><InfoTooltip label="채널 연결 도움말"><p>카카오 비즈니스 인증을 받은 매장 채널이 필요합니다. 검색용 ID와 카카오 채널 관리자 계정에 등록된 휴대폰 번호를 입력해 주세요. 인증번호는 해당 번호의 카카오톡으로 도착합니다.</p><p>인증을 마치면 고정된 조리완료 안내 문구를 매장 채널에 등록하고 심사 상태를 확인합니다.</p></InfoTooltip></span>}>
      <div className="am-ops-atk">
        <div className="am-ops-atk-main">
          {!initial.available && <div className="am-ops-srow-note"><AmNotice tone="info" role="status">{initial.message ?? "채널 연결을 사용할 수 없습니다."}</AmNotice></div>}
          {connected ? <>
            <AmOpsSettingRow label="매장 채널" description={connection.verifiedAt ? `연결일 ${formatKoreanShortDateTime(connection.verifiedAt)}` : undefined}>
              <b className="am-ops-atk-value">{connection.channelId}</b>
            </AmOpsSettingRow>
            <AmOpsSettingRow label="조리완료 안내 메시지" description={<><span role="status"><AmOpsChip tone={templateStatus === "approved" ? "success" : templateProblem ? "accent" : "neutral"}>{MERCHANT_TEMPLATE_LABELS[templateStatus]}</AmOpsChip></span>{template?.checkedAt ? <> · 확인일 {formatKoreanShortDateTime(template.checkedAt)}</> : null}</>}>
              <button type="button" className={amButtonClass({ variant: "outline", size: "sm" })} disabled={disabled} aria-busy={busy}
                onClick={() => run({ intent: templateStatus === "unregistered" ? "prepare-template" : "refresh-template" })}>{templateStatus === "unregistered" ? "메시지 준비" : "상태 새로고침"}</button>
            </AmOpsSettingRow>
            {templateProblem && <div className="am-ops-srow-note"><AmNotice tone="error" role="alert">{templateProblem}</AmNotice></div>}
          </> : <div className="am-ops-atk-form">
            {initial.existingChannelId && <div className="am-ops-actions">
              <button type="button" className={amButtonClass({ variant: "outline" })} disabled={disabled || waiting} aria-busy={busy}
                onClick={() => run({ intent: "connect-existing" })}>기존 {initial.existingChannelId} 연결</button>
              <InfoTooltip label="기존 채널 연결 안내"><p>NHN에서 이미 인증했고 이 매장에 연결하도록 승인된 채널입니다. 등록 상태를 다시 확인한 뒤 연결하며, 고객 알림톡 발송은 켜지지 않습니다.</p></InfoTooltip>
            </div>}
            <form className="am-ops-atk-form" onSubmit={event => { event.preventDefault(); run({ intent: "request", channelId, adminPhone: phone, categoryCode }); }}>
              <div className="am-ops-fgrid" data-columns="2">
                <AmField htmlFor={`${prefix}-channel`} label="채널 검색용 ID" error={fieldError("channelId")} errorId={`${prefix}-channel-error`}>
                  <input id={`${prefix}-channel`} className="am-input" value={channelId} onChange={event => setChannelId(event.target.value)} placeholder="@매장채널" autoComplete="off" maxLength={30} required
                    disabled={disabled || waiting} aria-invalid={Boolean(fieldError("channelId"))} aria-describedby={fieldError("channelId") ? `${prefix}-channel-error` : undefined} />
                </AmField>
                <AmField htmlFor={`${prefix}-phone`} label="채널 관리자 휴대폰 번호" error={fieldError("adminPhone")} errorId={`${prefix}-phone-error`}>
                  <input id={`${prefix}-phone`} className="am-input" type="tel" value={phone} onChange={event => setPhone(event.target.value)} placeholder={waiting ? connection?.maskedPhone ?? undefined : "010-0000-0000"}
                    autoComplete="off" maxLength={15} required disabled={disabled}
                    aria-invalid={Boolean(fieldError("adminPhone"))} aria-describedby={fieldError("adminPhone") ? `${prefix}-phone-error` : undefined} />
                </AmField>
              </div>
              <fieldset className="am-ops-atk-fieldset" disabled={disabled || waiting}>
                <legend className="am-label">사업자 업종</legend>
                <div className="am-ops-fgrid" data-columns="3">
                  <select className="am-select" aria-label="업종 대분류" required value={major?.code ?? ""} onChange={event => setCategoryCode(event.target.value)}>
                    <option value="">대분류 선택</option>{majors.map(row => <option key={row.code} value={row.code}>{row.name}</option>)}
                  </select>
                  <select className="am-select" aria-label="업종 중분류" required disabled={disabled || waiting || !major} value={middle?.code ?? ""} onChange={event => setCategoryCode(event.target.value)}>
                    <option value="">중분류 선택</option>{major?.children.map(row => <option key={row.code} value={row.code}>{row.name}</option>)}
                  </select>
                  <select className="am-select" aria-label="업종 소분류" required disabled={disabled || waiting || !middle} value={leaf?.code.length === 11 ? leaf.code : ""} onChange={event => setCategoryCode(event.target.value)}>
                    <option value="">소분류 선택</option>{middle?.children.map(row => <option key={row.code} value={row.code}>{row.name}</option>)}
                  </select>
                </div>
                {fieldError("categoryCode") && <p className="am-error" role="alert">{fieldError("categoryCode")}</p>}
              </fieldset>
              <div className="am-ops-actions">
                <button type="submit" className={amButtonClass({ variant: "outline" })} disabled={disabled || Boolean(connection && seconds > 0) || connection?.state === "verifying"} aria-busy={busy}>
                  {busy ? "처리 중" : connection && seconds > 0 ? `${seconds}초 후 재요청` : waiting ? "인증번호 다시 요청" : "인증번호 요청"}
                </button>
                {waiting && <button type="button" className={amButtonClass({ variant: "outline" })} disabled={disabled || connection?.state === "verifying"} onClick={() => run({ intent: "cancel", challengeId: connection!.challengeId })}>입력 변경</button>}
              </div>
            </form>
            {active && <form className="am-ops-atk-form am-ops-atk-verify" onSubmit={event => { event.preventDefault(); run({ intent: "verify", challengeId: connection!.challengeId, token }); }}>
              <p className="am-ops-muted">{connection!.maskedPhone} · {expired ? "인증 시간 만료" : "요청 후 10분 이내 입력"} · 남은 입력 {connection!.attemptsRemaining}회</p>
              <AmField htmlFor={`${prefix}-token`} label="인증번호" error={fieldError("token")} errorId={`${prefix}-token-error`}>
                <div className="am-ops-preg">
                  <input id={`${prefix}-token`} className="am-input" value={token} onChange={event => setToken(event.target.value.replace(/\D/g, ""))} inputMode="numeric" autoComplete="one-time-code" placeholder="6자리 숫자" maxLength={6}
                    required disabled={disabled || expired || connection!.attemptsRemaining === 0} aria-invalid={Boolean(fieldError("token"))} aria-describedby={fieldError("token") ? `${prefix}-token-error` : undefined} />
                  <button type="submit" className={amButtonClass({ variant: "primary" })} disabled={disabled || expired || token.length !== 6 || connection!.attemptsRemaining === 0} aria-busy={busy}>채널 연결</button>
                </div>
              </AmField>
            </form>}
            {feedback?.error && !feedback.field && <AmNotice tone="error" role="alert">{feedback.error}</AmNotice>}
          </div>}
          <AmOpsSettingRow htmlFor={`${prefix}-sending`} label="알림톡 사용" description={<span id={`${prefix}-sending-state`}>채널과 안내 메시지를 준비할 수 있습니다. 실제 고객 발송은 중지되어 있습니다.</span>}>
            <SwitchPrimitive.Root id={`${prefix}-sending`} disabled checked={false} aria-describedby={`${prefix}-sending-state`} className="am-switch"><SwitchPrimitive.Thumb className="am-switch-thumb" /></SwitchPrimitive.Root>
          </AmOpsSettingRow>
        </div>
      </div>
    </AmOpsCard>
    <div className="am-ops-chatcol">
      <aside className="am-ops-chat" aria-label="손님이 받는 알림톡">
        <small>손님이 받는 알림톡</small>
        <div className="am-ops-bubble"><b>우리 매장</b><p>{sample}</p></div>
      </aside>
      {aside}
    </div>
  </section>;
}
