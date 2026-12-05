/** Approved from the home plan reference. Menu renderer foundations remain independent. */
/** Sheet ① (2026-12-06): sizes are fixed, no wide-screen growth. */
export const SITE_WIDE_TYPE_POLICY = { startWidth: 1600, endWidth: 2600, maxScale: 1 } as const;
export function getSiteWideTypeScale(viewportWidth: number) {
  const { startWidth, endWidth, maxScale } = SITE_WIDE_TYPE_POLICY;
  return 1 + Math.max(0, Math.min(1, (viewportWidth - startWidth) / (endWidth - startWidth))) * (maxScale - 1);
}
/** Sheet ① eight sizes (34 / 26 / 20 / 17 / 15 / 14 / 13 / 12) plus 16 for input values only. */
export const SITE_READING_TYPE_STEPS = [12,13,14,15,17,20] as const;
export const SITE_CONTROL_TYPE_STEPS = [14,16] as const;
export const SITE_EMPHASIS_TYPE_STEPS = [26,34] as const;
export const SITE_TYPE_STEPS = [12,13,14,15,16,17,20,26,34] as const;
export const SITE_MANAGEMENT_FONT_POLICY = { family: "Pretendard", latinFamily: "Tenor Sans", bodyLineHeight: 1.5, supportingLineHeight: 1.5, numericStyle: "tabular-nums" } as const;
export const SITE_MANAGEMENT_TYPE_ROLES = [
  { key: "section-title", label: "섹션 제목", size: 20, weight: 700, usage: "업무 화면 구역" },
  { key: "subsection-title", label: "카드·묶음 소제목", size: 17, weight: 600, usage: "패널·편집 구역" },
  { key: "content-title", label: "콘텐츠 제목", size: 17, weight: 600, usage: "카드·내역·설정 묶음 제목" },
  { key: "item-title", label: "항목 제목", size: 15, weight: 600, usage: "메뉴판·결제·주문 항목 이름" },
  { key: "body", label: "업무 본문", size: 14, weight: 400, usage: "업무 화면 본문" },
  { key: "body-sm", label: "보조 설명", size: 14, weight: 400, usage: "상태 설명·폼 도움말" },
  { key: "label", label: "라벨·버튼", size: 14, weight: 600, usage: "필드명·필터·작은 조작" },
  { key: "caption", label: "캡션·칩", size: 13, desktopSize: 13, weight: 400, usage: "날짜·분류·보충 정보" },
  { key: "metric", label: "숫자 요약", size: 26, weight: 700, usage: "운영 지표·결제 요약" },
] as const;
export const SITE_HOME_SECTION_TITLE_POLICY = { mobile: 26, tablet: 34, desktop: 34 } as const;

