"use client";

import { useSyncExternalStore } from "react";
import { getMenuPreviewAccessDevice, subscribeMenuPreviewAccess } from "@/lib/menu-preview-access-device";
import { getDisplayPhoneView } from "@/lib/display-preview";

// A string snapshot stays equal between renders until the phone is turned or resized.
const getSnapshot = () => `${getMenuPreviewAccessDevice()}:${window.innerWidth}:${window.innerHeight}`;
const getServerSnapshot = () => null;

/** null until the browser is known; then whether a phone is showing a Display, and how it is held. */
export function useDisplayPhoneView() {
  const snapshot = useSyncExternalStore(subscribeMenuPreviewAccess, getSnapshot, getServerSnapshot);
  if (snapshot === null) return null;
  const [device, width, height] = snapshot.split(":");
  return getDisplayPhoneView(device === "phone", Number(width), Number(height));
}
