"use client";

import type { MenuTableListItem } from "@/lib/menu-table-validation";
import { formatTerminalDevice } from "@/lib/terminal-device-info";
import InfoTooltip from "@/components/ui/InfoTooltip";
import { orderPointTerminalConnectionReason, orderPointConnectionLabel, type OrderPointConnectHandler, type OrderPointConnectionState } from "@/lib/order-point-connection";
import { DEFAULT_ORDER_POINT_POLICY, ORDER_POINT_CONNECTION_REQUIRED, ORDER_POINT_CONNECTION_UNKNOWN, orderPointPolicyKey, type OrderPointFeature, type OrderPointFeatureUpdate } from "@/lib/order-point-policy";
import OrderPointFeatureControl from "./OrderPointFeatureControl";

export type ManagedOrderPoint = Pick<MenuTableListItem, "id" | "label" | "status" | "kind" | "policy" | "policyAvailable"> & { draft?: boolean };

export function OrderPointFeatureControls({ menuSiteId, point, feature, connectionState, onConnect, onUpdate, readOnly = false, disabled = false }: { onConnect?: OrderPointConnectHandler; connectionState?: OrderPointConnectionState; menuSiteId: string; point: ManagedOrderPoint; feature: OrderPointFeature; onUpdate: OrderPointFeatureUpdate; readOnly?: boolean; disabled?: boolean }) {
  const reason = point.draft ? "하단 저장 버튼을 눌러 등록을 완료한 뒤 사용할 수 있습니다." : !point.policyAvailable || !point.policy ? "허용 설정을 불러오지 못했습니다. 새로고침해 주세요." : disabled ? "다른 작업을 처리하고 있습니다." : null;
  const connectionReason = orderPointTerminalConnectionReason(point.id, connectionState);
  const canRequestConnection = connectionReason === ORDER_POINT_CONNECTION_REQUIRED && Boolean(onConnect);
  return <div className="am-ops-ptoggles" role="group" aria-label={`${point.label} ${feature === "orders" ? "주문" : "호출"} 기기별 허용`}>
    <OrderPointFeatureControl inline menuSiteId={menuSiteId} tableId={point.id} label={point.label} channel="terminal" feature={feature} policy={point.policy ?? DEFAULT_ORDER_POINT_POLICY} pointStatus={point.status} disabledReason={reason ?? (canRequestConnection ? null : connectionReason)} connectionRequired={canRequestConnection ? { reason: "이 스위치를 켜면 사용할 매장 기기의 연결창이 열립니다.", onConnect: () => onConnect?.(point.id, { feature, expectedEnabled: (point.policy ?? DEFAULT_ORDER_POINT_POLICY)[orderPointPolicyKey("terminal", feature)], expectedStatus: point.status }) } : undefined} readOnly={readOnly} channelLabel={point.kind === "kiosk" ? "키오스크" : "태블릿"} onUpdate={onUpdate} />
    {point.kind !== "kiosk" ? <OrderPointFeatureControl inline menuSiteId={menuSiteId} tableId={point.id} label={point.label} channel="customer" feature={feature} policy={point.policy ?? DEFAULT_ORDER_POINT_POLICY} pointStatus={point.status} disabledReason={reason} readOnly={readOnly} channelLabel="모바일" onUpdate={onUpdate} /> : null}
  </div>;
}

/** Shown on a 공용 태블릿 switch until a tablet is connected (2026-12-14, user: 연결을 안 하면 토글 on을 못하게). */
export const TABLET_CONNECTION_FIRST = "먼저 공용 태블릿을 연결해 주세요.";

/**
 * 테이블 배치 side column, grouped by device (2026-12-14, user: "모바일 안에 주문, 호출 토글 … 태블릿 안에는 무조건 기기연결"):
 * 손님 휴대폰 (QR) = 주문 받기 · 호출 받기, no connection needed; 공용 태블릿 (키오스크) = connection status + 연결하기 / 연결 관리,
 * then 주문 받기 · 호출 받기, which stay off and locked until a tablet is connected. Same switches, actions and permissions.
 */
