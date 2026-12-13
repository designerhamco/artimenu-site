"use client";

import { useId, useRef, useState, useTransition } from "react";
import { Switch } from "@/app/components/ui/switch";
import { orderPointPolicyKey, type OrderPointChannel, type OrderPointFeature, type OrderPointPolicy, type OrderPointFeatureUpdate } from "@/lib/order-point-policy";
import OperationActionFeedback from "./OperationActionFeedback";
import type { OperationFeatureUpdateResult } from "@/app/mypage/operations/actions";

export default function OrderPointFeatureControl({ menuSiteId, tableId, label, channel, feature, policy, disabledReason, readOnly = false, pointStatus = "active", channelLabel, connectionRequired, onUpdate }: {
  menuSiteId: string; tableId: string; label: string; channel: OrderPointChannel; feature: OrderPointFeature;
  connectionRequired?: { reason: string; onConnect: () => void }; policy: OrderPointPolicy; disabledReason: string | null; readOnly?: boolean; pointStatus?: "active" | "disabled"; /** Kept for callers: every control is the small inline one now. */ inline?: boolean; channelLabel?: string; onUpdate: OrderPointFeatureUpdate;
}) {
  const id = useId(), ref = useRef<HTMLButtonElement>(null);
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<OperationFeatureUpdateResult | null>(null);
  const storedEnabled = policy[orderPointPolicyKey(channel, feature)];
  const enabled = pointStatus === "active" && storedEnabled;
  const featureLabel = feature === "orders" ? "주문" : "호출";
  const accessibleChannelLabel = channel === "terminal" ? "매장 기기" : "손님 휴대폰·QR";
  const reason = disabledReason ?? connectionRequired?.reason ?? (readOnly ? "허용 설정은 사장님만 변경할 수 있습니다." : null);
  const toggle = <Switch size="sm" ref={ref} id={id} checked={!disabledReason && !connectionRequired && enabled} disabled={readOnly || Boolean(disabledReason)} loading={pending}
    aria-label={`${label} ${accessibleChannelLabel} ${featureLabel} 허용`} aria-describedby={reason ? `${id}-reason` : undefined}
    onCheckedChange={next => {
      if (next && connectionRequired) { setResult(null); connectionRequired.onConnect(); return; }
      startTransition(async () => {
        setResult(null);
        try { setResult(await onUpdate({ menuSiteId, tableId, channel, feature, enabled: next, expectedEnabled: storedEnabled, expectedStatus: pointStatus })); }
        catch { setResult({ status: "error", message: "설정을 저장하지 못했습니다. 연결을 확인하고 다시 시도해 주세요." }); }
      });
    }} />;
  return <div className="am-ops-ptoggle-wrap">
    <div className="am-ops-ptoggle"><label htmlFor={id}>{channelLabel ?? (channel === "terminal" ? "태블릿" : "모바일")}</label>{toggle}</div>
    {reason && <span id={`${id}-reason`} className="sr-only">{disabledReason || connectionRequired ? `확인 필요: ${reason}` : reason}</span>}
    <OperationActionFeedback result={pending ? null : result} title={`${featureLabel} 허용 설정 저장 실패`} triggerRef={ref} onClose={() => setResult(null)} />
  </div>;
}
