"use client";

import * as SwitchPrimitive from "@radix-ui/react-switch";
import { useEffect, useId, useRef, useState } from "react";
import { Volume2 } from "@/app/components/ui/site-icon";
import { amButtonClass, AmNotice } from "@/components/renewal";
import { AmOpsCard, AmOpsSettingRow, AmOpsSummary } from "@/components/renewal/AmOps";
import MenuEditorActionBar from "@/components/mypage/menu-editor/MenuEditorActionBar";
import OperationalNotifyGuide from "@/components/mypage/OperationalNotifyGuide";
import type { DashboardArrivalKind, DashboardBrowserNotificationPermission } from "@/lib/dashboard-arrival-alerts";
import { DEFAULT_OPERATIONAL_SOUND, OPERATIONAL_SOUND_CHANGED, getOperationalBrowserPermission, operationalSoundBlocked, playOperationalSound, readOperationalSound, requestOperationalNotifications, saveOperationalSound, stopOperationalSound, unlockOperationalSound, type OperationalSoundPreference } from "@/lib/operational-sound";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";

const TONES: Array<[OperationalSoundPreference["tone"], string]> = [["chime", "딩동 (맑은 안내음)"], ["bell", "벨 두 번"], ["beep", "짧은 삑"]];
const VOLUMES = [0, 25, 50, 75, 100] as const;
const REPEATS = [1, 3, 5] as const;
const NOUN: Record<DashboardArrivalKind, string> = { orders: "주문", calls: "호출" };
const RECEIVE: Record<DashboardArrivalKind, string> = { orders: "새 주문", calls: "호출" };

type Prefs = Partial<Record<DashboardArrivalKind, OperationalSoundPreference>>;
const PERMISSION_TEXT: Record<DashboardBrowserNotificationPermission, [string, "success" | "danger" | undefined]> = {
  granted: ["켜짐", "success"], default: ["아직 안 켬", undefined], denied: ["차단됨", "danger"], unsupported: ["지원 안 함", undefined],
};

function Toggle({ id, label, checked, disabled, onChange }: { id: string; label?: string; checked: boolean; disabled: boolean; onChange: (value: boolean) => void }) {
  return <SwitchPrimitive.Root id={id} aria-label={label} checked={checked} onCheckedChange={onChange} disabled={disabled} className="am-switch"><SwitchPrimitive.Thumb className="am-switch-thumb" /></SwitchPrimitive.Root>;
}

/**
 * 알림 · 소리 (이 기기), store-operations renewal C (OpsSubC5 15-3): what this device receives (새 주문 / 호출),
 * each kind's sound, one volume and repeat for both, a sound test, and the 다른 창 알림 state with 알림 켜기 or
 * 켜는 방법. Saved only in this browser (same keys as before); the browser prompt opens only from 알림 켜기.
 * `saveMode="inline"` puts 저장 in the card head, for pages that already own a bottom save bar (호출 설정).
 */
