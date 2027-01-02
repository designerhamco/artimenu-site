"use client";

import { toast } from "sonner";

import SitePageHeader from "@/components/layout/SitePageHeader";
import { AmButton } from "@/components/renewal";
import { getKakaoExternalBrowserUrl } from "@/lib/kakao-in-app-browser";

/** 카카오톡 안에서는 본인인증·카드 등록 화면이 열리지 않을 수 있어, 적기 전에 휴대폰 브라우저로 옮긴다. */
export default function KakaoBrowserNotice() {
  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("주소를 복사했어요. 사파리나 크롬에 붙여 넣어 주세요.");
    } catch {
      toast.error("복사하지 못했어요. 카카오톡 메뉴에서 다른 브라우저로 열어 주세요.");
    }
  }

  return (
    <section className="site-error-screen" aria-labelledby="kakao-browser-title">
      <SitePageHeader
        id="kakao-browser-title"
        title="사파리나 크롬에서 열어 주세요"
        description={<>카카오톡 안에서는 본인인증과 카드 등록 화면이 열리지 않을 수 있어요.<br />고른 템플릿은 그대로 이어져요.</>}
        descriptionPurpose="state"
      >
        <div className="site-error-actions">
          <AmButton variant="primary" size="lg" onClick={() => { window.location.href = getKakaoExternalBrowserUrl(window.location.href); }}>다른 브라우저로 열기</AmButton>
          <AmButton size="lg" onClick={copyAddress}>주소 복사</AmButton>
        </div>
      </SitePageHeader>
    </section>
  );
}
