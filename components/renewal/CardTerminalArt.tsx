import type { ReactNode } from "react";

export type CardTerminalArtKind = "standalone" | "pc" | "bluetooth" | "terminal";

/** Line drawings of the four card terminal kinds (canvas CardTerminal), shared by 설정 › 결제 and 이용가이드. */
export const CARD_TERMINAL_ART: Record<CardTerminalArtKind, ReactNode> = {
  standalone: <svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2"><rect x="16" y="8" width="32" height="48" rx="4" /><rect x="21" y="14" width="22" height="12" rx="1" /><path d="M22 33h4M30 33h4M38 33h4M22 40h4M30 40h4M38 40h4M22 47h4M30 47h4M38 47h4" /></svg>,
  pc: <svg width="84" height="64" viewBox="0 0 84 64" fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="8" width="48" height="32" rx="2" /><path d="M20 48h16M28 40v8" /><rect x="60" y="22" width="18" height="30" rx="3" /><path d="M64 28h10M52 44c4 0 6 4 8 4" /></svg>,
  bluetooth: <svg width="84" height="64" viewBox="0 0 84 64" fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="10" width="50" height="38" rx="4" /><circle cx="29" cy="44" r="1.5" fill="currentColor" /><rect x="62" y="26" width="16" height="22" rx="4" /><path d="M60 16c2-2 6-2 8 0M57 12c4-4 10-4 14 0" /></svg>,
  terminal: <svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2"><rect x="18" y="6" width="28" height="52" rx="4" /><rect x="22" y="12" width="20" height="26" rx="1" /><path d="M22 6V2h20v4" /><path d="M26 46h12M26 51h12" /></svg>,
};
