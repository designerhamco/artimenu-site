"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Key the design editor window writes after a successful save; the 디자인 tab refreshes when it changes. */
export const DESIGN_SAVED_STORAGE_KEY = "artimenu:design-saved";

export default function DesignSavedRefresher() {
  const router = useRouter();
  useEffect(() => {
    const onStorage = (event: StorageEvent) => { if (event.key === DESIGN_SAVED_STORAGE_KEY) router.refresh(); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [router]);
  return null;
}
