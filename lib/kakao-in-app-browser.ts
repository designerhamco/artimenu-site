/** 카카오톡 안에서 연 화면인지. 링크 미리보기를 만드는 수집기(kakaotalk-scrap)는 손님이 아니다. */
export function isKakaoTalkBrowser(userAgent: string | null | undefined) {
  return /KAKAOTALK/i.test(userAgent ?? "") && !/kakaotalk-scrap/i.test(userAgent ?? "");
}

/** 카카오톡이 휴대폰의 기본 브라우저(사파리·크롬)로 열게 하는 주소 */
export function getKakaoExternalBrowserUrl(href: string) {
  return `kakaotalk://web/openExternal?url=${encodeURIComponent(href)}`;
}
