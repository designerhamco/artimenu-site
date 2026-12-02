"use client";

import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";

import { MoreHorizontal } from "@/app/components/ui/site-icon";

/**
 * Title row of a 메뉴판 구성 edit pane: location kicker ("MATCHA SIGNATURE › 메뉴") + name, copy/delete on the right.
 * Below 1024px the pane is a full-screen layer, so an icon-only back button leads the row. Below 640px the actions
 * fold into a ⋯ menu (rendered once, so confirm dialogs keep a single owner).
 */
export default function AmEditHead({ kicker, title, onBack, backLabel = "구조로 돌아가기", backRef, actions }: {
  kicker: ReactNode;
  title: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  backRef?: Ref<HTMLButtonElement>;
  actions?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, [open]);

  return <div className="am-edit-head">
    {onBack && <button ref={backRef} type="button" className="am-edit-back" aria-label={backLabel} onClick={onBack}>
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m10.828 12l4.95 4.95l-1.414 1.415L8 12l6.364-6.364l1.414 1.414z" /></svg>
    </button>}
    <div className="am-edit-title"><p>{kicker}</p><h2>{title}</h2></div>
    {actions && <div ref={menuRef} className="am-edit-menu">
      <button type="button" className="am-edit-more" aria-label="더보기" aria-expanded={open} onClick={() => setOpen(value => !value)}>
        <MoreHorizontal size={20} aria-hidden="true" />
      </button>
      <div className="am-edit-actions" data-open={open || undefined} onClickCapture={() => setOpen(false)}>{actions}</div>
    </div>}
  </div>;
}
