"use client";

import { useEffect, useId, useMemo, useState } from "react";
import type { ReactNode } from "react";

import * as SwitchPrimitive from "@radix-ui/react-switch";
import { AlignLeft, AlignCenter, AlignRight } from "@/app/components/ui/site-icon";
import HelpTooltip from "@/components/ui/HelpTooltip";
import InfoTooltip from "@/components/ui/InfoTooltip";
import { AmCard, AmEditHead } from "@/components/renewal";

import MenuEditorActionBar from "@/components/mypage/menu-editor/MenuEditorActionBar";
import MenuEditorSaveFeedback from "./MenuEditorSaveFeedback";
import { getWidgetImagePositionAxis, getWidgetImagePositionOnAxis, getWidgetImagePositionOptions } from "@/lib/menu-widget-image-position";

import MenuWidgetImageField from "@/components/mypage/menu-editor/MenuWidgetImageField";
import MenuWidgetTypePicker from "@/components/mypage/menu-editor/MenuWidgetTypePicker";
import {
  MAX_MENU_WIDGET_ALT_TEXT_LENGTH,
  MAX_MENU_WIDGET_DESCRIPTION_LENGTH,
  MAX_MENU_WIDGET_TITLE_LENGTH,
  MENU_WIDGET_ASPECT_RATIOS,
  MENU_WIDGET_OBJECT_FITS,
  MENU_WIDGET_TEXT_ALIGNS,
  type MenuWidgetDraft,
  type MenuWidgetType,
  validateMenuWidgetDraft,
} from "@/lib/menu-widgets";

type MenuWidgetDraftEditorMode = "create" | "copy" | "edit";

type MenuWidgetDraftEditorProps = {
  mode: MenuWidgetDraftEditorMode;
  basicEditor?: boolean;
  finalSaveDisabled?: boolean;
  finalSavePending?: boolean;
  finalSaveError?: string | null;
  onFinalSave?: () => void;
  menuSiteId: string;
  draft: MenuWidgetDraft;
  persistedImagePath: string | null;
  widgetCount: number;
  maxWidgetCount: number;
  isConfirmingDelete?: boolean;
  hasChanges?: boolean;
  onChange: (draft: MenuWidgetDraft) => void;
  onSave: () => void;
  onCancel: () => void;
  onCopy?: () => void;
  onRequestDelete?: () => void;
  onCancelDelete?: () => void;
  onConfirmDelete?: () => void;
};

const ASPECT_RATIO_LABELS: Record<string, string> = {
  "3:1": "가로형 3:1",
  "2:1": "가로형 2:1",
  "4:3": "가로형 4:3",
  "1:1": "정사각형 1:1",
  "3:4": "세로형 3:4",
  "1:2": "세로형 1:2",
  "1:3": "세로형 1:3",
};

const OBJECT_FIT_LABELS: Record<string, string> = {
  cover: "채우기",
  contain: "전체 보이기",
};

const OBJECT_POSITION_LABELS: Partial<Record<MenuWidgetDraft["settings"]["objectPosition"] & string, string>> = {
  "top-center": "위",
  "center-left": "왼쪽",
  center: "가운데",
  "center-right": "오른쪽",
  "bottom-center": "아래",
};

const GRID_POSITION_LABELS: Record<NonNullable<MenuWidgetDraft["settings"]["objectPosition"]>, string> = {
  "top-left": "상단 왼쪽",
  "top-center": "상단 가운데",
  "top-right": "상단 오른쪽",
  "center-left": "가운데 왼쪽",
  center: "정중앙",
  "center-right": "가운데 오른쪽",
  "bottom-left": "하단 왼쪽",
  "bottom-center": "하단 가운데",
  "bottom-right": "하단 오른쪽",
};

const WIDGET_TYPE_OPTIONS: Array<{ value: MenuWidgetType; label: string }> = [
  { value: "image", label: "이미지" },
  { value: "text", label: "텍스트" },
  { value: "image_text", label: "이미지 + 텍스트" },
];

const TEXT_ALIGN_LABELS: Record<string, string> = {
  left: "왼쪽",
  center: "가운데",
  right: "오른쪽",
};

