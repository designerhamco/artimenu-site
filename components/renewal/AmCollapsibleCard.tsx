"use client";

import { useId, useState, type ReactNode } from "react";

import { ChevronDown } from "@/app/components/ui/site-arrow";

/**
 * Optional cards (2026-12-02): on phones (below 640px) they start folded to the title row; tablet and PC always show
 * the body. Folding only hides the body visually, so hidden inputs inside still submit with the form.
 */
export default function AmCollapsibleCard({ head, children, ...data }: { head: ReactNode; children: ReactNode } & { [key: `data-${string}`]: string | undefined }) {
  const [collapsed, setCollapsed] = useState(true);
  const bodyId = useId();
  return (
    <section className="am-card" data-collapsible="" data-collapsed={collapsed ? "true" : "false"} {...data}>
      <div className="am-card-head">
        {head}
        <button type="button" className="am-card-collapse" aria-expanded={!collapsed} aria-controls={bodyId} aria-label={collapsed ? "펼치기" : "접기"} onClick={() => setCollapsed(value => !value)}>
          <ChevronDown size={20} aria-hidden="true" />
        </button>
      </div>
      <div id={bodyId} className="am-card-body">{children}</div>
    </section>
  );
}
