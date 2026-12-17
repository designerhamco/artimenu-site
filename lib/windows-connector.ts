import { NATIVE_CARD_RESULT_EVENT, NATIVE_PRINT_RESULT_EVENT, NATIVE_PRINTER_CHANGED_EVENT } from "@/lib/native-app";
import type { ReceiptDocument } from "@/lib/receipt-document";

/**
 * The ArtiMenu Windows connector (windows-connector/, docs/windows-connector.md) runs on the store's PC and answers
 * http://127.0.0.1:27183 for this site only. When it is turned on in this browser (매장 운영 › 설정 › 인쇄) and
 * answers, the store-operations pages get the same `window.ArtiMenuNative` bridge as inside the Android app, so
 * receipts print without the dialog and card payments go to the PC's card terminal with no other change.
 * The site draws each receipt itself (lib/receipt-raster.ts) and sends ready ESC/POS bytes.
 */
export const WINDOWS_CONNECTOR_ORIGIN = "http://127.0.0.1:27183";
/** Where stores download the program (시범 1.0.0, unsigned; docs/windows-connector.md#배포); null hides 프로그램 받기. */
export const WINDOWS_CONNECTOR_DOWNLOAD: string | null = "/downloads/artimenu-connector.exe";
export const WINDOWS_CONNECTOR_EVENT = "artimenu-windows-connector";
const ENABLED_KEY = "artimenu:windows-connector";
const POLL_MS = 5_000;
const STATUS_TIMEOUT_MS = 2_500;

export type WindowsConnectorState = { enabled: boolean; status: "off" | "checking" | "connected" | "unreachable"; version: string };

type ConnectorStatus = {
  app?: string;
  version?: string;
  printer?: Record<string, unknown>;
  card?: Record<string, unknown>;
};

let state: WindowsConnectorState = { enabled: false, status: "off", version: "" };
let lastStatus: ConnectorStatus | null = null;
let bridgeObject: Record<string, unknown> | null = null;

export function windowsConnectorState(): WindowsConnectorState {
  return state;
}

function setState(next: WindowsConnectorState) {
  if (next.enabled === state.enabled && next.status === state.status && next.version === state.version) return;
  state = next;
  window.dispatchEvent(new Event(WINDOWS_CONNECTOR_EVENT));
}

export function isWindowsConnectorEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(ENABLED_KEY) === "1";
  } catch {
    return false;
  }
}

/** Turns the connector on or off for this browser; false when the browser refused to store it. */
export function setWindowsConnectorEnabled(on: boolean): boolean {
  let stored = true;
  try {
    if (on) window.localStorage.setItem(ENABLED_KEY, "1"); else window.localStorage.removeItem(ENABLED_KEY);
  } catch {
    stored = false;
  }
  window.dispatchEvent(new Event(WINDOWS_CONNECTOR_EVENT));
  return stored;
}

/** True on a Windows browser, where the connector can run. */
export function isWindowsBrowser(): boolean {
  return typeof navigator !== "undefined" && /Windows/i.test(navigator.userAgent);
}

async function connectorFetch(path: string, init?: RequestInit & { timeoutMs?: number }): Promise<Response> {
  const controller = new AbortController();
  const timer = init?.timeoutMs ? window.setTimeout(() => controller.abort(), init.timeoutMs) : undefined;
  try {
    return await fetch(WINDOWS_CONNECTOR_ORIGIN + path, { ...init, signal: controller.signal, cache: "no-store", credentials: "omit" });
  } finally {
    if (timer) window.clearTimeout(timer);
  }
}

function postJSON(path: string, body: unknown): Promise<Response> {
  return connectorFetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}

/** The answer printerInfo() / cardTerminalInfo() give, in the Android app's shape. */
export function connectorInfoJson(part: Record<string, unknown> | undefined): string {
  return JSON.stringify(part && part.configured === true ? part : { configured: false });
}

