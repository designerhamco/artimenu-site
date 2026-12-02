"use client";

import type { ReactNode } from "react";

/** Opens the design editor in its own named window (re-clicking focuses it), so the editor can close itself later. */
export default function DesignEditorLaunchLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  return (
    <a href={href} target="artimenu-design-editor" className={className} aria-label="디자인 편집 열기 (새 창)"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
        event.preventDefault();
        const opened = window.open(href, "artimenu-design-editor");
        if (opened) opened.focus();
        else window.location.assign(href);
      }}>
      {children}
    </a>
  );
}