export function OrderPointChannelGroups({ menuSiteId, point, connectionState, onConnect, onUpdate, readOnly = false, disabled = false, mobileExtra, storeOrderOff = false }: {
  menuSiteId: string; point: ManagedOrderPoint; connectionState?: OrderPointConnectionState; onConnect: OrderPointConnectHandler;
  onUpdate: OrderPointFeatureUpdate; readOnly?: boolean; disabled?: boolean; mobileExtra?: React.ReactNode;
  /** The store-wide 주문 받기 is off: a table that takes orders still gets none until it is turned on (2026-12-14). */
  storeOrderOff?: boolean;
}) {
  const reason = point.draft ? "하단 저장 버튼을 눌러 등록을 완료한 뒤 사용할 수 있습니다." : !point.policyAvailable || !point.policy ? "허용 설정을 불러오지 못했습니다. 새로고침해 주세요." : disabled ? "다른 작업을 처리하고 있습니다." : null;
  const kiosk = point.kind === "kiosk";
  const known = Boolean(connectionState?.available);
  const connected = known && connectionState!.connections.some(item => item.tableId === point.id);
  const lost = known && !connected && Boolean(connectionState!.lost?.includes(point.id));
  const terminalReason = reason ?? (!known ? ORDER_POINT_CONNECTION_UNKNOWN : connected ? null : TABLET_CONNECTION_FIRST);
  const policy = point.policy ?? DEFAULT_ORDER_POINT_POLICY;
  const control = (channel: "terminal" | "customer", feature: OrderPointFeature) => <OrderPointFeatureControl inline menuSiteId={menuSiteId} tableId={point.id} label={point.label}
    channel={channel} feature={feature} policy={policy} pointStatus={point.status} disabledReason={channel === "terminal" ? terminalReason : reason}
    readOnly={readOnly} channelLabel={feature === "orders" ? "주문 받기" : "호출 받기"} onUpdate={onUpdate} />;
  const tabletName = kiosk ? "키오스크" : "공용 태블릿";
  const devices = known ? connectionState!.connections.filter(item => item.tableId === point.id) : [];
  const takesOrders = point.status === "active" && ((!kiosk && policy.customerOrderEnabled) || (connected && policy.terminalOrderEnabled));
  return <>
    {storeOrderOff && takesOrders && !point.draft ? <p className="am-ops-phint" data-tone="danger">위쪽 ‘주문 받기’도 켜야 주문이 들어와요</p> : null}
    {!kiosk ? <section className="am-ops-pgroup" aria-label={`${point.label} 손님 휴대폰 (QR)`}>
      <header><b>손님 휴대폰 (QR)</b><small>연결 없이 바로 써요</small></header>
      {control("customer", "orders")}
      {control("customer", "calls")}
      {mobileExtra}
    </section> : null}
    <section className="am-ops-pgroup" aria-label={`${point.label} ${tabletName}`}>
      <header><b>{tabletName}</b>
        {point.draft ? <small>저장 후 연결할 수 있어요</small> : <span className="am-ops-pconn" data-state={!known ? "unknown" : connected ? "on" : lost ? "lost" : "off"}>
          <i aria-hidden="true" />{!known ? "확인 불가" : connected ? `연결됨${devices.length > 1 ? ` ${devices.length}대` : ""}` : lost ? "연결 끊김" : "연결 안 됨"}
          <button type="button" className="am-ops-sbtn" data-primary={known && !connected ? "" : undefined} aria-label={`${point.label} ${tabletName} ${connected ? "연결 관리" : "연결하기"}`}
            onClick={() => onConnect(point.id)}>{!known ? "다시 확인" : connected ? "연결 관리" : lost ? "다시 연결" : "연결하기"}</button>
        </span>}
      </header>
      {control("terminal", "orders")}
      {control("terminal", "calls")}
      {lost ? <p className="am-ops-phint" data-tone="danger">30일 동안 쓰지 않아 연결이 끊겼어요. 태블릿 주문 · 호출도 꺼졌으니 다시 연결해 주세요</p>
        : !point.draft && known && !connected ? <p className="am-ops-phint">{tabletName}{kiosk ? "를" : "을"} 연결하면 주문 · 호출을 켤 수 있어요</p> : null}
      {connected && devices.some(item => item.device) ? <p className="am-ops-phint">{devices.map(item => item.device ? formatTerminalDevice(item.device) : "이전 연결").join(" · ")}</p> : null}
    </section>
  </>;
}

export function OrderPointConnectionControl({ point, state, onConnect }: { point: ManagedOrderPoint; state?: OrderPointConnectionState; onConnect: OrderPointConnectHandler }) {
  if (point.draft) return <span className="am-ops-plabel">저장 필요</span>;
  const available = Boolean(state?.available), kiosk = point.kind === "kiosk";
  const devices = available ? state!.connections.filter(item => item.tableId === point.id) : [];
  const connected = devices.length > 0;
  const connectionLabel = orderPointConnectionLabel(point, state);
  const mobileOnly = connectionLabel === "해당 없음";
  const actionLabel = !available ? "연결 확인" : connected ? "연결 관리" : "연결하기";
  return <div className="am-ops-prow">
    <InfoTooltip label={`${point.label} 기기 연결 안내`}>
      {mobileOnly ? <p>모바일·QR 주문·호출만 사용 중이므로 매장 기기 연결이 필요하지 않습니다. 태블릿도 사용하려면 주문·호출의 태블릿 스위치를 켜서 기기를 연결해 주세요.</p>
        : !available ? <p>연결 정보를 불러오지 못했습니다. 테이블 배치에서 연결 상태를 다시 확인해 주세요.</p>
        : connected ? <div><p>{"연결된 매장 기기의 주문·호출 사용 여부는 각 스위치에서 설정할 수 있습니다."}</p><ul>{devices.map((item, index) => <li key={index}>{item.device ? formatTerminalDevice(item.device) : "기기 정보가 없는 이전 연결입니다."}</li>)}</ul></div>
          : <p>{kiosk ? "키오스크의 주문·호출을 켜려면 먼저 사용할 기기를 연결해 주세요. 손님마다 다시 연결할 필요는 없습니다." : "고객 휴대폰의 모바일·QR 주문·호출에는 매장 기기 연결이 필요하지 않습니다. 태블릿도 사용하려면 주문·호출의 태블릿 스위치를 켜서 기기를 연결해 주세요."}</p>}
    </InfoTooltip>
    <span className="am-ops-plabel">{connectionLabel}</span>
    {!mobileOnly ? <button type="button" className="am-ops-sbtn" aria-label={`${point.label} ${actionLabel}`} onClick={() => onConnect(point.id)}>{actionLabel}</button> : null}
  </div>;
}

export function OrderPointArchiveControl({ menuSiteId, point, action, disabled = false, label = "보관" }: { menuSiteId: string; point: ManagedOrderPoint; action: (data: FormData) => void; disabled?: boolean; label?: string }) {
  return <form data-unsaved-commit={point.draft || undefined} action={action} aria-busy={disabled}><input type="hidden" name="menuSiteId" value={menuSiteId} /><input type="hidden" name="tableId" value={point.id} /><button name="intent" value="archive" disabled={disabled} aria-label={`${point.label} ${point.draft ? "추가 취소" : "보관"}`}>{point.draft ? "추가 취소" : label}</button></form>;
}
