/**
 * 설정 › 결제 › 카드 단말기 연결 (2026-12-17, canvas CardTerminal · CardTerminalMobile; user: "시안대로 만들기"):
 * which kind of card terminal the store uses, and the steps for that kind with what is already done on this device.
 * The kind is kept in this browser only, like the other device settings; without a choice it is guessed from where
 * the page runs (윈도우 연결 프로그램 → PC 리더기, 아티메뉴 앱 → 블루투스 리더기, otherwise 따로 쓰는 단말기).
 */

export const CARD_TERMINAL_KINDS = ["standalone", "pc", "bluetooth", "terminal"] as const;
export type CardTerminalKind = (typeof CARD_TERMINAL_KINDS)[number];

export const CARD_TERMINAL_KIND_KEY = "artimenu:card-terminal-kind";

export function parseCardTerminalKind(raw: unknown): CardTerminalKind | null {
  return typeof raw === "string" && (CARD_TERMINAL_KINDS as readonly string[]).includes(raw) ? raw as CardTerminalKind : null;
}

export function defaultCardTerminalKind(platform: "android" | "windows" | null): CardTerminalKind {
  return platform === "windows" ? "pc" : platform === "android" ? "bluetooth" : "standalone";
}

export const CARD_TERMINAL_KIND_EVENT = "artimenu-card-terminal-kind";

/** The kind saved in this browser, or null when none was picked (then the default for the device applies). */
export function storedCardTerminalKind(): CardTerminalKind | null {
  try {
    return parseCardTerminalKind(window.localStorage.getItem(CARD_TERMINAL_KIND_KEY));
  } catch {
    return null;
  }
}

/** Saves the choice; false when the browser refuses storage (the choice still applies until a reload). */
export function saveCardTerminalKind(kind: CardTerminalKind): boolean {
  try {
    window.localStorage.setItem(CARD_TERMINAL_KIND_KEY, kind);
    window.dispatchEvent(new Event(CARD_TERMINAL_KIND_EVENT));
    return true;
  } catch {
    return false;
  }
}

export type CardTerminalDevice = {
  /** Where the page runs: inside the ArtiMenu app, through the Windows connector, or a plain browser. */
  platform: "android" | "windows" | null;
  windowsBrowser: boolean;
  connector: "off" | "checking" | "connected" | "unreachable";
  /** This app or connector offers 카드 결제 연결. */
  canConnect: boolean;
  terminal: { name: string; testMode: boolean } | null;
};

export type CardTerminalStepId = "contract" | "connector" | "pcTerminal" | "vanApp" | "app" | "appTerminal" | "test";
export type CardTerminalStep = { id: CardTerminalStepId; done: boolean };

/** The steps for a kind, in order. 결제사 계약 and 시험 결제 are never marked done: this device cannot know them. */
export function cardTerminalSteps(kind: CardTerminalKind, device: CardTerminalDevice): CardTerminalStep[] {
  const connected = device.terminal !== null;
  switch (kind) {
    case "standalone": return [];
    case "pc": return [
      { id: "contract", done: false },
      { id: "connector", done: device.connector === "connected" },
      { id: "pcTerminal", done: device.platform === "windows" && connected },
      { id: "test", done: false },
    ];
    default: return [
      { id: "contract", done: false },
      { id: "vanApp", done: device.platform === "android" && connected },
      { id: "app", done: device.platform === "android" },
      { id: "appTerminal", done: device.platform === "android" && connected },
      { id: "test", done: false },
    ];
  }
}

/** The step to do now: the first open step after the last done one (계약 counts as done once a later step is), then 시험 결제. */
export function currentCardTerminalStep(steps: CardTerminalStep[]): CardTerminalStepId | null {
  if (steps.length === 0) return null;
  const lastDone = steps.reduce((index, step, i) => step.done ? i : index, -1);
  const next = steps.find((step, i) => i > lastDone && !step.done && step.id !== "test");
  if (next) return next.id;
  return lastDone >= 0 ? "test" : steps[0].id;
}

/** Whether the counter's 카드 결제 goes to a terminal by itself on this device. */
export function cardTerminalReady(device: CardTerminalDevice): boolean {
  return device.terminal !== null;
}

export type CardPaymentProviderState = "ready" | "preparing" | "planned";

/**
 * 연결되는 결제사 (2026-12-18, user: "설정 화면에 지원 결제사 목록 넣어줘"): ArtiMenu connects to a VAN's own program or
 * payment app, so the list is per VAN, not per reader model. Move a VAN to "ready" only after a real approval and
 * cancel went through with it.
 */
export const CARD_PAYMENT_PROVIDERS: readonly { id: string; name: string; state: CardPaymentProviderState }[] = [
  { id: "kis", name: "KIS정보통신", state: "preparing" },
  { id: "ksnet", name: "KSNET", state: "planned" },
  { id: "nice", name: "NICE정보통신", state: "planned" },
  { id: "kicc", name: "KICC", state: "planned" },
  { id: "kovan", name: "KOVAN", state: "planned" },
  { id: "smartro", name: "스마트로", state: "planned" },
];
