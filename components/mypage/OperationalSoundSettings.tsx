"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Bell, MessageSquare, Volume2 } from "@/app/components/ui/site-icon";
import { ChevronDown } from "@/app/components/ui/site-arrow";
import { buildCounterShortcutScript, COUNTER_SHORTCUT_FILE_NAME } from "@/lib/kitchen-shortcut";
import { amButtonClass, AmNotice } from "@/components/renewal";
import { AmOpsCard, AmOpsSummary } from "@/components/renewal/AmOps";
import MenuEditorActionBar from "@/components/mypage/menu-editor/MenuEditorActionBar";
import OperationalNotifyGuide from "@/components/mypage/OperationalNotifyGuide";
import type { DashboardArrivalKind, DashboardBrowserNotificationPermission } from "@/lib/dashboard-arrival-alerts";
import { DEFAULT_OPERATIONAL_SOUND, OPERATIONAL_SOUND_CHANGED, getOperationalBrowserPermission, operationalSoundBlocked, playOperationalSound, readOperationalSound, requestOperationalNotifications, saveOperationalSound, stopOperationalSound, unlockOperationalSound, type OperationalSoundPreference } from "@/lib/operational-sound";
import ActionFeedbackToast from "@/components/ui/ActionFeedbackToast";

const TONES: Array<[OperationalSoundPreference["tone"], string]> = [["chime", "딩동 (맑은 안내음)"], ["bell", "벨 두 번"], ["beep", "짧은 삑"]];
const VOLUMES = [0, 25, 50, 75, 100] as const;
const REPEATS = [1, 3, 5] as const;
const NOUN: Record<DashboardArrivalKind, string> = { orders: "주문", calls: "호출", pickup: "대기번호" };
const RECEIVE: Record<DashboardArrivalKind, string> = { orders: "새 주문", calls: "호출", pickup: "준비된 대기번호" };

type Prefs = Partial<Record<DashboardArrivalKind, OperationalSoundPreference>>;
const PERMISSION_TEXT: Record<DashboardBrowserNotificationPermission, [string, "success" | "danger" | undefined]> = {
  granted: ["켜짐", "success"], default: ["아직 안 켬", undefined], denied: ["차단됨", "danger"], unsupported: ["지원 안 함", undefined],
};


/**
 * 알림 · 소리 (이 기기), store-operations renewal C (OpsSubC5 15-3): what this device receives (새 주문 / 호출),
 * each kind's sound, one volume and repeat for both, a sound test, and the 다른 창 알림 state with 알림 켜기 or
 * 켜는 방법. Saved only in this browser (same keys as before); the browser prompt opens only from 알림 켜기.
 * `saveMode="inline"` puts 저장 in the card head, for pages that already own a bottom save bar (호출 설정).
 */
