import { parseReceiptPaper, type ReceiptPaper } from "@/lib/receipt-paper";

/**
 * 주방용 바로가기 (Windows): a .bat file that opens this menu's kitchen screen in its own Chrome window (Edge when
 * Chrome is not installed) with --kiosk-printing, so slips go straight to the default printer without the print
 * dialog. The window uses its own browser profile, so only this kitchen window prints silently and the owner's
 * everyday browser keeps the dialog; the person signs in once in that window. The address carries the print settings
 * (`print=auto`, `paper`) because that profile starts with empty browser storage. The window keeps working while other
 * windows cover it (2026-12-14, user: printing stopped while the everyday ArtiMenu window was in front): Chrome would
 * otherwise treat a covered window as hidden and hold its checks and print() until it comes forward. A minimized
 * window is still hidden.
 */
export const KITCHEN_SHORTCUT_FILE_NAME = "artimenu-kitchen.bat";

export function kitchenShortcutUrl(origin: string, kitchenPath: string, paper: ReceiptPaper): string {
  const url = new URL(kitchenPath, origin);
  url.searchParams.set("print", "auto");
  url.searchParams.set("paper", paper);
  return url.toString();
}

/** Plain ASCII with CRLF line ends so cmd.exe reads it on every Windows code page. */
export function buildKitchenShortcutScript(url: string): string {
  if (!/^https?:\/\/[A-Za-z0-9.:/?=&_~%-]+$/.test(url)) throw new Error("Unsafe kitchen shortcut address");
  return [
    "@echo off",
    "rem ArtiMenu kitchen window: order slips print without the print dialog.",
    "rem Uses its own browser profile, so your other browser windows are not affected.",
    'set "PROFILE=%LOCALAPPDATA%\\ArtiMenu\\KitchenBrowser"',
    'set "BROWSER=msedge"',
    'reg query "HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\chrome.exe" >nul 2>&1 && set "BROWSER=chrome"',
    'reg query "HKCU\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\chrome.exe" >nul 2>&1 && set "BROWSER=chrome"',
    `start "" %BROWSER% --user-data-dir="%PROFILE%" --kiosk-printing --disable-backgrounding-occluded-windows --disable-background-timer-throttling --disable-renderer-backgrounding --no-first-run --no-default-browser-check "${url.replace(/%/g, "%%")}"`,
    "",
  ].join("\r\n");
}

/** Reads `print=auto` / `paper` from a kitchen address opened by the shortcut. */
export function readKitchenShortcutParams(search: string): { autoPrint: boolean; paper: ReceiptPaper | null } {
  const params = new URLSearchParams(search);
  const paper = params.get("paper");
  return { autoPrint: params.get("print") === "auto", paper: paper === null ? null : parseReceiptPaper(paper) };
}
