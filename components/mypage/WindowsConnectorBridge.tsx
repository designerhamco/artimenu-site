"use client";

import { useEffect } from "react";
import { startWindowsConnectorBridge } from "@/lib/windows-connector";

/** Store-operations pages: links this browser to the Windows connector when it is turned on (lib/windows-connector.ts). */
export default function WindowsConnectorBridge() {
  useEffect(() => startWindowsConnectorBridge(), []);
  return null;
}
