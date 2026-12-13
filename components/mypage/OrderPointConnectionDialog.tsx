"use client";

import type { OrderPointConnectRequest } from "@/lib/order-point-connection";
import type { ComponentProps, RefObject } from "react";
import { AmNotice } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import type { OrderPointDeviceSettings } from "@/lib/terminal-device-info";
import type { ManagedOrderPoint } from "./OrderPointControls";
import OrderPointDeviceConnection from "./OrderPointDeviceConnection";

/** Put the guide video here when it is ready (public/guides/…mp4); until then the steps show in its place. */
const TABLET_GUIDE_VIDEO: string | null = null;

/** 공용 태블릿 연결 안내 (2026-12-14, user: 연결 팝업에 동영상 안내): a video slot over the three steps. */
function TabletConnectGuide({ kiosk }: { kiosk: boolean }) {
  const device = kiosk ? "키오스크" : "태블릿";
  return <section className="am-ops-tguide" aria-label={`${device} 연결하는 방법`}>
    {TABLET_GUIDE_VIDEO ? <video src={TABLET_GUIDE_VIDEO} controls muted playsInline preload="metadata" />
      : <div className="am-ops-tguide-slot" aria-hidden="true"><span>연결 방법 영상 준비 중</span></div>}
    <ol>
      <li>매장에 둘 {device}에서 아티메뉴에 로그인해요</li>
      <li>매장 운영 › 테이블 배치에서 이 {kiosk ? "키오스크" : "테이블"}를 눌러요</li>
      <li>{kiosk ? "키오스크" : "공용 태블릿"}의 <b>연결하기</b>를 누르고 아래 <b>연결</b>을 눌러요</li>
    </ol>
  </section>;
}

/** One connection layer shared by list rows and selected floor-plan points. */
export default function OrderPointConnectionDialog({ menuSiteId, point, published, setup, onClose, mutateAction, returnFocusRef, enableRequest }: {
  menuSiteId: string; point: ManagedOrderPoint | null; published: boolean; setup: OrderPointDeviceSettings | null;
  enableRequest?: OrderPointConnectRequest; returnFocusRef?: RefObject<HTMLButtonElement | null>; onClose: () => void; mutateAction?: ComponentProps<typeof OrderPointDeviceConnection>["mutateAction"];
}) {
  return <AmDialog open={Boolean(point)} onOpenChange={open => { if (!open) onClose(); }} surface="ops" title={`${point?.label ?? ""} · ${point?.kind === "kiosk" ? "키오스크" : "공용 태블릿"} 연결`}
    onCloseAutoFocus={event => { if (returnFocusRef?.current?.isConnected) { event.preventDefault(); returnFocusRef.current.focus(); } }}>
    {point ? <TabletConnectGuide kiosk={point.kind === "kiosk"} /> : null}
    {point && setup ? <OrderPointDeviceConnection key={`${point.id}:${enableRequest?.feature ?? "connection"}`} enableRequest={enableRequest} embedded menuSiteId={menuSiteId} point={point} published={published} setup={setup} mutateAction={mutateAction} /> : <AmNotice tone="error" role="alert">기기 정보를 불러오지 못했습니다. 페이지를 새로고침해 주세요.</AmNotice>}
  </AmDialog>;
}
