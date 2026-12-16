import { getDashboardBrowserNotificationPreferenceKey, type DashboardArrivalKind, type DashboardBrowserNotificationPermission } from "./dashboard-arrival-alerts";

export type OperationalSoundPreference = { receiveEnabled: boolean; enabled: boolean; tone: "chime" | "bell" | "beep"; volume: number; repeat: 1 | 3 | 5 };
/** A browser that never chose starts with every kind on (2026-12-15); a saved choice is kept as it is. */
export const DEFAULT_OPERATIONAL_SOUND: OperationalSoundPreference = { receiveEnabled: true, enabled: true, tone: "chime", volume: 100, repeat: 1 };
export const OPERATIONAL_SOUND_CHANGED = "artimenu:operational-sound-changed";
export function operationalSoundKey(menuSiteId: string, kind: DashboardArrivalKind) { return `artimenu:operation-sound:${menuSiteId}:${kind}`; }
export function normalizeOperationalSound(value: unknown): OperationalSoundPreference {
  const p = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return { receiveEnabled: p.receiveEnabled === true, enabled: p.enabled !== false, tone: p.tone === "bell" || p.tone === "beep" ? p.tone : "chime",
    volume: typeof p.volume === "number" && Number.isFinite(p.volume) ? Math.max(0, Math.min(100, Math.round(p.volume / 25) * 25)) : 100,
    repeat: p.repeat === 3 || p.repeat === 5 ? p.repeat : 1 };
}
export function readOperationalSound(menuSiteId: string, kind: DashboardArrivalKind): OperationalSoundPreference {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(operationalSoundKey(menuSiteId, kind)) ?? "null");
    const preference = normalizeOperationalSound(raw);
    // Keep the existing opt-in when moving the old history-screen control into settings.
    if (!raw || typeof raw !== "object" || !("receiveEnabled" in raw)) {
      const legacy = window.localStorage.getItem(getDashboardBrowserNotificationPreferenceKey({ menuSiteId, kind }));
      // Never chosen on this browser: on. An older explicit choice still decides.
      preference.receiveEnabled = legacy === null ? true : legacy === "enabled";
    }
    return preference;
  }
  catch { return { ...DEFAULT_OPERATIONAL_SOUND }; }
}
export function saveOperationalSound(menuSiteId: string, kind: DashboardArrivalKind, value: OperationalSoundPreference) {
  window.localStorage.setItem(operationalSoundKey(menuSiteId, kind), JSON.stringify(normalizeOperationalSound(value)));
  window.dispatchEvent(new Event(OPERATIONAL_SOUND_CHANGED));
}

let audioContext: AudioContext | null = null;
let playing: OscillatorNode[] = [];
/** This module only accesses audio in explicit client calls; no audio runs while rendering. */
export function stopOperationalSound() {
  playing.forEach(node => { try { node.stop(); } catch { /* Already completed. */ } });
  playing = [];
}
function sharedAudioContext() {
  if (!audioContext || audioContext.state === "closed") audioContext = new window.AudioContext();
  return audioContext;
}
/**
 * Chrome and Edge refuse sound until the page has been pressed once (no prompt). True while that is so; then the
 * screens show "눌러서 소리 켜기". Uses the user-activation flag first so no audio context is made just to look.
 */
export function operationalSoundBlocked(): boolean {
  try {
    // Ask the audio itself (2026-12-15, user: "새로고침하면 계속 나오고"): Chrome lets a site it trusts start sound
    // without a press, and then a new audio context is already running, so no band is needed.
    const activation = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
    if (activation?.hasBeenActive) return false;
    return sharedAudioContext().state !== "running";
  } catch { return false; }
}
/** Call from a press: wakes the shared audio so later alerts can sound. */
export async function unlockOperationalSound(): Promise<boolean> {
  try {
    const context = sharedAudioContext();
    if (context.state === "suspended") await context.resume();
    return context.state === "running";
  } catch { return false; }
}
export async function playOperationalSound(preference: OperationalSoundPreference): Promise<boolean> {
  const p = normalizeOperationalSound(preference);
  if (!p.enabled || p.volume === 0) return true;
  try {
    audioContext = sharedAudioContext();
    if (audioContext.state === "suspended") await audioContext.resume();
    if (audioContext.state !== "running") return false;
    stopOperationalSound();
    const context = audioContext;
    const frequencies = p.tone === "bell" ? [880, 1174.66] : p.tone === "beep" ? [740] : [659.25, 783.99];
    for (let repeat = 0; repeat < p.repeat; repeat++) frequencies.forEach((frequency, index) => {
      const start = context.currentTime + repeat * 0.9 + index * 0.18;
      const gain = context.createGain(), oscillator = context.createOscillator();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.18 * p.volume / 100, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.4);
      gain.connect(context.destination); oscillator.type = "sine"; oscillator.frequency.setValueAtTime(frequency, start);
      oscillator.connect(gain); playing.push(oscillator);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); playing = playing.filter(node => node !== oscillator); };
      oscillator.start(start); oscillator.stop(start + 0.42);
    });
    return true;
  } catch { return false; }
}

export function getOperationalBrowserPermission(): DashboardBrowserNotificationPermission {
  return "Notification" in window ? window.Notification.permission : "unsupported";
}
/** Asks the browser once, only from a press on 알림 켜기 (never on page load). */
export async function requestOperationalNotifications(): Promise<DashboardBrowserNotificationPermission> {
  let permission = getOperationalBrowserPermission();
  try { if (permission === "default") permission = await window.Notification.requestPermission(); }
  catch { permission = getOperationalBrowserPermission(); }
  return permission;
}

/** 다른 창 알림 ask card: 나중에 hides it on this browser for 7 days. */
export const OPERATIONAL_NOTIFY_ASK_KEY = "artimenu:operation-notify-ask-until";
export const OPERATIONAL_NOTIFY_ASK_SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;
export function notifyAskSnoozed(until: string | null, now: number) {
  const value = Number(until);
  return Number.isFinite(value) && value > now;
}
export function readNotifyAskSnoozed(now = Date.now()) {
  try { return notifyAskSnoozed(window.localStorage.getItem(OPERATIONAL_NOTIFY_ASK_KEY), now); } catch { return false; }
}
export function snoozeNotifyAsk(now = Date.now()) {
  try { window.localStorage.setItem(OPERATIONAL_NOTIFY_ASK_KEY, String(now + OPERATIONAL_NOTIFY_ASK_SNOOZE_MS)); } catch { /* The card simply shows again. */ }
}

export type OperationalBrowser = "chrome" | "edge" | "safari" | "samsung";
/** Which "켜는 방법" tab opens first. Order matters: Edge and Samsung Internet also say Chrome, Chrome also says Safari. */
export function detectOperationalBrowser(userAgent: string): OperationalBrowser {
  if (/SamsungBrowser/i.test(userAgent)) return "samsung";
  if (/Edg\//i.test(userAgent)) return "edge";
  if (/Chrome|CriOS/i.test(userAgent)) return "chrome";
  if (/Safari/i.test(userAgent)) return "safari";
  return "chrome";
}
