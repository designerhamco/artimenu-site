"use client";

import Link from "next/link";
import { useSyncExternalStore, type ComponentProps, type ReactNode } from "react";

const PHONE = "(max-width: 639px)";
function subscribe(change: () => void) {
  const query = window.matchMedia(PHONE);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}

/**
 * A link that opens a new window on PC and tablet but stays in the same tab on phones, where a second window is only
 * harder to get back from (2026-12-14 요약 검토). The "(새 창)" words for screen readers follow the same rule.
 */
export default function AmOpsNewWindowLink({ children, ...props }: Omit<ComponentProps<typeof Link>, "target" | "rel" | "children"> & { children: ReactNode }) {
  const phone = useSyncExternalStore(subscribe, () => window.matchMedia(PHONE).matches, () => false);
  return <Link {...props} {...(phone ? {} : { target: "_blank", rel: "noopener" })}>
    {children}{phone ? null : <span className="sr-only"> (새 창)</span>}
  </Link>;
}
