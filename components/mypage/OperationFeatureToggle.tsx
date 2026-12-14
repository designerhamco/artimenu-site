"use client";

import { useId, useRef, useState, useTransition } from "react";
import { Switch } from "@/app/components/ui/switch";
import { updateOperationFeature, type OperationFeatureUpdateResult } from "@/app/mypage/operations/actions";
import type { MenuOrderSettingsSection } from "@/lib/menu-order-settings";
import { operationFeatureBlockedReason, operationFeatureToggleState } from "@/lib/operation-feature-toggle-state";
import HelpTooltip from "@/components/ui/HelpTooltip";
import OperationActionFeedback from "./OperationActionFeedback";

export default function OperationFeatureToggle({ menuId, feature, enabled, canEnable, activeTablesReady, receivingReady = true, published = true, toolbarLabel, blockedReason, showReasonHelp = true, menuName }: {
  menuId: string;
  menuName?: string;
  feature: MenuOrderSettingsSection;
  enabled: boolean;
  canEnable: boolean;
  activeTablesReady: boolean | null;
  receivingReady?: boolean | null;
  published?: boolean;
  toolbarLabel?: string;
  blockedReason?: string | null;
  showReasonHelp?: boolean;
}) {
  const id = useId();
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<OperationFeatureUpdateResult | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { checked: displayedEnabled, disabled } = operationFeatureToggleState({ enabled, published, activeTablesReady, receivingReady, canEnable, pending });
  const featureLabel = feature === "orders" ? "주문" : "호출";
  const reason = blockedReason ?? operationFeatureBlockedReason({ feature, published, activeTablesReady, receivingReady, canEnable })?.text ?? null;

  return <div className="am-ops-ftoggle" data-end={toolbarLabel ? undefined : ""}>
    {toolbarLabel && <label htmlFor={id} className="am-ops-ftoggle-label">{toolbarLabel}</label>}
    <span className="sr-only" aria-live="polite">{pending ? "저장 중…" : activeTablesReady === null ? "확인 필요" : displayedEnabled ? "ON" : "OFF"}</span>
    <Switch ref={triggerRef} id={id} size={toolbarLabel ? "sm" : "md"} checked={displayedEnabled} loading={pending} disabled={disabled} aria-busy={pending}
        aria-label={`${menuName ? `${menuName} ` : ""}전체 ${featureLabel} 기능 사용`}
        aria-describedby={reason ? `${id}-reason` : undefined}
        onCheckedChange={(nextEnabled) => startTransition(async () => {
          setNotice(null);
          try {
            const result = await updateOperationFeature({ menuId, feature, enabled: nextEnabled, expectedEnabled: enabled });
            setNotice(result);
          } catch {
            setNotice({ status: "error", message: "사용 설정을 저장하지 못했습니다. 연결을 확인하고 다시 시도해 주세요." });
          }
        })} />
    {reason && <span id={`${id}-reason`} className="sr-only">{reason}</span>}
    {showReasonHelp && reason && <HelpTooltip label={`${toolbarLabel ?? `전체 ${featureLabel}`} 도움말`} side="bottom" align="end" hover><p>{reason}</p></HelpTooltip>}
    <OperationActionFeedback result={pending ? null : notice} title={`${featureLabel} 설정 저장 실패`}
      onClose={() => setNotice(null)} triggerRef={triggerRef} />
  </div>;
}
