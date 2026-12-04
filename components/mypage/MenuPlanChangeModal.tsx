"use client";

import { useState } from "react";

import { amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import MenuPlanChangePanel from "./MenuPlanChangePanel";

/** 기존 변경 예약 (2026-12-04 renewal). The panel loads only while the dialog is open. */
export default function MenuPlanChangeModal({ subscriptionId, menuName }: { subscriptionId: string; menuName: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={amButtonClass({ size: "sm" })} aria-haspopup="dialog" onClick={() => setOpen(true)}>기존 변경 예약</button>
      <AmDialog open={open} onOpenChange={setOpen} title="기존 변경 예약" subtitle={menuName} size="sm">
        <MenuPlanChangePanel subscriptionId={subscriptionId} />
      </AmDialog>
    </>
  );
}
