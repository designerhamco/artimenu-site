"use client";

import { useEffect, useState } from "react";

import { useCafeAStarterResetCoordinator } from "@/components/mypage/menu-editor/CafeAStarterResetCoordinator";
import SwitchField from "@/components/mypage/menu-editor/SwitchField";
import AmSwitchField from "@/components/renewal/AmSwitchField";

type CoverDeviceVisibilityFieldsProps = {
  basic?: boolean;
  defaultPcVisible: boolean;
  defaultTabletVisible: boolean;
  defaultMobileVisible: boolean;
};

export default function CoverDeviceVisibilityFields({
  basic = false,
  defaultPcVisible,
  defaultTabletVisible,
  defaultMobileVisible,
}: CoverDeviceVisibilityFieldsProps) {
  const coordinator = useCafeAStarterResetCoordinator();
  const [visibility, setVisibility] = useState({
    pc: defaultPcVisible,
    tablet: defaultTabletVisible,
    mobile: defaultMobileVisible,
  });
  const [resetVersion, setResetVersion] = useState(0);

  useEffect(() => {
    if (!coordinator?.snapshot) return;
    const coverSettings = coordinator.snapshot.coverSettings;
    const frameId = window.requestAnimationFrame(() => {
      setVisibility({
        pc: coverSettings.menuCoverVisiblePc ?? true,
        tablet: coverSettings.menuCoverVisibleTablet ?? true,
        mobile: coverSettings.menuCoverVisibleMobile ?? true,
      });
      setResetVersion((version) => version + 1);
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [coordinator?.resetKey, coordinator?.snapshot]);

  if (basic) {
    const devices = [
      { key: "pc", label: "PC" },
      { key: "tablet", label: "태블릿" },
      { key: "mobile", label: "모바일" },
    ] as const;

    return (
      <div className="am-field" role="group" aria-labelledby="cover-device-visibility-title">
        <div className="am-label-row"><span className="am-label" id="cover-device-visibility-title">기기별 표시</span></div>
        <input type="hidden" name="menu_cover_device_visibility_present" value="true" />
        <div className="am-devices">
          {devices.map(({ key, label }) => (
            <div key={key} className="am-device" data-visible={visibility[key]}>
              <AmSwitchField
                key={resetVersion}
                name={`menu_cover_visible_${key}`}
                label={label}
                defaultChecked={visibility[key]}
                onCheckedChange={(checked) => setVisibility((current) => ({ ...current, [key]: checked }))}
              />
              <div className="am-device-sketch" data-device={key} aria-hidden="true"><i /><i /></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <section className="md:col-span-2 rounded-none border border-zinc-100 bg-zinc-50 p-5">
      <input type="hidden" name="menu_cover_device_visibility_present" value="true" />
      <p className="text-copy font-medium text-zinc-800">기기별 표시</p>
      <p className="mt-1 break-keep text-support font-semibold leading-relaxed text-zinc-600">
        대표 영역을 표시할 기기를 선택합니다. 숨겨도 이미지와 대표 상품 설정은 삭제되지 않습니다.
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <SwitchField
          key={`pc-${resetVersion}`}
          name="menu_cover_visible_pc"
          label="PC"
          defaultChecked={visibility.pc}
          onText="표시"
          offText="숨김"
          onCheckedChange={(checked) => setVisibility((current) => ({ ...current, pc: checked }))}
        />
        <SwitchField
          key={`tablet-${resetVersion}`}
          name="menu_cover_visible_tablet"
          label="태블릿"
          defaultChecked={visibility.tablet}
          onText="표시"
          offText="숨김"
          onCheckedChange={(checked) => setVisibility((current) => ({ ...current, tablet: checked }))}
        />
        <SwitchField
          key={`mobile-${resetVersion}`}
          name="menu_cover_visible_mobile"
          label="모바일"
          defaultChecked={visibility.mobile}
          onText="표시"
          offText="숨김"
          onCheckedChange={(checked) => setVisibility((current) => ({ ...current, mobile: checked }))}
        />
      </div>
    </section>
  );
}
