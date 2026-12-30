"use client";

import Link from "next/link";
import { useState } from "react";
import { amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import { AmKv } from "@/components/renewal/account";

export default function MenuRecoveryGuide({ menuName, deadlineLabel, message, billingHref }: {
  menuName: string;
  deadlineLabel: string;
  message?: string;
  billingHref: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="site-button site-button-outline" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>재구독·복구 안내</button>
      <AmDialog open={open} onOpenChange={setOpen} size="sm" title="재구독·복구 안내" subtitle={menuName}
        footer={<Link href={billingHref} className={amButtonClass({ variant: "primary" })}>구독/결제 내역</Link>}>
        <AmKv rows={[{ label: "복구 기한", value: deadlineLabel }]} />
        {message ? <p className="am-note">{message}</p> : null}
      </AmDialog>
    </>
  );
}