function windowsBridge() {
  if (bridgeObject) return bridgeObject;
  const dispatchCard = (jobId: string, detail: Record<string, unknown>) =>
    window.dispatchEvent(new CustomEvent(NATIVE_CARD_RESULT_EVENT, { detail: { ...detail, jobId } }));
  const runCard = (path: string, jobId: string, request: string) => {
    let body: unknown;
    try { body = JSON.parse(request); } catch { body = {}; }
    postJSON(path, body)
      .then(response => response.json() as Promise<Record<string, unknown>>)
      .then(result => dispatchCard(jobId, result))
      .catch(() => dispatchCard(jobId, { ok: false, message: "연결 프로그램이 응답하지 않아요. 카드 단말기에서 처리됐는지 확인해 주세요." }));
  };
  const openSettings = () => { window.open(`${WINDOWS_CONNECTOR_ORIGIN}/`, "artimenu-connector"); };
  bridgeObject = {
    platform: () => "windows",
    version: () => lastStatus?.version ?? "",
    printerInfo: () => connectorInfoJson(lastStatus?.printer),
    print: (jobId: string, documents: string) => {
      const finish = (ok: boolean, message?: string) =>
        window.dispatchEvent(new CustomEvent(NATIVE_PRINT_RESULT_EVENT, { detail: { jobId, ok, message } }));
      (async () => {
        const { renderReceiptEscPos, bytesToBase64 } = await import("@/lib/receipt-raster");
        const parsed = JSON.parse(documents) as ReceiptDocument[];
        const receipts = [];
        for (const document of parsed) receipts.push(bytesToBase64(await renderReceiptEscPos(document)));
        const response = await postJSON("/v1/print", { receipts });
        const result = await response.json() as { ok?: boolean; message?: string };
        finish(result.ok === true, result.message);
      })().catch(() => finish(false, "연결 프로그램이 응답하지 않아요. PC에서 아티메뉴 연결 프로그램이 켜져 있는지 확인해 주세요."));
    },
    openPrinterSettings: openSettings,
    cardTerminalInfo: () => connectorInfoJson(lastStatus?.card),
    payByCard: (jobId: string, request: string) => runCard("/v1/card/pay", jobId, request),
    cancelCardPayment: (jobId: string, request: string) => runCard("/v1/card/cancel", jobId, request),
    openCardTerminalSettings: openSettings,
  };
  return bridgeObject;
}

type BridgeWindow = Window & { ArtiMenuNative?: unknown };

function install() {
  const target = window as BridgeWindow;
  if (target.ArtiMenuNative && target.ArtiMenuNative !== bridgeObject) return; // inside the Android app: leave it
  target.ArtiMenuNative = windowsBridge();
}

function uninstall() {
  const target = window as BridgeWindow;
  if (bridgeObject && target.ArtiMenuNative === bridgeObject) delete target.ArtiMenuNative;
}

async function check(): Promise<void> {
  if (!isWindowsConnectorEnabled()) {
    const wasInstalled = (window as BridgeWindow).ArtiMenuNative === bridgeObject && bridgeObject !== null;
    uninstall();
    lastStatus = null;
    setState({ enabled: false, status: "off", version: "" });
    if (wasInstalled) window.dispatchEvent(new Event(NATIVE_PRINTER_CHANGED_EVENT));
    return;
  }
  if (state.status === "off") setState({ enabled: true, status: "checking", version: "" });
  let status: ConnectorStatus | null = null;
  try {
    const response = await connectorFetch("/v1/status", { timeoutMs: STATUS_TIMEOUT_MS });
    const body = await response.json() as ConnectorStatus;
    if (body.app === "artimenu-connector") status = body;
  } catch {
    status = null;
  }
  const before = JSON.stringify(lastStatus);
  lastStatus = status;
  if (status) {
    install();
    setState({ enabled: true, status: "connected", version: status.version ?? "" });
  } else {
    uninstall();
    setState({ enabled: true, status: "unreachable", version: "" });
  }
  if (JSON.stringify(status) !== before) window.dispatchEvent(new Event(NATIVE_PRINTER_CHANGED_EVENT));
}

/**
 * Keeps the bridge in step with the connector while a store-operations page is open: checks now, every 5 seconds
 * while the page is visible, and when it is turned on or off. Nothing is asked of the PC while it is off, so a
 * browser never sees the local-network permission prompt unless the person turned the connector on.
 */
export function startWindowsConnectorBridge(): () => void {
  let stopped = false;
  let running = false;
  const run = () => {
    if (stopped || running || document.hidden) return;
    running = true;
    check().finally(() => { running = false; });
  };
  run();
  const timer = window.setInterval(run, POLL_MS);
  const onVisible = () => { if (!document.hidden) run(); };
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener(WINDOWS_CONNECTOR_EVENT, run);
  return () => {
    stopped = true;
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener(WINDOWS_CONNECTOR_EVENT, run);
  };
}
