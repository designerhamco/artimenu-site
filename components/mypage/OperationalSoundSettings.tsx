"use client";

import * as SwitchPrimitive from "@radix-ui/react-switch";
import { useEffect, useId, useRef, useState } from "react";
import { Volume2 } from "@/app/components/ui/site-icon";
import { amButtonClass, AmNotice } from "@/components/renewal";
import { AmOpsCard, AmOpsSettingRow, AmOpsSummary } from "@/components/renewal/AmOps";
import MenuEditorActionBar from "@/components/mypage/menu-editor/MenuEditorActionBar";
import type { DashboardArrivalKind, DashboardBrowserNotificationPermission } from "@/lib/dashboard-arrival-alerts";
import { DEFAULT_OPERATIONAL_SOUND, OPERATIONAL_SOUND_CHANGED, enableOperationalAlerts, getOperationalBrowserPermission, readOperationalSound, saveOperationalSound, playOperationalSound, stopOperationalSound, type OperationalSoundPreference } from "@/lib/operational-sound";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";

const TONES: Array<[OperationalSoundPreference["tone"], string]> = [["chime", "효과음 1 · 맑은 안내음"], ["bell", "효과음 2 · 종소리"], ["beep", "효과음 3 · 짧은 알림"]];
const VOLUMES = [0, 25, 50, 75, 100] as const;
const REPEATS = [1, 3, 5] as const;

/**
 * 알림음, store-operations renewal B (OpsSubB canvas frame 13): one card of setting rows saved through the bottom save
 * bar, with the values in use on the right. Same browser-only storage, permission request and preview as before.
 */
