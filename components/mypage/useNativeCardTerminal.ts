"use client";

import { useEffect, useState } from "react";
import { canOpenNativeCardTerminalSettings, isNativeApp, nativeCardTerminal, NATIVE_PRINTER_CHANGED_EVENT, type NativeCardTerminalInfo } from "@/lib/native-app";

/**
 * The payment app connected in the ArtiMenu Android app (카드 결제 연결), kept current when the person comes back
 * from the app's settings. `canConnect` = this app version offers 카드 결제 연결 at all.
 */
export function useNativeCardTerminal(): { inApp: boolean; canConnect: boolean; terminal: NativeCardTerminalInfo | null } {
  const [state, setState] = useState<{ inApp: boolean; canConnect: boolean; terminal: NativeCardTerminalInfo | null }>({ inApp: false, canConnect: false, terminal: null });
  useEffect(() => {
    const sync = () => setState({ inApp: isNativeApp(), canConnect: canOpenNativeCardTerminalSettings(), terminal: nativeCardTerminal() });
    sync();
    window.addEventListener(NATIVE_PRINTER_CHANGED_EVENT, sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.removeEventListener(NATIVE_PRINTER_CHANGED_EVENT, sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  return state;
}
