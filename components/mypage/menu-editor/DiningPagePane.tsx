"use client";

import type { ReactNode } from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";

import { ChevronRight } from "@/app/components/ui/site-arrow";
import { AmCard, AmEditHead } from "@/components/renewal";
import InfoTooltip from "@/components/ui/InfoTooltip";
import { MENU_FIELD_LIMITS } from "@/lib/menu-limits";

/*
 * Dining 메뉴판 구성 page pane (2026-12-03, DiningMenu canvas). Same flow as the Display page pane: edits apply to the
 * page draft as you type and the one bottom 저장 saves them. Fields are the old Dining page form's (name, description +
 * its switch, PC·tablet columns, text alignment) minus the numeric sort order (drag in the tree), plus the list of what
 * the page holds (categories/courses, widgets, menus without a category) with their add buttons.
 */
export type DiningPageColumns = 1 | 2;
export type DiningTextAlignment = "left" | "center";

export function DiningPageSketchIcon({ columns, size = "sm" }: { columns: DiningPageColumns; size?: "sm" | "md" }) {
  return (
    <span className="am-dsheet" data-size={size} data-columns={columns} aria-hidden="true">
      {Array.from({ length: columns }, (_, index) => <i key={index} />)}
    </span>
  );
}

export function getDiningPageMeta(columns: DiningPageColumns, alignment: DiningTextAlignment) {
  return `${columns}열 · ${alignment === "center" ? "가운데" : "왼쪽"} 정렬`;
}

export type DiningPagePart = {
  kind: "course" | "category" | "widget" | "item";
  id: string;
  name: string;
  meta?: string;
  hidden?: boolean;
};

const PART_LABEL: Record<DiningPagePart["kind"], string> = { course: "코스", category: "카테고리", widget: "위젯", item: "단독 메뉴" };

