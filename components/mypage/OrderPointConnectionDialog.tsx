"use client";

import type { OrderPointConnectRequest } from "@/lib/order-point-connection";
import type { ComponentProps, RefObject } from "react";
import { AmNotice } from "@/components/renewal";
import AmDialog from "@/components/renewal/AmDialog";
import type { OrderPointDeviceSettings } from "@/lib/terminal-device-info";
import type { ManagedOrderPoint } from "./OrderPointControls";
import OrderPointDeviceConnection from "./OrderPointDeviceConnection";

/** One connection layer shared by list rows and selected floor-plan points. */
export default function OrderPointConnectionDialog({ menuSiteId, point, published, setup, onClose, mutateAction, returnFocusRef, enableRequest }: {
  menuSiteId: string; point: ManagedOrderPoint | null; published: boolean; setup: OrderPointDeviceSettings | null;
  enableRequest?: OrderPointConnectRequest; returnFocusRef?: RefObject<HTMLButtonElement | null>; onClose: () => void; mutateAction?: ComponentProps<typeof OrderPointDeviceConnection>["mutateAction"];
}) {
  return <AmDialog open={Boolean(point)} onOpenChange={open => { if (!open) onClose(); }} surface="ops" title={`${point?.label ?? ""} · 기기 연결`}
    onCloseAutoFocus={event => { if (returnFocusRef?.current?.isConnected) { event.preventDefault(); returnFocusRef.current.focus(); } }}>
    {point && setup ? <OrderPointDeviceConnection key={`${point.id}:${enableRequest?.feature ?? "connection"}`} enableRequest={enableRequest} embedded menuSiteId={menuSiteId} point={point} published={published} setup={setup} mutateAction={mutateAction} /> : <AmNotice tone="error" role="alert">기기 정보를 불러오지 못했습니다. 페이지를 새로고침해 주세요.</AmNotice>}
  </AmDialog>;
}