export default function OperationalSoundSettings({ menuSiteId, kinds, saveMode = "bar" }: { menuSiteId: string; kinds: DashboardArrivalKind[]; saveMode?: "bar" | "inline" }) {
  const [saved, setSaved] = useState<Prefs>({}), [draft, setDraft] = useState<Prefs>({});
  const [ready, setReady] = useState(false), [feedback, setFeedback] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const [pending, setPending] = useState(false), [permission, setPermission] = useState<DashboardBrowserNotificationPermission>("unsupported");
  const [asking, setAsking] = useState(false), [guide, setGuide] = useState(false), [soundBlocked, setSoundBlocked] = useState(false);
  const dirty = useRef(false), id = useId(), kindKey = kinds.join(",");
  useEffect(() => {
    let active = true; dirty.current = false;
    const sync = () => {
      if (!active) return;
      const next: Prefs = {};
      for (const kind of kindKey.split(",") as DashboardArrivalKind[]) next[kind] = readOperationalSound(menuSiteId, kind);
      setSaved(next); setPermission(getOperationalBrowserPermission()); setSoundBlocked(operationalSoundBlocked());
      if (!dirty.current) setDraft(next);
      setReady(true);
    };
    window.queueMicrotask(sync); window.addEventListener("focus", sync); window.addEventListener("storage", sync); window.addEventListener(OPERATIONAL_SOUND_CHANGED, sync);
    return () => { active = false; window.removeEventListener("focus", sync); window.removeEventListener("storage", sync); window.removeEventListener(OPERATIONAL_SOUND_CHANGED, sync); stopOperationalSound(); };
  }, [menuSiteId, kindKey]);

  const first = draft[kinds[0]] ?? DEFAULT_OPERATIONAL_SOUND;
  function change(kind: DashboardArrivalKind, value: Partial<OperationalSoundPreference>) {
    dirty.current = true; setDraft(old => ({ ...old, [kind]: { ...(old[kind] ?? DEFAULT_OPERATIONAL_SOUND), ...value } }));
  }
  /** Volume and repeat are one choice for the whole device. */
  function changeAll(value: Partial<OperationalSoundPreference>) {
    dirty.current = true;
    setDraft(old => Object.fromEntries(kinds.map(kind => [kind, { ...(old[kind] ?? DEFAULT_OPERATIONAL_SOUND), ...value }])) as Prefs);
  }
  function cancel() { dirty.current = false; setDraft(saved); }
  async function save() {
    if (pending) return;
    setPending(true);
    try {
      // The save press also wakes the sound, so the first alert after it can ring.
      if (kinds.some(kind => draft[kind]?.receiveEnabled)) setSoundBlocked(!await unlockOperationalSound());
      else stopOperationalSound();
      for (const kind of kinds) saveOperationalSound(menuSiteId, kind, draft[kind] ?? DEFAULT_OPERATIONAL_SOUND);
      dirty.current = false; setSaved(draft);
      setFeedback({ message: "알림 · 소리 설정을 이 브라우저에 저장했어요.", tone: "success" });
    } catch { setFeedback({ message: "알림 설정을 저장하지 못했습니다. 브라우저의 저장 공간 설정을 확인해 주세요.", tone: "error" }); }
    finally { setPending(false); }
  }
  async function askPermission() {
    setAsking(true);
    try { setPermission(await requestOperationalNotifications()); } finally { setAsking(false); }
  }
  async function preview(preference: OperationalSoundPreference) {
    const played = await playOperationalSound({ ...preference, enabled: true, volume: preference.volume || 100 });
    setSoundBlocked(!played);
    if (!played) setFeedback({ message: "소리를 재생하지 못했습니다. 브라우저의 소리 허용과 기기 음량을 확인해 주세요.", tone: "error" });
  }

  const changed = JSON.stringify(draft) !== JSON.stringify(saved);
  const locked = !ready || pending;
  const receiving = kinds.filter(kind => saved[kind]?.receiveEnabled).map(kind => RECEIVE[kind]);
  const [permissionText, permissionTone] = PERMISSION_TEXT[permission];
  const saveButton = (inline: boolean) => <button type="button" className={inline ? amButtonClass({ variant: "primary", size: "sm" }) : "am-btn am-btn-primary"} data-editor-save-action={inline ? undefined : true} disabled={locked || !changed} onClick={save}>{pending ? "저장 중…" : inline ? "알림 설정 저장" : "저장"}</button>;

  return <div className="am-ops-settings" data-summary="true" aria-busy={pending}>
    <ActionFeedbackToast message={feedback?.message} tone={feedback?.tone} eventKey={feedback} />
    <OperationalNotifyGuide open={guide} onOpenChange={setGuide} />
    <div className="am-ops-settings-cards">
      <AmOpsCard title="이 기기에서 받을 것" meta={<span className="am-ops-tag">이 브라우저에만 저장</span>} tools={saveMode === "inline" ? saveButton(true) : undefined} flush>
        {kinds.map(kind => <AmOpsSettingRow key={kind} htmlFor={`${id}-${kind}-receive`} label={RECEIVE[kind]}
          description={`켜면 ${NOUN[kind]} 화면을 열어 둔 동안 소리와 알림을 받아요`}>
          <Toggle id={`${id}-${kind}-receive`} checked={draft[kind]?.receiveEnabled ?? false} disabled={locked} onChange={receiveEnabled => change(kind, { receiveEnabled })} />
        </AmOpsSettingRow>)}
        <p className="am-ops-srow-note am-ops-muted">
          받지 않아도 새 {kinds.map(kind => NOUN[kind]).join(" · ")}은 화면에 항상 표시합니다.
          {kinds.length > 1 ? " 기기마다 따로 정해요. 주방 태블릿은 ‘새 주문’만, 홀 휴대폰은 ‘호출’만 켜 두는 식으로요." : ""}
        </p>
      </AmOpsCard>

      <AmOpsCard title="소리" flush>
        {kinds.map(kind => {
          const preference = draft[kind] ?? DEFAULT_OPERATIONAL_SOUND;
          return <AmOpsSettingRow key={kind} htmlFor={`${id}-${kind}-tone`} label={NOUN[kind]} description={`새 ${NOUN[kind]}이 들어오면 울려요`}>
            <span className="am-ops-actions">
              <Toggle id={`${id}-${kind}-sound`} label={`${NOUN[kind]} 소리 사용`} checked={preference.enabled} disabled={locked} onChange={enabled => change(kind, { enabled })} />
              <select id={`${id}-${kind}-tone`} className="am-select" value={preference.tone} disabled={locked || !preference.enabled} onChange={event => change(kind, { tone: event.target.value as OperationalSoundPreference["tone"] })}>
                {TONES.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
              </select>
              <button type="button" className={amButtonClass({ variant: "outline", size: "sm" })} disabled={!ready || !preference.enabled} onClick={() => preview(preference)}><Volume2 aria-hidden="true" />미리 듣기</button>
            </span>
          </AmOpsSettingRow>;
        })}
        <AmOpsSettingRow label={<span id={`${id}-volume`}>음량</span>} description="0이면 소리가 나지 않아요">
          <div className="am-segment" role="group" aria-labelledby={`${id}-volume`}>
            {VOLUMES.map(volume => <button key={volume} type="button" aria-pressed={first.volume === volume} disabled={locked} onClick={() => changeAll({ volume })}>{volume}</button>)}
          </div>
        </AmOpsSettingRow>
        <AmOpsSettingRow label={<span id={`${id}-repeat`}>반복</span>} description="한 번 알릴 때 울리는 횟수예요">
          <div className="am-segment" role="group" aria-labelledby={`${id}-repeat`}>
            {REPEATS.map(count => <button key={count} type="button" aria-pressed={first.repeat === count} disabled={locked} onClick={() => changeAll({ repeat: count })}>{count}번</button>)}
          </div>
        </AmOpsSettingRow>
        <AmOpsSettingRow label="소리 테스트" description="컴퓨터 음량 안에서의 크기예요. 작게 들리면 컴퓨터(윈도우 · 맥) 음량과 음소거도 확인해 주세요.">
          <button type="button" className={amButtonClass({ variant: "outline", size: "sm" })} disabled={!ready} onClick={() => preview(first)}><Volume2 aria-hidden="true" />소리 테스트</button>
        </AmOpsSettingRow>
      </AmOpsCard>

      <AmOpsCard title="다른 창을 볼 때 알림" meta={ready ? <span className="am-ops-chip" data-tone={permissionTone}>{permissionText}</span> : null} flush>
        <AmOpsSettingRow label="화면 오른쪽 아래 알림" description={`${kinds.map(kind => NOUN[kind]).join(" · ")} 화면이 뒤에 있어도 새 ${kinds.map(kind => NOUN[kind]).join(" · ")}을 알려요`}>
          {permission === "default" ? <button type="button" className={amButtonClass({ variant: "primary", size: "sm" })} disabled={!ready || asking} onClick={askPermission}>{asking ? "확인 중…" : "알림 켜기"}</button>
            : permission === "denied" ? <button type="button" className={amButtonClass({ variant: "outline", size: "sm" })} onClick={() => setGuide(true)}>켜는 방법 보기</button>
            : <span className="am-ops-muted">{permissionText}</span>}
        </AmOpsSettingRow>
        {permission === "denied" ? <div className="am-ops-srow-note"><AmNotice tone="error" role="status">이 브라우저에서 알림이 차단돼 있어요. 화면을 보고 있을 때의 소리와 숫자는 그대로 나오고, 다른 창을 볼 때만 못 받아요.</AmNotice></div>
          : permission === "unsupported" && ready ? <div className="am-ops-srow-note"><AmNotice tone="info" role="status">이 브라우저는 다른 창 알림을 지원하지 않아요. 화면을 보고 있을 때의 소리와 숫자는 그대로 나와요.</AmNotice></div>
          : permission === "default" ? <p className="am-ops-srow-note am-ops-muted">‘알림 켜기’를 누르면 브라우저가 한 번 물어봐요. ‘허용’을 눌러 주세요.</p> : null}
        {kinds.every(kind => !saved[kind]?.receiveEnabled) && permission === "granted" ? <p className="am-ops-srow-note am-ops-muted">위에서 받을 것을 켜야 알림이 와요.</p> : null}
      </AmOpsCard>
    </div>
    <AmOpsSummary title="지금 이 기기" rows={[
      ["소리", !kinds.some(kind => saved[kind]?.enabled && saved[kind]?.receiveEnabled) ? "꺼짐" : soundBlocked ? "화면을 한 번 눌러야 켜져요" : "켜짐"],
      ["다른 창 알림", permissionText],
      ["받는 것", receiving.length ? receiving.join(" · ") : "없음"],
      ["음량 · 반복", `${saved[kinds[0]]?.volume ?? 100} · ${saved[kinds[0]]?.repeat ?? 1}번`],
      ["이 설정은", "이 브라우저에만 저장돼요. 다른 기기는 그 기기에서 따로 정해요."],
    ]} />
    {saveMode === "bar" ? <MenuEditorActionBar appearance="renewal" dirty={changed} pending={pending} cancelLabel="수정 취소" cancelDescription="저장하지 않은 수정만 버리고 이 브라우저에 저장된 설정으로 돌아가요." onCancel={cancel}>
      {saveButton(false)}
    </MenuEditorActionBar> : null}
  </div>;
}
