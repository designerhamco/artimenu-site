/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from "react";

import { useMenuText } from "@/components/menu-templates/shared/MenuLocaleScope";

import type {
  MenuWidgetAspectRatio,
  MenuWidgetObjectFit,
  MenuWidgetObjectPosition,
  MenuWidgetPlacement,
  MenuWidgetTextAlign,
  MenuWidgetType,
  MenuWidget,
} from "@/lib/menu-widgets";
import ScriptAwareText from "@/components/menu-templates/shared/ScriptAwareText";

import styles from "./CafeAWidgetBlock.module.css";

export type CafeAWidgetType = MenuWidgetType;

export type CafeAWidgetAspectRatio = MenuWidgetAspectRatio;

export type CafeAWidgetObjectFit = MenuWidgetObjectFit;

export type CafeAWidgetObjectPosition = MenuWidgetObjectPosition;

export type CafeAWidgetTextAlign = MenuWidgetTextAlign;

export type CafeAWidgetPlacement = MenuWidgetPlacement;

type CafeAWidgetBase = {
  id: string;
  type: CafeAWidgetType;
  visible: boolean;
  placement?: CafeAWidgetPlacement;
};

export type CafeAImageWidget = CafeAWidgetBase & {
  type: "image";
  imageUrl: string | null;
  altText: string;
  aspectRatio: CafeAWidgetAspectRatio;
  objectFit: CafeAWidgetObjectFit;
  objectPosition?: CafeAWidgetObjectPosition;
};

export type CafeATextWidget = CafeAWidgetBase & {
  type: "text";
  title: string;
  body: string;
  textAlign: CafeAWidgetTextAlign;
};

export type CafeAImageTextWidget = CafeAWidgetBase & {
  type: "image_text";
  imageUrl: string | null;
  altText: string;
  title: string;
  body: string;
  aspectRatio: CafeAWidgetAspectRatio;
  objectFit: CafeAWidgetObjectFit;
  objectPosition?: CafeAWidgetObjectPosition;
  textAlign: CafeAWidgetTextAlign;
};

export type CafeAWidgetPreview = CafeAImageWidget | CafeATextWidget | CafeAImageTextWidget;

type CafeAWidgetBlockProps = {
  widget: CafeAWidgetPreview;
  className?: string;
};

const ASPECT_RATIO_VALUE: Record<CafeAWidgetAspectRatio, string> = {
  "3:1": "3 / 1",
  "2:1": "2 / 1",
  "3:2": "3 / 2",
  "4:3": "4 / 3",
  "1:1": "1 / 1",
  "3:4": "3 / 4",
  "1:2": "1 / 2",
  "1:3": "1 / 3",
};

const OBJECT_POSITION_VALUE: Record<CafeAWidgetObjectPosition, string> = {
  "top-left": "left top",
  "top-center": "center top",
  "top-right": "right top",
  "center-left": "left center",
  center: "center center",
  "center-right": "right center",
  "bottom-left": "left bottom",
  "bottom-center": "center bottom",
  "bottom-right": "right bottom",
};

function joinClassNames(...classNames: Array<string | false | null | undefined>) {
  return classNames.filter(Boolean).join(" ");
}

function getWidgetAspectRatio(widget: CafeAWidgetPreview) {
  return widget.type === "text" ? null : widget.aspectRatio;
}

