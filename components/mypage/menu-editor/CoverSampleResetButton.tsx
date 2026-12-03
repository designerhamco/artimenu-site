"use client";

import { RotateCcw } from "@/app/components/ui/site-arrow";

import { COVER_DRAFT_RESET_EVENT, FEATURED_SLIDES_RESET_EVENT, IMAGE_UPLOAD_DRAFT_RESET_EVENT } from "@/lib/menu-editor-events";
import { useState } from "react";
import { toast } from "sonner";

export type CoverSampleDraft = {
  menuCoverEnabled: boolean;
  menuCoverTitle?: string | null;
  menuCoverDescription?: string | null;
  coverImageUrl?: string | null;
  coverImagePath?: string | null;
  featuredItemEnabled: boolean;
  featuredItemId?: string | null;
  /** Dining cover (2026-12-03): the sample also restores these. */
  coverBackgroundColor?: string;
  coverBackgroundOpacity?: number;
  coverImageVisible?: boolean;
  featuredSlides?: Array<{
    id: string;
    imageUrl: string | null;
    imagePath: string | null;
    featuredItemId: string | null;
    sortOrder: number;
  }>;
};

type CoverSampleResetButtonProps = {
  formId: string;
  sampleDraft: CoverSampleDraft | null;
  representativeArea?: boolean;
};

export default function CoverSampleResetButton({ formId, sampleDraft, representativeArea = false, appearance, settingLabel: settingLabelOverride }: CoverSampleResetButtonProps & { appearance?: "renewal"; settingLabel?: string }) {
  const [open, setOpen] = useState(false);
  const disabled = !sampleDraft;
  const settingLabel = settingLabelOverride ?? (representativeArea ? "대표 영역" : "커버 이미지");

  function applySampleDraft() {
    if (!sampleDraft) return;

    window.dispatchEvent(
      new CustomEvent(COVER_DRAFT_RESET_EVENT, {
        detail: { formId, draft: sampleDraft, menuCoverEnabled: sampleDraft.menuCoverEnabled },
      })
    );

    window.dispatchEvent(
      new CustomEvent(IMAGE_UPLOAD_DRAFT_RESET_EVENT, {
        detail: {
          draftImageUrlInputName: "draft_cover_image_url",
          imageUrl: sampleDraft.coverImageUrl ?? null,
          imagePath: sampleDraft.coverImagePath ?? null,
          deleteImage: !sampleDraft.coverImageUrl,
        },
      })
    );

    window.dispatchEvent(
      new CustomEvent(FEATURED_SLIDES_RESET_EVENT, {
        detail: {
          formId,
          slides: sampleDraft.featuredSlides ?? [],
        },
      })
    );

    toast.success(`${settingLabel} 샘플을 임시 반영했어요.`, {
      description: appearance === "renewal" ? "아래 저장을 누르면 적용돼요." : `${settingLabel} 저장을 누르면 적용돼요.`,
    });
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (!disabled) setOpen(true);
        }}
        disabled={disabled}
        title={disabled ? `이 템플릿의 ${settingLabel} 샘플을 찾을 수 없습니다.` : undefined}
        className={appearance === "renewal" ? "am-savebar-link" : "site-button site-button-outline inline-flex items-center justify-center"}
      >
        {appearance === "renewal" && <RotateCcw size={16} aria-hidden="true" />}
        {appearance === "renewal" ? "템플릿 샘플로 되돌리기" : `${settingLabel} 샘플로 되돌리기`}
      </button>

      {open && (
        <div className="site-management-scope site-dialog-overlay fixed inset-0 z-50 flex items-center justify-center px-5 py-8" role="presentation">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cover-sample-reset-title"
            className="site-dialog site-dialog-panel w-full max-w-md p-6"
          >
            <h2 id="cover-sample-reset-title" className="type-content-title break-keep text-zinc-950">
              {settingLabel} 설정을 샘플로 되돌릴까요?
            </h2>
            <p className="site-dialog-description mt-3 break-keep font-semibold leading-relaxed">
              {representativeArea
                ? "대표 영역 설정과 등록된 이미지·상품이 템플릿 샘플로 바뀝니다. 대표 영역 저장을 눌러야 적용돼요."
                : `${settingLabel} 설정이 템플릿 샘플로 바뀝니다. 저장을 눌러야 적용돼요.`}
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="site-button site-button-outline inline-flex items-center justify-center"
              >
                취소
              </button>
              <button
                type="button"
                onClick={applySampleDraft}
                className="site-button site-button-outline"
              >
                {settingLabel} 샘플로 되돌리기
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
