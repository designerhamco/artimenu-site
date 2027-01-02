import { splitPortOneReturn } from "@/lib/apply-form-draft";

/**
 * 카드 등록 창이 휴대폰에서도 열리는 데 필요한 값.
 * redirectUrl이 없으면 휴대폰에서도 PC용 팝업이 열리고, KCP 휴대폰 화면은 issueName이 없으면 거절한다.
 */
export function getBillingKeyWindowFields(issueName: string) {
  return {
    issueName,
    issueId: crypto.randomUUID().replaceAll("-", ""),
    redirectUrl: splitPortOneReturn(window.location.href).url,
  };
}