export const SITE_TYPE_ROLES = [
  {
    "key": "display",
    "label": "대표 문구",
    "mobile": 34,
    "tablet": 34,
    "desktop": 34,
    "weight": 700,
    "lineHeight": 1.28,
    "className": "type-display",
    "usage": "페이지의 독립 대표 문구",
    "letterSpacing": "-0.02em"
  },
  {
    "key": "page-title",
    "label": "페이지 제목",
    "mobile": 26,
    "tablet": 34,
    "desktop": 34,
    "weight": 700,
    "lineHeight": 1.28,
    "className": "type-page-title",
    "usage": "로그인·신청 등 일반 페이지의 주제",
    "letterSpacing": "-0.02em"
  },
  {
    "key": "page-description",
    "label": "페이지 설명",
    "mobile": 15,
    "tablet": 15,
    "desktop": 15,
    "weight": 400,
    "lineHeight": 1.55,
    "className": "type-page-description",
    "usage": "공식 페이지 제목 아래 필요한 소개 문장. 관리 화면은16px",
    "letterSpacing": "0"
  },
  {
    "key": "section-title",
    "label": "큰 구역 제목",
    "mobile": 20,
    "tablet": 20,
    "desktop": 20,
    "weight": 700,
    "lineHeight": 1.28,
    "className": "type-section-title",
    "usage": "페이지 안의 큰 콘텐츠 구획",
    "letterSpacing": "-0.02em"
  },
  {
    "key": "subsection-title",
    "label": "서비스·구역 제목",
    "mobile": 17,
    "tablet": 17,
    "desktop": 17,
    "weight": 600,
    "lineHeight": 1.35,
    "className": "type-subsection-title",
    "usage": "서비스 카드명·폼 구역 제목",
    "letterSpacing": "0"
  },
  {
    "key": "content-title",
    "label": "콘텐츠 제목",
    "mobile": 17,
    "tablet": 17,
    "desktop": 17,
    "weight": 600,
    "lineHeight": 1.4,
    "className": "type-content-title",
    "usage": "콘텐츠의 하위 제목",
    "letterSpacing": "0"
  },
  {
    "key": "item-title",
    "label": "항목 제목",
    "mobile": 15,
    "tablet": 15,
    "desktop": 15,
    "weight": 600,
    "lineHeight": 1.4,
    "className": "type-item-title",
    "usage": "내역·항목 이름",
    "letterSpacing": "0"
  },
  {
    "key": "body-lg",
    "label": "강조 본문",
    "mobile": 15,
    "tablet": 15,
    "desktop": 15,
    "weight": 400,
    "lineHeight": 1.55,
    "className": "type-body-lg",
    "usage": "섹션의 짧은 소개 문장이나 강조 설명",
    "letterSpacing": "0"
  },
  {
    "key": "body",
    "label": "일반 본문",
    "mobile": 15,
    "tablet": 15,
    "desktop": 15,
    "weight": 400,
    "lineHeight": 1.65,
    "className": "type-body",
    "usage": "읽는 설명·상세 본문",
    "letterSpacing": "0"
  },
  {
    "key": "body-sm",
    "label": "보조 설명",
    "mobile": 14,
    "tablet": 14,
    "desktop": 14,
    "weight": 400,
    "lineHeight": 1.6,
    "className": "type-body-sm",
    "usage": "카드·폼의 보조 설명",
    "letterSpacing": "0"
  },
  {
    "key": "label",
    "label": "폼 라벨",
    "mobile": 14,
    "tablet": 14,
    "desktop": 14,
    "weight": 600,
    "lineHeight": 1.4,
    "className": "type-label",
    "usage": "항목 이름",
    "letterSpacing": "0"
  },
  {
    "key": "nav",
    "label": "탐색 문구",
    "mobile": 15,
    "tablet": 15,
    "desktop": 15,
    "weight": 600,
    "lineHeight": 1.4,
    "className": "type-nav",
    "usage": "헤더·탐색",
    "letterSpacing": "0"
  },
  {
    "key": "menu-title",
    "label": "레이어 이름·제목",
    "mobile": 15,
    "tablet": 15,
    "desktop": 15,
    "weight": 600,
    "lineHeight": 1.4,
    "className": "type-menu-title",
    "usage": "헤더 계정 레이어·전체 메뉴의 계정 이름",
    "letterSpacing": "0"
  },
  {
    "key": "menu-nav",
    "label": "레이어 탐색",
    "mobile": 14,
    "tablet": 14,
    "desktop": 14,
    "weight": 400,
    "lineHeight": 1.4,
    "className": "type-menu-nav",
    "usage": "헤더 고객센터·계정 레이어의 페이지 이동",
    "letterSpacing": "0"
  },
  {
    "key": "caption",
    "label": "날짜·분류",
    "mobile": 13,
    "tablet": 13,
    "desktop": 13,
    "weight": 400,
    "lineHeight": 1.4,
    "className": "type-caption",
    "usage": "작은 날짜·메타",
    "letterSpacing": "0"
  },
  {
    "key": "control",
    "label": "버튼 문구",
    "mobile": 14,
    "tablet": 14,
    "desktop": 14,
    "weight": 600,
    "lineHeight": 1.4,
    "className": "type-control",
    "usage": "버튼·선택 요소",
    "letterSpacing": "0"
  },
  {
    "key": "footnote",
    "label": "작은 안내",
    "mobile": 12,
    "tablet": 12,
    "desktop": 12,
    "weight": 400,
    "lineHeight": 1.5,
    "className": "type-footnote",
    "usage": "도움말·하단 주의·보안 안내",
    "letterSpacing": "0"
  },
  {
    "key": "card-title",
    "label": "작은 카드 제목",
    "mobile": 17,
    "tablet": 17,
    "desktop": 17,
    "weight": 600,
    "lineHeight": 1.4,
    "className": "type-card-title",
    "usage": "템플릿·작은 정보 카드 이름",
    "letterSpacing": "0"
  },
  {
    "key": "card-body",
    "label": "작은 카드 본문",
    "mobile": 14,
    "tablet": 14,
    "desktop": 14,
    "weight": 400,
    "lineHeight": 1.6,
    "className": "type-card-body",
    "usage": "좁은 카드 안 요약",
    "letterSpacing": "0"
  },
  {
    "key": "card-detail",
    "label": "카드 보충 정보",
    "mobile": 13,
    "tablet": 13,
    "desktop": 13,
    "weight": 400,
    "lineHeight": 1.4,
    "className": "type-card-detail",
    "usage": "카드 날짜·보충 정보",
    "letterSpacing": "0"
  },
  {
    "key": "dialog-title",
    "label": "팝업 제목",
    "mobile": 20,
    "tablet": 20,
    "desktop": 20,
    "weight": 700,
    "lineHeight": 1.4,
    "className": "site-dialog-title",
    "usage": "알림·상담·확인창",
    "letterSpacing": "-0.02em"
  },
  {
    "key": "dialog-body",
    "label": "팝업 본문",
    "mobile": 15,
    "tablet": 15,
    "desktop": 15,
    "weight": 400,
    "lineHeight": 1.45,
    "className": "site-dialog-description",
    "usage": "대화·알림 내용",
    "letterSpacing": "0"
  },
  {
    "key": "plan-title",
    "label": "요금제 이름",
    "mobile": 17,
    "tablet": 17,
    "desktop": 17,
    "weight": 600,
    "lineHeight": 1.4,
    "className": "type-plan-title",
    "usage": "상품 요금에서 적용되는 요금제 이름",
    "letterSpacing": "0"
  },
  {
    "key": "price",
    "label": "대표 가격",
    "mobile": 34,
    "tablet": 34,
    "desktop": 34,
    "weight": 700,
    "lineHeight": 1.1,
    "className": "type-price",
    "usage": "첨부 화면의 월 이용료 숫자",
    "letterSpacing": "0"
  },
  {
    "key": "price-compact",
    "label": "작은 가격",
    "mobile": 26,
    "tablet": 26,
    "desktop": 26,
    "weight": 700,
    "lineHeight": 1.25,
    "className": "type-price-compact",
    "usage": "신청 요약·작은 요금 카드",
    "letterSpacing": "0"
  },
  {
    "key": "metric",
    "label": "통계 수치",
    "mobile": 26,
    "tablet": 26,
    "desktop": 26,
    "weight": 700,
    "lineHeight": 1.25,
    "className": "type-metric",
    "usage": "관리 화면의 핵심 수치",
    "letterSpacing": "0"
  }
] as const;

export function siteTypeSizeCss(pixels: number): string {
  const nearest = SITE_TYPE_STEPS.reduce<number>((best, size) => Math.abs(size - pixels) < Math.abs(best - pixels) ? size : best, SITE_TYPE_STEPS[0]);
  return `var(--site-type-${nearest})`;
}

/** Management screens adapt the shared hierarchy to dense work and smaller headers. */
export const SITE_MANAGEMENT_INTRO = {
  title: { mobile: 26, tablet: 26, desktop: 26, weight: 700, lineHeight: 1.28, letterSpacing: "-0.02em" },
  description: { size: 14, weight: 400, lineHeight: 1.5 },
} as const;

/** Reserved homepage-only hero, with the shared title weight and leading. */
export const SITE_HOME_HERO_TITLE_POLICY = {
  mobile: 32, tablet: 44, desktop: 56, weight: 700, lineHeight: 1.28,
} as const;
