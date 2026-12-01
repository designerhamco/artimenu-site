"use client";

import { COVER_DRAFT_RESET_EVENT } from "@/lib/menu-editor-events";
import { useEffect, useState, type ReactNode } from "react";

import { useCafeAStarterResetCoordinator } from "@/components/mypage/menu-editor/CafeAStarterResetCoordinator";
import { ContentPanel } from "@/app/components/ui/content-panel";
import SwitchField from "@/components/mypage/menu-editor/SwitchField";
import BasicEditorCard from "@/components/mypage/menu-editor/BasicEditorCard";

type CoverDraftToggleSectionProps = {
  name: string;
  label: string;
  defaultChecked: boolean;
  inactiveMessage: string;
  children: ReactNode;
  basic?: boolean;
  devices?: ReactNode;
};

export default function CoverDraftToggleSection({
  name,
  label,
  defaultChecked,
  inactiveMessage,
  children,
  basic = false,
  devices,
}: CoverDraftToggleSectionProps) {
  const coordinator = useCafeAStarterResetCoordinator();
  const [enabled, setEnabled] = useState(defaultChecked);
  const [resetVersion, setResetVersion] = useState(0);
  const hasDraftToggleChange = enabled !== defaultChecked;

  useEffect(() => {
    if (!coordinator?.snapshot) return;
    const frameId = window.requestAnimationFrame(() => {
      setEnabled(true);
      setResetVersion((version) => version + 1);
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [coordinator?.resetKey, coordinator?.snapshot]);

  useEffect(() => {
    function handleCoverDraftReset(event: Event) {
      const detail = (event as CustomEvent<{ menuCoverEnabled?: boolean }>).detail;
      if (typeof detail?.menuCoverEnabled !== "boolean") return;

      setEnabled(detail.menuCoverEnabled);
      setResetVersion((version) => version + 1);
    }

    window.addEventListener(COVER_DRAFT_RESET_EVENT, handleCoverDraftReset);
    return () => window.removeEventListener(COVER_DRAFT_RESET_EVENT, handleCoverDraftReset);
  }, []);

  const toggle = (
    <SwitchField
          key={resetVersion}
          compact={basic}
          name={name}
          label={basic ? "대표 영역 사용" : label}
          description={basic ? "메뉴판 위쪽에 대표 이미지와 추천 상품을 보여줘요." : undefined}
          defaultChecked={enabled}
          onText="사용 중"
          offText="사용 안 함"
          onCheckedChange={setEnabled}
        />
  );

  if (basic) {
    // Locked sections stay visible but disabled: their inputs are not submitted, exactly as when they were unmounted.
    return (
      <>
        <BasicEditorCard title="표시 설정" audience="customer" help={<>대표 영역을 끄거나 기기에서 숨겨도 등록한 이미지와 대표 상품은 지워지지 않아요.<br />바꾼 설정은 저장을 눌러야 미리보기와 공개 메뉴판에 반영돼요.</>}>
          <ContentPanel surface="muted" density="compact">
            <div className="site-cover-master-row">{toggle}</div>
          </ContentPanel>
          {!enabled && <p className="type-body-sm site-copy-muted">{inactiveMessage}</p>}
          {devices && <fieldset className="site-cover-lock" disabled={!enabled} data-locked={!enabled}>{devices}</fieldset>}
        </BasicEditorCard>
        <fieldset className="site-cover-lock" disabled={!enabled} data-locked={!enabled}>{children}</fieldset>
      </>
    );
  }

  return (
    <>
      <div className="md:col-span-2">
        {toggle}
        {hasDraftToggleChange && (
          <p className="site-notice site-notice-warning mt-3 break-keep p-3 text-support font-medium leading-relaxed">
            저장을 눌러야 미리보기와 공개 메뉴판에 반영됩니다.
          </p>
        )}
      </div>

      {!enabled && (
        <p className="site-editor-subpanel md:col-span-2 break-keep p-5 text-copy leading-relaxed text-zinc-600">
          {inactiveMessage}
        </p>
      )}

      {enabled ? children : null}
    </>
  );
}
