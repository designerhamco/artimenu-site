"use client";

import { useId, useRef, useState } from "react";

import { ImageIcon, X } from "@/app/components/ui/site-icon";
import HelpTooltip from "@/components/ui/HelpTooltip";
import InfoTooltip from "@/components/ui/InfoTooltip";

import type { MenuWidgetType } from "@/lib/menu-widgets";

type WidgetImageUploadResponse = {
  ok?: boolean;
  imageUrl?: string;
  imagePath?: string;
  message?: string;
  error?: string;
};

type MenuWidgetImageFieldProps = {
  inputId?: string;
  invalid?: boolean;
  errorId?: string;
  menuSiteId: string;
  menuPageId: string;
  widgetId: string;
  widgetType: Extract<MenuWidgetType, "image" | "image_text">;
  imageUrl: string | null;
  imagePath: string | null;
  persistedImagePath: string | null;
  onChange: (value: { imageUrl: string | null; imagePath: string | null }) => void;
  onError?: (message: string) => void;
  editorLayout?: boolean;
  /** Basic editor renewal: am-field with one image row (thumbnail · file name · 변경 · delete). */
  appearance?: "renewal";
  onPendingChange?: (pending: boolean) => void;
};

export default function MenuWidgetImageField({
  inputId,
  invalid,
  errorId,
  menuSiteId,
  menuPageId,
  widgetId,
  widgetType,
  imageUrl,
  imagePath,
  persistedImagePath,
  onChange,
  onError,
  editorLayout = false,
  appearance,
  onPendingChange,
}: MenuWidgetImageFieldProps) {
  const generatedId = useId();
  const fileNameId = inputId ?? generatedId;
  const [fileName, setFileName] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [localError, setLocalError] = useState("");
  const hasImage = Boolean(imageUrl || imagePath);
  const currentImageIsUnsaved = Boolean(imagePath && imagePath !== persistedImagePath);

  function setError(message: string) {
    setLocalError(message);
    onError?.(message);
  }

  async function uploadImage(file: File) {
    setLocalError("");
    setIsUploading(true);
    onPendingChange?.(true);

    try {
      const formData = new FormData();
      formData.set("menuSiteId", menuSiteId);
      formData.set("menuPageId", menuPageId);
      formData.set("widgetId", widgetId);
      formData.set("widgetType", widgetType);
      formData.set("file", file);
      if (currentImageIsUnsaved && imagePath) {
        formData.set("previousUnsavedImagePath", imagePath);
      }

      const response = await fetch("/api/menu-widget-images", {
        method: "POST",
        body: formData,
      });
      const result = await response.json().catch(() => ({} as WidgetImageUploadResponse));

      if (!response.ok || !result.imageUrl || !result.imagePath) {
        setError(result.message || result.error || "위젯 이미지를 업로드하지 못했습니다.");
        return;
      }

      setFileName(file.name);
      onChange({ imageUrl: result.imageUrl, imagePath: result.imagePath });
    } catch {
      setError("위젯 이미지를 업로드하지 못했습니다.");
    } finally {
      setIsUploading(false);
      onPendingChange?.(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function removeImage() {
    setLocalError("");

    if (currentImageIsUnsaved && imagePath) {
      setIsRemoving(true);
      onPendingChange?.(true);
      try {
        const response = await fetch("/api/menu-widget-images", {
          method: "DELETE",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ menuSiteId, menuPageId, widgetId, imagePath }),
        });
        const result = await response.json().catch(() => ({} as WidgetImageUploadResponse));

        if (!response.ok) {
          setError(result.message || result.error || "임시 이미지를 삭제하지 못했습니다.");
          return;
        }
      } catch {
        setError("임시 이미지를 삭제하지 못했습니다.");
        return;
      } finally {
        setIsRemoving(false);
        onPendingChange?.(false);
      }
    }

    setFileName("");
    onChange({ imageUrl: null, imagePath: null });
  }

  if (appearance === "renewal") {
    return <div className="am-field">
      <div className="am-label-row">
        <span className="am-label">
          <label htmlFor={fileNameId}>위젯 이미지</label>
          <InfoTooltip label="위젯 이미지 안내">
            PNG, JPG, WebP · 최대 5MB. 업로드된 이미지는 화면에 맞게 자동 최적화될 수 있습니다. 본인이 촬영했거나 사용 권한이 있는 이미지만 업로드해 주세요.
          </InfoTooltip>
        </span>
      </div>
      <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
        disabled={isUploading || isRemoving} aria-label="위젯 이미지 파일 선택"
        onChange={event => { const file = event.currentTarget.files?.[0]; if (file) void uploadImage(file); }} />
      <div className="am-image-row" data-fit="cover">
        <span className="am-image-thumb" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {hasImage && imageUrl ? <img src={imageUrl} alt="" /> : <ImageIcon size={20} />}
        </span>
        <input id={fileNameId} className="am-image-name" aria-invalid={invalid || undefined} aria-describedby={invalid ? errorId : undefined} readOnly value={hasImage ? fileName || "등록된 이미지" : ""} placeholder="선택한 파일 없음" />
        <button id={`${fileNameId}-choose`} aria-describedby={invalid ? errorId : undefined} type="button" className="am-btn am-btn-sm" disabled={isUploading || isRemoving}
          onClick={() => fileInputRef.current?.click()}>{isUploading ? "업로드 중…" : hasImage ? "변경" : "파일 선택"}</button>
        {hasImage && <button type="button" className="am-btn am-btn-icon" aria-label="위젯 이미지 삭제" disabled={isUploading || isRemoving} onClick={() => void removeImage()}><X size={16} aria-hidden="true" /></button>}
      </div>
      {localError && <p role="alert" className="am-error">{localError}</p>}
    </div>;
  }

  if (editorLayout) {
    return <div className="site-field-stack">
      <div className="site-action-row">
        <label htmlFor={fileNameId} className="type-label">위젯 이미지</label>
        <HelpTooltip label="위젯 이미지 업로드 주의사항" hover>
          본인이 촬영했거나 사용 권한이 있는 이미지만 업로드해 주세요. 타인의 사진, 로고, 캐릭터, 상표를 무단으로 사용할 경우 서비스 이용이 제한될 수 있습니다.
        </HelpTooltip>
      </div>
      <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
        disabled={isUploading || isRemoving} aria-label="위젯 이미지 파일 선택"
        onChange={event => { const file = event.currentTarget.files?.[0]; if (file) void uploadImage(file); }} />
      <div className="site-editor-file-row">
        <input id={fileNameId} aria-invalid={invalid || undefined} aria-describedby={invalid ? errorId : undefined} className="site-field site-input" readOnly value={hasImage ? fileName || "등록된 이미지" : ""} placeholder="선택한 파일 없음" />
        <button id={`${fileNameId}-choose`} aria-describedby={invalid ? errorId : undefined} type="button" className="site-button site-button-primary" disabled={isUploading || isRemoving}
          onClick={() => fileInputRef.current?.click()}>{isUploading ? "업로드 중…" : hasImage ? "이미지 교체" : "파일 선택"}</button>
      </div>
      {hasImage && <div className="site-editor-image-preview">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {imageUrl && <img src={imageUrl} alt="" />}
        <button type="button" className="site-button site-button-outline site-button-icon" data-icon-size="compact"
          aria-label="위젯 이미지 삭제" disabled={isUploading || isRemoving} onClick={() => void removeImage()}><X /></button>
      </div>}
      <div className="site-stack-detail type-caption site-copy-muted">
        <p>메뉴판에 표시할 위젯 이미지를 등록하세요.</p>
        <p>PNG, JPG, WebP · 최대 5MB. 업로드된 이미지는 화면에 맞게 자동 최적화될 수 있습니다.</p>
      </div>
      {localError && <p role="alert" className="site-notice site-notice-error type-body-sm">{localError}</p>}
    </div>;
  }

  return (
    <div className="site-section site-editor-subpanel p-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-none border border-zinc-200 bg-white sm:w-40">
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="px-4 text-center text-support font-medium text-zinc-600">이미지 없음</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <label className="block text-support font-medium text-zinc-600">위젯 이미지</label>
          <p className="mt-1 break-keep text-support font-medium leading-relaxed text-zinc-600">
            JPG, PNG, WebP 이미지를 업로드할 수 있습니다. 실제 공개 반영은 하단의 최종 저장 후 진행됩니다.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={isUploading || isRemoving}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) void uploadImage(file);
              }}
              className="hidden"
            />
            <button type="button" disabled={isUploading || isRemoving} className="site-button site-button-primary" onClick={() => fileInputRef.current?.click()}>
              {isUploading ? "업로드 중…" : hasImage ? "이미지 교체" : "파일 선택"}
            </button>
            {hasImage && (
              <button
                type="button"
                onClick={() => void removeImage()}
                disabled={isUploading || isRemoving}
                className="site-button site-button-outline"
              >
                이미지 제거
              </button>
            )}
          </div>
          {currentImageIsUnsaved && (
            <p className="mt-2 text-support font-medium text-amber-600">새 이미지가 임시 업로드되었습니다. 최종 저장 전까지는 공개 메뉴판에 반영되지 않습니다.</p>
          )}
          {localError && (
            <p className="site-notice site-notice-error mt-2 break-keep px-3 py-2 text-support font-medium leading-relaxed">{localError}</p>
          )}
        </div>
      </div>
    </div>
  );
}