function renderMedia(widget: CafeAImageWidget | CafeAImageTextWidget, t: (text: string) => string) {
  const mediaStyle = {
    "--cafe-a-widget-ratio": ASPECT_RATIO_VALUE[widget.aspectRatio],
  } as CSSProperties;
  const hasRenderableImage = Boolean(
    widget.imageUrl && !widget.imageUrl.startsWith("/placeholders/starter/"),
  );
  const objectPosition = widget.objectPosition ?? "center";

  return (
    <div
      className={joinClassNames(styles.mediaFrame, hasRenderableImage && styles.mediaFrameWithImage)}
      style={mediaStyle}
      data-cafe-a-widget-media
      data-cafe-a-widget-has-image={hasRenderableImage ? "true" : "false"}
    >
      {hasRenderableImage && widget.imageUrl ? (
        <img
          src={widget.imageUrl}
          alt={t(widget.altText)}
          data-widget-object-position={objectPosition}
          style={{ objectPosition: OBJECT_POSITION_VALUE[objectPosition] }}
          className={joinClassNames(
            styles.media,
            widget.objectFit === "contain" ? styles.mediaContain : styles.mediaCover,
          )}
        />
      ) : (
        <div className={styles.fallback}>NO IMAGE</div>
      )}
    </div>
  );
}

function renderCopy({
  title,
  body,
  textAlign,
}: {
  title: string;
  body: string;
  textAlign: CafeAWidgetTextAlign;
}) {
  const normalizedTitle = title.trim();
  const copyAlignmentClassName =
    textAlign === "center" ? styles.copyCenter : textAlign === "right" ? styles.copyRight : styles.copyLeft;

  return (
    <div className={joinClassNames(styles.copy, copyAlignmentClassName)} data-cafe-a-widget-copy>
      {normalizedTitle ? (
        <p className={styles.title} data-cafe-a-widget-title><ScriptAwareText text={normalizedTitle} /></p>
      ) : null}
      <p className={joinClassNames(styles.body, !normalizedTitle && styles.bodyOnly)} data-cafe-a-widget-body>
        <ScriptAwareText text={body} />
      </p>
    </div>
  );
}

export default function CafeAWidgetBlock({ widget, className }: CafeAWidgetBlockProps) {
  const t = useMenuText();
  if (!widget.visible) return null;

  const aspectRatio = getWidgetAspectRatio(widget);

  if (widget.type === "image") {
    return (
      <section
        className={joinClassNames(styles.widget, className)}
        data-cafe-a-widget-block
        data-widget-type={widget.type}
        data-widget-aspect-ratio={aspectRatio ?? undefined}
      >
        <div className={styles.shell} data-cafe-a-widget-shell>{renderMedia(widget, t)}</div>
      </section>
    );
  }

  if (widget.type === "text") {
    return (
      <section
        className={joinClassNames(styles.widget, className)}
        data-cafe-a-widget-block
        data-widget-type={widget.type}
        data-widget-aspect-ratio={undefined}
      >
        <div className={joinClassNames(styles.shell, styles.textOnly)} data-cafe-a-widget-shell>
          {renderCopy({ title: widget.title, body: widget.body, textAlign: widget.textAlign })}
        </div>
      </section>
    );
  }

  return (
    <section
      className={joinClassNames(styles.widget, className)}
      data-cafe-a-widget-block
      data-widget-type={widget.type}
      data-widget-aspect-ratio={aspectRatio ?? undefined}
    >
      <div className={joinClassNames(styles.shell, styles.imageText)} data-cafe-a-widget-shell>
        {renderMedia(widget, t)}
        {renderCopy({ title: widget.title, body: widget.body, textAlign: widget.textAlign })}
      </div>
    </section>
  );
}


/** Shared adapter for page-based menus that use the existing full widget. */
export function toCafeAWidgetPreview(widget: MenuWidget): CafeAWidgetPreview {
  const base = { id: widget.id, visible: widget.visible, placement: widget.settings.placement };
  if (widget.type === "text") return { ...base, type: "text", title: widget.title ?? "", body: widget.description, textAlign: widget.settings.textAlign };
  const media = { imageUrl: widget.imageUrl, altText: widget.settings.altText ?? "", aspectRatio: widget.settings.aspectRatio, objectFit: widget.settings.objectFit, objectPosition: widget.settings.objectPosition };
  return widget.type === "image" ? { ...base, ...media, type: "image" } : { ...base, ...media, type: "image_text", title: widget.title ?? "", body: widget.description, textAlign: widget.settings.textAlign };
}
