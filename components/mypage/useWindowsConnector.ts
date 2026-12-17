"use client";

import { useEffect, useState } from "react";
import { isWindowsBrowser, isWindowsConnectorEnabled, WINDOWS_CONNECTOR_EVENT, windowsConnectorState, type WindowsConnectorState } from "@/lib/windows-connector";

/** The Windows connector as this browser sees it (매장 운영 › 설정 › 인쇄). */
export function useWindowsConnector(): WindowsConnectorState & { windows: boolean } {
  const [value, setValue] = useState<WindowsConnectorState & { windows: boolean }>({ enabled: false, status: "off", version: "", windows: false });
  useEffect(() => {
    const sync = () => {
      const current = windowsConnectorState();
      const enabled = isWindowsConnectorEnabled();
      setValue({ ...current, enabled, status: enabled ? (current.status === "off" ? "checking" : current.status) : "off", windows: isWindowsBrowser() });
    };
    sync();
    window.addEventListener(WINDOWS_CONNECTOR_EVENT, sync);
    return () => window.removeEventListener(WINDOWS_CONNECTOR_EVENT, sync);
  }, []);
  return value;
}
