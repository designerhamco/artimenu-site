"use client";

import type { ComponentProps } from "react";
import { RefreshCw } from "@/app/components/ui/site-arrow";
import { AmButton } from "@/components/renewal/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

/** One refresh control for list, dashboard and device status; geometry belongs to AmButton. */
export function RefreshButton({ label = "새로고침", loading = false, disabled, ...props }:
  Omit<ComponentProps<typeof AmButton>, "children" | "size" | "variant" | "className" | "style" | "block"> & { label?: string; loading?: boolean }) {
  return <Tooltip><TooltipTrigger asChild><span className="inline-flex">
    <AmButton variant="ghost" size="icon" {...props} aria-label={label} aria-busy={loading} disabled={disabled || loading}>
      <RefreshCw aria-hidden="true" className={loading ? "motion-safe:animate-spin" : undefined} />
    </AmButton>
  </span></TooltipTrigger><TooltipContent>{loading ? "새로고침 중" : label}</TooltipContent></Tooltip>;
}
