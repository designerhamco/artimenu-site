"use client";
import { useId } from "react";
import { FLOOR_PLAN_DISPLAY_ASPECT_RATIO, floorGridAspectRatio, type FloorGrid } from "@/lib/menu-floor-plan";
import type { CSSProperties, ComponentPropsWithRef, ComponentPropsWithoutRef, ReactNode } from "react";

/* Store operations floor plan (orders and 테이블·키오스크). Styles: components/renewal/ops-floor.css. */
type Rect = { x: number; y: number; width: number; height: number };
/** `grid` = the room's columns × rows (renewal C step 3); the canvas keeps one cell shape for any count. */
/** `cell` (order view, renewal C step 3-3) = the cell shape and the width a cell never goes below; the canvas scrolls instead. */
export function FloorPlanCanvas({ name, grid, cell, editing = false, drawing = false, children, ...props }: Omit<ComponentPropsWithRef<"div">, "className" | "style"> & { name: string; grid?: FloorGrid; cell?: { aspect: number; minWidthRem: number }; editing?: boolean; drawing?: boolean }) {
  const aspectRatio = grid ? floorGridAspectRatio(grid, cell?.aspect) : FLOOR_PLAN_DISPLAY_ASPECT_RATIO;
  return <div {...props} className="am-floor-canvas" style={{ aspectRatio, "--floor-plan-aspect": aspectRatio, ...(grid ? {
    "--floor-grid-size": grid.columns, "--floor-grid-rows": grid.rows,
    "--floor-grid-cell-x": `${100 / grid.columns}%`, "--floor-grid-cell-y": `${100 / grid.rows}%`,
    ...(cell ? { "--floor-min-cell": `${cell.minWidthRem}rem` } : {}),
  } : {}) } as CSSProperties} data-floor-grid={grid ? `${grid.columns}x${grid.rows}` : undefined} data-editing={editing} data-drawing={drawing} role="group" aria-label={`${name} 배치도`}>{children}</div>;
}
/** One connected editing surface: tools, the board and the footer. */
export function FloorPlanWorkspace({ tools, footer, children, roomManagement }: { tools: ReactNode; footer: ReactNode; children?: ReactNode; roomManagement?: boolean }) {
  return <section className="am-floor-ws" aria-label="매장 배치 편집" data-floor-room-management={roomManagement || undefined}><div className="am-floor-ws-tools">{tools}</div><div className="am-floor-ws-canvas">{children}</div><div className="am-floor-ws-footer">{footer}</div></section>;
}

export function FloorPlanObject({ rect, label, typeLabel, labelRole, disabled = false, selected = false, children, summary, actions, selectionControl, checked, pointKind, ...props }: Omit<ComponentPropsWithoutRef<"div">, "className" | "style" | "children"> & { rect: Rect; label: string; typeLabel?: string; labelRole?: "item-title"; disabled?: boolean; selected?: boolean; children?: ReactNode; summary?: ReactNode; actions?: ReactNode; selectionControl?: ReactNode; checked?: boolean; pointKind?: "table" | "kiosk" }) {
  const summaryId = useId();
  const geometry = { left: `${rect.x}%`, top: `${rect.y}%`, width: `${rect.width}%`, height: `${rect.height}%` };
  if (children != null) return <div {...props} className="am-floor-obj" style={geometry}
    role="group" aria-label={label} data-selected={selected} data-disabled={disabled} data-point-kind={pointKind}>{children}</div>;
  const overlay = Boolean(actions || selectionControl);
  const name = `${typeLabel ? `${typeLabel} · ` : ""}${label}${disabled ? " · 비활성" : ""}`;
  const interaction = <div {...props} aria-describedby={summary ? summaryId : props["aria-describedby"]} role="button" tabIndex={0} aria-label={name} aria-pressed={selected}
    className={overlay ? "am-floor-obj-interaction" : "am-floor-obj"} data-selected={selected} data-disabled={disabled} data-point-kind={pointKind} data-summary={Boolean(summary)} style={overlay ? undefined : geometry} title={name}>
    <span className="am-floor-obj-label" data-role={labelRole ?? (summary ? "label" : "caption")}>{label}{disabled ? " · 비활성" : null}</span>
    {summary ? <div id={summaryId} className="am-floor-obj-summary">{summary}</div> : null}
  </div>;
  if (!overlay) return interaction;
  return <div className="am-floor-obj" data-selected={selected} data-disabled={disabled} data-checked={checked || undefined} data-point-kind={pointKind} style={geometry}>
    {interaction}
    {selectionControl && <div className="am-floor-obj-choice" onPointerDown={event => event.stopPropagation()} onClick={event => event.stopPropagation()}>{selectionControl}</div>}
    {actions && <div className="am-floor-obj-actions" onPointerDown={event => event.stopPropagation()} onClick={event => event.stopPropagation()}>{actions}</div>}
  </div>;
}