export default function MenuWidgetDraftEditor({
  mode,
  basicEditor = false,
  finalSaveDisabled = false,
  finalSavePending = false,
  finalSaveError,
  onFinalSave,
  menuSiteId,
  draft,
  persistedImagePath,
  widgetCount,
  maxWidgetCount,
  isConfirmingDelete = false,
  hasChanges = true,
  onChange,
  onSave,
  onCancel,
  onCopy,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
}: MenuWidgetDraftEditorProps) {
  const fieldId = useId();
  const [imagePending, setImagePending] = useState(false);
  const [imageSize, setImageSize] = useState<{ url: string; width: number; height: number } | null>(null);
  useEffect(() => {
    if (!draft.imageUrl) return;
    const image = new window.Image();
    const url = draft.imageUrl;
    image.onload = () => setImageSize({ url, width: image.naturalWidth, height: image.naturalHeight });
    image.src = url;
    return () => { image.onload = null; };
  }, [draft.imageUrl]);
  const positionAxis = imageSize?.url === draft.imageUrl
    ? getWidgetImagePositionAxis(imageSize.width, imageSize.height, draft.settings.aspectRatio, draft.settings.objectFit)
    : null;
  const usesPositionGrid = draft.settings.objectFit === "contain";
  const positionOptions = getWidgetImagePositionOptions(positionAxis, draft.settings.objectFit);
  const selectedPosition = usesPositionGrid || !positionAxis
    ? draft.settings.objectPosition ?? "center"
    : getWidgetImagePositionOnAxis(draft.settings.objectPosition ?? "center", positionAxis);
  const positionField = positionOptions.length > 0 && <div className="site-field-stack" data-editor-span="full">
    <div className="site-action-row"><span className="type-label">{draft.settings.objectFit === "cover" ? "잘림 기준 위치" : "이미지 정렬 위치"}</span>
      <HelpTooltip label="이미지 기준 위치 도움말" hover>
        {draft.settings.objectFit === "cover" ? "이미지와 위젯 비율에 따라 잘리는 방향이 자동으로 정해집니다. 남길 부분의 기준 위치를 선택하세요." : "이미지 전체를 표시한 뒤 여백 안의 위치를 선택하세요. 여백이 없는 방향은 선택해도 위치가 달라지지 않을 수 있습니다."}
      </HelpTooltip>
    </div>
    <div className={usesPositionGrid ? "site-editor-image-position" : "site-action-row"} role="group" aria-label="이미지 기준 위치">
      {positionOptions.map(position => <button key={position} type="button"
        className={usesPositionGrid ? undefined : "site-choice site-choice-control"}
        aria-label={usesPositionGrid ? GRID_POSITION_LABELS[position] : undefined}
        title={usesPositionGrid ? GRID_POSITION_LABELS[position] : undefined}
        aria-pressed={selectedPosition === position}
        onClick={() => patchSettings({ objectPosition: position })}>
        {usesPositionGrid ? <span aria-hidden="true" /> : OBJECT_POSITION_LABELS[position]}
      </button>)}
    </div>
  </div>;

  const validation = useMemo(() => validateMenuWidgetDraft(draft), [draft]);
  const validationErrors = validation.valid ? [] : validation.errors;
  const usesImage = draft.type === "image" || draft.type === "image_text";
  const usesText = draft.type === "text" || draft.type === "image_text";
  const heading = mode === "create" ? "새 위젯 추가" : mode === "copy" ? "위젯 복사" : "위젯 수정";
  const saveLabel = mode === "create" ? "위젯 추가" : mode === "copy" ? "복사본 반영" : "수정 내용 반영";
  const countExceeded = widgetCount > maxWidgetCount;
  const saveDisabled = validationErrors.length > 0 || countExceeded || !hasChanges;

  function patchDraft(patch: Partial<MenuWidgetDraft>) {
    onChange({ ...draft, ...patch });
  }

  function patchSettings(patch: Partial<MenuWidgetDraft["settings"]>) {
    onChange({ ...draft, settings: { ...draft.settings, ...patch } });
  }

  function changeType(type: MenuWidgetType) {
    if (type === draft.type) return;

    const nextDraft: MenuWidgetDraft = {
      ...draft,
      type,
      title: type === "image" ? "" : draft.title,
      description: type === "image" ? "" : draft.description,
      imageUrl: type === "text" ? null : draft.imageUrl,
      imagePath: type === "text" ? null : draft.imagePath,
      settings: {
        aspectRatio: type === "image" ? draft.settings.aspectRatio || "2:1" : draft.settings.aspectRatio || "4:3",
        objectFit: draft.settings.objectFit || "cover",
        objectPosition: draft.settings.objectPosition || "center",
        textAlign: draft.settings.textAlign || "left",
        placement: draft.settings.placement || "flow",
        altText: type === "text" ? "" : draft.settings.altText,
      },
    };
    onChange(nextDraft);
  }

  if (basicEditor) {
    const busy = imagePending || finalSavePending;
    const feedbackId = `${fieldId}-save-feedback`;
    const issueFieldIds: Record<string, string> = { title: `${fieldId}-title`, description: `${fieldId}-body`, imageUrl: `${fieldId}-image-choose`, "settings.aspectRatio": `${fieldId}-ratio`, "settings.objectFit": `${fieldId}-fit` };
    const titleInvalid = validationErrors.some(error => error.field === "title");
    const bodyInvalid = validationErrors.some(error => error.field === "description");
    const amPositionField = positionOptions.length > 0 && <div className="am-field am-span-full">
      <div className="am-label-row"><span className="am-label"><span>{draft.settings.objectFit === "cover" ? "잘림 기준" : "정렬 위치"}</span>
        <InfoTooltip label="이미지 기준 위치 안내">
          {draft.settings.objectFit === "cover" ? "이미지와 위젯 비율에 따라 잘리는 방향이 자동으로 정해집니다. 남길 부분의 기준 위치를 선택하세요." : "이미지 전체를 표시한 뒤 여백 안의 위치를 선택하세요. 여백이 없는 방향은 선택해도 위치가 달라지지 않을 수 있습니다."}
        </InfoTooltip>
      </span></div>
      <div className={usesPositionGrid ? "am-position-grid" : "am-segment"} role="group" aria-label="이미지 기준 위치">
        {positionOptions.map(position => <button key={position} type="button"
          aria-label={usesPositionGrid ? GRID_POSITION_LABELS[position] : undefined}
          title={usesPositionGrid ? GRID_POSITION_LABELS[position] : undefined}
          aria-pressed={selectedPosition === position}
          onClick={() => patchSettings({ objectPosition: position })}>
          {usesPositionGrid ? <span aria-hidden="true" /> : OBJECT_POSITION_LABELS[position]}
        </button>)}
      </div>
    </div>;

    return <div className="am-item-form" data-basic-widget-form>
      <AmEditHead
        kicker={mode === "edit" ? "위젯" : mode === "copy" ? "위젯 복사" : "새 위젯"}
        title={draft.title.trim() || (draft.type === "image" ? "이미지 위젯" : "새 위젯")}
        onBack={onCancel}
        actions={mode === "edit" ? <>
          {onCopy && <button type="button" className="am-btn am-btn-sm" aria-label="위젯 복사" disabled={widgetCount >= maxWidgetCount} onClick={onCopy}>복사</button>}
          {onRequestDelete && <button type="button" className="am-btn am-btn-sm am-btn-danger" aria-label="위젯 삭제" onClick={onRequestDelete}>삭제</button>}
        </> : undefined}
      />
      {isConfirmingDelete && <div className="am-confirm" role="alert">
        <span>이 위젯을 삭제할까요?</span>
        <button type="button" className="am-btn am-btn-sm am-btn-danger" onClick={onConfirmDelete}>위젯 삭제</button>
        <button type="button" className="am-btn am-btn-sm" onClick={onCancelDelete}>취소</button>
      </div>}
      <fieldset disabled={busy} className="am-fieldset" aria-busy={busy}>
        <AmCard title="위젯" audience="customer" help="이미지, 텍스트 또는 이미지와 텍스트를 함께 표시할 수 있습니다."
          tools={<SwitchPrimitive.Root aria-label="위젯 사용 여부" className="am-switch" checked={draft.visible} onCheckedChange={visible => patchDraft({ visible })}><SwitchPrimitive.Thumb className="am-switch-thumb" /></SwitchPrimitive.Root>}>
          <div className="am-field">
            <div className="am-label-row"><span className="am-label"><span id={`${fieldId}-type`}>유형</span></span></div>
            <div className="am-segment" role="group" aria-labelledby={`${fieldId}-type`}>
              {WIDGET_TYPE_OPTIONS.map(option => <button key={option.value} type="button" aria-pressed={draft.type === option.value} onClick={() => changeType(option.value)}>{option.label}</button>)}
            </div>
          </div>
        </AmCard>
        {usesImage && <AmCard title="이미지" audience="customer">
          <MenuWidgetImageField appearance="renewal" invalid={validationErrors.some(error => error.field === "imageUrl")} errorId={feedbackId} inputId={`${fieldId}-image`} menuSiteId={menuSiteId} menuPageId={draft.menuPageId} widgetId={draft.id}
            widgetType={draft.type === "image_text" ? "image_text" : "image"} imageUrl={draft.imageUrl}
            imagePath={draft.imagePath} persistedImagePath={persistedImagePath}
            onPendingChange={setImagePending} onChange={image => patchDraft(image)} />
          <div className="am-cols-2">
            <div className="am-field">
              <div className="am-label-row"><span className="am-label"><label htmlFor={`${fieldId}-ratio`}>비율</label><InfoTooltip label="이미지 비율 안내">선택한 비율이 PC·태블릿·모바일에 동일하게 적용됩니다.</InfoTooltip></span></div>
              <select id={`${fieldId}-ratio`} className="am-select" value={draft.settings.aspectRatio}
                onChange={event => patchSettings({ aspectRatio: event.currentTarget.value as MenuWidgetDraft["settings"]["aspectRatio"] })}>
                {!MENU_WIDGET_ASPECT_RATIOS.some(ratio => ratio === draft.settings.aspectRatio) && <option value={draft.settings.aspectRatio}>{draft.settings.aspectRatio}</option>}
                {MENU_WIDGET_ASPECT_RATIOS.map(ratio => <option key={ratio} value={ratio}>{ASPECT_RATIO_LABELS[ratio]}</option>)}
              </select>
            </div>
            <div className="am-field">
              <div className="am-label-row"><span className="am-label"><span id={`${fieldId}-fit-label`}>맞춤</span><InfoTooltip label="이미지 맞춤 안내">채우기는 영역을 빈틈없이 채워 이미지 일부가 잘릴 수 있고, 전체 보이기는 여백이 생길 수 있습니다.</InfoTooltip></span></div>
              <div id={`${fieldId}-fit`} className="am-segment" role="group" aria-labelledby={`${fieldId}-fit-label`}>
                {MENU_WIDGET_OBJECT_FITS.map(fit => <button key={fit} type="button" aria-pressed={draft.settings.objectFit === fit} onClick={() => patchSettings({ objectFit: fit })}>{OBJECT_FIT_LABELS[fit]}</button>)}
              </div>
            </div>
            {amPositionField}
          </div>
        </AmCard>}
        {usesText && <AmCard title="텍스트" audience="customer">
          <div className="am-field">
            <div className="am-label-row"><span className="am-label"><label htmlFor={`${fieldId}-title`}>제목</label></span><span className="am-counter">{draft.title.length}/{MAX_MENU_WIDGET_TITLE_LENGTH}</span></div>
            <input id={`${fieldId}-title`} aria-invalid={titleInvalid || undefined} aria-describedby={titleInvalid ? feedbackId : undefined} className="am-input" value={draft.title} maxLength={MAX_MENU_WIDGET_TITLE_LENGTH}
              onChange={event => patchDraft({ title: event.currentTarget.value })} placeholder="예: 매장 이용 안내" />
          </div>
          <div className="am-field">
            <div className="am-label-row"><span className="am-label"><label htmlFor={`${fieldId}-body`}>본문</label></span><span className="am-counter">{draft.description.length}/{MAX_MENU_WIDGET_DESCRIPTION_LENGTH}</span></div>
            <textarea id={`${fieldId}-body`} aria-invalid={bodyInvalid || undefined} aria-describedby={bodyInvalid ? feedbackId : undefined} className="am-textarea" rows={3} value={draft.description} maxLength={MAX_MENU_WIDGET_DESCRIPTION_LENGTH}
              onChange={event => patchDraft({ description: event.currentTarget.value })} placeholder="예: 계절 메뉴와 매장 소식을 확인해 주세요." />
          </div>
          <div className="am-field">
            <div className="am-label-row"><span className="am-label"><span id={`${fieldId}-align`}>정렬</span></span></div>
            <div className="am-segment" role="group" aria-labelledby={`${fieldId}-align`}>
              {MENU_WIDGET_TEXT_ALIGNS.map(align => {
                const Icon = { left: AlignLeft, center: AlignCenter, right: AlignRight }[align];
                return <button key={align} type="button" aria-pressed={draft.settings.textAlign === align} aria-label={`${TEXT_ALIGN_LABELS[align]} 정렬`} onClick={() => patchSettings({ textAlign: align })}><Icon size={18} aria-hidden="true" /></button>;
              })}
            </div>
          </div>
        </AmCard>}
        <MenuEditorActionBar pending={finalSavePending} dirty={hasChanges} appearance="renewal" cancelLabel="수정 취소">
          <button type="button" className="am-btn am-btn-primary" data-editor-save-action disabled={finalSaveDisabled || validationErrors.length > 0 || countExceeded}
            onClick={onFinalSave}>{finalSavePending ? "저장 중…" : "저장"}</button>
          {mode !== "edit" && <button type="button" className="am-btn" onClick={onCancel}>{mode === "copy" ? "복사 취소" : "추가 취소"}</button>}
        <MenuEditorSaveFeedback id={feedbackId} error={finalSaveError} issues={[
          ...validationErrors.map(error => ({ message: error.message, fieldId: issueFieldIds[error.field] })),
          ...(countExceeded ? [{ message: `한 페이지에는 위젯을 최대 ${maxWidgetCount}개까지 등록할 수 있습니다.` }] : []),
        ]} />
        </MenuEditorActionBar>
      </fieldset>
    </div>;
  }

  return (
    <div>
      <div className="mb-5">
        <p className="text-support font-medium uppercase text-zinc-600">Widget Detail</p>
        <h3 className="type-subsection-title mt-2 text-zinc-950">{heading}</h3>
        <p className="mt-2 break-keep text-copy font-semibold leading-relaxed text-zinc-600">
          위젯은 카테고리와 같은 최상위 콘텐츠입니다. 여기서 반영한 뒤 하단의 메뉴판 구성 저장을 눌러야 공개 메뉴판에 반영됩니다.
        </p>
      </div>

      <div className="grid gap-5">
        <FieldBlock label="위젯 유형">
          <MenuWidgetTypePicker value={draft.type} onChange={changeType} />
        </FieldBlock>

        <div className="site-section site-editor-subpanel p-4">
          <label className="flex items-center justify-between gap-3">
            <span>
              <span className="block text-copy font-medium text-zinc-950">메뉴판에 표시</span>
              <span className="mt-1 block text-support font-medium text-zinc-600">{draft.visible ? "표시함" : "표시 안 함"}</span>
            </span>
            <input
              type="checkbox"
              checked={draft.visible}
              onChange={(event) => patchDraft({ visible: event.currentTarget.checked })}
              className="h-5 w-5 rounded border-zinc-300 text-zinc-950 focus:ring-zinc-950"
            />
          </label>
        </div>

        {usesImage && (
          <MenuWidgetImageField
            menuSiteId={menuSiteId}
            menuPageId={draft.menuPageId}
            widgetId={draft.id}
            widgetType={draft.type === "image_text" ? "image_text" : "image"}
            imageUrl={draft.imageUrl}
            imagePath={draft.imagePath}
            persistedImagePath={persistedImagePath}
            onChange={(image) => patchDraft(image)}
          />
        )}

        {usesText && (
          <div className="grid gap-4">
            <FieldBlock label="제목">
              <input
                type="text"
                value={draft.title}
                maxLength={MAX_MENU_WIDGET_TITLE_LENGTH}
                onChange={(event) => patchDraft({ title: event.currentTarget.value })}
                placeholder="예: 오늘의 안내"
                className="site-field w-full border-zinc-200 px-4 py-3 text-zinc-900 transition"
              />
              <CharacterCounter value={draft.title} maxLength={MAX_MENU_WIDGET_TITLE_LENGTH} />
            </FieldBlock>
            <FieldBlock label="본문">
              <textarea
                value={draft.description}
                maxLength={MAX_MENU_WIDGET_DESCRIPTION_LENGTH}
                onChange={(event) => patchDraft({ description: event.currentTarget.value })}
                placeholder="메뉴판에 함께 보여줄 문구를 입력해주세요."
                rows={5}
                className="site-field w-full resize-y border-zinc-200 px-4 py-3 leading-relaxed text-zinc-900 transition"
              />
              <CharacterCounter value={draft.description} maxLength={MAX_MENU_WIDGET_DESCRIPTION_LENGTH} />
            </FieldBlock>
          </div>
        )}

        {usesImage && (
          <div className="site-section site-editor-subpanel grid gap-4 p-4 md:grid-cols-2">
            <FieldBlock label="이미지 비율">
              <select
                value={draft.settings.aspectRatio}
                onChange={(event) => patchSettings({ aspectRatio: event.currentTarget.value as MenuWidgetDraft["settings"]["aspectRatio"] })}
                className="site-field w-full border-zinc-200 px-3 py-2.5 text-zinc-800"
              >
                {MENU_WIDGET_ASPECT_RATIOS.map((ratio) => (
                  <option key={ratio} value={ratio}>{ASPECT_RATIO_LABELS[ratio] ?? ratio}</option>
                ))}
              </select>
              <p className="mt-2 break-keep text-support font-semibold leading-relaxed text-zinc-600">
                선택한 비율이 PC·태블릿·모바일에 동일하게 적용됩니다.
              </p>
            </FieldBlock>
            <FieldBlock label="이미지 맞춤">
              <select
                value={draft.settings.objectFit}
                onChange={(event) => patchSettings({ objectFit: event.currentTarget.value as MenuWidgetDraft["settings"]["objectFit"] })}
                className="site-field w-full border-zinc-200 px-3 py-2.5 text-zinc-800"
              >
                {MENU_WIDGET_OBJECT_FITS.map((fit) => (
                  <option key={fit} value={fit}>{OBJECT_FIT_LABELS[fit] ?? fit}</option>
                ))}
              </select>
            </FieldBlock>
            {positionField && <div className="md:col-span-2">{positionField}</div>}
            <div className="md:col-span-2">
              <FieldBlock label="이미지 대체 텍스트">
                <input
                  type="text"
                  value={draft.settings.altText}
                  maxLength={MAX_MENU_WIDGET_ALT_TEXT_LENGTH}
                  onChange={(event) => patchSettings({ altText: event.currentTarget.value })}
                  placeholder="이미지를 설명하는 짧은 문구"
                  className="site-field w-full border-zinc-200 px-4 py-3 text-zinc-900 transition"
                />
              </FieldBlock>
            </div>
          </div>
        )}

        {usesText && (
          <FieldBlock label="텍스트 정렬">
            <div className="flex flex-wrap gap-2">
              {MENU_WIDGET_TEXT_ALIGNS.map((align) => (
                <button
                  key={align}
                  type="button"
                  onClick={() => patchSettings({ textAlign: align })}
                  className={`site-button ${draft.settings.textAlign === align ? "site-button-primary" : "site-button-secondary"}`} aria-pressed={draft.settings.textAlign === align}
                >
                  {TEXT_ALIGN_LABELS[align] ?? align}
                </button>
              ))}
            </div>
          </FieldBlock>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-zinc-100 pt-5">
          {mode === "edit" && onCopy && (
            <button
              type="button"
              onClick={onCopy}
              disabled={widgetCount >= maxWidgetCount}
              className="site-button site-button-outline mr-auto"
            >
              위젯 복사
            </button>
          )}
          {mode === "edit" && onRequestDelete && onConfirmDelete ? (
            isConfirmingDelete ? (
              <span className="flex flex-wrap items-center justify-end gap-2">
                <span className="text-support font-medium text-red-600">이 위젯을 삭제할까요?</span>
                <button type="button" onClick={onConfirmDelete} className="site-button site-button-danger">위젯 삭제</button>
                <button type="button" onClick={onCancelDelete} className="site-button site-button-outline">취소</button>
              </span>
            ) : (
              <button type="button" onClick={onRequestDelete} className="site-button site-button-outline-danger">
                위젯 삭제
              </button>
            )
          ) : null}
          <button type="button" onClick={onCancel} className="site-button site-button-outline">
            취소
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saveDisabled}
            className="site-button site-button-primary"
          >
            {saveLabel}
          </button>
        <MenuEditorSaveFeedback issues={[
          ...validationErrors.map(error => ({ message: error.message })),
          ...(countExceeded ? [{ message: `한 페이지에는 위젯을 최대 ${maxWidgetCount}개까지 등록할 수 있습니다.` }] : []),
        ]} />
        </div>

      </div>
    </div>
  );
}

function FieldBlock({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="block">
      <span className="mb-2 block text-support font-medium text-zinc-600">{label}</span>
      {children}
    </div>
  );
}

function CharacterCounter({ value, maxLength }: { value: string; maxLength: number }) {
  const isTooLong = value.length > maxLength;

  return (
    <p className={`mt-1.5 text-right text-support font-medium ${isTooLong ? "text-red-600" : "text-zinc-600"}`}>
      {value.length} / {maxLength}
    </p>
  );
}
