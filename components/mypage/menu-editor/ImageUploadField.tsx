"use client";

import { IMAGE_UPLOAD_DRAFT_RESET_EVENT } from "@/lib/menu-editor-events";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { ImageIcon, X } from "@/app/components/ui/site-icon";

import { saveMenuEditorScrollPosition } from "@/components/mypage/menu-editor/MenuEditorScrollRestoration";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { getImageUploadPolicy, validateImageUploadFile, type ImageUploadTarget } from "@/lib/image-upload-policy";

import HelpTooltip from "@/components/ui/HelpTooltip";

type ImageUploadFieldProps = {
  label: string;
  uploadButtonLabel?: string;
  editorLayout?: boolean;
  labelAction?: ReactNode;
  hidePreview?: boolean;
  disabled?: boolean;
  hideDelete?: boolean;
  barePicker?: boolean;
  /** Renewal lists (광고, 2026-12-02): render only the hidden file input (+ status); outside labels open it via fileInputId. */
  pickerOnly?: boolean;
  fileInputId?: string;
  /** Editor layout only: move description and file guidance into the label tooltip. */
  guidanceInTooltip?: boolean;
  /** "renewal": 2026-12 renewal field (components/renewal) — label row + one image row (thumbnail · file name · 변경 · delete). */
  appearance?: "renewal";
  menuId: string;
  target: ImageUploadTarget;
  recordId?: string;
  currentUrl?: string | null;
  description?: string;
  deferredDeleteName?: string;
  draftImageUrlInputName?: string;
  draftImagePathInputName?: string;
  uploadSuccessMessage?: string;
  deleteSuccessMessage?: string;
  deleteConfirmTitle?: string;
  deleteConfirmDescription?: string;
  fileGuidance?: ReactNode;
  optimizationGuidance?: ReactNode;
  onUploadPendingChange?: (pending: boolean) => void;
  emptyPreview?: ReactNode;
  onDraftImageChange?: (draft: { imageUrl: string | null; imagePath: string | null; imageAction: "replace" | "delete" }) => void;
};

type UploadState =
  | { type: "idle"; message: string | null }
  | { type: "loading"; message: string }
  | { type: "success"; message: string }
  | { type: "error"; message: string };

function getStateClassName(type: UploadState["type"]) {
  if (type === "success") {
    return "border-emerald-100 bg-emerald-50 text-emerald-700";
  }

  if (type === "error") {
    return "border-red-100 bg-red-50 text-red-700";
  }

  return "border-zinc-100 bg-zinc-50 text-zinc-600";
}

