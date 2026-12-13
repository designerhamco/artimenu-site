"use client";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { RefreshCw } from "@/app/components/ui/site-arrow";
import { TriangleAlert } from "@/app/components/ui/site-icon";
import { mutateMenuTableAction } from "./actions";
import { initialMenuTableActionState } from "./action-state";
import QrAddressActions from "@/components/mypage/QrAddressActions";
import { amButtonClass, AmNotice } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import "@/components/renewal/ops-qr.css";
import { canRotateTableQr, QR_ROTATION_BLOCKED_MESSAGE } from "@/lib/qr-rotation-policy";

/** What 테이블 배치 needs to hand out table QRs (2026-12-14: the QR page moved here, OpsNav N4). */
export type TableQrContext = {
  menuSlug: string;
  menuName: string;
  publicBaseUrl: string | null;
  published: boolean;
  tables: Record<string, { qrPath: string; tokenRotatedAt: string; status: string }>;
};

/**
 * The chosen table's QR row in the side column: 주소 복사 · QR 받기 (active tables), and 주소 바꾸기 with the same
 * rotation rule and confirm as the old QR page.
 */
export function TableQrRow({ menuSiteId, tableId, label, qr }: { menuSiteId: string; tableId: string; label: string; qr: TableQrContext }) {
  const table = qr.tables[tableId];
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const busy = useRef(false);
  if (!table) return null;
  const active = table.status === "active";
  const canRotate = canRotateTableQr(qr.published ? "published" : "draft", table.status);

  function rotate() {
    if (busy.current) return;
    busy.current = true;
    start(async () => {
      try {
        const data = new FormData();
        data.set("menuSiteId", menuSiteId);
        data.set("tableId", tableId);
        data.set("intent", "rotate-token");
        const result = await mutateMenuTableAction(initialMenuTableActionState, data);
        if (result.status === "success") { toast.success(result.message); setOpen(false); setError(null); }
        else setError(result.message);
      } catch {
        setError("QR 주소를 바꾸지 못했어요. 다시 확인해 주세요.");
      } finally {
        busy.current = false;
      }
    });
  }

  return <>
    <div className="am-ops-frow am-ops-tqr">
      <span>QR</span>
      <div className="am-ops-tqr-acts">
        {active ? <QrAddressActions appearance="icons" copyKey={tableId} feedbackLabel={label}
          fileName={`arti-menu-${qr.menuSlug}-${label.replace(/[^0-9A-Za-z가-힣_-]+/g, "-")}-qr.png`}
          path={table.qrPath} publicBaseUrl={qr.publicBaseUrl} /> : <small>꺼진 테이블은 QR을 받을 수 없어요</small>}
        <button type="button" className="am-ops-sbtn" disabled={!canRotate} title={canRotate ? "주소를 바꾸면 인쇄해 둔 QR은 더 못 써요." : QR_ROTATION_BLOCKED_MESSAGE}
          onClick={() => { setError(null); setOpen(true); }}><RefreshCw aria-hidden="true" />주소 바꾸기</button>
      </div>
    </div>
    <AmDialog open={open} onOpenChange={next => { if (!next && !pending) setOpen(false); }} busy={pending} size="sm" surface="ops"
      title={`${label}의 QR 주소를 바꿀까요?`}
      footer={<>
        <button type="button" className={amButtonClass()} disabled={pending} onClick={() => setOpen(false)}>돌아가기</button>
        <button type="button" className={amButtonClass({ variant: "primary" })} disabled={pending} aria-busy={pending} onClick={rotate}>{pending ? "바꾸는 중" : "주소 바꾸기"}</button>
      </>}>
      <p className="am-ops-qrpop-lead">QR이 밖으로 새어 나갔거나 장난 주문이 들어올 때 써요. 새 주소로 QR이 다시 만들어지고, 이미 들어온 주문 · 호출은 그대로 남아요.</p>
      <p className="am-ops-qrpop-warn"><TriangleAlert aria-hidden="true" /><span>지금 붙여 둔 QR은 바로 못 쓰게 돼요. 주문하던 손님도 더 주문 · 호출할 수 없어요. 바꾼 뒤 새 QR을 받아 다시 붙여 주세요.</span></p>
      {error ? <AmNotice tone="error" role="alert">{error}</AmNotice> : null}
    </AmDialog>
  </>;
}
