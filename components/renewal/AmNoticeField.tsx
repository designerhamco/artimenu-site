"use client";

import * as SwitchPrimitive from "@radix-ui/react-switch";
import { useState } from "react";
import { Info } from "@/app/components/ui/site-icon";
import LiveCharacterCounter from "@/components/mypage/menu-editor/LiveCharacterCounter";

/**
 * One 안내사항 field with its 사용 switch (2026-12-04, NoticeToggle canvas).
 * Off: the copy stays in the form (read-only, dimmed) and is saved unchanged, but customers do not see it.
 * On and empty: a hint says the notice shows only once it has copy.
 */
export default function AmNoticeField({ index, name, visibleName, defaultValue, defaultVisible, maxLength, placeholder, error }: {
  index: number;
  name: string;
  visibleName: string;
  defaultValue: string;
  defaultVisible: boolean;
  maxLength: number;
  placeholder?: string;
  error?: string | null;
}) {
  const [visible, setVisible] = useState(defaultVisible);
  const [empty, setEmpty] = useState(!defaultValue.trim());
  const id = `editor-notice-${index}`;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const showHint = visible && empty && !error;
  return (
    <div className="am-field am-notice-field" data-off={visible ? undefined : ""}>
      <div className="am-label-row">
        <span className="am-label">
          <label htmlFor={id}>안내사항 {index}</label>
          {!visible && <span className="am-tag" data-tone="neutral">숨김</span>}
        </span>
        <span className="am-label-action">
          <span className="am-counter"><LiveCharacterCounter fieldName={name} initialLength={defaultValue.length} maxLength={maxLength} /></span>
          <SwitchPrimitive.Root
            name={visibleName}
            checked={visible}
            onCheckedChange={setVisible}
            aria-label={`안내사항 ${index} 손님 화면에 표시`}
            className="am-switch am-switch-sm"
          >
            <SwitchPrimitive.Thumb className="am-switch-thumb" />
          </SwitchPrimitive.Root>
        </span>
      </div>
      <textarea
        className="am-textarea"
        name={name}
        id={id}
        rows={1}
        defaultValue={defaultValue}
        maxLength={maxLength}
        placeholder={placeholder}
        readOnly={!visible}
        aria-readonly={!visible || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : showHint ? hintId : undefined}
        onInput={(event) => setEmpty(!event.currentTarget.value.trim())}
      />
      {showHint && <p id={hintId} className="am-notice-hint"><Info size={14} aria-hidden="true" />내용을 입력해야 손님 화면에 보여요.</p>}
      {error && <p id={errorId} className="am-error" role="alert">{error}</p>}
    </div>
  );
}
