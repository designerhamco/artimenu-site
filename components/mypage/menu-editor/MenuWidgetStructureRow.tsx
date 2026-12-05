import type { ReactNode } from "react";
import {
  getMenuWidgetEditorDisplayName,
  getMenuWidgetEditorTypeLabel,
  type MenuWidgetContentBlockDraft,
} from "@/lib/menu-widget-editor-draft";
import type { MenuWidgetDraft } from "@/lib/menu-widgets";
import { LayoutTemplate, Menu } from "@/app/components/ui/site-icon";

type MenuWidgetStructureRowProps = {
  block: MenuWidgetContentBlockDraft;
  widget: MenuWidgetDraft | null;
  selected?: boolean;
  /** Basic renewal: the widget has changes that are not saved yet (orange dot). */
  unsaved?: boolean;
  /** Basic renewal: ↑↓ shown on the selected row (2026-12-04). */
  moveControls?: ReactNode;
  dragDisabled?: boolean;
  onSelect?: () => void;
  onDragStart?: () => void;
  onDragOver?: () => void;
  onDrop?: () => void;
};

export default function MenuWidgetStructureRow({
  block,
  widget,
  selected = false,
  unsaved = false,
  moveControls = null,
  dragDisabled = false,
  onSelect,
  onDragStart,
  onDragOver,
  onDrop,
  basic = false,
}: MenuWidgetStructureRowProps & { basic?: boolean }) {
  const hidden = block.visible === false || widget?.visible === false;
  const displayName = getMenuWidgetEditorDisplayName(widget);
  const typeLabel = getMenuWidgetEditorTypeLabel(widget?.type ?? "");
  const rowLabel = `위젯 (${typeLabel.replace(/ 위젯$/, "").replace(/\s*\+\s*/g, "+")})`;

  return (
    <div
      data-widget-structure-row={block.id}
      onDragOver={(event) => {
        if (!onDragOver && !onDrop) return;
        event.preventDefault();
        onDragOver?.();
      }}
      onDrop={(event) => {
        if (!onDrop) return;
        event.preventDefault();
        onDrop();
      }}
      data-active={basic && selected ? "true" : undefined}
      data-unsaved={basic && unsaved ? "true" : undefined}
      className={basic ? "am-tree-row am-tree-widget" : `site-editor-tree-row w-full min-w-0 rounded-none text-left transition ${
        selected ? "bg-zinc-950 text-white" : "text-zinc-600 hover:bg-zinc-100"
      }`}
    >
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          draggable={!dragDisabled}
          disabled={dragDisabled}
          data-icon-size="compact"
          onDragStart={(event) => {
            event.stopPropagation();
            if (dragDisabled) {
              event.preventDefault();
              return;
            }
            onDragStart?.();
          }}
          onClick={(event) => event.stopPropagation()}
          className={`site-icon-control inline-flex shrink-0 select-none items-center justify-center ${
            dragDisabled
              ? "cursor-not-allowed text-zinc-200"
              : selected
                ? "cursor-grab text-zinc-300 hover:text-white active:cursor-grabbing"
                : "cursor-grab text-zinc-300 hover:text-zinc-600 active:cursor-grabbing"
          } `}
          aria-label="위젯 순서 이동"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>
        <button type="button" onClick={onSelect} aria-label={`${rowLabel} · ${displayName}`} title={displayName} className="flex min-w-0 flex-1 items-center gap-1.5 text-left">
          {basic ? (
            <>
              <LayoutTemplate size={18} aria-hidden="true" className="am-tree-widget-icon" />
              <span className="min-w-0 truncate">위젯 · {displayName}</span>
              {unsaved && <span className="am-unsaved-dot" role="img" aria-label="저장 안 됨" />}
            </>
          ) : <span className={`min-w-0 truncate text-support font-medium ${selected ? "text-white" : "text-zinc-700"}`}>{rowLabel}</span>}
          {hidden && basic ? <span className="am-tag" data-tone="neutral">숨김</span> : hidden && (
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-support font-medium ${selected ? "bg-zinc-800 text-zinc-300" : "bg-zinc-100 text-zinc-600"}`}>
              숨김
            </span>
          )}
        </button>
        {basic && moveControls}
      </div>
    </div>
  );
}
