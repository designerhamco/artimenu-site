"use client";
import { useState, type ReactNode } from "react";
import AmDialog from "@/components/renewal/AmDialog";
import type { OperationHistoryRecord, OperationsFloorPlan } from "@/lib/operations-history";

/**
 * A history list with its detail popup. The floor-plan view of history was dropped with the store-operations C screens
 * (both screens passed `listOnly`), so only the list and the popup remain; `listOnly` and `floorPlan` are kept for callers.
 */
export default function OperationsHistoryViews({ noun, records, renderList, renderDetail }: {
  noun: "주문" | "호출";
  listOnly?: boolean;
  records: OperationHistoryRecord[];
  floorPlan?: OperationsFloorPlan;
  renderList: (open: (recordId: string) => void) => ReactNode;
  renderDetail: (recordIds: string[]) => ReactNode;
}) {
  const [selection, setSelection] = useState<{ recordId: string; label: string } | null>(null);
  const selected = selection ? records.filter(item => item.id === selection.recordId) : [];
  const openRecord = (recordId: string) => {
    setSelection({ recordId, label: records.find(record => record.id === recordId)?.pointLabel ?? "테이블·키오스크" });
  };
  return <>
    {renderList(openRecord)}
    <AmDialog open={selection !== null} onOpenChange={open => { if (!open) setSelection(null); }} surface="ops"
      title={`${selected[0]?.pointLabel ?? selection?.label ?? "테이블·키오스크"} ${noun} 내역`}
      subtitle="지금 조회한 조건의 내역이에요">
      {selected.length ? renderDetail(selected.map(item => item.id)) : <p className="am-ops-dlg-copy">현재 조건에 맞는 내역이 없습니다.</p>}
    </AmDialog>
  </>;
}
