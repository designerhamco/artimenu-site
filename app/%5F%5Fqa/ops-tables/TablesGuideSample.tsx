"use client";

import { useRef, useState } from "react";
import MenuTableManager from "@/app/mypage/menus/[menuId]/tables/MenuTableManager";
import { initialMenuTableActionState } from "@/app/mypage/menus/[menuId]/tables/action-state";
import { DEFAULT_ORDER_POINT_POLICY } from "@/lib/order-point-policy";
import type { FloorDocument } from "@/lib/menu-floor-plan";

type Point = { id: string; label: string; kind: "table"; status: "active"; policy: typeof DEFAULT_ORDER_POINT_POLICY; policyAvailable: true };

/** 이용가이드 '테이블 등록하고 QR 받기' 촬영용 (?guide=1): an empty store whose rooms and tables are kept in this page only. */
export default function TablesGuideSample({ menuSiteId }: { menuSiteId: string }) {
  const [tables, setTables] = useState<Point[]>([]);
  const [plan, setPlan] = useState<{ revision: number; document: FloorDocument }>({ revision: 0, document: { rooms: [], placements: [] } });
  const pending = useRef<Point[]>([]);
  return <MenuTableManager menuSiteId={menuSiteId} tables={tables} canConfigure canDelete pointSettingsAvailable published
    connectionState={{ available: true, connections: [], lost: [] }}
    floorPlan={{ available: true, ...plan }}
    createPointAction={async (_, form) => {
      const point: Point = { id: crypto.randomUUID(), label: String(form.get("label")), kind: "table", status: "active", policy: DEFAULT_ORDER_POINT_POLICY, policyAvailable: true };
      pending.current = [...pending.current, point];
      return { ...initialMenuTableActionState, status: "success", tableId: point.id, registrationRoomId: String(form.get("roomId")) };
    }}
    saveFloorPlanAction={async (revision, document) => {
      const next = { revision: revision + 1, document }, added = pending.current;
      setPlan(next); setTables(current => [...current, ...added]); pending.current = [];
      return { status: "success", ...next };
    }}
    qr={{ menuSlug: "real-matcha", menuName: "REAL MATCHA", publicBaseUrl: "https://artimenu.kr", published: true,
      tables: Object.fromEntries(tables.map(table => [table.id, { qrPath: `/m/real-matcha?t=${table.id}`, tokenRotatedAt: "2027-01-02T00:00:00.000Z", status: "active" }])) }} />;
}
