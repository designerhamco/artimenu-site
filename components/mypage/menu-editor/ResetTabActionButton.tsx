"use client";

import { RotateCcw } from "@/app/components/ui/site-arrow";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import {
  resetDesignSettingsToTemplateDefaultAction,
  resetMenuCoverToPresetAction,
  resetMenuManagementToPresetAction,
} from "@/app/mypage/menus/actions";
import LoadingSpinner from "@/components/ui/LoadingSpinner";

type ResetKind = "cover" | "menu" | "design";

type ResetTabActionButtonProps = {
  menuId: string;
  kind: ResetKind;
  disabled?: boolean;
  draftHref?: string;
  /** Basic renewal: underlined text link with the reset icon instead of a filled button. */
  appearance?: "renewal";
};

const resetCopy: Record<
  ResetKind,
  {
    buttonLabel: string;
    title: string;
    description: string;
    submitLabel: string;
  }
> = {
  cover: {
    buttonLabel: "샘플로 되돌리기",
    title: "커버 이미지 설정을 샘플 상태로 되돌릴까요?",
    description:
      "커버 이미지와 대표 추천 메뉴 설정이 이 템플릿의 기본 샘플 상태로 되돌아갑니다. 메뉴 목록과 기본 정보는 변경되지 않습니다.",
    submitLabel: "샘플로 되돌리기",
  },
  menu: {
    buttonLabel: "샘플로 되돌리기 준비 중",
    title: "메뉴 목록을 샘플 메뉴로 초기화할까요?",
    description:
      "샘플 복원 기능은 안전한 draft 저장 구조 적용 후 사용할 수 있습니다. 현재는 실제 데이터를 보호하기 위해 비활성화되어 있습니다.",
    submitLabel: "초기화하기",
  },
  design: {
    buttonLabel: "템플릿 샘플로 되돌리기",
    title: "디자인 설정을 기본값으로 되돌릴까요?",
    description:
      "배지 색상, 한글 폰트, 배경색 등 디자인 설정이 현재 템플릿의 기본값으로 돌아갑니다. 메뉴 내용과 기본 정보는 변경되지 않습니다.",
    submitLabel: "템플릿 샘플로 되돌리기",
  },
};

const resetActions = {
  cover: resetMenuCoverToPresetAction,
  menu: resetMenuManagementToPresetAction,
  design: resetDesignSettingsToTemplateDefaultAction,
} satisfies Record<ResetKind, (formData: FormData) => void | Promise<void>>;

export default function ResetTabActionButton({ menuId, kind, disabled: readOnly = false, draftHref, appearance }: ResetTabActionButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const copy = resetCopy[kind];
  const action = resetActions[kind];
  const disabled = readOnly || kind === "menu";

  function closeDialog() {
    if (isPending) return;
    setOpen(false);
  }

  function handleReset() {
    if (isPending) return;
    setOpen(false);
    startTransition(() => {
      if (draftHref) {
        router.push(draftHref, { scroll: false });
        return;
      }
      const formData = new FormData();
      formData.set("menuId", menuId);
      void action(formData);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (!disabled) setOpen(true);
        }}
        disabled={disabled}
        title={kind === "menu" ? "샘플 복원 기능은 안전한 draft 저장 구조 적용 후 사용할 수 있습니다." : undefined}
        className={appearance === "renewal" ? "am-savebar-link" : "site-button site-button-secondary"}
      >
        {appearance === "renewal" && <RotateCcw size={16} aria-hidden="true" />}
        {copy.buttonLabel}
      </button>

      {open && (
        <div className="site-management-scope site-dialog-overlay fixed inset-0 z-50 flex items-center justify-center px-5 py-8" role="presentation">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`reset-${kind}-title`}
            className="site-dialog site-dialog-panel w-full max-w-md p-6"
          >
            <h2 id={`reset-${kind}-title`} className="type-content-title break-keep text-zinc-950">
              {copy.title}
            </h2>
            <p className="site-dialog-description mt-3 break-keep font-semibold leading-relaxed">{copy.description}{draftHref ? " 최종 저장을 누르면 적용됩니다." : null}</p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeDialog}
                disabled={isPending}
                className="site-button site-button-outline"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleReset}
                disabled={isPending}
                className="site-button site-button-danger"
              >
                {isPending ? (
                  <>
                    <LoadingSpinner className="h-4 w-4" />
                    적용 중...
                  </>
                ) : (
                  copy.submitLabel
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
