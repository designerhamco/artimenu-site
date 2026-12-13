"use client";

import { useId, useRef, useState, useTransition } from "react";
import { Switch } from "@/app/components/ui/switch";
import { updateOperationFeature, type OperationFeatureUpdateResult } from "@/app/mypage/operations/actions";
import type { MenuOrderSettingsSection } from "@/lib/menu-order-settings";
import HelpTooltip from "@/components/ui/HelpTooltip";
import OperationActionFeedback from "./OperationActionFeedback";
import Link from "next/link";
import { amButtonClass } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";

export default function OperationFeatureToggle({ menuId, feature, enabled, canEnable, activeTablesReady, published = true, toolbarLabel, blockedReason, showReasonHelp = true, menuName }: {
  menuId: string;
  menuName?: string;
  feature: MenuOrderSettingsSection;
  enabled: boolean;
  canEnable: boolean;
  activeTablesReady: boolean | null;
  published?: boolean;
  toolbarLabel?: string;
  blockedReason?: string | null;
  showReasonHelp?: boolean;
}) {
  const id = useId();
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<OperationFeatureUpdateResult | null>(null);
  const [unconnected, setUnconnected] = useState<OperationFeatureUpdateResult["unconnected"] | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const displayedEnabled = published && activeTablesReady === true && canEnable && enabled;
  const disabled = pending || !published || activeTablesReady !== true || !canEnable;
  const featureLabel = feature === "orders" ? "주문" : "호출";
  const reason = blockedReason ?? (!published ? "메뉴판을 공개한 뒤 켤 수 있습니다." : activeTablesReady !== true
    ? activeTablesReady === null ? "테이블·키오스크 상태를 확인해 주세요." : "테이블 또는 키오스크를 등록·복원한 뒤 켤 수 있습니다."
    : !canEnable ? "현재 기능 연결을 확인해 주세요." : null);

  return <div className="site-action-row" data-wrap="nowrap" data-distribution={toolbarLabel ? undefined : "end"}>
    {toolbarLabel && <label htmlFor={id} className="type-label whitespace-nowrap">{toolbarLabel}</label>}
    <span className="sr-only" aria-live="polite">{pending ? "저장 중…" : activeTablesReady === null ? "확인 필요" : displayedEnabled ? "ON" : "OFF"}</span>
    <Switch ref={triggerRef} id={id} size={toolbarLabel ? "sm" : "md"} checked={displayedEnabled} loading={pending} disabled={disabled} aria-busy={pending}
        aria-label={`${menuName ? `${menuName} ` : ""}전체 ${featureLabel} 기능 사용`}
        aria-describedby={reason ? `${id}-reason` : undefined}
        onCheckedChange={(nextEnabled) => startTransition(async () => {
          setNotice(null);
          try {
            const result = await updateOperationFeature({ menuId, feature, enabled: nextEnabled, expectedEnabled: enabled });
            setNotice(result);
            if (result.status === "success" && result.unconnected) setUnconnected(result.unconnected);
          } catch {
            setNotice({ status: "error", message: "사용 설정을 저장하지 못했습니다. 연결을 확인하고 다시 시도해 주세요." });
          }
        })} />
    {reason && <span id={`${id}-reason`} className="sr-only">{reason}</span>}
    {showReasonHelp && reason && <HelpTooltip label={`${toolbarLabel ?? `전체 ${featureLabel}`} 도움말`} side="bottom" align="end" hover><p>{reason}</p></HelpTooltip>}
    <OperationActionFeedback result={pending ? null : notice} title={`${featureLabel} 설정 저장 실패`}
      onClose={() => setNotice(null)} triggerRef={triggerRef} />
    {/* 기기 연결 안내 (2026-12-13): only when some shared tablet·kiosk is on for this feature but has no device yet. */}
    <AmDialog open={Boolean(unconnected)} onOpenChange={open => { if (!open) setUnconnected(null); }} size="sm" surface="ops"
      title="공용 태블릿·키오스크를 연결해 주세요"
      footer={<>
        <button type="button" className={amButtonClass()} onClick={() => setUnconnected(null)}>나중에</button>
        <Link className={amButtonClass({ variant: "primary" })} href={`/mypage/menus/${menuId}/tables`} onClick={() => setUnconnected(null)}>기기 연결하러 가기</Link>
      </>}>
      {unconnected ? <div className="am-ops-dlg">
        <p className="am-ops-dlg-copy">{featureLabel} 받기를 켰어요. 다만 태블릿 {featureLabel}을 켠 곳 중 <b>{unconnected.count}곳</b>에 아직 기기가 연결되지 않아서, 그곳에서는 태블릿으로 {featureLabel}이 들어오지 않아요.</p>
        <p className="am-ops-dlg-copy">{unconnected.labels.join(" · ")}{unconnected.count > unconnected.labels.length ? ` 외 ${unconnected.count - unconnected.labels.length}곳` : ""}</p>
        <p className="am-ops-dlg-copy">테이블·키오스크에서 해당 테이블을 고른 뒤, 그 자리에 둘 기기로 <b>기기 연결</b>을 눌러 주세요. 손님 휴대폰 QR {featureLabel}은 연결 없이 바로 돼요.</p>
      </div> : null}
    </AmDialog>
  </div>;
}
