"use client";

import type { MenuWidgetType } from "@/lib/menu-widgets";

const TYPE_OPTIONS: Array<{
  value: MenuWidgetType;
  label: string;
  description: string;
}> = [
  { value: "image", label: "이미지", description: "이미지만 크게 보여 줘요." },
  { value: "text", label: "텍스트", description: "공지나 안내 문구를 보여 줘요." },
  { value: "image_text", label: "이미지 + 텍스트", description: "이미지와 설명을 함께 보여 줘요." },
];

type MenuWidgetTypePickerProps = {
  value: MenuWidgetType;
  onChange: (value: MenuWidgetType) => void;
  disabled?: boolean;
  compact?: boolean;
};

export default function MenuWidgetTypePicker({ value, onChange, disabled = false, compact = false }: MenuWidgetTypePickerProps) {
  if (compact) {
    return <div className="site-action-row site-editor-widget-choices" role="group" aria-label="위젯 유형">
      {TYPE_OPTIONS.map(option => <button key={option.value} type="button" disabled={disabled}
        className="site-choice site-choice-control" aria-pressed={value === option.value}
        onClick={() => onChange(option.value)}>{option.label}</button>)}
    </div>;
  }

  return (
    <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="위젯 유형">
      {TYPE_OPTIONS.map((option) => {
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            disabled={disabled}
            onClick={() => onChange(option.value)}
            aria-pressed={selected}
            className="site-choice site-choice-control"
          >
            <span className="block text-copy font-medium">{option.label}</span>
            <span className={`mt-1 block break-keep text-support font-medium leading-relaxed ${selected ? "text-zinc-200" : "text-zinc-600"}`}>
              {option.description}
            </span>
          </button>
        );
      })}
    </div>
  );
}