export default function DiningPagePane({
  pageId, pageLabel, title, description, descriptionVisible, supportsDescription, columns, alignment, onChange, parts,
  onSelectPart, onAddCategory, onAddItem, onAddWidget, addCategoryDisabledReason, addItemDisabledReason, addWidgetDisabledReason,
  onBack, actions,
}: {
  pageId: string;
  pageLabel: string;
  title: string;
  description: string;
  descriptionVisible: boolean;
  supportsDescription: boolean;
  columns: DiningPageColumns;
  alignment: DiningTextAlignment;
  onChange: (patch: { title?: string; description?: string; descriptionVisible?: boolean; layoutColumns?: DiningPageColumns; textAlignment?: DiningTextAlignment }) => void;
  parts: DiningPagePart[];
  onSelectPart: (part: DiningPagePart) => void;
  onAddCategory: () => void;
  onAddItem: () => void;
  onAddWidget?: () => void;
  addCategoryDisabledReason?: string;
  addItemDisabledReason?: string;
  addWidgetDisabledReason?: string;
  onBack: () => void;
  actions: ReactNode;
}) {
  const titleMax = MENU_FIELD_LIMITS.menuPages.title;
  const descriptionMax = MENU_FIELD_LIMITS.menuPages.description;
  const titleInvalid = !title.trim() || title.length > titleMax;
  const columnOptions: Array<{ value: DiningPageColumns; title: string; description: string }> = [
    { value: 1, title: "1열", description: "코스처럼 한 줄로 차례대로 읽는 구성에 좋아요." },
    { value: 2, title: "2열", description: "단품·음료처럼 메뉴가 많을 때 좋아요." },
  ];

  return (
    <div className="am-item-form" data-am-dining-page="">
      <AmEditHead kicker={`메뉴판 구조 › ${pageLabel}`} title={title.trim() || `새 ${pageLabel}`} onBack={onBack} actions={actions} />

      <AmCard title={`${pageLabel} 정보`}>
        <div className="am-field">
          <div className="am-label-row">
            <span className="am-label"><label htmlFor={`dining-page-title-${pageId}`}>{pageLabel} 이름<b aria-hidden="true"> *</b></label></span>
            <span className="am-label-action"><span className="am-counter" data-over={title.length > titleMax || undefined}>{title.length}/{titleMax}</span></span>
          </div>
          <input id={`dining-page-title-${pageId}`} className="am-input" value={title} maxLength={titleMax} required aria-invalid={titleInvalid || undefined}
            placeholder={`${pageLabel} 이름을 입력하세요`} onChange={(event) => onChange({ title: event.target.value })} />
          {titleInvalid && <p className="am-error">{!title.trim() ? "이름은 필수 입력입니다" : `최대 ${titleMax}자까지 입력 가능합니다`}</p>}
        </div>
        {supportsDescription && (
          <div className="am-field">
            <div className="am-label-row">
              <span className="am-label">
                <label htmlFor={`dining-page-description-${pageId}`}>{pageLabel} 설명</label>
                <InfoTooltip label={`${pageLabel} 설명 안내`}>사용을 꺼도 입력한 설명은 지워지지 않고, 공개 메뉴판에만 표시되지 않아요.</InfoTooltip>
              </span>
              <span className="am-label-action">
                <span className="am-counter" data-over={description.length > descriptionMax || undefined}>{description.length}/{descriptionMax}</span>
                <SwitchPrimitive.Root aria-label={`${pageLabel} 설명 사용`} className="am-switch am-switch-sm" checked={descriptionVisible}
                  onCheckedChange={(checked) => onChange({ descriptionVisible: checked })}><SwitchPrimitive.Thumb className="am-switch-thumb" /></SwitchPrimitive.Root>
              </span>
            </div>
            <textarea id={`dining-page-description-${pageId}`} className="am-textarea" rows={2} value={description} maxLength={descriptionMax} disabled={!descriptionVisible}
              placeholder={`${pageLabel} 설명을 입력하세요`} onChange={(event) => onChange({ description: event.target.value })} />
            <p className="am-caption">순서는 구조에서 줄 왼쪽의 손잡이(≡)를 끌거나, ↑↓ 버튼으로 바꿔요.</p>
          </div>
        )}
      </AmCard>

      <AmCard title="PC·태블릿 배치" help="모바일에서는 항상 1열로 보여요.">
        <div className="am-field">
          <div className="am-label-row"><span className="am-label"><span>배치 열</span></span></div>
          <div className="am-dpage-tiles" role="group" aria-label="배치 열">
            {columnOptions.map((option) => (
              <button key={option.value} type="button" className="am-dpage-tile" aria-pressed={columns === option.value} onClick={() => onChange({ layoutColumns: option.value })}>
                <DiningPageSketchIcon columns={option.value} size="md" />
                <span className="am-dpage-tile-top"><strong>{option.title}</strong><span className="am-dpage-radio" aria-hidden="true" /></span>
                <span className="am-dpage-tile-desc">{option.description}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="am-field">
          <div className="am-label-row"><span className="am-label"><span>텍스트 정렬</span></span></div>
          <div className="am-segment" role="group" aria-label="텍스트 정렬">
            {([{ value: "left", label: "왼쪽" }, { value: "center", label: "가운데" }] as const).map((option) => (
              <button key={option.value} type="button" aria-pressed={alignment === option.value} onClick={() => onChange({ textAlignment: option.value })}>{option.label}</button>
            ))}
          </div>
        </div>
      </AmCard>

      <AmCard title={`이 ${pageLabel}의 구성`} count={parts.length}
        tools={<div className="am-dining-parts-tools">
          <button type="button" className="am-btn am-btn-sm" disabled={Boolean(addCategoryDisabledReason)} title={addCategoryDisabledReason} onClick={onAddCategory}>+ 카테고리</button>
          <button type="button" className="am-btn am-btn-sm" disabled={Boolean(addItemDisabledReason)} title={addItemDisabledReason} onClick={onAddItem}>+ 단독 메뉴</button>
          {onAddWidget && <button type="button" className="am-btn am-btn-sm" disabled={Boolean(addWidgetDisabledReason)} title={addWidgetDisabledReason} onClick={onAddWidget}>+ 위젯</button>}
        </div>}>
        {parts.length ? (
          <div className="am-dpage-cats">
            {parts.map((part) => (
              <button key={`${part.kind}:${part.id}`} type="button" className="am-list-row" onClick={() => onSelectPart(part)}>
                <span className="am-tag" data-tone={part.kind === "course" ? "course" : "neutral"}>{PART_LABEL[part.kind]}</span>
                <span className="am-list-name">{part.name}</span>
                {part.hidden && <span className="am-tag" data-tone="neutral">숨김</span>}
                {part.meta && <span className="am-dpage-cat-count">{part.meta}</span>}
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            ))}
          </div>
        ) : <p className="am-note">아직 비어 있어요. 카테고리나 단독 메뉴를 추가해 주세요.</p>}
      </AmCard>
    </div>
  );
}
