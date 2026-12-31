import { isDiningSidebarTemplate } from "./aube-table";
import { getCatalogDesign } from "./catalog-designs";
import { getTemplateCapabilities } from "./template-capabilities";
import { getTemplateDetailInfo, type PublicTemplateDetail } from "./template-details";

/** One slide of a feature: a still image, or a muted looping clip (`video`) with the image as its poster. */
export type DetailFeatureSlide = { title: string; description: string; image: string; video?: string };

export type DetailFeatureId = "cover" | "images" | "prices" | "sale" | "widgets" | "ads" | "call" | "order";

export function getDetailFeaturePresentation(template: PublicTemplateDetail) {
  const info = getTemplateDetailInfo(template);
  const design = getCatalogDesign(template.key);
  const capabilities = getTemplateCapabilities(design?.templateKey ?? template.key);
  const album = design?.itemLayout === "album";
  const supported: Record<DetailFeatureId, boolean> = {
    cover: !info.display && capabilities.menuCover.coverMode !== "none",
    images: !info.display && capabilities.menuItemImages,
    prices: !info.display && !(album && !info.multiPage) && (capabilities.priceOptions || Boolean(capabilities.supportsBasicPriceColumns)),
    sale: !info.display,
    widgets: !info.display && capabilities.menuWidgets.enabled,
    ads: !info.display,
    call: info.features.smartCall,
    order: info.features.order,
  };
  return { album, supported, info };
}

// Display (2026-12-29): its own eight features. Images are real SUMMER BLUE screens and the pickup board fixture.
const displayShot = (name: string) => `/template-details/display/${name}.jpg`;
const displayPhotos = {
  promo: displayShot("page-promo"), split: displayShot("page-split"), splitRight: displayShot("page-split-right"), full: displayShot("page-full"),
  videoPoster: displayShot("page-video"), pager: displayShot("pager"), en: displayShot("lang-en"), ja: displayShot("lang-ja"),
  langMenu: displayShot("lang-menu"), pickup: displayShot("pickup"), pickupMany: displayShot("pickup-many"),
  ceiling: "/template-previews/display_menu_a-ceiling-three-20261229.jpg", fullscreen: "/guides/display/windows-1-hover.jpg",
  video: "/menu-templates/display_menu_a/summer-blue-dessert-promo.mp4",
};

