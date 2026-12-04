import "./renewal.css";
import "./template-card.css";

import Link from "next/link";
import type { ReactNode } from "react";

import { Heart } from "@/app/components/ui/site-icon";

/*
 * Common template card (2026-12-04, Fav canvas; agreed as the one card for every template list). Order: 4:3 media →
 * one meta line (service · industry) → bold name with the heart on its right (same place as the catalog card) → up to
 * two chips, or a two-line description for standard designs → the screen's own actions. Only the actions differ:
 * catalog = 미리보기 + 자세히 보기, 좋아요한 템플릿 = 미리보기 + 이 템플릿으로 시작, editor = 미리보기 + 교체.
 * The catalog uses it since 2026-12-04; the editor picker moves onto it when its screen is renewed.
 */
export function AmTemplateCard({ media, meta, name, href, heading: Heading = "h3", liked, likeDisabled, onToggleLike, chips, description, actions, ...data }: {
  media: ReactNode;
  meta: ReactNode;
  name: string;
  href?: string;
  /** Heading level of the name: h2 where the card sits directly under the page title (catalog). */
  heading?: "h2" | "h3";
  liked?: boolean;
  likeDisabled?: boolean;
  onToggleLike?: () => void;
  chips?: string[];
  description?: string;
  actions: ReactNode;
  [key: `data-${string}`]: string | undefined;
}) {
  return (
    <article className="am-tcard" {...data}>
      <div className="am-tcard-media">{media}</div>
      <div className="am-tcard-body">
        <span className="am-tcard-meta">{meta}</span>
        <div className="am-tcard-head">
          <Heading className="am-tcard-name">{href ? <Link href={href}>{name}</Link> : name}</Heading>
          {onToggleLike ? (
            <button type="button" className="am-tcard-heart" aria-pressed={Boolean(liked)} aria-label={`${name} 좋아요${liked ? " 취소" : ""}`}
              disabled={likeDisabled} onClick={onToggleLike}>
              <Heart size={22} filled={Boolean(liked)} aria-hidden="true" />
            </button>
          ) : null}
        </div>
        {chips?.length ? <div className="am-tcard-chips">{chips.slice(0, 2).map(chip => <span key={chip} className="am-tcard-chip">{chip}</span>)}</div> : null}
        {!chips?.length && description ? <p className="am-tcard-desc">{description}</p> : null}
        <div className="am-tcard-actions">{actions}</div>
      </div>
    </article>
  );
}

/** Grid of template cards: as many 280px+ columns as fit. */
export function AmTemplateGrid({ children }: { children: ReactNode }) {
  return <div className="am-tcard-grid">{children}</div>;
}