export default function ImageUploadField({
  label,
  uploadButtonLabel,
  editorLayout = false,
  labelAction,
  hidePreview = false,
  disabled = false,
  hideDelete = false,
  barePicker = false,
  pickerOnly = false,
  fileInputId,
  guidanceInTooltip = false,
  appearance,
  menuId,
  target,
  recordId,
  currentUrl,
  description,
  deferredDeleteName,
  draftImageUrlInputName,
  draftImagePathInputName,
  uploadSuccessMessage = "이미지가 업로드되었습니다.",
  deleteSuccessMessage = "이미지 삭제가 임시 반영되었습니다. 저장을 눌러야 공개 메뉴판에 반영됩니다.",
  deleteConfirmTitle = "이 이미지를 삭제할까요?",
  deleteConfirmDescription = "삭제하면 저장 후 공개 메뉴판에 반영됩니다.",
  fileGuidance,
  optimizationGuidance = "업로드된 이미지는 화면에 맞게 자동 최적화될 수 있습니다.",
  onUploadPendingChange,
  emptyPreview,
  onDraftImageChange,
}: ImageUploadFieldProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const fileNameId = useId();
  const [fileName, setFileName] = useState("");
  const [previewUrl, setPreviewUrl] = useState(currentUrl ?? "");
  const [state, setState] = useState<UploadState>({ type: "idle", message: null });
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isMarkedForDeferredDelete, setIsMarkedForDeferredDelete] = useState(false);
  const [draftImageUrl, setDraftImageUrl] = useState("");
  const [draftImagePath, setDraftImagePath] = useState("");
  const isLoading = state.type === "loading";
  const usesDraftUpload =
    target === "menu-pattern-band-draft" ||
    target === "menu-popup-image-draft" ||
    target === "site-logo-draft" ||
    target === "site-cover-draft" ||
    target === "site-intro-image-draft" ||
    target === "display-page-image-draft" ||
    target === "menu-item-draft";
  const isLogoUpload = target === "site-logo" || target === "site-logo-draft";
  const uploadPolicy = getImageUploadPolicy(target);

  useEffect(() => {
    function handleDraftReset(event: Event) {
      const detail = (event as CustomEvent<{
        draftImageUrlInputName?: string;
        imageUrl?: string | null;
        imagePath?: string | null;
        deleteImage?: boolean;
      }>).detail;

      if (!draftImageUrlInputName || detail?.draftImageUrlInputName !== draftImageUrlInputName) {
        return;
      }

      setFileName("");
      setPreviewUrl(detail.imageUrl ?? "");
      setDraftImageUrl(detail.imageUrl ?? "");
      setDraftImagePath(detail.imagePath ?? "");
      setIsMarkedForDeferredDelete(Boolean(detail.deleteImage));
      setIsConfirmingDelete(false);
      setState({ type: "success", message: "샘플 이미지가 임시 반영되었습니다. 저장을 눌러야 공개 메뉴판에 반영됩니다." });
    }

    window.addEventListener(IMAGE_UPLOAD_DRAFT_RESET_EVENT, handleDraftReset);
    return () => window.removeEventListener(IMAGE_UPLOAD_DRAFT_RESET_EVENT, handleDraftReset);
  }, [draftImageUrlInputName]);

  async function uploadFile(file: File) {
    const validationMessage = validateImageUploadFile(file, target);

    if (validationMessage) {
      setState({ type: "error", message: validationMessage });
      return;
    }

    const formData = new FormData();
    formData.set("target", target);
    formData.set("menuId", menuId);
    formData.set("recordId", recordId ?? "");
    formData.set("file", file);

    onUploadPendingChange?.(true);
    setState({ type: "loading", message: "이미지를 업로드하고 있습니다." });

    try {
      const response = await fetch("/api/menu-images", {
        method: "POST",
        body: formData,
      });
      const result = (await response.json()) as { ok?: boolean; message?: string; imageUrl?: string | null; imagePath?: string | null };

      if (!response.ok || !result.ok) {
        throw new Error(result.message ?? "이미지 업로드에 실패했습니다.");
      }

      setFileName(file.name);
      setPreviewUrl(result.imageUrl ?? "");
      setDraftImageUrl(result.imageUrl ?? "");
      setDraftImagePath(result.imagePath ?? "");
      onDraftImageChange?.({ imageUrl: result.imageUrl ?? null, imagePath: result.imagePath ?? null, imageAction: "replace" });
      setIsConfirmingDelete(false);
      setIsMarkedForDeferredDelete(false);
      setState({ type: "success", message: uploadSuccessMessage });
      if (!usesDraftUpload) {
        saveMenuEditorScrollPosition(menuId);
        router.refresh();
      }
    } catch (error) {
      setState({ type: "error", message: error instanceof Error ? error.message : "이미지 업로드 중 오류가 발생했습니다." });
    } finally {
      onUploadPendingChange?.(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  async function deleteImage() {
    if (deferredDeleteName || onDraftImageChange) {
      setPreviewUrl("");
      setDraftImageUrl("");
      setDraftImagePath("");
      onDraftImageChange?.({ imageUrl: null, imagePath: null, imageAction: "delete" });
      setIsConfirmingDelete(false);
      setIsMarkedForDeferredDelete(true);
      const message = deleteSuccessMessage;
      setState({ type: "success", message });
      toast.success(message);
      return;
    }

    setState({ type: "loading", message: "이미지를 삭제하고 있습니다." });

    try {
      const response = await fetch("/api/menu-images", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          target,
          menuId,
          recordId: recordId ?? "",
        }),
      });
      const result = (await response.json()) as { ok?: boolean; message?: string };

      if (!response.ok || !result.ok) {
        throw new Error(result.message ?? "이미지 삭제에 실패했습니다.");
      }

      setPreviewUrl("");
      setIsConfirmingDelete(false);
      setState({ type: "success", message: "이미지가 삭제되었습니다." });
      toast.success("이미지가 삭제되었습니다.");
      saveMenuEditorScrollPosition(menuId);
      router.refresh();
    } catch (error) {
      setState({ type: "error", message: error instanceof Error ? error.message : "이미지 삭제 중 오류가 발생했습니다." });
    }
  }

  const uploadButton = (
    <button type="button" disabled={isLoading || disabled} onClick={() => inputRef.current?.click()}
      className="site-button site-button-primary">
      {isLoading && <LoadingSpinner className="h-3 w-3" />}
      {isLoading ? "업로드 중..." : uploadButtonLabel ?? (previewUrl ? "이미지 교체" : editorLayout ? "파일 선택" : "이미지 등록")}
    </button>
  );
  const status = state.message && (appearance === "renewal" || pickerOnly ? (
    <p className={state.type === "error" ? "am-error" : "am-caption"} role="status">{state.message}</p>
  ) : (
    <div className={`mt-4 rounded-lg border p-3 text-support font-medium leading-relaxed ${getStateClassName(state.type)}`} role="status">
      {state.message}
    </div>
  ));
  if (pickerOnly) return (
    <div className="am-picker-only">
      <input
        ref={inputRef}
        id={fileInputId}
        type="file"
        disabled={disabled}
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        aria-label={label}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void uploadFile(file);
          event.target.value = "";
        }}
      />
      {status}
    </div>
  );

  return (
    <div className={appearance === "renewal" ? "am-field" : editorLayout ? "site-stack-copy" : "site-section site-editor-subpanel p-4"}>
      {deferredDeleteName && isMarkedForDeferredDelete && <input type="hidden" name={deferredDeleteName} value="on" />}
      {draftImageUrlInputName && draftImageUrl && <input type="hidden" name={draftImageUrlInputName} value={draftImageUrl} />}
      {draftImagePathInputName && draftImagePath && <input type="hidden" name={draftImagePathInputName} value={draftImagePath} />}
      <input
        ref={inputRef}
        id={fileInputId}
        type="file"
        disabled={disabled}
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void uploadFile(file);
        }}
      />
      {appearance === "renewal" ? (
        <>
          <div className="am-label-row">
            <span className="am-label">
              <label htmlFor={fileNameId}>{label}</label>
              <HelpTooltip label={`${label} 업로드 주의사항`} hover>
                {description && <>{description}<br /></>}
                {fileGuidance ?? uploadPolicy.label}<br />
                본인이 촬영했거나 사용 권한이 있는 이미지만 업로드해 주세요. 타인의 사진, 로고, 캐릭터, 상표를 무단으로 사용할 경우 서비스 이용이 제한될 수 있습니다.
              </HelpTooltip>
            </span>
            {labelAction && <span className="am-label-action">{labelAction}</span>}
          </div>
          <div className="am-image-row" data-fit={isLogoUpload ? "contain" : "cover"}>
            <span className="am-image-thumb" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {previewUrl ? <img src={previewUrl} alt="" /> : <ImageIcon size={20} />}
            </span>
            <input id={fileNameId} className="am-image-name" readOnly value={previewUrl ? fileName || "등록된 이미지" : ""} placeholder="선택한 파일 없음" />
            <button type="button" disabled={isLoading || disabled} onClick={() => inputRef.current?.click()} className="am-btn am-btn-sm">
              {isLoading && <LoadingSpinner className="h-3 w-3" />}
              {isLoading ? "업로드 중..." : previewUrl ? "변경" : "파일 선택"}
            </button>
            {previewUrl && !hideDelete && !isConfirmingDelete && (
              <button type="button" className="am-btn am-btn-icon" aria-label={`${label} 삭제`} disabled={isLoading} onClick={() => setIsConfirmingDelete(true)}>
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
          {status}
        </>
      ) : editorLayout ? (
        <>
          {barePicker ? <label htmlFor={fileNameId} className="sr-only">{label}</label> : (
            <div className="site-content-heading-row" data-layout={labelAction ? "toolbar" : undefined} data-editor-upload-heading={labelAction ? "" : undefined}>
              <div className="site-action-row">
                <label htmlFor={fileNameId} className="type-label">{label}</label>
                <HelpTooltip label={`${label} 업로드 주의사항`} hover>
                  {guidanceInTooltip && <>
                    {description && <>{description}<br /></>}
                    {fileGuidance ?? uploadPolicy.label}<br />
                  </>}
                  본인이 촬영했거나 사용 권한이 있는 이미지만 업로드해 주세요. 타인의 사진, 로고, 캐릭터, 상표를 무단으로 사용할 경우 서비스 이용이 제한될 수 있습니다.
                </HelpTooltip>
              </div>
              {labelAction}
            </div>
          )}
          <div className="site-editor-file-row">
            <input id={fileNameId} className="site-field site-input" readOnly value={previewUrl ? fileName || "등록된 이미지" : ""} placeholder="선택한 파일 없음" />
            {uploadButton}
          </div>
          {!hidePreview && (previewUrl || emptyPreview) && (
            <div className="site-editor-image-preview">
              {previewUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={previewUrl} alt="" />
                  {!isConfirmingDelete && (
                    <button type="button" className="site-button site-button-outline site-button-icon" data-icon-size="compact"
                      aria-label={`${label} 삭제`} disabled={isLoading} onClick={() => setIsConfirmingDelete(true)}>
                      <X aria-hidden="true" />
                    </button>
                  )}
                </>
              ) : emptyPreview}
            </div>
          )}
          {hidePreview && !hideDelete && previewUrl && !isConfirmingDelete && (
            <div className="site-action-row" data-distribution="end">
              <button type="button" className="site-button site-button-outline-danger" disabled={isLoading} onClick={() => setIsConfirmingDelete(true)}>이미지 삭제</button>
            </div>
          )}
          {!barePicker && !guidanceInTooltip && <div className="site-stack-detail type-caption site-copy-muted">
            {description && <p>{description}</p>}
            <p>{fileGuidance ?? uploadPolicy.label}</p>
            {optimizationGuidance && <p>{optimizationGuidance}</p>}
          </div>}
          {status}
        </>
      ) : (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          {!hidePreview && <div className="flex h-32 w-full items-center justify-center overflow-hidden rounded-lg border border-zinc-200 bg-white sm:w-40">
            {previewUrl ? (
              // TODO: 이미지 업로드 시 WebP 변환/압축을 서버 또는 브라우저에서 추가할 수 있습니다.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl} alt="" className={`h-full w-full ${isLogoUpload || target === "menu-pattern-band-draft" ? "object-contain p-3" : "object-cover"}`} />
            ) : (
              emptyPreview ?? <span className="text-support font-medium text-zinc-600">이미지 없음</span>
            )}
          </div>}

          <div className="min-w-0 flex-1">
            <p className="text-support font-medium uppercase text-zinc-600">{label}</p>
            {description && <p className="mt-2 break-keep text-support font-semibold leading-relaxed text-zinc-600">{description}</p>}
            <div className="mt-2 break-keep text-support font-semibold leading-relaxed text-zinc-600">{fileGuidance ?? uploadPolicy.label}</div>
            {optimizationGuidance ? (
              <p className="mt-1 break-keep text-support font-semibold leading-relaxed text-zinc-600">{optimizationGuidance}</p>
            ) : null}
            <p className="mt-2 break-keep text-support font-semibold leading-relaxed text-zinc-600">
              본인이 촬영했거나 사용 권한이 있는 이미지만 업로드해주세요. 타인의 사진, 로고, 캐릭터, 상표를 무단으로 사용할 경우 서비스 이용이 제한될 수 있습니다.
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
              {uploadButton}
              {previewUrl && !isConfirmingDelete && (
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => setIsConfirmingDelete(true)}
                  className="site-button site-button-outline-danger inline-flex items-center justify-center"
                >
                  이미지 삭제
                </button>
              )}
            </div>

            {status}
          </div>
        </div>
      )}
      {previewUrl && isConfirmingDelete && (
        <div className="site-management-scope site-dialog-overlay fixed inset-0 z-50 flex items-center justify-center px-5">
          <div role="dialog" aria-modal="true" aria-label={deleteConfirmTitle} className="site-dialog site-dialog-panel w-full max-w-sm p-6">
            <h4 className="type-content-title text-zinc-950">{deleteConfirmTitle}</h4>
            <p className="site-dialog-description mt-3 break-keep font-semibold leading-relaxed">{deleteConfirmDescription}</p>
            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => setIsConfirmingDelete(false)}
                className="site-button site-button-outline"
              >
                취소
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={deleteImage}
                className="site-button site-button-danger inline-flex items-center justify-center"
              >
                {isLoading ? (
                  <>
                    <LoadingSpinner className="h-4 w-4" />
                    이미지 처리 중...
                  </>
                ) : (
                  "삭제 확정"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