export const DISPLAY_DETAIL_FEATURES = [
  { id: "screens", label: "화면 구성", steps: [
    { title: "페이지마다 화면 종류를 골라요", description: "메뉴만 가득 채운 화면으로 많은 메뉴를 한눈에 보여주세요.", image: displayPhotos.full },
    { title: "사진과 메뉴를 반반씩", description: "한쪽에는 사진, 한쪽에는 메뉴를 두는 분할 화면이에요.", image: displayPhotos.split },
    { title: "사진 위치는 왼쪽·오른쪽 자유롭게", description: "매장 동선에 맞춰 사진을 오른쪽으로 옮길 수 있어요.", image: displayPhotos.splitRight },
    { title: "화면 가득 홍보 이미지", description: "신메뉴나 시즌 소식을 한 화면 전체에 띄워보세요.", image: displayPhotos.promo },
  ] },
  { id: "video", label: "홍보 영상", steps: [
    { title: "영상으로 시선을 끌어요", description: "홍보 페이지에 영상을 넣으면 소리 없이 자동으로 반복 재생돼요.", image: displayPhotos.videoPoster, video: displayPhotos.video },
    { title: "링크로 넣거나 직접 올리기", description: "영상 링크를 붙여 넣거나 MP4 파일을 직접 올릴 수 있어요.", image: displayPhotos.promo },
  ] },
  { id: "multi", label: "TV 여러 대", steps: [
    { title: "모니터마다 다른 페이지를", description: "디스플레이 하나로 TV 여러 대에 페이지를 나눠 띄울 수 있어요.", image: displayPhotos.ceiling },
    { title: "화면 아래에서 페이지 넘기기", description: "화면 아래쪽에 마우스를 대면 이전·다음 버튼이 나타나요.", image: displayPhotos.pager },
    { title: "고른 페이지는 그대로 유지", description: "새로고침하거나 언어를 바꿔도 그 모니터에 띄워 둔 페이지가 그대로예요.", image: displayPhotos.full },
  ] },
  { id: "fullscreen", label: "전체 화면", steps: [
    { title: "버튼 하나로 전체 화면", description: "메뉴판 아래의 전체 화면 버튼으로 주소창 없이 화면을 꽉 채워요.", image: displayPhotos.fullscreen },
    { title: "큰 TV에서도 같은 비율로", description: "글자와 간격이 화면 크기에 맞춰 커져서 4K TV에서도 또렷해요.", image: displayPhotos.split },
  ] },
  { id: "prices", label: "가격 옵션", steps: [
    { title: "HOT·ICE를 나란히", description: "카테고리에 가격 열을 더해 온도·사이즈별 가격을 한 줄에 보여주세요.", image: displayPhotos.full },
    { title: "가격은 간결하게", description: "6.2처럼 짧은 표기로 멀리서도 가격이 잘 보여요.", image: displayPhotos.split },
  ] },
  { id: "sale", label: "기간 할인", steps: [
    { title: "정해진 시간에만 할인 가격", description: "할인 중인 메뉴는 원래 가격과 할인 가격이 함께 표시돼요.", image: displayPhotos.full },
    { title: "텍스트칩으로 눈에 띄게", description: "BEST·NEW 같은 텍스트칩과 품절 표시로 메뉴 상태를 알려주세요.", image: displayPhotos.split },
  ] },
  { id: "languages", label: "다국어", steps: [
    { title: "한·영·중·일 4개 언어", description: "번역해 둔 언어로 메뉴판 전체를 바꿔 보여줄 수 있어요.", image: displayPhotos.en },
    { title: "화면에서 바로 언어 바꾸기", description: "화면 아래의 언어 버튼으로 모니터마다 다른 언어를 띄워보세요.", image: displayPhotos.langMenu },
    { title: "일본어·중국어도 그대로", description: "언어를 바꿔도 화면 구성과 가격은 그대로 유지돼요.", image: displayPhotos.ja },
    { title: "메뉴 이름 옆 보조 언어", description: "한글 이름 옆에 영문 이름을 작게 함께 적을 수 있어요.", image: displayPhotos.split },
  ] },
  { id: "pickup", label: "픽업 대기판", steps: [
    { title: "주문 번호를 대기판에", description: "번호를 등록하면 손님용 대기판에 준비 중인 번호가 나타나요.", image: displayPhotos.pickup },
    { title: "준비되면 크게 알려요", description: "픽업할 번호를 크게 띄우고, 번호가 많아도 한 화면에 정리돼요.", image: displayPhotos.pickupMany },
  ] },
] as const;

export type DisplayDetailFeatureId = typeof DISPLAY_DETAIL_FEATURES[number]["id"];
export type TemplateDetailFeatureItem = { id: string; label: string; slides: readonly DetailFeatureSlide[]; note: string | null };

// Dining (2026-12-29): its own chips. Screens are real captures of the catalog previews (tablet landscape, 1280×720):
// AUBE TABLE for the pages, MAISON MARAIS for the left navigation, and each design's own cover. Product photos, widgets and ads
// are real screens with sample photos put in at capture time (the Dining starters carry none).
const diningShot = (name: string) => `/template-details/dining/${name}.jpg`;
const DINING_COVER_SHOTS: Record<string, string> = {
  dining_aube_table_a: "cover-aube-a", dining_aube_table_b: "cover-aube-b", dining_saladia_a: "cover-saladia", dining_suachu_a: "cover-suachu",
  dining_artiplate_a: "cover-artiplate", dining_maison_hazel_a: "cover-maison-hazel", dining_wild_crust_a: "cover-wild-crust",
  "dining-full-page": "cover-full", "dining-full-page-album": "cover-full", "dining-sidebar": "cover-sidebar", "dining-sidebar-album": "cover-sidebar",
};
const SERVICE_NOTE = "이용할 수 있는 매장에서 테이블을 설정한 뒤 쓸 수 있어요.";

