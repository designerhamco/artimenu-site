"use client";

import { useEffect, useState, type RefObject } from "react";
import { useIsMobile } from "@/app/components/ui/use-mobile";
import { AmButton } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";

const NOTICE_SESSION_KEY = "artimenu:floor-plan:desktop-notice:v1";

/** The same informational dialog is demonstrated in the component library. */
export function FloorPlanDesktopNoticeDialog({ open, onOpenChange, returnFocusRef }: {
  open: boolean; onOpenChange: (open: boolean) => void; returnFocusRef?: RefObject<HTMLElement | null>;
}) {
  return <AmDialog open={open} onOpenChange={onOpenChange} size="sm" surface="ops" title="위치 편집은 PC에서 해 주세요"
    subtitle="모바일에서는 테이블·키오스크를 같은 크기의 카드로 확인할 수 있습니다. 새로 등록하면 선택한 룸에 자동으로 배치되며, 위치는 PC에서 옮길 수 있습니다."
    onCloseAutoFocus={event => { if (returnFocusRef?.current) { event.preventDefault(); returnFocusRef.current.focus(); } }}
    footer={<AmButton variant="primary" onClick={() => onOpenChange(false)}>확인</AmButton>}>{null}</AmDialog>;
}

/** Show once per tab session on mobile; unavailable browser storage must not block editing. */
export default function FloorPlanDesktopNotice({ returnFocusRef }: { returnFocusRef?: RefObject<HTMLElement | null> }) {
  const mobile = useIsMobile();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!mobile) return;
    try { if (sessionStorage.getItem(NOTICE_SESSION_KEY)) return; } catch { /* Private/restricted storage: show for this visit. */ }
    const frame = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(frame);
  }, [mobile]);
  function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) { try { sessionStorage.setItem(NOTICE_SESSION_KEY, "seen"); } catch { /* Closing still works. */ } }
  }
  return <FloorPlanDesktopNoticeDialog open={mobile && open} onOpenChange={changeOpen} returnFocusRef={returnFocusRef} />;
}
