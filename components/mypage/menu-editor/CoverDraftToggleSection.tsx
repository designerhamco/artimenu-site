"use client";

import { COVER_DRAFT_RESET_EVENT } from "@/lib/menu-editor-events";
import { useEffect, useState, type ReactNode } from "react";

import { useCafeAStarterResetCoordinator } from "@/components/mypage/menu-editor/CafeAStarterResetCoordinator";
import SwitchField from "@/components/mypage/menu-editor/SwitchField";
import { AmCard } from "@/components/renewal";
import AmSwitchField from "@/components/renewal/AmSwitchField";
import * as SwitchPrimitive from "@radix-ui/react-switch";

type CoverDraftToggleSectionProps = {
  name: string;
  label: string;
  defaultChecked: boolean;
  inactiveMessage: string;
  children: ReactNode;
  basic?: boolean;
  devices?: ReactNode;
  /**
   * Dining 커버 페이지 (2026-12-03, DiningCover canvas): the switch sits bare in the card head; the card holds the
   * cover copy fields and `children` are the following cards. Turning it off locks both (values are kept, not submitted).
   */
  renewalCard?: { title: string; lead: string; help?: ReactNode; fields: ReactNode };
};

export default function CoverDraftToggleSection({
  name,
  label,
  defaultChecked,
  inactiveMessage,
  children,
  basic = false,
  devices,
  renewalCard,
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

  if (renewalCard) {
    return (
      <>
        <AmCard title={renewalCard.title} help={renewalCard.help} data-am-cover-page=""
          tools={<SwitchPrimitive.Root key={resetVersion} name={name} aria-label={label} className="am-switch" checked={enabled} onCheckedChange={setEnabled}><SwitchPrimitive.Thumb className="am-switch-thumb" /></SwitchPrimitive.Root>}>
          <p className="am-note">{renewalCard.lead}</p>
          <fieldset className="am-lock" disabled={!enabled} data-locked={!enabled}>{renewalCard.fields}</fieldset>
        </AmCard>
        <fieldset className="am-lock" disabled={!enabled} data-locked={!enabled}>{children}</fieldset>
      </>
    );
  }

  if (basic) {
    // Locked sections stay visible but disabled: their inputs are not submitted, exactly as when they were unmounted.
    return (
      <>
        <AmCard title="표시 설정" audience="customer" help={<>대표 영역을 끄거나 기기에서 숨겨도 등록한 이미지와 대표 상품은 지워지지 않아요.<br />바꾼 설정은 저장을 눌러야 미리보기와 공개 메뉴판에 반영돼요.</>}>
          <div className="am-panel">
            <AmSwitchField key={resetVersion} name={name} emphasis label="대표 영역 사용" description="메뉴판 위쪽에 대표 이미지와 추천 상품을 보여줘요." defaultChecked={enabled} onCheckedChange={setEnabled} />
          </div>
          {!enabled && <p className="am-note">{inactiveMessage}</p>}
          {devices && <fieldset className="am-lock" disabled={!enabled} data-locked={!enabled}>{devices}</fieldset>}
        </AmCard>
        <fieldset className="am-lock" disabled={!enabled} data-locked={!enabled}>{children}</fieldset>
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