function getDiningDetailFeatures(template: PublicTemplateDetail): TemplateDetailFeatureItem[] {
  const { album, supported } = getDetailFeaturePresentation(template);
  const design = getCatalogDesign(template.key);
  const sidebar = template.key.includes("sidebar") || isDiningSidebarTemplate(design?.templateKey ?? template.key);
  const cover = diningShot(DINING_COVER_SHOTS[template.key] ?? (sidebar ? "cover-sidebar" : "cover-full"));
  const items: (TemplateDetailFeatureItem & { on: boolean })[] = [
    { id: "cover", label: "커버 페이지", on: supported.cover, note: null, slides: [
      { title: "첫 화면은 커버 페이지로", description: "매장 이름과 소개, 안내사항을 담은 커버가 손님을 먼저 맞아요.", image: cover },
      sidebar
        ? { title: "왼쪽 메뉴에서 페이지 고르기", description: "커버 옆 메뉴에서 보고 싶은 페이지를 바로 열 수 있어요.", image: diningShot("sidebar") }
        : { title: "커버를 넘기면 메뉴 페이지", description: "아래 버튼을 누르거나 옆으로 넘겨 페이지를 차례로 볼 수 있어요.", image: diningShot("course") },
    ] },
    { id: "pages", label: "페이지 · 코스", on: true, note: null, slides: [
      { title: "코스는 한 묶음으로", description: "코스 이름과 가격, 구성 메뉴를 한 페이지에 순서대로 보여줘요.", image: diningShot("course") },
      { title: "페이지마다 1열·2열 배치", description: "단품 메뉴는 두 열로 나눠 한눈에 보이게 구성할 수 있어요.", image: diningShot("alacarte") },
      sidebar
        ? { title: "왼쪽 내비게이션으로 이동", description: "왼쪽 메뉴에서 원하는 페이지를 바로 열 수 있어요.", image: diningShot("sidebar") }
        : { title: "메뉴 성격에 따라 페이지 나누기", description: "코스·단품·음료처럼 페이지를 나눠 차례로 넘겨 보게 하세요.", image: diningShot("drink") },
    ] },
    { id: "images", label: "상품 이미지", on: supported.images, note: null, slides: [
      album
        ? { title: "앨범처럼 사진을 크게", description: "메뉴마다 큰 사진을 보여 주고, 사진 비율은 1:1, 4:5, 5:4 중에서 고를 수 있어요.", image: diningShot(sidebar ? "images-album-sidebar" : "images-album") }
        : { title: "사진으로 메뉴를 소개", description: "상품 이미지를 켜면 메뉴와 함께 사진이 나타나요.", image: diningShot("images-list") },
      { title: "사진을 누르면 더 크게", description: "사진을 누르면 큰 이미지로 메뉴를 자세히 볼 수 있어요.", image: diningShot("images-zoom") },
    ] },
    { id: "prices", label: "가격 옵션", on: supported.prices, note: null, slides: [
      { title: "잔과 보틀처럼 옵션별 가격", description: "같은 메뉴의 여러 구성을 옵션 이름과 가격으로 나눠 보여주세요.", image: diningShot("drink") },
      { title: "기본 가격은 깔끔하게", description: "옵션이 없는 메뉴는 하나의 가격으로 간결하게 안내해요.", image: diningShot("alacarte") },
    ] },
    { id: "sale", label: "기간 할인", on: supported.sale, note: null, slides: [
      { title: "할인 가격과 남은 시간", description: "정해 둔 시간에만 할인 칩과 남은 시간이 나오고, 정가 옆에 할인 가격이 보여요.", image: diningShot("sale") },
      { title: "옵션마다 다른 할인 가격", description: "잔과 보틀, R과 L처럼 가격 옵션별로 할인 가격을 정할 수 있어요.", image: diningShot("sale-options") },
    ] },
    { id: "widgets", label: "위젯", on: supported.widgets, note: null, slides: [
      { title: "사진과 글로 매장 소식", description: "메뉴 사이나 페이지 끝에 사진과 제목, 본문을 담은 위젯을 넣을 수 있어요.", image: diningShot("widget") },
    ] },
    { id: "ads", label: "광고", on: supported.ads, note: null, slides: [
      { title: "첫 화면에서 소식 전하기", description: "메뉴판 위에 팝업을 띄워 손님에게 중요한 소식을 먼저 알려요.", image: diningShot("ad-1") },
      { title: "여러 장을 순서대로", description: "준비한 광고 이미지가 한 장씩 차례로 넘어가요.", image: diningShot("ad-2") },
    ] },
    { id: "call", label: "호출", on: supported.call, note: SERVICE_NOTE, slides: [
      { title: "호출 버튼 열기", description: "화면 한쪽의 호출 버튼을 누르면 요청할 항목이 나와요.", image: diningShot("call-button") },
      { title: "필요한 항목 선택", description: "주문 요청, 계산 요청처럼 매장에서 준비한 항목을 골라요.", image: diningShot("call-dialog") },
      { title: "직원에게 요청 보내기", description: "요청을 보내면 접수됐는지 바로 확인할 수 있어요.", image: diningShot("call-sent") },
    ] },
    { id: "order", label: "주문", on: supported.order, note: SERVICE_NOTE, slides: [
      { title: "원하는 메뉴 담기", description: "메뉴와 코스 옆의 장바구니 버튼으로 바로 담을 수 있어요.", image: diningShot("order-menu") },
      { title: "페어링·굽기 같은 옵션 고르기", description: "매장이 정해 둔 주문 옵션을 고르고 추가 금액도 함께 확인해요.", image: diningShot("order-options") },
      { title: "장바구니에서 확인하고 주문", description: "담은 메뉴와 금액을 확인하고 주문을 보내요. 결제는 매장에서 해요.", image: diningShot("order-cart") },
    ] },
  ];
  return items.filter(item => item.on).map(({ id, label, slides, note }) => ({ id, label, slides, note }));
}