function downloadCounterShortcut(menuSiteId: string) {
  const script = buildCounterShortcutScript(new URL(`/mypage/menus/${menuSiteId}/orders`, window.location.origin).toString());
  const href = URL.createObjectURL(new Blob([script], { type: "application/octet-stream" }));
  const link = document.createElement("a");
  link.href = href;
  link.download = COUNTER_SHORTCUT_FILE_NAME;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export default function OperationalSoundSettings({ menuSiteId, kinds, saveMode = "bar", acceptReminder }: {
  menuSiteId: string; kinds: DashboardArrivalKind[]; saveMode?: "bar" | "inline";
  /** 접수 안 된 주문 다시 알리기 (2026-12-13, user: "알림소리에 왜 다시 알리기가 없어?"): a store setting saved with 주문 받는
   *  방식, shown here with its current value and a link to change it. */
  acceptReminder?: { autoAccept: boolean; minutes: number; href: string };
}) {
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
      setFeedback({ message: "알림 · 소리 설정을 저장했어요.", tone: "success" });
    } catch { setFeedback({ message: "알림 설정을 저장하지 못했어요. 브라우저의 저장 공간 설정을 확인해 주세요.", tone: "error" }); }
    finally { setPending(false); }
  }
  async function askPermission() {
    setAsking(true);
    try { setPermission(await requestOperationalNotifications()); } finally { setAsking(false); }
  }
  async function preview(preference: OperationalSoundPreference) {
    const played = await playOperationalSound({ ...preference, enabled: true, volume: preference.volume || 100 });
    setSoundBlocked(!played);
    if (!played) setFeedback({ message: "소리를 재생하지 못했어요. 브라우저의 소리 허용과 기기 음량을 확인해 주세요.", tone: "error" });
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
      {/* Said once here instead of "이 기기" in every title (2026-12-15, user: "'이 기기'라는 문구가 거슬려"). */}
      <AmNotice tone="info">알림과 소리는 지금 쓰는 태블릿·컴퓨터에만 적용돼요. 다른 기기는 그 기기에서 따로 설정해 주세요.</AmNotice>
      {/* OpsSubC5 15-3: check cards for what this device receives, one line per sound, volume chips beside 소리 테스트. */}
      <AmOpsCard title="받을 알림" tools={saveMode === "inline" ? saveButton(true) : undefined}>
        <div className="am-ops-nt-rcv">
          {kinds.map(kind => <label key={kind} data-on={draft[kind]?.receiveEnabled ? "" : undefined}>
            <input id={`${id}-${kind}-receive`} type="checkbox" checked={draft[kind]?.receiveEnabled ?? false} disabled={locked} onChange={event => change(kind, { receiveEnabled: event.target.checked })} />
            <span>{RECEIVE[kind]}<small>소리 · 알림</small></span>
          </label>)}
        </div>
        <p className="am-ops-nt-tip"><MessageSquare aria-hidden="true" /><span>
          받지 않아도 새 {kinds.map(kind => NOUN[kind]).join(" · ")}은 화면에 항상 표시해요.
          {kinds.length > 1 ? " 주방 태블릿은 ‘새 주문’만, 홀 휴대폰은 ‘호출’만 켜 두는 식으로 나눠 쓸 수 있어요." : ""}
        </span></p>
      </AmOpsCard>

      <AmOpsCard title="소리">
        {kinds.map(kind => {
          const preference = draft[kind] ?? DEFAULT_OPERATIONAL_SOUND;
          return <div key={kind} className="am-ops-nt-snd">
            <label htmlFor={`${id}-${kind}-tone`}>{NOUN[kind]}</label>
            <select id={`${id}-${kind}-tone`} className="am-select" aria-label={`${NOUN[kind]} 소리`} value={preference.enabled ? preference.tone : "off"} disabled={locked}
              onChange={event => change(kind, event.target.value === "off" ? { enabled: false } : { enabled: true, tone: event.target.value as OperationalSoundPreference["tone"] })}>
              {TONES.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
              <option value="off">소리 끔</option>
            </select>
            <button type="button" className={amButtonClass({ variant: "outline", size: "sm" })} disabled={!ready || !preference.enabled} onClick={() => preview(preference)} aria-label={`${NOUN[kind]} 소리 미리 듣기`}><Volume2 aria-hidden="true" /><span className="am-ops-nt-sndtext">미리 듣기</span></button>
          </div>;
        })}
        <div className="am-ops-nt-row">
          <b id={`${id}-volume`}>음량</b>
          <div className="am-ops-chips" role="group" aria-labelledby={`${id}-volume`}>
            {VOLUMES.map(volume => <button key={volume} type="button" aria-pressed={first.volume === volume} disabled={locked} onClick={() => changeAll({ volume })}>{volume}</button>)}
          </div>
          <button type="button" className={amButtonClass({ variant: "primary", size: "sm" })} disabled={!ready} onClick={() => preview(first)}><Volume2 aria-hidden="true" />소리 테스트</button>
        </div>
        <div className="am-ops-nt-row">
          <b id={`${id}-repeat`}>반복<small>한 번 알릴 때 울리는 횟수</small></b>
          <div className="am-ops-chips" role="group" aria-labelledby={`${id}-repeat`}>
            {REPEATS.map(count => <button key={count} type="button" aria-pressed={first.repeat === count} disabled={locked} onClick={() => changeAll({ repeat: count })}>{count}번</button>)}
          </div>
        </div>
        {acceptReminder && kinds.includes("orders") ? <div className="am-ops-nt-row">
          <b>접수 안 된 주문 다시 알리기<small>{acceptReminder.autoAccept ? "자동 접수가 켜져 있어서 쓰지 않아요 · 자동 접수를 끄면 고를 수 있어요" : "접수하지 않은 주문이 있으면 소리를 다시 울려요 · 매장 전체 설정"}</small></b>
          <span className="am-ops-nt-value">{acceptReminder.autoAccept ? "쓰지 않음" : acceptReminder.minutes ? `${acceptReminder.minutes}분마다` : "끔"}
            <a className="am-ops-link" href={acceptReminder.href}>바꾸러 가기</a></span>
        </div> : null}
        <p className="am-ops-nt-tip"><Volume2 aria-hidden="true" /><span>컴퓨터 음량 안에서의 크기예요. 작게 들리면 컴퓨터(윈도우 · 맥) 음량과 음소거도 확인해 주세요. 0이면 소리가 나지 않아요.</span></p>
        {kinds.includes("orders") ? <details className="am-ops-nt-fold">
          <summary>새로고침해도 소리가 꺼지지 않게 <span className="am-ops-muted">(선택 · 윈도우)</span><ChevronDown aria-hidden="true" /></summary>
          <p className="am-ops-nt-fold-lead">브라우저는 새로 열거나 새로고침하면 화면을 한 번 누르기 전까지 소리를 막아요. 카운터 컴퓨터에서 이 바로가기로 열면 누르지 않아도 바로 소리가 나요.</p>
          <ol className="am-ops-nt-steps">
            <li>아래 버튼으로 <code>{COUNTER_SHORTCUT_FILE_NAME}</code>를 받아 바탕화면에 두고 두 번 눌러요. ‘위험할 수 있는 파일’ 안내가 나오면 ‘유지’ 또는 ‘실행’을 눌러요.</li>
            <li>열린 카운터 창에서 처음 한 번만 로그인해요. 이 창에서는 ‘소리가 꺼져 있어요’ 띠가 나오지 않아요.</li>
            <li>컴퓨터를 켤 때마다 저절로 열리게 하려면, 윈도우 키 + R → <code>shell:startup</code> → 열린 폴더에 이 파일을 넣어요.</li>
          </ol>
          <button type="button" className={amButtonClass({ variant: "outline", size: "sm" })} onClick={() => downloadCounterShortcut(menuSiteId)}>
            카운터용 바로가기 받기
          </button>
        </details> : null}
      </AmOpsCard>

      <AmOpsCard title="다른 창을 볼 때 알림" meta={ready ? <span className="am-ops-nt-state" data-tone={permissionTone}>{permissionText}</span> : null}>
        <div className="am-ops-nt-row" data-first="">
          <b>화면 오른쪽 아래 알림<small>{`${kinds.map(kind => NOUN[kind]).join(" · ")} 화면이 뒤에 있어도 새 ${kinds.map(kind => NOUN[kind]).join(" · ")}을 알려요`}</small></b>
          {permission === "default" ? <button type="button" className={amButtonClass({ variant: "primary", size: "sm" })} disabled={!ready || asking} onClick={askPermission}>{asking ? "확인 중…" : "알림 켜기"}</button> : null}
        </div>
        {permission === "denied" ? <div className="am-ops-nt-blocked" role="status"><Bell aria-hidden="true" />
            <span>이 브라우저에서 알림이 차단돼 있어요. 화면을 보고 있을 때의 소리와 숫자는 그대로 나오고, 다른 창을 볼 때만 못 받아요.</span>
            <button type="button" onClick={() => setGuide(true)}>켜는 방법 보기</button></div>
          : permission === "unsupported" && ready ? <AmNotice tone="info" role="status">이 브라우저는 다른 창 알림을 지원하지 않아요. 화면을 보고 있을 때의 소리와 숫자는 그대로 나와요.</AmNotice>
          : permission === "default" ? <p className="am-ops-nt-tip"><span>‘알림 켜기’를 누르면 브라우저가 한 번 물어봐요. ‘허용’을 눌러 주세요.</span></p> : null}
        {kinds.every(kind => !saved[kind]?.receiveEnabled) && permission === "granted" ? <p className="am-ops-nt-tip"><span>위에서 받을 것을 켜야 알림이 와요.</span></p> : null}
      </AmOpsCard>
    </div>
    <AmOpsSummary title="지금 적용 중" rows={[
      ["소리", !kinds.some(kind => saved[kind]?.enabled && saved[kind]?.receiveEnabled) ? "꺼짐" : soundBlocked ? "화면을 한 번 눌러야 켜져요" : "켜짐"],
      // Allowed by the browser but nothing chosen above: say so, so 켜짐 does not read as "alerts will come".
      ["다른 창 알림", permission === "granted" && !receiving.length ? `${permissionText} · 받을 것 없음` : permissionText],
      ["받는 것", receiving.length ? receiving.join(" · ") : "없음"],
      ["음량 · 반복", `${saved[kinds[0]]?.volume ?? 100} · ${saved[kinds[0]]?.repeat ?? 1}번`],
    ]} />
    {saveMode === "bar" ? <MenuEditorActionBar appearance="renewal" dirty={changed} pending={pending} cancelLabel="수정 취소" cancelDescription="저장하지 않은 수정만 버리고 저장된 설정으로 돌아가요." onCancel={cancel}>
      {saveButton(false)}
    </MenuEditorActionBar> : null}
  </div>;
}
