import type { ReactNode } from "react";
import { ContentPanel } from "@/app/components/ui/content-panel";

type MenuDetail = { label: string; value: string };

/**
 * My Menu card (2026-12-01): full-bleed thumbnail, title with connection action,
 * one supporting line, at most two status chips, two detail rows and one primary
 * action above an equal-width row of outline actions.
 * Staff avatars (`people`, 2026-12-07) sit at the end of the status-chip row, so the title row keeps only the connection action.
 * No ContentPanel density here: the density padding rule loads after the card rule and would inset the thumbnail.
 */
export default function MenuSummaryCard({ cardKey, name, meta, thumbnail, titleAction, chips, people, details = [], status, primaryAction, secondaryActions, billingAction, lifecycle }: {
  cardKey: string;
  name: string;
  meta: string;
  thumbnail: ReactNode;
  titleAction?: ReactNode;
  chips?: ReactNode;
  people?: ReactNode;
  details?: MenuDetail[];
  status?: ReactNode;
  primaryAction?: ReactNode;
  secondaryActions?: ReactNode;
  billingAction?: ReactNode;
  lifecycle: "active" | "holding" | "deleted";
}) {
  const headingId = `menu-card-${cardKey}`;
  // Ended cards never expose menu actions; only their billing/history entry stays.
  if (lifecycle === "deleted") {
    primaryAction = undefined;
    secondaryActions = undefined;
  }
  return <ContentPanel as="article" aria-labelledby={headingId} data-menu-lifecycle={lifecycle} data-menu-card>
    <div className="site-menu-card">
      <div className="site-menu-card-media">{thumbnail}</div>
      <div className="site-menu-card-body">
        <div className="site-menu-card-header">
          <div className="site-menu-card-title-row">
            <h2 id={headingId} className="type-content-title site-menu-card-title" title={name}>{name}</h2>
            {titleAction}
          </div>
          <p className="type-caption site-copy-muted site-menu-card-meta" title={meta}>{meta}</p>
        </div>
        {chips || people ? <div className="site-menu-card-badges">{chips}{people ? <span className="site-menu-card-people">{people}</span> : null}</div> : null}
        {details.length ? <dl className="site-menu-card-details">
          {details.map(item => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}
        </dl> : null}
        {status ? <p className="type-body-sm site-copy-muted site-menu-card-status">{status}</p> : null}
        {primaryAction || secondaryActions || billingAction ? <div className="site-menu-card-toolbar">
          {primaryAction}
          {secondaryActions ? <div className="site-menu-card-actions">{secondaryActions}</div> : null}
          {billingAction}
        </div> : null}
      </div>
    </div>
  </ContentPanel>;
}
