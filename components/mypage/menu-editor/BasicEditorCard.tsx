import type { ReactNode } from "react";

import { Badge } from "@/app/components/ui/badge";
import { ContentPanel } from "@/app/components/ui/content-panel";
import InfoTooltip from "@/components/ui/InfoTooltip";

/** Basic editor white card: title (+ optional count/help), who-sees-this tag and optional tools (2026-12-01 시안 A). */
export default function BasicEditorCard({ title, audience, help, count, tools, children, ...props }: {
  title: string;
  audience: "customer" | "owner";
  help?: ReactNode;
  count?: ReactNode;
  tools?: ReactNode;
  children: ReactNode;
} & Record<`data-${string}`, string | undefined>) {
  return <ContentPanel {...props}>
    <div className="site-content-heading-row" data-layout="toolbar">
      <div className="site-basic-card-title">
        <h2 className="type-subsection-title">{title}</h2>
        {count != null && <span className="type-body-sm site-copy-muted site-basic-field-counter">{count}</span>}
        {help && <InfoTooltip label={`${title} 안내`}>{help}</InfoTooltip>}
      </div>
      <div className="site-basic-card-tools">
        <Badge tone={audience === "customer" ? "paid" : "neutral"}>{audience === "customer" ? "손님에게 보여요" : "나만 보여요"}</Badge>
        {tools}
      </div>
    </div>
    {children}
  </ContentPanel>;
}
