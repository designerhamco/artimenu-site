/**
 * 공식 사이트 헤더 위 홍보 띠 (2026-12-30). 한 페이지에는 그 페이지에 맞는 띠 하나만 보인다.
 * 닫으면 그 띠만 그날 하루 안 보인다(이 브라우저에만 기억).
 */
export const PROMO_BAND_IDS = ["open-sale", "design-request"] as const;
export type PromoBandId = (typeof PROMO_BAND_IDS)[number];

export const PROMO_BAND_STORAGE_PREFIX = "artimenu:promo-band:";
/** 닫은 띠의 이름들을 띄어 적는 <html> 속성. 첫 그림 전에 app/layout.tsx의 짧은 스크립트가 채운다. */
export const PROMO_BAND_OFF_ATTRIBUTE = "data-promo-off";

/** 메인에는 띠를 두지 않는다(2026-12-30 사용자: 첫 화면과 어울리지 않음). */
const OPEN_SALE_PAGES = new Set(["/basic", "/dining", "/display", "/operations", "/faq", "/guides"]);

/** 어느 띠를 보일지. 요금·구매·로그인·내 메뉴판·편집기·미리보기·매장 운영·손님 화면에는 없다. */
export function getPromoBand(pathname: string, openSaleRunning = true): PromoBandId | null {
  const path = pathname.replace(/(.)\/$/, "$1");
  if (path.split("/").includes("preview")) return null;
  if (path === "/templates" || /^\/templates\/[^/]+$/.test(path)) return "design-request";
  if (!openSaleRunning) return null;
  if (OPEN_SALE_PAGES.has(path) || path.startsWith("/faq/") || path.startsWith("/support/")) return "open-sale";
  return null;
}

/** 이 기기의 오늘 날짜(YYYY-MM-DD). 자정이 지나면 닫았던 띠가 다시 보인다. */
export function promoBandDay(now = new Date()): string {
  const two = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** 첫 그림 전에 실행해 오늘 닫은 띠를 <html>에 적는다. 저장소를 못 읽으면 아무것도 하지 않는다. */
export const PROMO_BAND_BOOT_SCRIPT = `try{var d=new Date(),p=function(n){return(n<10?"0":"")+n},t=d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate()),o=${JSON.stringify(PROMO_BAND_IDS)}.filter(function(i){return localStorage.getItem(${JSON.stringify(PROMO_BAND_STORAGE_PREFIX)}+i)===t});if(o.length)document.documentElement.setAttribute(${JSON.stringify(PROMO_BAND_OFF_ATTRIBUTE)},o.join(" "))}catch(e){}`;
