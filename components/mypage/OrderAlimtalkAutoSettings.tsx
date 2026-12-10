"use client";
import { useId, useState, useTransition } from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { amButtonClass, AmNotice } from "@/components/renewal";
import { AmOpsCard, AmOpsSettingRow } from "@/components/renewal/AmOps";
import { AlertTriangle } from "@/app/components/ui/site-icon";
import InfoTooltip from "@/components/ui/InfoTooltip";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";
import { ALIMTALK_LOW_BALANCE_OPTIONS, type AlimtalkLowBalanceAlert, type OrderAlimtalkAutoSettings } from "@/lib/order-ready-alimtalk";

export type OrderAlimtalkAutoAction = (input: OrderAlimtalkAutoSettings) => Promise<{ settings?: OrderAlimtalkAutoSettings; error?: string }>;

/**
 * 조리 완료 알림톡 자동 발송 (renewal C step 4-4): owner-only switch (missing = off) and 잔액이 얼마 안 남으면 알리기
 * (끔 · 10건 · 50건, missing = 10건). Saved together with its own 저장 button; staff see the values read only.
 */
export default function OrderAlimtalkAutoSettings({ initial, action, connected, empty = false }: {
  initial: OrderAlimtalkAutoSettings;
  action?: OrderAlimtalkAutoAction;
  connected: boolean;
  /** The 알림톡 wallet cannot send right now (canvas 12-2): the switch stays as it is and a red line says why nothing goes out. */
  empty?: boolean;
}) {
  const prefix = useId();
  const [saved, setSaved] = useState(initial);
  const [auto, setAuto] = useState(initial.auto);
  const [low, setLow] = useState<AlimtalkLowBalanceAlert>(initial.lowBalanceAlert);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<{ text: string; event: number }>();
  const [busy, start] = useTransition();
  const dirty = auto !== saved.auto || low !== saved.lowBalanceAlert;
  const disabled = !action || busy;
  function save() {
    if (!action || busy) return;
    setError(undefined);
    start(async () => {
      try {
        const result = await action({ auto, lowBalanceAlert: low });
        if (result.error || !result.settings) { setError(result.error ?? "설정을 저장하지 못했어요."); return; }
        setSaved(result.settings);
        setNotice({ text: "알림톡 설정을 저장했어요.", event: Date.now() });
      } catch { setError("설정을 저장하지 못했어요. 다시 시도해 주세요."); }
    });
  }
  return <section aria-label="알림톡 자동 발송 설정">
    <ActionFeedbackToast message={notice?.text} eventKey={notice?.event} />
    <AmOpsCard flush title="보내는 방법"
      help={<span className="am-ops-help"><InfoTooltip label="자동 발송 도움말"><p>주방에서 조리 완료를 누르면 휴대폰 번호를 남긴 손님에게 조리 완료 알림톡이 바로 가요. 한 주문에 한 번만 자동으로 보내요.</p><p>잔액이 없으면 조리 완료는 그대로 되고 알림톡만 가지 않아요. 돈도 빠지지 않아요. 그 주문에는 빨간 ‘못 보냄 · 잔액 부족’이 붙어요.</p></InfoTooltip></span>}
      tools={action ? <button type="button" className={amButtonClass({ variant: "primary", size: "sm" })} disabled={disabled || !dirty} aria-busy={busy} onClick={save}>{busy ? "저장 중" : "저장"}</button> : undefined}>
      <AmOpsSettingRow htmlFor={`${prefix}-auto`} label="조리 완료를 누르면 자동 발송"
        description={connected ? "켜면 주방에서 조리 완료를 누르는 순간, 휴대폰 번호를 남긴 손님에게 보내요. 끄면 ‘알림톡 보내기’를 눌러 보내요." : "채널 연결과 안내 메시지 승인이 끝나야 실제로 보내져요."}>
        <SwitchPrimitive.Root id={`${prefix}-auto`} className="am-switch" checked={auto} disabled={disabled} onCheckedChange={setAuto}>
          <SwitchPrimitive.Thumb className="am-switch-thumb" />
        </SwitchPrimitive.Root>
      </AmOpsSettingRow>
      {auto && empty ? <div className="am-ops-srow-note"><p className="am-ops-warnline" role="status"><AlertTriangle aria-hidden="true" /><span>켜져 있지만 충전금이 없어 지금은 보내지지 않아요. 충전하면 바로 다시 보내요.</span></p></div> : null}
      <AmOpsSettingRow htmlFor={`${prefix}-low`} label="잔액이 얼마 안 남으면 알리기" description="주문·대기번호 화면과 대시보드에 띄워요.">
        <div id={`${prefix}-low`} className="am-ops-chips" role="group" aria-label="잔액이 얼마 안 남으면 알리기">
          {ALIMTALK_LOW_BALANCE_OPTIONS.map(option => <button key={option} type="button" aria-pressed={low === option} disabled={disabled} onClick={() => setLow(option)}>{option === 0 ? "끔" : `${option}건 남으면`}</button>)}
        </div>
      </AmOpsSettingRow>
      {!action ? <div className="am-ops-srow-note"><AmNotice tone="info" role="status">자동 발송은 사장님이 바꿀 수 있어요.</AmNotice></div> : null}
      {error ? <div className="am-ops-srow-note"><AmNotice tone="error" role="alert">{error}</AmNotice></div> : null}
    </AmOpsCard>
  </section>;
}