// Basic (2026-12-29): only what the design supports. Screens are real catalog-preview captures (tablet landscape
// 1280×720; zoomed parts at 2×): REAL MATCHA for most, LOOP BAGEL and VAN GOGH for product photos, MELLO CREMA and
// VAN GOGH for price columns. Widget and ad screens are the real renderer with sample photos and copy put in at capture time
// (the starters carry no widget or ad images): the widget fixture `/__qa/cafe-a-widget-length` and the ad popup.
const basicShot = (name: string) => `/template-details/basic/${name}.jpg`;
const BASIC_COVER_SHOTS: Record<string, string> = {
  cafe_design_a: "cover-real-matcha", cafe_sunday_line_a: "cover-mello-crema", restaurant_onue_a: "cover-onue", fast_food_loop_bagel_a: "cover-loop-bagel",
};

function getBasicDetailFeatures(template: PublicTemplateDetail): TemplateDetailFeatureItem[] {
  const { album, supported } = getDetailFeaturePresentation(template);
  const cover = basicShot(BASIC_COVER_SHOTS[template.key] ?? "cover-real-matcha");
  // The first-column album design has its own album screens; other album designs use the top-row ones.
  const albumShot = (name: string) => basicShot(template.key.includes("first-column") ? name.replace("album", "album-first-column") : name);
  const items: (TemplateDetailFeatureItem & { on: boolean })[] = [
    { id: "cover", label: "대표 영역", on: supported.cover, note: null, slides: [
      { title: "대표 영역으로 시그니처를 먼저", description: "인기 메뉴와 새 메뉴 사진을 메뉴판 맨 앞에서 차례로 보여줘요.", image: cover },
      { title: "스위치 하나로 켜고 끄기", description: "대표 영역을 끄면 그 자리까지 메뉴로 채워져요.", image: basicShot("cover-off") },
    ] },
    { id: "images", label: "상품 이미지", on: supported.images, note: null, slides: [
      ...(album ? [
        { title: "앨범처럼 사진을 크게", description: "메뉴마다 큰 사진을 먼저 보여 주고, 이름과 가격은 사진 아래에 나와요.", image: albumShot("album") },
        { title: "사진을 누르면 더 크게", description: "사진을 누르면 큰 사진으로 메뉴를 자세히 볼 수 있어요.", image: albumShot("album-zoom") },
        { title: "앨범 사진 비율 선택", description: "1:1, 4:5, 5:4 중 메뉴 사진에 어울리는 비율을 고를 수 있어요. 화면은 4:5예요.", image: albumShot("album-ratio") },
        { title: "글자만으로 간결하게", description: "상품 사진을 끄면 메뉴 이름과 설명 중심으로 보여줘요.", image: albumShot("album-off") },
      ] : [
        { title: "썸네일로 메뉴를 소개", description: "상품 이미지를 켜면 메뉴 이름 옆에 작은 사진이 나타나요.", image: basicShot("images-thumbs") },
        { title: "사진을 누르면 더 크게", description: "썸네일을 누르면 큰 사진으로 메뉴를 자세히 볼 수 있어요.", image: basicShot("images-zoom") },
        { title: "글자만으로 간결하게", description: "상품 사진을 끄면 메뉴 이름과 설명 중심으로 보여줘요.", image: basicShot("images-off") },
      ]),
    ] },
    { id: "prices", label: "가격 옵션", on: supported.prices, note: null, slides: [
      { title: "HOT·ICE를 나란히", description: "카테고리에 가격 열을 더해 온도별 가격을 한 줄에 보여주세요.", image: basicShot("prices-hot-ice") },
      { title: "사이즈별 가격도 한곳에", description: "REGULAR·LARGE처럼 원하는 구성의 이름과 가격을 정할 수 있어요.", image: basicShot("prices-size") },
      { title: "가격 설명을 직접 입력", description: "‘ICE ONLY’처럼 주문에 필요한 설명을 가격 옆에 적을 수 있어요.", image: basicShot("prices-note") },
    ] },
    { id: "sale", label: "기간 할인", on: supported.sale, note: null, slides: [
      { title: "할인 가격과 남은 시간", description: "정해 둔 시간에만 할인 가격과 줄어드는 타이머가 함께 표시돼요.", image: basicShot("sale-zoom") },
      { title: "매장만의 할인 문구", description: "‘재고 마감’처럼 텍스트칩에 원하는 문구를 넣을 수 있어요.", image: cover },
    ] },
    { id: "promo", label: "위젯 · 광고", on: supported.widgets || supported.ads, note: null, slides: [
      ...(supported.widgets ? [
        { title: "메뉴 사이에 매장 소식", description: "사진과 글을 조합한 위젯으로 이벤트나 안내를 메뉴 사이에 넣어요.", image: basicShot("widget-image") },
        { title: "글만 넣어도 또렷하게", description: "텍스트 위젯에 영업 안내나 매장 소식을 간단히 적어보세요.", image: basicShot("widget-text") },
      ] : []),
      ...(supported.ads ? [
        { title: "첫 화면에서 광고 팝업", description: "메뉴판을 열면 팝업으로 신메뉴와 이벤트를 먼저 알려요.", image: basicShot("ad-1") },
        { title: "광고는 여러 장을 차례로", description: "준비한 광고 이미지가 한 장씩 넘어가고, 손님이 직접 넘겨 볼 수도 있어요.", image: basicShot("ad-2") },
      ] : []),
    ] },
    { id: "design", label: "디자인 편집", on: true, note: null, slides: [
      { title: "글꼴과 색을 직접 바꾸기", description: "배경색, 한글·영문 글꼴, 글자색을 미리보기를 보면서 바꿀 수 있어요.", image: basicShot("design") },
      { title: "장식선도 매장답게", description: "카테고리 아래 선, 메뉴 사이 구분선 같은 장식을 켜고 굵기·색을 정해요.", image: basicShot("decor") },
    ] },
    { id: "call", label: "호출", on: supported.call, note: SERVICE_NOTE, slides: [
      { title: "호출 버튼 열기", description: "메뉴판 아래의 호출하기 버튼을 누르면 요청할 항목이 나와요.", image: basicShot("call-button") },
      { title: "필요한 항목 선택", description: "물이나 식기 요청처럼 매장에서 준비한 항목을 골라요.", image: basicShot("call-dialog") },
      { title: "직원에게 요청 보내기", description: "요청을 보내면 접수됐는지 바로 확인할 수 있어요.", image: basicShot("call-sent") },
    ] },
    { id: "order", label: "주문", on: supported.order, note: SERVICE_NOTE, slides: [
      { title: "원하는 메뉴 담기", description: "메뉴 옆 장바구니 버튼으로 담으면 주문하기 버튼에 개수가 표시돼요.", image: basicShot("order-menu") },
      { title: "샷 추가 같은 옵션 고르기", description: "매장이 정해 둔 주문 옵션을 고르고 추가 금액도 함께 확인해요.", image: basicShot("order-options") },
    ] },
  ];
  return items.filter(item => item.on && item.slides.length).map(({ id, label, slides, note }) => ({ id, label, slides, note }));
}

