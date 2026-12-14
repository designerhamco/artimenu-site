"use client";
import type { ReactNode } from "react";
import { getOperationHistoryRows, type OperationsFloorPlan } from "@/lib/operations-history";
import type { OperationRecordSources } from "@/lib/all-menu-operations";

/** Order/call history table (renewal B, OpsSubB frame 08): one flat table, including empty results. */
/** Row emphasis: attention = still waiting (orange edge), done = finished (gray copy). */
export type OperationsHistoryRowState = "attention" | "done" | undefined;

export default function OperationsHistoryTable<T extends { id: string; tableId: string; tableLabel: string }>({ noun, label, floorPlan, records, renderRecord, rowState, includeEmptyPoints = true, recordSources }: {
  noun: "주문" | "호출"; label?: string; includeEmptyPoints?: boolean; floorPlan: OperationsFloorPlan; records: readonly T[];
  recordSources?: OperationRecordSources;
  /** Returns five <td> cells: number, details, time, status, actions. */
  renderRecord: (record: T) => ReactNode;
  rowState?: (record: T) => OperationsHistoryRowState;
}) {
  const rows = getOperationHistoryRows(floorPlan, records).filter(row => includeEmptyPoints || row.record !== null);
  const titles = [...(recordSources ? ["메뉴판 이름"] : []), "룸 이름", "테이블·키오스크", `${noun} 번호`, `${noun} 내역`, `${noun} 시간`, "처리 상태", "관리"];
  return <div className="am-ops-tablewrap"><table className="am-ops-table" data-density="dense" data-noun={noun} data-sources={recordSources ? "" : undefined} aria-label={label ?? `${noun} 내역`}>
    <thead><tr>{titles.map(title => <th key={title}>{title}</th>)}</tr></thead>
    <tbody>{rows.length ? rows.map(row => <tr key={row.key} data-row={row.record && rowState ? rowState(row.record) : undefined} data-operation-row={row.record && rowState ? rowState(row.record) : undefined}>
      {recordSources ? <td>{row.record ? recordSources[row.record.id]?.menuSiteName ?? "확인 불가" : "—"}</td> : null}
      <td>{row.record && recordSources ? recordSources[row.record.id]?.roomName ?? "확인 불가" : row.roomName}</td><td data-nowrap><b>{row.pointLabel}</b></td>
      {row.record ? renderRecord(row.record) : <><td>—</td><td><span className="am-ops-muted">{noun} 내역 없음</span></td><td>—</td><td>—</td><td>—</td></>}
    </tr>) : <tr><td colSpan={recordSources ? 8 : 7}><p className="am-ops-tempty" role="status">조건에 맞는 {noun}이 없어요</p></td></tr>}</tbody>
  </table></div>;
}