/** `saveMode="inline"` puts 저장 in the card head, for pages that already own a bottom save bar (호출 설정). */
export default function OperationalSoundSettings({ menuSiteId, kind, saveMode = "bar" }: { menuSiteId: string; kind: DashboardArrivalKind; saveMode?: "bar" | "inline" }) {
  const [saved, setSaved] = useState(DEFAULT_OPERATIONAL_SOUND), [draft, setDraft] = useState(DEFAULT_OPERATIONAL_SOUND);
  const [ready, setReady] = useState(false), [feedback, setFeedback] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const [pending, setPending] = useState(false), [permission, setPermission] = useState<DashboardBrowserNotificationPermission>("unsupported");
  const dirty = useRef(false), id = useId(), noun = kind === "orders" ? "주문" : "호출";
  useEffect(() => {
    let active = true; dirty.current = false;
    const sync = () => { if (!active) return; const next = readOperationalSound(menuSiteId, kind); setSaved(next); setPermission(getOperationalBrowserPermission()); if (!dirty.current) setDraft(next); setReady(true); };
    window.queueMicrotask(sync); window.addEventListener("focus", sync); window.addEventListener("storage", sync); window.addEventListener(OPERATIONAL_SOUND_CHANGED, sync);
    return () => { active = false; window.removeEventListener("focus", sync); window.removeEventListener("storage", sync); window.removeEventListener(OPERATIONAL_SOUND_CHANGED, sync); stopOperationalSound(); };
  }, [menuSiteId, kind]);
  function change(value: Partial<OperationalSoundPreference>) { dirty.current = true; setDraft(old => ({ ...old, ...value })); }
  function cancel() { dirty.current = false; setDraft(saved); }
  async function save() {
    if (pending) return;
    setPending(true);
    try {
      const enabled = draft.receiveEnabled ? await enableOperationalAlerts(draft) : null;
      if (enabled) setPermission(enabled.permission);
      else stopOperationalSound();
      saveOperationalSound(menuSiteId, kind, draft); dirty.current = false; setSaved(draft);
      setFeedback({ message: `${noun} 알림·소리 설정을 이 브라우저에 저장했습니다.${enabled && !enabled.soundReady ? " 소리를 재생하려면 브라우저의 소리 허용과 기기 음량을 확인해 주세요." : ""}`, tone: "success" });
    } catch { setFeedback({ message: "알림 설정을 저장하지 못했습니다. 브라우저의 저장 공간 설정을 확인해 주세요.", tone: "error" }); }
    finally { setPending(false); }
  }
  const changed = JSON.stringify(draft) !== JSON.stringify(saved);
  const locked = !ready || pending;
  const toneLabel = (tone: OperationalSoundPreference["tone"]) => TONES.find(([key]) => key === tone)?.[1].split(" · ")[0] ?? tone;
  const saveButton = (inline: boolean) => <button type="button" className={inline ? amButtonClass({ variant: "primary", size: "sm" }) : "am-btn am-btn-primary"} data-editor-save-action={inline ? undefined : true} disabled={locked || !changed} onClick={save}>{pending ? "저장 중…" : inline ? "알림 설정 저장" : "저장"}</button>;
  return <div className="am-ops-settings" data-summary="true" aria-busy={pending}>
    <ActionFeedbackToast message={feedback?.message} tone={feedback?.tone} eventKey={feedback} />
    <div className="am-ops-settings-cards">
      <AmOpsCard title={`${noun} 알림·소리`} meta={<span className="am-ops-tag">이 브라우저에만 저장</span>} tools={saveMode === "inline" ? saveButton(true) : undefined} flush>
        <p className="am-ops-srow-note am-ops-muted">새 {noun}은 {noun} 내역 화면에 항상 표시합니다. 이 브라우저에서 받을 알림과 소리를 설정해 주세요.</p>
        <AmOpsSettingRow htmlFor={`${id}-receive`} label={<>새 {noun} 알림·소리 받기</>} description={`켜고 저장하면 ${noun} 내역 화면을 열어 둔 동안 브라우저 알림과 아래 안내음을 받아요`}>
          <SwitchPrimitive.Root id={`${id}-receive`} checked={draft.receiveEnabled} onCheckedChange={receiveEnabled => change({ receiveEnabled })} disabled={locked} className="am-switch"><SwitchPrimitive.Thumb className="am-switch-thumb" /></SwitchPrimitive.Root>
        </AmOpsSettingRow>
        {permission === "denied" ? <div className="am-ops-srow-note"><AmNotice tone="warning" role="status">브라우저 알림이 차단되어 있습니다. 화면의 새 접수 안내와 소리는 사용할 수 있습니다. 시스템 알림을 받으려면 브라우저의 사이트 알림을 허용해 주세요.</AmNotice></div>
          : permission === "unsupported" && ready ? <div className="am-ops-srow-note"><AmNotice tone="info" role="status">이 브라우저는 시스템 알림을 지원하지 않습니다. 화면의 새 접수 안내와 소리는 사용할 수 있습니다.</AmNotice></div> : null}
        <AmOpsSettingRow htmlFor={`${id}-sound`} label={`${noun} 알림음 사용`} description={`새 ${noun}이 들어오면 울려요`}>
          <SwitchPrimitive.Root id={`${id}-sound`} checked={draft.enabled} onCheckedChange={enabled => change({ enabled })} disabled={locked} className="am-switch"><SwitchPrimitive.Thumb className="am-switch-thumb" /></SwitchPrimitive.Root>
        </AmOpsSettingRow>
        <AmOpsSettingRow htmlFor={`${id}-tone`} label="알림음" description="미리 듣기로 소리를 확인할 수 있어요">
          <span className="am-ops-actions">
            <select id={`${id}-tone`} className="am-select" value={draft.tone} disabled={locked} onChange={event => change({ tone: event.target.value as OperationalSoundPreference["tone"] })}>
              {TONES.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
            </select>
            <button type="button" className={amButtonClass({ variant: "outline", size: "sm" })} disabled={!ready || !draft.enabled || draft.volume === 0} onClick={async () => { if (!await playOperationalSound(draft)) setFeedback({ message: "소리를 재생하지 못했습니다. 브라우저의 소리 허용과 기기 음량을 확인해 주세요.", tone: "error" }); }}><Volume2 aria-hidden="true" />미리 듣기</button>
          </span>
        </AmOpsSettingRow>
        <AmOpsSettingRow label={<span id={`${id}-volume`}>음량</span>} description="0이면 소리가 나지 않아요">
          <div className="am-segment" role="group" aria-labelledby={`${id}-volume`}>
            {VOLUMES.map(volume => <button key={volume} type="button" aria-pressed={draft.volume === volume} disabled={locked} onClick={() => change({ volume })}>{volume}</button>)}
          </div>
        </AmOpsSettingRow>
        <AmOpsSettingRow label={<span id={`${id}-repeat`}>반복</span>} description="한 번 알릴 때 울리는 횟수예요">
          <div className="am-segment" role="group" aria-labelledby={`${id}-repeat`}>
            {REPEATS.map(count => <button key={count} type="button" aria-pressed={draft.repeat === count} disabled={locked} onClick={() => change({ repeat: count })}>{count}번</button>)}
          </div>
        </AmOpsSettingRow>
        <p className="am-ops-srow-note am-ops-muted">다른 기기와 다른 종류의 알림 설정은 바뀌지 않습니다. {changed ? "변경한 내용은 저장 후 적용됩니다." : "이 브라우저에 저장된 설정입니다."}</p>
      </AmOpsCard>
    </div>
    <AmOpsSummary rows={[
      [`새 ${noun} 알림·소리`, saved.receiveEnabled ? "받음" : "받지 않음"],
      ["알림음", saved.enabled ? toneLabel(saved.tone) : "꺼짐"],
      ["음량", `${saved.volume}%`],
      ["반복", `${saved.repeat}번`],
    ]} />
    {saveMode === "bar" ? <MenuEditorActionBar appearance="renewal" dirty={changed} pending={pending} cancelLabel="수정 취소" cancelDescription="저장하지 않은 수정만 버리고 이 브라우저에 저장된 설정으로 돌아가요." onCancel={cancel}>
      {saveButton(false)}
    </MenuEditorActionBar> : null}
  </div>;
}