/** The feature chips of a template, per service: only what the design supports. */
export function getTemplateDetailFeatures(template: PublicTemplateDetail): TemplateDetailFeatureItem[] {
  const { info } = getDetailFeaturePresentation(template);
  if (info.display) return DISPLAY_DETAIL_FEATURES.map(feature => ({ id: feature.id, label: feature.label, slides: feature.steps,
    note: feature.id === "pickup" ? "매장 운영의 픽업 요청에서 번호를 등록해 사용해요." : null }));
  return info.multiPage ? getDiningDetailFeatures(template) : getBasicDetailFeatures(template);
}

export type DetailHighlight = { id: "design" | "languages" | "sale" | "promo" | "service" | "cover" | "screens" | "multi"; label: string; value: string };
/**
 * Up to four things worth pointing out about a template (2026-12-04, TplDetail canvas). Only what the template really
 * supports is listed; obvious facts (it is a menu, it opens on a phone) are left out.
 */
export function getDetailHighlights(template: PublicTemplateDetail): DetailHighlight[] {
  const { info, supported } = getDetailFeaturePresentation(template);
  const items: DetailHighlight[] = [
    { id: "design", label: "직접 바꿀 수 있어요", value: info.display ? "한글 · 영문 글꼴" : "글꼴 · 색상 · 장식선" },
    { id: "languages", label: "언어", value: "한 · 영 · 중 · 일 4개 언어" },
  ];
  if (info.display) items.push({ id: "screens", label: "화면 구성", value: "메뉴 · 이미지 · 영상 페이지" });
  if (info.display) items.push({ id: "multi", label: "TV 여러 대", value: "모니터마다 다른 페이지" });
  if (supported.sale) items.push({ id: "sale", label: "기간 할인", value: "정해진 시간에만 할인 가격" });
  if (supported.ads || supported.widgets) items.push({ id: "promo", label: supported.ads && supported.widgets ? "광고 · 위젯" : supported.ads ? "광고" : "위젯",
    value: supported.ads && supported.widgets ? "팝업과 사진으로 매장 소식" : supported.ads ? "팝업으로 매장 소식" : "사진과 글로 매장 소식" });
  if (supported.call || supported.order) items.push({ id: "service", label: supported.call && supported.order ? "호출 · 주문" : supported.call ? "호출" : "주문", value: "테이블에서 바로 요청" });
  if (supported.cover) items.push(info.multiPage ? { id: "cover", label: "커버 페이지", value: "매장 소개를 첫 화면에" } : { id: "cover", label: "대표 영역", value: "인기 메뉴를 사진으로 먼저" });
  return items.slice(0, 4);
}
